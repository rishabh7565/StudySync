export class ApiError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

export function badRequest(message, details = null) {
  return new ApiError(400, message, details);
}

export function unauthorized(message = 'Authentication required') {
  return new ApiError(401, message);
}

export function forbidden(message = 'You do not have permission to perform this action') {
  return new ApiError(403, message);
}

export function notFound(message = 'Resource not found') {
  return new ApiError(404, message);
}

export function conflict(message = 'Resource already exists') {
  return new ApiError(409, message);
}
