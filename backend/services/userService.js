import User from '../models/User.js';
import Account from '../models/Account.js';
import ApiError from '../utils/ApiError.js';
import { toUserDto } from '../utils/dto.js';
import createToken from '../utils/createToken.js';

export const getProfile = async (userId) => {
  const [user, accounts] = await Promise.all([
    User.findById(userId),
    Account.find({ userId }).sort({ createdAt: 1 })
  ]);
  if (!user) throw new ApiError(404, 'User not found.');
  return toUserDto(user, accounts);
};

export const updateProfile = async (userId, updates) => {
  const user = await User.findByIdAndUpdate(userId, {
    $set: { name: updates.name, email: updates.email, phone: updates.phone }
  }, { new: true, runValidators: true });
  if (!user) throw new ApiError(404, 'User not found.');
  const accounts = await Account.find({ userId }).sort({ createdAt: 1 });
  return toUserDto(user, accounts);
};

export const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await User.findById(userId).select('+passwordHash +tokenVersion');
  if (!user || !(await user.comparePassword(currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect.');
  }
  user.passwordHash = newPassword;
  user.tokenVersion += 1;
  await user.save();
  return createToken(user);
};
