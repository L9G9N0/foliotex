import { test, expect } from '@playwright/test';

for (const [name, width] of [['phone', 360], ['tablet', 768], ['desktop', 1280]] as const)
  test(`${name}: no sideways scroll on any screen, theme persists`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('./');
    await page.getByLabel('Import backup').setInputFiles('demo/demo-backup.json');
    await expect(page.getByRole('heading', { name: 'Library Booking API' })).toBeVisible();
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    const shot = (s: string) => process.env.SHOTS ? page.screenshot({ path: `screenshots/${name}-${s}.png` }) : null;
    for (const tab of ['Library', 'Resume builder', 'Tracker']) {
      await page.getByRole('navigation').getByRole('button', { name: tab }).click();
      expect(await fits()).toBe(true);
      await shot(tab.split(' ').pop()!.toLowerCase());
    }
    await page.getByRole('button', { name: 'Dark mode' }).click();
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(page.getByRole('heading', { name: 'Library Booking API' })).toBeVisible();
    await shot('dark');
  });
