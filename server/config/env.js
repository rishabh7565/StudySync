import { randomBytes } from 'node:crypto';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root .env if present, then allow server/.env overrides when not already set.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';
const isTest = NODE_ENV === 'test';

// Render assigns this origin when it provisions the web service. Never infer
// trusted origins from a request's Host or forwarded headers.
const renderUrl = isProduction && process.env.RENDER === 'true'
  ? process.env.RENDER_EXTERNAL_URL
  : undefined;
const clientUrl = process.env.CLIENT_URL ?? renderUrl;

const parseOrigins = (raw) =>
  String(raw || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const env = {
  NODE_ENV,
  isProduction,
  isTest,
  PORT: Number(process.env.PORT) || 5000,
  MONGO_URI:
    (isTest ? process.env.MONGO_URI_TEST : process.env.MONGO_URI) ||
    'mongodb://127.0.0.1:27017/studysync',
  JWT_SECRET:
    process.env.JWT_SECRET ||
    (isProduction ? '' : randomBytes(32).toString('hex')),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CLIENT_URLS: parseOrigins(clientUrl),
  COOKIE_SECURE:
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === 'true'
      : isProduction,
  COOKIE_SAME_SITE: process.env.COOKIE_SAME_SITE || 'lax',
};

export function validateEnv() {
  const missing = [];
  if (isProduction && !process.env.MONGO_URI) {
    missing.push('MONGO_URI');
  }
  if (isProduction) {
    if (!env.COOKIE_SECURE) missing.push('COOKIE_SECURE must be true');
    if (!clientUrl || !env.CLIENT_URLS.length || env.CLIENT_URLS.some((value) => {
      try {
        const url = new URL(value);
        return url.protocol !== 'https:' || url.origin !== value;
      } catch { return true; }
    })) missing.push('CLIENT_URL (exact HTTPS origins, without trailing slashes)');
    if (/dev-only|ci-test|test-secret|change[-_ ]?me|replace[-_ ]?me/i.test(env.JWT_SECRET)) {
      missing.push('JWT_SECRET must be randomly generated for production');
    }
  }
  if (!env.JWT_SECRET || env.JWT_SECRET.trim().length < 32) {
    missing.push('JWT_SECRET (must be at least 32 characters)');
  }
  if (missing.length > 0) {
    throw new Error(`Invalid environment configuration: ${missing.join(', ')}`);
  }
}

export default env;
