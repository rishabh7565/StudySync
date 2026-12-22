import env from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Send a valid JSON request body.';
    details = null;
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body exceeds the 1 MB limit.';
    details = null;
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || {});
    message = fields.length
      ? `A record with this ${fields.join(', ')} already exists.`
      : 'Duplicate record detected.';
  }

  // Mongoose invalid ObjectId cast error
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier for field "${err.path}".`;
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed.';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = err.name === 'TokenExpiredError' ? 'Session expired. Please log in again.' : 'Invalid authentication token.';
  }

  // Hide unexpected internal details in production
  if (statusCode === 500 && env.isProduction) {
    message = 'Something went wrong on the server. Please try again later.';
    details = null;
  }

  if (statusCode >= 500 && !env.isTest) {
    console.error('[StudySync Error]', err);
  }

  const payload = {
    success: false,
    message,
  };

  if (details) {
    payload.details = details;
  }

  if (!env.isProduction && !env.isTest && statusCode >= 500 && err.stack) {
    payload.stack = err.stack;
  }

  return res.status(statusCode).json(payload);
}
