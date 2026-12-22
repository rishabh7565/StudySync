import fs from 'node:fs';
import { test, expect } from '@playwright/test';
test.use({ timezoneId: 'Asia/Kolkata' });

test.beforeEach(async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel(/email address/i).fill('demo@studysync.app');
  await page.getByLabel(/^password$/i).fill('DemoUser123');
  await page.getByRole('button', { name: /^sign in$/i }).click();
  await expect(page.getByRole('heading', { name: /welcome back, aarav/i })).toBeVisible();
});

test('saves the daily goal and notification preferences through a reload', async ({ page }) => {
  await page.goto('/settings');
  const goal = page.getByLabel(/daily study goal/i);
  const enabled = page.getByRole('checkbox', { name: 'Deadline reminders' });
  await goal.fill('195');
  await enabled.uncheck();
  await page.getByRole('button', { name: 'Save Preferences' }).click();
  await expect(page.getByText('Study preferences saved.')).toBeVisible();
  await page.reload();
  await expect(goal).toHaveValue('195');
  await expect(enabled).not.toBeChecked();
  const bell = page.getByRole('button', { name: 'Deadline reminders' });
  await bell.click();
  await expect(page.getByText(/reminders are off/i)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(bell).toHaveFocus();
});

test('logs a manual focus block and restores it after a reload', async ({ page }) => {
  await page.goto('/timer');
  await page.getByLabel(/custom \(min\)/i).fill('2.5');
  await expect(page.getByRole('button', { name: 'Apply' })).toBeDisabled();
  await page.getByRole('button', { name: 'Log Manual Session' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Duration (minutes)').fill('17');
  await dialog.getByLabel('Notes (optional)').fill('Revision of sorting');
  await dialog.getByRole('button', { name: 'Save Session' }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(page.getByText('Revision of sorting', { exact: true })).toBeVisible();
});

test('persists a Markdown note and finds it through tag search', async ({ page }) => {
  await page.goto('/notes');
  await page.getByRole('button', { name: 'New Note' }).click();
  await page.getByLabel('Note title').fill('Revision notebook');
  await page.getByLabel('Note tags').fill('priorityqueue, PriorityQueue');
  await page.getByLabel('Markdown content').fill('**Heap order**');
  await expect(page.locator('.markdown-body strong')).toHaveText('Heap order');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Note created.')).toBeVisible();
  await page.reload();
  await page.getByLabel('Search notes').fill('priorityqueue');
  await page.getByText('Revision notebook', { exact: true }).click();
  await expect(page.getByLabel('Note tags')).toHaveValue('priorityqueue');
  await expect(page.getByLabel('Markdown content')).toHaveValue('**Heap order**');
});

test('blocks reversed periods and downloads the selected CSV', async ({ page }) => {
  await page.goto('/analytics');
  const download = page.getByRole('button', { name: 'Export CSV' });
  await page.getByLabel('Start date').fill('2099-12-30');
  await expect(page.getByRole('alert')).toContainText('366 days');
  await expect(download).toBeDisabled();
  await page.getByRole('button', { name: '7d', exact: true }).click();
  const waiting = page.waitForEvent('download');
  await download.click();
  const file = await waiting;
  expect(file.suggestedFilename()).toMatch(/study-records-.*\.csv$/);
  const csv = fs.readFileSync(await file.path(), 'utf8').trim();
  expect(csv).toContain('Duration (Minutes)');
  expect(csv.split('\n').length).toBeGreaterThan(1);
});
