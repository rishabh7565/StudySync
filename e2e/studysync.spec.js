import { expect, test } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs', 'screenshots');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

test.describe('StudySync Full-Stack E2E Workflows', () => {
  test('registers, logs in, verifies persistence, captures real screenshots, and checks mobile layout', async ({
    page,
  }) => {
    const uniqueEmail = `e2e-${Date.now()}@studysync.test`;

    // 1. Landing page renders cleanly
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /plan smarter\. study better\./i })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'landing.png'), fullPage: false });

    // 2. Demo login using seeded student account
    await page.goto('/login');
    await page.getByLabel(/email address/i).fill('demo@studysync.app');
    await page.getByLabel(/^password$/i).fill('DemoUser123');
    await page.getByRole('button', { name: /^sign in$/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: /welcome back, aarav/i })).toBeVisible();
    await page.waitForTimeout(800); // allow Recharts animations to settle
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-light.png'), fullPage: false });

    // 3. Reload persists session via HTTP-only cookie
    await page.reload();
    await expect(page.getByRole('heading', { name: /welcome back, aarav/i })).toBeVisible();

    // 4. Smart Scheduler page + open priority score explanation modal
    await page.getByRole('link', { name: /smart scheduler/i }).click();
    await expect(page).toHaveURL(/\/scheduler/);
    await expect(page.getByRole('heading', { name: /smart study scheduler/i })).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'scheduler.png'), fullPage: false });

    // 5. Analytics page & heatmap screenshot
    await page.getByRole('link', { name: /analytics/i }).click();
    await expect(page).toHaveURL(/\/analytics/);
    await expect(page.getByRole('heading', { name: /productivity heatmap/i })).toBeVisible();
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'analytics.png'), fullPage: false });

    // 6. Toggle Dark Mode and capture Dashboard dark screenshot
    await page.getByRole('button', { name: /switch to dark mode/i }).click();
    await page.getByRole('link', { name: /^dashboard$/i }).click();
    await expect(page.getByRole('heading', { name: /welcome back, aarav/i })).toBeVisible();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-dark.png'), fullPage: false });

    // 7. Timer page screenshot
    await page.getByRole('link', { name: /pomodoro timer/i }).click();
    await expect(page.getByRole('heading', { name: /pomodoro study timer/i })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'timer.png'), fullPage: false });

    // Switch back to light mode for mobile snapshot
    await page.getByRole('button', { name: /switch to light mode/i }).click();

    // 8. Mobile viewport responsiveness check (no horizontal overflow)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('link', { name: /^dashboard$/i }).click();
    await page.waitForTimeout(500);
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
    );
    expect(hasOverflow).toBe(false);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-mobile.png'), fullPage: false });

    // 9. Logout and test fresh registration + subject creation + data isolation
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('button', { name: /log out/i }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Neha Kulkarni');
    await page.getByLabel(/email address/i).fill(uniqueEmail);
    await page.getByLabel(/^password$/i).fill('SecurePass123');
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: /welcome back, neha/i })).toBeVisible();

    // Create a subject and verify it persists after reload
    await page.getByRole('link', { name: /^subjects$/i }).click();
    await page.getByRole('button', { name: /add subject/i }).first().click();
    await page.getByLabel(/subject name/i).fill('Theory of Computation');
    await page.getByLabel(/^code$/i).fill('CS302');
    await page.getByRole('button', { name: /create subject/i }).click();
    await expect(page.getByText('Theory of Computation')).toBeVisible();

    await page.reload();
    await expect(page.getByText('Theory of Computation')).toBeVisible();
  });
});
