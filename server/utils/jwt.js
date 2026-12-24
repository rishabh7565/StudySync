import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';

export const AUTH_COOKIE_NAME = 'studysync_token';
export const CSRF_COOKIE_NAME = 'studysync_csrf';

export function signAuthToken(userId, version) {
  return jwt.sign({ sub: String(userId), version }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export function verifyAuthToken(token) {
  return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
}

export function generateCsrfToken() {
  return crypto.randomBytes(24).toString('hex');
}

function getCookieMaxAgeMs() {
  const raw = String(env.JWT_EXPIRES_IN || '7d');
  const match = /^(\d+)([dhm])$/.exec(raw);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const amount = Number(match[1]);
  const unit = match[2];
  if (unit === 'd') return amount * 24 * 60 * 60 * 1000;
  if (unit === 'h') return amount * 60 * 60 * 1000;
  return amount * 60 * 1000;
}

export function setAuthCookies(res, userId, version) {
  const token = signAuthToken(userId, version);
  const csrfToken = generateCsrfToken();
  const maxAge = getCookieMaxAgeMs();

  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    maxAge,
    path: '/',
  });

  // Double-submit CSRF cookie: readable by frontend JS so Axios can echo it in X-CSRF-Token header
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    maxAge,
    path: '/',
  });

  return csrfToken;
}

export function clearAuthCookies(res) {
  const opts = {
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  };
  res.clearCookie(AUTH_COOKIE_NAME, { ...opts, httpOnly: true });
  res.clearCookie(CSRF_COOKIE_NAME, { ...opts, httpOnly: false });
}
