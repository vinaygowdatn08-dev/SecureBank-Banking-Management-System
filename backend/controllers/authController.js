import * as authService from '../services/authService.js';
import * as userService from '../services/userService.js';
import asyncHandler from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  res.status(201).json({ success: true, ...result });
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body.customerId || req.body.email, req.body.password);
  res.json({ success: true, ...result });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: await authService.getCurrentUser(req.user) });
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logoutUser(req.user._id);
  res.json({ success: true, message: 'Signed out successfully.' });
});

export const registerProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, user: await userService.getProfile(req.user._id) });
});
