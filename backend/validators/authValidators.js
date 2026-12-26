import { body } from 'express-validator';

export const registerValidation = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must contain 2 to 100 characters.'),
  body('email').trim().isEmail().withMessage('Enter a valid email address.'),
  body('phone').trim().isLength({ min: 7, max: 30 }).withMessage('Enter a valid phone number.'),
  body('password').isLength({ min: 8, max: 72 })
    .custom((value) => typeof value === 'string' && Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password must contain 8 to 72 characters and at most 72 UTF-8 bytes.'),
  body('accountType').optional().isIn(['Savings Account', 'Current Account']).withMessage('Invalid account type.')
];

export const loginValidation = [
  body('customerId').optional().trim().isLength({ min: 3, max: 100 }),
  body('email').optional().trim().isEmail(),
  body('password').isString().notEmpty().withMessage('Password is required.'),
  body().custom((value) => Boolean(value.customerId || value.email)).withMessage('Customer ID or email is required.')
];

export const profileValidation = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must contain 2 to 100 characters.'),
  body('email').trim().isEmail().withMessage('Enter a valid email address.'),
  body('phone').trim().isLength({ min: 7, max: 30 }).withMessage('Enter a valid phone number.')
];

export const passwordValidation = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required.'),
  body('newPassword').isLength({ min: 8, max: 72 })
    .custom((value) => typeof value === 'string' && Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('New password must contain 8 to 72 characters and at most 72 UTF-8 bytes.')
];
