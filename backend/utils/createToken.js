import jwt from 'jsonwebtoken';

const createToken = (user) => jwt.sign(
  { tokenVersion: user.tokenVersion },
  process.env.JWT_SECRET,
  { subject: user._id.toString(), expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
);

export default createToken;
