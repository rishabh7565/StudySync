import { defineConfig } from '@playwright/test';
import fs from 'fs';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];

const detectedExecutable = CHROME_CANDIDATES.find((p) => fs.existsSync(p));

export default defineConfig({
  testDir: './e2e',
  timeout: 45000,
  retries: 0,
  // The browser scenarios share a single seeded student and modify preferences.
  workers: 1,
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://127.0.0.1:5055',
    headless: true,
    timezoneId: 'UTC',
    launchOptions: detectedExecutable ? { executablePath: detectedExecutable } : undefined,
    viewport: { width: 1440, height: 900 },
    screenshot: 'only-on-failure',
  },
  reporter: [['list']],
});
