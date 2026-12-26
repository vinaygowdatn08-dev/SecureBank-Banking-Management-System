import { body, param } from 'express-validator';

export const createBeneficiaryValidation = [
  body('accountNumber').matches(/^\d{12}$/).withMessage('Account number must contain 12 digits.'),
  body('nickname').optional({ values: 'falsy' }).trim().isLength({ max: 50 })
];

export const updateBeneficiaryValidation = [
  param('id').isMongoId().withMessage('Invalid beneficiary ID.'),
  body('accountNumber').optional().matches(/^\d{12}$/).withMessage('Account number must contain 12 digits.'),
  body('nickname').optional({ values: 'null' }).trim().isLength({ max: 50 }),
  body().custom((value) => value.accountNumber !== undefined || value.nickname !== undefined)
    .withMessage('Provide an account number or nickname to update.')
];

export const beneficiaryIdValidation = [
  param('id').isMongoId().withMessage('Invalid beneficiary ID.')
];
