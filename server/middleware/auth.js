import User from '../models/User.js';
import { AUTH_COOKIE_NAME, verifyAuthToken } from '../utils/jwt.js';
import { unauthorized } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  const authHeader = req.get('authorization');
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  const token = cookieToken || bearerToken;
  if (!token) {
    throw unauthorized('Please log in to continue.');
  }

  let payload;
  try {
    payload = verifyAuthToken(token);
  } catch {
    throw unauthorized('Your session is invalid or has expired. Please log in again.');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw unauthorized('Account no longer exists.');
  }

  if (payload.version !== user.sessionVersion) {
    throw unauthorized('Please sign in again.');
  }
  req.user = user;
  next();
});
