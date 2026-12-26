import Account from '../models/Account.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { createUniqueAccountNumber } from '../utils/accountNumber.js';
import { toAccountDto } from '../utils/dto.js';

export const createAccount = async (user, accountType) => {
  const account = await Account.create({
    userId: user._id,
    accountNumber: await createUniqueAccountNumber(),
    accountType,
    balanceCents: 0
  });
  if (!user.primaryAccount) {
    await User.updateOne({ _id: user._id, primaryAccount: null }, { $set: { primaryAccount: account._id } });
  }
  return toAccountDto(account);
};

export const listAccounts = async (userId) => {
  const accounts = await Account.find({ userId }).sort({ createdAt: 1 });
  return accounts.map(toAccountDto);
};

export const getAccount = async (userId, id) => {
  const account = await Account.findOne({ _id: id, userId });
  if (!account) throw new ApiError(404, 'Account not found.');
  return toAccountDto(account);
};

export const getBalance = async (userId, id) => {
  return getAccount(userId, id);
};

export const getBalanceByNumber = async (userId, accountNumber) => {
  const account = await Account.findOne({ userId, accountNumber });
  if (!account) throw new ApiError(404, 'Account not found.');
  return toAccountDto(account);
};
