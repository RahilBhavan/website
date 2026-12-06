import { expect, test } from '@playwright/test';

for (const width of [1440, 390, 320]) {
  test(`tokenization dashboards respond at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const issues = [];
    page.on('pageerror', error => issues.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) issues.push(response.url());
    });
    await page.goto('/models');
    await page.getByRole('link', { name: 'Tokenization models', exact: true }).click();
    await expect(page).toHaveURL(/\/models\/rwa$/);

    const maple = page.locator('#maple');
    await expect(maple.locator('[data-main]')).toHaveText('$0 queued by day seven');
    await maple.getByLabel('Load a scenario').selectOption('Treasuries delayed beyond day seven');
    await expect(maple.locator('[data-main]')).toContainText('$46.15M');
    const reset = maple.getByRole('button', { name: 'Reset' });
    await reset.focus();
    await expect(reset).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(maple.locator('[data-main]')).toHaveText('$0 queued by day seven');

    const usyc = page.locator('#usyc');
    await usyc.getByLabel('Cash call by deadline (USD)').fill('12000000');
    await expect(usyc.locator('[data-main]')).toContainText('$2,000,000.00 cash shortfall');
    await usyc.getByLabel('Load a scenario').selectOption('3.5% alternative USDC yield');
    await expect(usyc.locator('[data-detail]')).toContainText('below the all-USDC alternative');

    const securitize = page.locator('#securitize');
    await securitize.getByLabel('Opening annual fee rate (bps)').fill('10');
    await expect(securitize.locator('[data-main]')).toContainText('outside the model');
    await securitize.getByLabel('Load a scenario').selectOption('Broader adoption');
    await expect(securitize.locator('[data-main]')).toContainText('$21,220,563.96');
    await page.getByRole('link', { name: 'USYC treasury allocation', exact: true }).click();
    await expect(page).toHaveURL(/#usyc$/);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect(issues).toEqual([]);
  });
}

test('tokenization dashboard default results and sources work without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto('/models/rwa');
    await expect(page.locator('#securitize [data-main]')).toContainText('$18,610,270');
    await expect(page.locator('#usyc form')).toBeHidden();
    await page.locator('#usyc summary').click();
    await expect(page.getByRole('link', { name: 'Circle USYC terms' })).toBeVisible();
  } finally {
    await context.close();
  }
});
