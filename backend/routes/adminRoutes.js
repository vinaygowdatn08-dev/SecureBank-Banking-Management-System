import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as controller from '../controllers/adminController.js';
import adminAuth from '../middleware/adminAuth.js';
import validate from '../middleware/validate.js';
import {
  accountListValidation,
  accountStatusValidation,
  adminIdValidation,
  adminLoginValidation,
  analyticsValidation,
  auditListValidation,
  changePasswordValidation,
  profileValidation,
  transactionIdValidation,
  transactionListValidation,
  userListValidation,
  userStatusValidation
} from '../validators/adminValidators.js';

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many administrator login attempts. Try again later.' }
});
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many password change attempts. Try again later.' }
});

router.post('/login', loginLimiter, adminLoginValidation, validate, controller.login);
router.use(adminAuth, (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
router.post('/logout', controller.logout);
router.get('/dashboard', controller.dashboard);
router.get('/users', userListValidation, validate, controller.users);
router.get('/users/:id', adminIdValidation, validate, controller.user);
router.patch('/users/:id/status', userStatusValidation, validate, controller.updateUserStatus);
router.get('/accounts', accountListValidation, validate, controller.accounts);
router.get('/accounts/:id', adminIdValidation, validate, controller.account);
router.patch('/accounts/:id/status', accountStatusValidation, validate, controller.updateAccountStatus);
router.get('/transactions', transactionListValidation, validate, controller.transactions);
router.get('/transactions/:id', transactionIdValidation, validate, controller.transaction);
router.get('/analytics', analyticsValidation, validate, controller.analytics);
router.get('/reports/transactions.csv', transactionListValidation, validate, controller.exportTransactions);
router.get('/reports', analyticsValidation, validate, controller.reports);
router.get('/audit-logs', auditListValidation, validate, controller.auditLogs);
router.get('/profile', controller.profile);
router.patch('/profile', profileValidation, validate, controller.updateProfile);
router.get('/sessions', controller.sessions);
router.post('/change-password', passwordLimiter, changePasswordValidation, validate, controller.changePassword);

export default router;
