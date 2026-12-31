import { test, expect } from '@playwright/test';

test('guest project persists, builds a resume and deletes', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Add project' }).click();
  await page.getByLabel('Title', { exact: true }).fill('Demo Project');
  await page.getByLabel(/Achievement bullets/).fill('Served **100** users');
  await page.getByRole('button', { name: 'Save project' }).click();
  await expect(page.getByRole('heading', { name: 'Demo Project' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Demo Project' })).toBeVisible();

  
  await page.getByRole('button', { name: 'Resume builder' }).click();
  await page.getByRole('checkbox', { name: /Demo Project/ }).check();
  await expect(page.locator('pre').last()).toContainText('\\textbf{100}');
  await page.getByRole('button', { name: 'Library' }).click();
  page.on('dialog', d => d.accept());
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('No projects yet')).toBeVisible();
});

test('demo import and phone layout', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto('./');
  await page.getByLabel('Import backup').setInputFiles('demo/demo-backup.json');
  await expect(page.getByRole('heading', { name: 'Library Booking API' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
