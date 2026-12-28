import { defineConfig } from '@playwright/test';
import base from './playwright.config.js';

const url = 'http://127.0.0.1:4174';
export default defineConfig({
  ...base,
  testDir: './demo-tests',
  webServer: {
    command: 'npm --prefix client run preview -- --outDir dist-demo --host 127.0.0.1 --port 4174 --strictPort',
    url,
    reuseExistingServer: false,
  },
  use: {
    ...base.use,
    baseURL: url,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  },
});
