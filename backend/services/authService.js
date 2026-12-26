import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Account from '../models/Account.js';
import ApiError from '../utils/ApiError.js';
import { createUniqueAccountNumber } from '../utils/accountNumber.js';
import { toUserDto } from '../utils/dto.js';
import createToken from '../utils/createToken.js';

const createCustomerId = () => `CUST${randomBytes(6).toString('hex').toUpperCase()}`;

const getAccounts = (userId) => Account.find({ userId }).sort({ createdAt: 1 });

export const registerUser = async ({ name, email, phone, password, accountType }) => {
  const existing = await User.exists({ email: email.toLowerCase() });
  if (existing) throw new ApiError(409, 'An account with this email already exists.');

  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const [user] = await User.create([{
        customerId: createCustomerId(),
        name,
        email,
        phone,
        passwordHash: password
      }], { session });
      const [account] = await Account.create([{
        userId: user._id,
        accountNumber: await createUniqueAccountNumber(),
        accountType: accountType || 'Savings Account',
        balanceCents: 0
      }], { session });
      await User.updateOne({ _id: user._id }, { $set: { primaryAccount: account._id } }, { session });
      user.primaryAccount = account._id;
      result = { user: toUserDto(user, [account]), token: createToken(user) };
    });
    return result;
  } finally {
    await session.endSession();
  }
};

export const loginUser = async (identifier, password) => {
  const user = await User.findOne({
    $or: [{ customerId: identifier.toUpperCase() }, { email: identifier.toLowerCase() }]
  }).select('+passwordHash +tokenVersion');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid customer ID/email or password.');
  }
  if (user.status === 'Blocked') {
    throw new ApiError(403, 'This customer account is blocked. Contact SecureBank support.');
  }

  const accounts = await getAccounts(user._id);
  return { user: toUserDto(user, accounts), token: createToken(user) };
};

export const getCurrentUser = async (user) => {
  const accounts = await getAccounts(user._id);
  return toUserDto(user, accounts);
};

export const logoutUser = async (userId) => {
  await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });
};
