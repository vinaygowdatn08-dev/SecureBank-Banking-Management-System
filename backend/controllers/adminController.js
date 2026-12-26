import * as adminService from '../services/adminService.js';
import asyncHandler from '../utils/asyncHandler.js';

export const login = asyncHandler(async (req, res) => {
  res.json({ success: true, ...await adminService.loginAdmin(req.body.email, req.body.password, req) });
});

export const logout = asyncHandler(async (req, res) => {
  await adminService.logoutAdmin(req.admin, req);
  res.json({ success: true, message: 'Administrator session revoked.' });
});

export const dashboard = asyncHandler(async (req, res) => {
  res.json({ success: true, ...await adminService.getDashboard(req.admin, req) });
});

export const users = asyncHandler(async (req, res) => {
  res.json({ success: true, ...await adminService.listUsers(req.query, req.admin, req) });
});

export const user = asyncHandler(async (req, res) => {
  res.json({ success: true, ...await adminService.getUser(req.admin, req.params.id, req) });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: await adminService.updateUserStatus(req.admin, req.params.id, req.body.status, req)
  });
});

export const accounts = asyncHandler(async (req, res) => {
  res.json({ success: true, ...await adminService.listAccounts(req.query, req.admin, req) });
});

export const account = asyncHandler(async (req, res) => {
  res.json({ success: true, ...await adminService.getAccount(req.admin, req.params.id, req) });
});

export const updateAccountStatus = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    account: await adminService.updateAccountStatus(req.admin, req.params.id, req.body.status, req)
  });
});

export const transactions = asyncHandler(async (req, res) => {
  res.json({ success: true, ...await adminService.listTransactions(req.query, req.admin, req) });
});

export const transaction = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    transaction: await adminService.getTransaction(req.admin, req.params.id, req)
  });
});

export const analytics = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    ...await adminService.getAnalytics(req.admin, req.query.period || 'daily', req)
  });
});

export const reports = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    ...await adminService.getAnalytics(req.admin, req.query.period || 'monthly', req)
  });
});

export const exportTransactions = asyncHandler(async (req, res) => {
  const cursor = await adminService.getReport(req.admin, req);
  res.type('text/csv; charset=utf-8');
  res.set('Content-Disposition', 'attachment; filename="securebank-admin-transactions.csv"');
  res.write([
    'Transaction ID', 'Type', 'Direction', 'Amount', 'Description', 'Account Number',
    'Counterparty Account', 'Customer Name', 'Customer Email', 'Status', 'Date'
  ].map((value) => `"${value}"`).join(',') + '\r\n');
  for await (const transaction of cursor) {
    res.write(`${adminService.toCsvRow(transaction)}\r\n`);
  }
  res.end();
});

export const auditLogs = asyncHandler(async (req, res) => {
  res.json({ success: true, ...await adminService.listAuditLogs(req.query, req.admin, req) });
});

export const profile = asyncHandler(async (req, res) => {
  res.json({ success: true, admin: adminService.getProfile(req.admin) });
});

export const updateProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, admin: await adminService.updateProfile(req.admin, req.body, req) });
});

export const sessions = asyncHandler(async (req, res) => {
  res.json({ success: true, ...adminService.getSessions(req.admin, req.adminSession) });
});

export const changePassword = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    ...await adminService.changePassword(
      req.admin,
      req.body.currentPassword,
      req.body.newPassword,
      req
    )
  });
});
