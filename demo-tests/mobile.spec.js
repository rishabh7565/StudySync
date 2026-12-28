import { expect, test } from '@playwright/test';

test('a guest can save a backlog item, plan a week and reset the demo', async ({ page }) => {
  const button = (name) => page.getByRole('button', { name, exact: true });
  async function navigate(name) {
    await button('Open navigation menu').click();
    await page.getByRole('link', { name, exact: true }).click();
  }

  await page.goto('/');
  await expect(page.getByText('Interactive demo')).toBeVisible();
  await navigate('Backlogs');
  const tasks = page.locator('button[aria-label^="Toggle completion for "]');
  await expect(tasks.first()).toBeVisible();
  const original = await tasks.count();
  const title = 'Review binary search examples';
  const item = button('Toggle completion for ' + title);
  await button('Add Backlog Item').first().click();
  await page.locator('#task-title').fill(title);
  await button('Add Item').click();
  await expect(item).toBeVisible();
  await page.reload();
  await expect(item).toBeVisible();

  await navigate('Smart Scheduler');
  await button(/^(Generate Schedule|Regenerate Plan)$/).click();
  await expect(page.getByText(/^Generated [1-9]\d* session/)).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept());
  await Promise.all([page.waitForEvent('load'), button('Reset demo').click()]);
  await expect(page).toHaveURL(/#\/dashboard$/);
  await navigate('Backlogs');
  await expect(tasks).toHaveCount(original);
  await expect(item).toHaveCount(0);
});
