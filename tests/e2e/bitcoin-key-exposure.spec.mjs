import { test, expect } from '@playwright/test';

test('a shared Bitcoin exposure view restores the year, window and display', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('Clipboard unavailable')) },
    });
  });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/bitcoin-key-exposure.html?year=2025&range=5');
  await expect(page.locator('#selected-year')).toHaveText('2025');
  await expect(page.locator('#selected-year-share')).toHaveText('18%');
  await expect(page.locator('#selected-share')).toHaveText('33.2%');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await page.getByRole('button', { name: '2025:', exact: false }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#selected-year')).toHaveText('2024');
  await page.getByRole('button', { name: 'Table', exact: true }).click();
  await page.getByRole('button', { name: 'Copy view link' }).click();
  const input = page.getByRole('textbox', { name: 'Copy this view URL' });
  await expect(input).toBeFocused();
  const shared = new URL(await input.inputValue());
  expect(Object.fromEntries(shared.searchParams)).toEqual({
    asOf: '2026-12-09', range: '5', year: '2024', view: 'table',
  });

  await page.goto(shared.pathname + shared.search);
  await expect(page.getByRole('button', { name: 'Table', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#annual-rows tr')).toHaveCount(5);
  await page.getByRole('button', { name: 'Chart', exact: true }).click();
  await expect(page.locator('#selected-year')).toHaveText('2024');

  shared.searchParams.set('asOf', '2026-12-01');
  await page.goto(shared.pathname + shared.search);
  await expect(page.locator('#snapshot-notice')).toContainText('2026-12-01 snapshot');
});

test('a pinned snapshot reopens the archived figures after the latest release changes', async ({ page }) => {
  await page.route('**/bitcoin-key-exposure/data.js', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace('"asOf": "2026-12-09"', '"asOf": "2026-12-10"');
    await route.fulfill({ response, body });
  });
  await page.goto('/bitcoin-key-exposure.html?year=2025&asOf=2026-12-09');
  await expect(page.locator('#snapshot-date')).toHaveAttribute('datetime', '2026-12-09');
  await expect(page.locator('#snapshot-notice')).toBeHidden();
  await expect(page.getByRole('combobox', { name: 'Selected year', exact: true })).toHaveValue('2025');
  await page.getByRole('combobox', { name: 'Selected year', exact: true }).selectOption('2009');
  await expect(page.locator('#selected-btc')).toHaveText('1,065,214 BTC');
  await page.getByRole('button', { name: 'Table', exact: true }).click();
  await expect(page.locator('#annual-rows tr[data-selected]')).toContainText('15.6%');
});
