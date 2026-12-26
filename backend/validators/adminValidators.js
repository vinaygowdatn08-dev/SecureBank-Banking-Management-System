import { body, param, query } from 'express-validator';

const paginationValidation = [
  query('page').optional().isInt({ min: 1, max: 100000 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('sortOrder').optional().isIn(['asc', 'desc'])
];

export const adminLoginValidation = [
  body('email').trim().isEmail().withMessage('Enter a valid administrator email address.').normalizeEmail(),
  body('password').isString().notEmpty().withMessage('Password is required.')
];

export const adminIdValidation = [
  param('id').isMongoId().withMessage('Invalid resource identifier.')
];

export const userListValidation = [
  ...paginationValidation,
  query('search').optional().trim().isLength({ max: 100 }),
  query('status').optional().isIn(['Active', 'Blocked']),
  query('sortBy').optional().isIn(['name', 'email', 'createdAt'])
];

export const userStatusValidation = [
  ...adminIdValidation,
  body('status').isIn(['Active', 'Blocked']).withMessage('Status must be Active or Blocked.')
];

export const accountListValidation = [
  ...paginationValidation,
  query('search').optional().trim().isLength({ max: 100 }),
  query('status').optional().isIn(['Active', 'Frozen']),
  query('accountType').optional().isIn(['Savings Account', 'Current Account']),
  query('sortBy').optional().isIn(['accountNumber', 'createdAt', 'balanceCents'])
];

export const accountStatusValidation = [
  ...adminIdValidation,
  body('status').isIn(['Active', 'Frozen']).withMessage('Status must be Active or Frozen.')
];

export const transactionListValidation = [
  ...paginationValidation,
  query('startDate').optional().matches(/^\d{4}-\d{2}-\d{2}$/).isISO8601({ strict: true })
    .withMessage('Start date must use YYYY-MM-DD.'),
  query('endDate').optional().matches(/^\d{4}-\d{2}-\d{2}$/).isISO8601({ strict: true })
    .withMessage('End date must use YYYY-MM-DD.')
    .custom((value, { req }) => !req.query.startDate || value >= req.query.startDate)
    .withMessage('End date must be on or after start date.'),
  query('search').optional().trim().isLength({ max: 100 }),
  query('type').optional().isIn(['DEPOSIT', 'WITHDRAWAL', 'TRANSFER']),
  query('status').optional().isIn(['SUCCESS', 'FAILED']),
  query('sortBy').optional().isIn(['createdAt', 'amountCents', 'transactionNumber'])
];

export const transactionIdValidation = [
  param('id').matches(/^TXN[A-F0-9]{12}$/).withMessage('Invalid transaction identifier.')
];

export const analyticsValidation = [
  query('period').optional().isIn(['daily', 'weekly', 'monthly'])
];

export const profileValidation = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must contain 2 to 100 characters.'),
  body('email').trim().isEmail().withMessage('Enter a valid email address.').normalizeEmail()
];

export const changePasswordValidation = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required.'),
  body('newPassword').isLength({ min: 12, max: 72 })
    .custom((value) => typeof value === 'string' && Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('New password must contain 12 to 72 characters and at most 72 UTF-8 bytes.')
];

export const auditListValidation = [
  ...paginationValidation,
  query('action').optional().trim().isLength({ max: 80 })
];
