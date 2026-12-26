import * as transactionService from '../services/transactionService.js';
import asyncHandler from '../utils/asyncHandler.js';

export const deposit = asyncHandler(async (req, res) => {
  const result = await transactionService.createDeposit({
    userId: req.user._id,
    key: req.idempotencyKey,
    ...req.body
  });
  res.status(201).json({ success: true, ...result });
});

export const withdraw = asyncHandler(async (req, res) => {
  const result = await transactionService.createWithdrawal({
    userId: req.user._id,
    key: req.idempotencyKey,
    ...req.body
  });
  res.status(201).json({ success: true, ...result });
});

export const transfer = asyncHandler(async (req, res) => {
  const result = await transactionService.createTransfer({
    userId: req.user._id,
    key: req.idempotencyKey,
    ...req.body
  });
  res.status(201).json({ success: true, ...result });
});

const filtersFromRequest = (req) => ({
  accountNumber: req.query.accountNumber,
  type: req.query.type,
  status: req.query.status,
  search: req.query.search,
  startDate: req.query.startDate,
  endDate: req.query.endDate,
  limit: req.query.limit
});

export const list = asyncHandler(async (req, res) => {
  const transactions = await transactionService.listTransactions(req.user._id, filtersFromRequest(req));
  res.json({ success: true, transactions });
});

export const exportCsv = asyncHandler(async (req, res) => {
  const transactions = await transactionService.listTransactions(req.user._id, filtersFromRequest(req));
  res.type('text/csv; charset=utf-8');
  res.set('Content-Disposition', 'attachment; filename="securebank-transactions.csv"');
  res.send(transactionService.transactionsToCsv(transactions));
});

export const get = asyncHandler(async (req, res) => {
  res.json({ success: true, transaction: await transactionService.getTransaction(req.user._id, req.params.id) });
});
