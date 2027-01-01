import { expect, test } from '@playwright/test';

const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
const password = 'e2e-password-123';

test('anonymous users are redirected to login', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login/);
});

test('user can register and use core features end to end', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Display name').fill('E2E User');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole('heading', { name: /Good to see you, E2E/ })).toBeVisible();

  await page.goto('/notes/new');
  await page.getByPlaceholder('Untitled note').fill('E2E Smoke Note');
  await page.locator('.rich-content[contenteditable="true"]').fill('A note created by the E2E suite.');
  await page.getByRole('button', { name: 'Create note' }).click();
  await expect(page).toHaveURL(/\/notes$/);
  await expect(page.getByText('E2E Smoke Note')).toBeVisible();

  await page.goto('/journal/new');
  await page.locator('.rich-content[contenteditable="true"]').fill('Today was a productive day.');
  await page.getByRole('radio', { name: 'Good' }).click();
  await page.getByRole('button', { name: 'Save entry' }).click();
  await expect(page).toHaveURL(/\/journal$/);
  await expect(page.locator('.journal-entry-card').first()).toBeVisible();

  await page.goto('/collections');
  await page.getByPlaceholder('Collection name').fill('E2E Collection');
  await page.getByRole('button', { name: 'New collection' }).click();
  await expect(page.getByRole('heading', { name: 'E2E Collection' })).toBeVisible();

  await page.goto('/bookmarks/new');
  await page.getByPlaceholder('https://example.com/article').fill('example.com/e2e-resource');
  await page.getByLabel('Collection').selectOption({ label: 'E2E Collection' });
  await page.getByPlaceholder('A useful article').fill('E2E Resource');
  await page.getByRole('button', { name: 'Save bookmark' }).click();
  await expect(page).toHaveURL(/\/bookmarks$/);
  await expect(page.getByText('E2E Resource')).toBeVisible();

  await page.goto('/collections');
  await page.getByRole('link', { name: 'View bookmarks' }).click();
  await expect(page).toHaveURL(/\/bookmarks\?collection=\d+/);
  await expect(page.getByText('E2E Resource')).toBeVisible();

  await page.goto('/search');
  await page.getByPlaceholder('Search your Memoir…').fill('E2E Smoke');
  await page.getByPlaceholder('Search your Memoir…').press('Enter');
  await expect(page).toHaveURL(/q=E2E/);
  await expect(page.getByText('E2E Smoke Note')).toBeVisible();

  await page.goto('/settings');
  await page.getByRole('button', { name: 'Dark' }).click();
  await page.getByRole('button', { name: 'Save preferences' }).click();
  await expect(page.getByText('Preferences saved.')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login/);

  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/(dashboard|settings)/);

  await page.goto('/notes');
  await expect(page.getByText('E2E Smoke Note')).toBeVisible();
});
