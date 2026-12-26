import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const adminAuth = asyncHandler(async (req, _res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    throw new ApiError(401, 'Admin authentication required.');
  }

  let payload;
  try {
    payload = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'Admin session is invalid or expired. Please sign in again.');
  }

  if (payload.tokenType !== 'admin' || payload.role !== 'admin') {
    throw new ApiError(403, 'Administrator access is required.');
  }

  const admin = await Admin.findById(payload.sub).select('+tokenVersion');
  if (
    !admin ||
    admin.status !== 'Active' ||
    admin.role !== 'admin' ||
    admin.tokenVersion !== payload.tokenVersion
  ) {
    throw new ApiError(401, 'Admin session is invalid or expired. Please sign in again.');
  }

  req.admin = admin;
  req.adminSession = { issuedAt: payload.iat, expiresAt: payload.exp };
  next();
});

export default adminAuth;
