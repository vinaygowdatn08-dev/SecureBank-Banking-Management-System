import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as controller from '../controllers/transactionController.js';
import authenticate from '../middleware/authenticate.js';
import validate from '../middleware/validate.js';
import ApiError from '../utils/ApiError.js';
import {
  depositValidation,
  transactionIdValidation,
  transactionQueryValidation,
  transferValidation,
  withdrawalValidation
} from '../validators/transactionValidators.js';

const router = Router();
const financialLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many financial requests. Try again later.' }
});
const requireIdempotencyKey = (req, _res, next) => {
  const key = req.get('Idempotency-Key');
  if (!key || key.length < 8 || key.length > 128) {
    return next(new ApiError(400, 'Idempotency-Key header is required (8 to 128 characters).'));
  }
  req.idempotencyKey = key;
  return next();
};

router.use(authenticate);
router.post('/deposit', financialLimiter, requireIdempotencyKey, depositValidation, validate, controller.deposit);
router.post('/withdraw', financialLimiter, requireIdempotencyKey, withdrawalValidation, validate, controller.withdraw);
router.post('/transfer', financialLimiter, requireIdempotencyKey, transferValidation, validate, controller.transfer);
router.get('/export.csv', transactionQueryValidation, validate, controller.exportCsv);
router.get('/history', transactionQueryValidation, validate, controller.list);
router.get('/', transactionQueryValidation, validate, controller.list);
router.get('/:id', transactionIdValidation, validate, controller.get);

export default router;
