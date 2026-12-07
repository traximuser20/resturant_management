import { expect, test } from '@playwright/test';

test.describe('unauthenticated routes', () => {
  test('login page renders the sign-in form', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByRole('heading', { name: 'Resto Manager' })).toBeVisible();
    await expect(page.getByPlaceholder('Restaurant ID')).toBeVisible();
    await expect(page.getByPlaceholder('Email')).toBeVisible();
    await expect(page.getByPlaceholder('Password')).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  });

  test('protected pages redirect to login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('login page links to account creation', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('link', { name: /create account/i }).click();

    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByRole('heading', { name: /create your account/i })).toBeVisible();
  });

  test('login page links to account recovery', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('link', { name: /forgot email/i }).click();

    await expect(page).toHaveURL(/\/forgot$/);
    await expect(page.getByRole('heading', { name: /account recovery/i })).toBeVisible();
  });
});
