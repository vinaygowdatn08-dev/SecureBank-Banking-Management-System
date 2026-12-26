import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';

const errorHandler = (error, _req, res, _next) => {
  if (res.headersSent) return _next(error);

  let statusCode = error.statusCode || 500;
  let message = error.message || 'An unexpected server error occurred.';

  if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body contains invalid JSON.';
  } else if (error.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large.';
  } else if (error instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = Object.values(error.errors).map((item) => item.message).join(' ');
  } else if (error instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = 'Invalid resource identifier.';
  } else if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with those details already exists.';
  } else if (!(error instanceof ApiError) && statusCode === 500) {
    console.error(error);
    message = 'An unexpected server error occurred.';
  }

  res.status(statusCode).json({ success: false, message });
};

export default errorHandler;
