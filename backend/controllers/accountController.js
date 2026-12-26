import * as accountService from '../services/accountService.js';
import asyncHandler from '../utils/asyncHandler.js';

export const create = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, account: await accountService.createAccount(req.user, req.body.accountType) });
});

export const list = asyncHandler(async (req, res) => {
  res.json({ success: true, accounts: await accountService.listAccounts(req.user._id) });
});

export const get = asyncHandler(async (req, res) => {
  res.json({ success: true, account: await accountService.getAccount(req.user._id, req.params.id) });
});

export const balance = asyncHandler(async (req, res) => {
  const account = req.params.id
    ? await accountService.getBalance(req.user._id, req.params.id)
    : await accountService.getBalanceByNumber(req.user._id, req.query.accountNumber);
  res.json(account);
});
