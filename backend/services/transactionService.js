import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import Account from '../models/Account.js';
import Transaction from '../models/Transaction.js';
import IdempotencyRecord from '../models/IdempotencyRecord.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { toTransactionDto } from '../utils/dto.js';

const toCents = (amount) => {
  const cents = Math.round(Number(amount) * 100);
  if (!Number.isSafeInteger(cents) || cents <= 0) {
    throw new ApiError(400, 'Amount must be a positive value with at most two decimal places.');
  }
  return cents;
};

const requestHash = (operation, input) => createHash('sha256')
  .update(JSON.stringify({ operation, input }))
  .digest('hex');

const runIdempotent = async ({ userId, key, hash, operation }) => {
  const previous = await IdempotencyRecord.findOne({ userId, key });
  if (previous) {
    if (previous.requestHash !== hash) {
      throw new ApiError(409, 'This idempotency key was already used for a different request.');
    }
    return previous.response;
  }

  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const existing = await IdempotencyRecord.findOne({ userId, key }).session(session);
      if (existing) {
        if (existing.requestHash !== hash) {
          throw new ApiError(409, 'This idempotency key was already used for a different request.');
        }
        result = existing.response;
        return;
      }

      result = await operation(session);
      await IdempotencyRecord.create([{
        userId,
        key,
        requestHash: hash,
        response: result,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
      }], { session });
    });
    return result;
  } catch (error) {
    if (error.code === 11000) {
      const racedRecord = await IdempotencyRecord.findOne({ userId, key });
      if (racedRecord && racedRecord.requestHash === hash) return racedRecord.response;
      if (racedRecord) {
        throw new ApiError(409, 'This idempotency key was already used for a different request.');
      }
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

const findOwnedAccount = async (userId, accountNumber, accountId, session) => {
  const filter = { userId, status: 'Active' };
  if (accountId) filter._id = accountId;
  if (accountNumber) filter.accountNumber = accountNumber;
  const account = await Account.findOne(filter).session(session);
  if (!account) throw new ApiError(404, 'Active account not found for this user.');
  return account;
};

const createTransaction = async (values, session) => {
  const [transaction] = await Transaction.create([values], { session });
  return transaction;
};

export const createDeposit = async ({ userId, key, accountNumber, accountId, amount, description }) => {
  const amountCents = toCents(amount);
  const input = { accountNumber, accountId, amountCents, description };
  return runIdempotent({
    userId,
    key,
    hash: requestHash('deposit', input),
    operation: async (session) => {
      const account = await findOwnedAccount(userId, accountNumber, accountId, session);
      const openingBalanceCents = account.balanceCents;
      if (openingBalanceCents + amountCents > Number.MAX_SAFE_INTEGER) {
        throw new ApiError(400, 'The resulting balance exceeds the supported limit.');
      }
      const updated = await Account.findOneAndUpdate(
        { _id: account._id, userId, status: 'Active' },
        { $inc: { balanceCents: amountCents } },
        { new: true, session }
      );
      const transaction = await createTransaction({
        userId,
        accountId: account._id,
        accountNumber: account.accountNumber,
        type: 'DEPOSIT',
        direction: 'INCOMING',
        amountCents,
        description: description || 'Cash Deposit',
        openingBalanceCents,
        closingBalanceCents: updated.balanceCents
      }, session);
      return {
        transaction: toTransactionDto(transaction),
        newBalance: updated.balanceCents / 100
      };
    }
  });
};

export const createWithdrawal = async ({ userId, key, accountNumber, accountId, amount, description }) => {
  const amountCents = toCents(amount);
  const input = { accountNumber, accountId, amountCents, description };
  return runIdempotent({
    userId,
    key,
    hash: requestHash('withdrawal', input),
    operation: async (session) => {
      const account = await findOwnedAccount(userId, accountNumber, accountId, session);
      const updated = await Account.findOneAndUpdate(
        { _id: account._id, userId, status: 'Active', balanceCents: { $gte: amountCents } },
        { $inc: { balanceCents: -amountCents } },
        { new: true, session }
      );
      if (!updated) throw new ApiError(400, 'Insufficient balance.');
      const transaction = await createTransaction({
        userId,
        accountId: account._id,
        accountNumber: account.accountNumber,
        type: 'WITHDRAWAL',
        direction: 'OUTGOING',
        amountCents,
        description: description || 'Cash Withdrawal',
        openingBalanceCents: updated.balanceCents + amountCents,
        closingBalanceCents: updated.balanceCents
      }, session);
      return {
        transaction: toTransactionDto(transaction),
        newBalance: updated.balanceCents / 100
      };
    }
  });
};

export const createTransfer = async ({
  userId, key, senderAccount, accountNumber, accountId, beneficiaryAccount, amount, remarks
}) => {
  const amountCents = toCents(amount);
  const sourceNumber = senderAccount || accountNumber;
  const input = { sourceNumber, accountId, beneficiaryAccount, amountCents, remarks };
  return runIdempotent({
    userId,
    key,
    hash: requestHash('transfer', input),
    operation: async (session) => {
      const sender = await findOwnedAccount(userId, sourceNumber, accountId, session);
      if (sender.accountNumber === beneficiaryAccount) {
        throw new ApiError(400, 'Cannot transfer to the same account.');
      }
      const receiver = await Account.findOne({ accountNumber: beneficiaryAccount, status: 'Active' })
        .populate('userId', 'name')
        .session(session);
      if (!receiver) throw new ApiError(404, 'Beneficiary account not found.');
      const senderOwner = await User.findById(userId).select('name').session(session);
      if (!senderOwner) throw new ApiError(404, 'Sender user not found.');

      const debited = await Account.findOneAndUpdate(
        { _id: sender._id, userId, status: 'Active', balanceCents: { $gte: amountCents } },
        { $inc: { balanceCents: -amountCents } },
        { new: true, session }
      );
      if (!debited) throw new ApiError(400, 'Insufficient balance.');
      const credited = await Account.findOneAndUpdate(
        { _id: receiver._id, status: 'Active', balanceCents: { $lte: Number.MAX_SAFE_INTEGER - amountCents } },
        { $inc: { balanceCents: amountCents } },
        { new: true, session }
      );
      if (!credited) throw new ApiError(400, 'The beneficiary account cannot accept this amount.');

      const reference = new mongoose.Types.ObjectId();
      const description = remarks || `Transfer to ${receiver.accountNumber}`;
      const debit = await createTransaction({
        _id: reference,
        userId,
        accountId: sender._id,
        accountNumber: sender.accountNumber,
        type: 'TRANSFER',
        direction: 'OUTGOING',
        amountCents,
        description,
        openingBalanceCents: debited.balanceCents + amountCents,
        closingBalanceCents: debited.balanceCents,
        counterpartyAccountNumber: receiver.accountNumber,
        counterpartyName: receiver.userId.name
      }, session);
      await createTransaction({
        userId: receiver.userId._id,
        accountId: receiver._id,
        accountNumber: receiver.accountNumber,
        type: 'TRANSFER',
        direction: 'INCOMING',
        amountCents,
        description: remarks || `Transfer from ${sender.accountNumber}`,
        openingBalanceCents: credited.balanceCents - amountCents,
        closingBalanceCents: credited.balanceCents,
        counterpartyAccountNumber: sender.accountNumber,
        counterpartyName: senderOwner.name,
        reference: debit._id
      }, session);
      return {
        transaction: toTransactionDto(debit),
        newBalance: debited.balanceCents / 100,
        beneficiaryName: receiver.userId.name
      };
    }
  });
};

export const listTransactions = async (userId, filters = {}) => {
  const accountIds = await Account.find({ userId }).distinct('_id');
  const query = { accountId: { $in: accountIds } };
  if (filters.accountNumber) {
    const account = await Account.findOne({ userId, accountNumber: filters.accountNumber }).select('_id');
    if (!account) throw new ApiError(404, 'Account not found.');
    query.accountId = account._id;
  }
  if (filters.type && filters.type !== 'ALL') query.type = filters.type;
  if (filters.status && filters.status !== 'ALL') query.status = filters.status;
  if (filters.startDate) query.createdAt = { ...query.createdAt, $gte: new Date(filters.startDate) };
  if (filters.endDate) {
    const endExclusive = new Date(filters.endDate);
    if (/^\d{4}-\d{2}-\d{2}$/.test(filters.endDate)) endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
    query.createdAt = { ...query.createdAt, $lt: endExclusive };
  }
  if (filters.search) {
    const search = filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { transactionNumber: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { counterpartyAccountNumber: { $regex: search, $options: 'i' } }
    ];
  }
  const limit = Math.min(Math.max(Number(filters.limit) || 100, 1), 250);
  const transactions = await Transaction.find(query).sort({ createdAt: -1 }).limit(limit);
  return transactions.map(toTransactionDto);
};

export const getTransaction = async (userId, transactionNumber) => {
  const transaction = await Transaction.findOne({ userId, transactionNumber });
  if (!transaction) throw new ApiError(404, 'Transaction not found.');
  return toTransactionDto(transaction);
};

export const transactionsToCsv = (transactions) => {
  const quote = (value) => {
    const text = String(value ?? '');
    const safeText = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
    return `"${safeText.replaceAll('"', '""')}"`;
  };
  const rows = [
    ['Transaction ID', 'Type', 'Direction', 'Amount', 'Description', 'Date', 'Status', 'Opening Balance', 'Closing Balance'],
    ...transactions.map((item) => [
      item.id, item.type, item.direction, item.amount, item.description, item.date,
      item.status, item.openingBalance, item.closingBalance
    ])
  ];
  return rows.map((row) => row.map(quote).join(',')).join('\r\n');
};
