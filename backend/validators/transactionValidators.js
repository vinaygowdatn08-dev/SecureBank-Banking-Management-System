import { body, param, query } from 'express-validator';

const amount = body('amount')
  .isFloat({ gt: 0, max: 100000000000 })
  .custom((value) => /^\d+(?:\.\d{1,2})?$/.test(String(value)))
  .withMessage('Amount must be greater than zero and contain at most two decimal places.')
  .toFloat();

const accountReference = [
  body('accountNumber').optional().matches(/^\d{12}$/).withMessage('Account number must contain 12 digits.'),
  body('accountId').optional().isMongoId().withMessage('Invalid account ID.'),
  body().custom((value) => Boolean(value.accountNumber || value.accountId))
    .withMessage('An account number or account ID is required.')
];

const description = body('description').optional({ values: 'falsy' }).trim().isLength({ max: 200 });

export const depositValidation = [...accountReference, amount, description];
export const withdrawalValidation = [...accountReference, amount, description];
export const transferValidation = [
  body('senderAccount').optional().matches(/^\d{12}$/).withMessage('Sender account must contain 12 digits.'),
  body('accountNumber').optional().matches(/^\d{12}$/).withMessage('Sender account must contain 12 digits.'),
  body('accountId').optional().isMongoId().withMessage('Invalid account ID.'),
  body().custom((value) => Boolean(value.senderAccount || value.accountNumber || value.accountId))
    .withMessage('A sender account is required.'),
  body('beneficiaryAccount').matches(/^\d{12}$/).withMessage('Beneficiary account must contain 12 digits.'),
  amount,
  body('remarks').optional({ values: 'falsy' }).trim().isLength({ max: 200 })
];

export const transactionIdValidation = [
  param('id').matches(/^TXN[A-F0-9]{12}$/).withMessage('Invalid transaction ID.')
];

export const transactionQueryValidation = [
  query('type').optional().isIn(['ALL', 'DEPOSIT', 'WITHDRAWAL', 'TRANSFER']),
  query('status').optional().isIn(['ALL', 'SUCCESS']),
  query('accountNumber').optional().matches(/^\d{12}$/),
  query('search').optional().trim().isLength({ max: 100 }),
  query('startDate').optional().isISO8601({ strict: true }),
  query('endDate').optional().isISO8601({ strict: true }),
  query('limit').optional().isInt({ min: 1, max: 250 })
];
