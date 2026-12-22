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
    (isProduction
      ? ''
      : 'studysync-dev-only-secret-change-in-production-min-32-chars'),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CLIENT_URLS: parseOrigins(process.env.CLIENT_URL),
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
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) {
    missing.push('JWT_SECRET (must be at least 32 characters)');
  }
  if (missing.length > 0) {
    throw new Error(`Invalid environment configuration: ${missing.join(', ')}`);
  }
}

export default env;
