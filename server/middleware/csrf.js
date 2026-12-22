import crypto from 'crypto';
import env from '../config/env.js';
import { CSRF_COOKIE_NAME } from '../utils/jwt.js';
import { forbidden } from '../utils/ApiError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function timingSafeEqualString(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Validates Origin/Referer (when present) and double-submit CSRF token
 * on state-changing authenticated requests.
 */
export function verifyOrigin(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get('origin');
  if (origin && !env.CLIENT_URLS.includes(origin)) {
    // Allow same-origin request in production single-service hosting
    const host = req.get('host');
    const originHost = (() => {
      try {
        return new URL(origin).host;
      } catch {
        return '';
      }
    })();
    if (!host || originHost !== host) {
      return next(forbidden('Request origin is not permitted.'));
    }
  }
  return next();
}

export function verifyCsrf(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get('x-csrf-token');

  if (!cookieToken || !headerToken || !timingSafeEqualString(cookieToken, headerToken)) {
    return next(forbidden('Invalid or missing CSRF token.'));
  }

  return next();
}
