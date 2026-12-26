import { Router } from 'express';
import * as controller from '../controllers/beneficiaryController.js';
import authenticate from '../middleware/authenticate.js';
import validate from '../middleware/validate.js';
import {
  beneficiaryIdValidation,
  createBeneficiaryValidation,
  updateBeneficiaryValidation
} from '../validators/beneficiaryValidators.js';

const router = Router();
router.use(authenticate);
router.post('/', createBeneficiaryValidation, validate, controller.create);
router.get('/', controller.list);
router.put('/:id', updateBeneficiaryValidation, validate, controller.update);
router.delete('/:id', beneficiaryIdValidation, validate, controller.remove);

export default router;
