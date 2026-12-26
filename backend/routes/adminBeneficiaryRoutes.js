import { Router } from 'express';
import { query, param } from 'express-validator';
import * as controller from '../controllers/adminBeneficiaryController.js';
import adminAuth from '../middleware/adminAuth.js';
import validate from '../middleware/validate.js';

const router = Router();

router.use(adminAuth, (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
router.get('/', [
  query('page').optional().isInt({ min: 1, max: 100000 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('search').optional().trim().isLength({ max: 100 }),
  query('status').optional().isIn(['Active', 'Inactive'])
], validate, controller.list);
router.get('/:id', [
  param('id').isMongoId().withMessage('Invalid beneficiary identifier.')
], validate, controller.get);

export default router;
