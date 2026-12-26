import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as controller from '../controllers/userController.js';
import authenticate from '../middleware/authenticate.js';
import validate from '../middleware/validate.js';
import { passwordValidation, profileValidation } from '../validators/authValidators.js';

const router = Router();
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many password change attempts. Try again later.' }
});
router.use(authenticate);
router.get('/profile', controller.profile);
router.put('/profile', profileValidation, validate, controller.updateProfile);
router.put('/change-password', passwordLimiter, passwordValidation, validate, controller.changePassword);

export default router;
