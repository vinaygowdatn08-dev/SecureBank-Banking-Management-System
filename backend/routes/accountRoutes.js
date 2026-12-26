import { Router } from 'express';
import { query } from 'express-validator';
import * as controller from '../controllers/accountController.js';
import authenticate from '../middleware/authenticate.js';
import validate from '../middleware/validate.js';
import { accountIdValidation, accountTypeValidation } from '../validators/accountValidators.js';

const router = Router();
router.use(authenticate);
router.post('/', accountTypeValidation, validate, controller.create);
router.get('/', controller.list);
router.get('/balance', [
  query('accountNumber').matches(/^\d{12}$/).withMessage('Account number must contain 12 digits.')
], validate, controller.balance);
router.get('/:id/balance', accountIdValidation, validate, controller.balance);
router.get('/:id', accountIdValidation, validate, controller.get);

export default router;
