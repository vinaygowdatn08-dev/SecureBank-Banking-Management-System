import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const authenticate = asyncHandler(async (req, _res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required.');
  }

  let payload;
  try {
    payload = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'Session is invalid or expired. Please sign in again.');
  }

  if (payload.tokenType === 'admin') {
    throw new ApiError(403, 'Customer authentication is required.');
  }

  const user = await User.findById(payload.sub).select('+tokenVersion');
  if (!user || user.tokenVersion !== payload.tokenVersion) {
    throw new ApiError(401, 'Session is invalid or expired. Please sign in again.');
  }
  if (user.status === 'Blocked') {
    throw new ApiError(403, 'This customer account is blocked. Contact SecureBank support.');
  }

  req.user = user;
  next();
});

export default authenticate;
