import { body, param } from 'express-validator';

export const accountTypeValidation = [
  body('accountType').isIn(['Savings Account', 'Current Account']).withMessage('Account type must be Savings Account or Current Account.')
];

export const accountIdValidation = [
  param('id').isMongoId().withMessage('Invalid account ID.')
];
