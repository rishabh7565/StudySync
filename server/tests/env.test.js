import { randomBytes } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// Keep a developer's local .env files out of deployment tests.
vi.mock('dotenv', () => ({ default: { config: vi.fn() } }));

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('MONGO_URI', 'mongodb://127.0.0.1:27017/studysync_test');
  vi.stubEnv('JWT_SECRET', randomBytes(48).toString('hex'));
  vi.stubEnv('COOKIE_SECURE', 'true');
  vi.stubEnv('RENDER', 'true');
  vi.stubEnv('RENDER_EXTERNAL_URL', 'https://planner-example.onrender.com');
  vi.stubEnv('CLIENT_URL', undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it('uses the assigned web service origin on Render', async () => {
  const { default: env, validateEnv } = await import('../config/env.js');
  validateEnv();
  expect(env.CLIENT_URLS).toEqual(['https://planner-example.onrender.com']);
});

it('keeps the configured custom origin exclusive', async () => {
  vi.stubEnv('CLIENT_URL', 'https://planner.example.org');
  const { default: env, validateEnv } = await import('../config/env.js');
  validateEnv();
  expect(env.CLIENT_URLS).toEqual(['https://planner.example.org']);
});

it('still requires an explicit production origin outside Render', async () => {
  vi.stubEnv('RENDER', undefined);
  const { validateEnv } = await import('../config/env.js');
  expect(validateEnv).toThrow(/CLIENT_URL/);
});

it.each([undefined, 'http://planner.example.org', 'https://planner.example.org/path'])(
  'rejects a missing or invalid service origin (%s)',
  async (url) => {
    vi.stubEnv('RENDER_EXTERNAL_URL', url);
    const { validateEnv } = await import('../config/env.js');
    expect(validateEnv).toThrow(/CLIENT_URL/);
  }
);

it('rejects an invalid explicit origin even when the service URL is valid', async () => {
  vi.stubEnv('CLIENT_URL', 'http://localhost:5173');
  const { validateEnv } = await import('../config/env.js');
  expect(validateEnv).toThrow(/CLIENT_URL/);
});
