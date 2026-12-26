import * as userService from '../services/userService.js';
import asyncHandler from '../utils/asyncHandler.js';

export const profile = asyncHandler(async (req, res) => {
  res.json({ success: true, user: await userService.getProfile(req.user._id) });
});

export const updateProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, user: await userService.updateProfile(req.user._id, req.body) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const token = await userService.changePassword(req.user._id, req.body.currentPassword, req.body.newPassword);
  res.json({ success: true, token, message: 'Password changed successfully.' });
});
