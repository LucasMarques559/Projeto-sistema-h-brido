import { expect, test } from '@playwright/test';

test('abre a raiz do app', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#container')).toContainText('FocoApp');
});
