import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    testTimeout: 30000,
    hookTimeout: 45000,
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'test-only-jwt-secret-minimum-32-characters-long',
      COOKIE_SECURE: 'false',
      CLIENT_URL: 'http://localhost:5173',
    },
  },
});
