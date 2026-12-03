import { expect, test } from '@playwright/test';

test('the featured model compares the starting case with an edited scenario', async ({ page }) => {
  await page.goto('/models');
  const featured = page.locator('#macro');
  const shock = featured.getByRole('spinbutton', { name: /rate increase/i });
  await expect(shock).toBeVisible();
  await expect(featured.getByText('115.03%', { exact: true })).toBeVisible();
  await featured.getByRole('button', { name: 'Rates rise 2 percentage points' }).click();
  await expect(shock).toHaveValue('200');
  await expect(featured.getByText('109.95%', { exact: true })).toBeVisible();
  await expect(featured.getByText('Started at 115.03%', { exact: true })).toBeVisible();
  await featured.getByRole('button', { name: 'Reset' }).click();
  await expect(shock).toHaveValue('100');
  await expect(featured.getByText('Started at 115.03%', { exact: true })).toBeHidden();
  await featured.getByText('Growth and forecast year', { exact: true }).click();
  await featured.getByRole('spinbutton', { name: 'End fiscal year' }).fill('2028');
  await expect(featured.locator('figcaption')).toContainText('FY2028');
});

test('a phone visitor can filter the exhibit list and immediately edit the mortgage rate', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/models');
  const start = Date.now();
  await page.getByRole('link', { name: 'Find an interactive model' }).click();
  const index = page.locator('#examples');
  await index.getByLabel('Topic').selectOption('Housing');
  await expect(index.getByRole('status')).toHaveText('1 matching model');
  await index.getByRole('link', { name: /can i afford this mortgage/i }).click();
  const mortgage = page.locator('#housing');
  const rate = mortgage.getByRole('spinbutton', { name: 'Annual mortgage rate (%)' });
  await expect(rate).toBeVisible();
  await rate.fill('8');
  await expect(mortgage.getByText('Started at $2,911', { exact: true })).toBeVisible();
  expect(Date.now() - start).toBeLessThan(15000);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await index.getByLabel('Topic').selectOption('');
  await index.getByLabel('Search interactive models').fill('federal debt');
  await expect(index.getByRole('link', { name: /federal debt held by the public/i })).toBeVisible();
  await index.getByLabel('Search interactive models').fill('nothing here');
  await expect(index.getByRole('status')).toHaveText(/No matching models/);
  await index.getByRole('button', { name: 'Clear filters' }).click();
  await expect(index.getByLabel('Search interactive models')).toBeFocused();
  await expect(index.locator('li:visible')).toHaveCount(6);
  const exhibitCount = await index.locator('[data-exhibit-entry]').count();
  await index.getByRole('button', { name: `Show all ${exhibitCount} interactive models` }).click();
  await expect(index.locator('li:visible')).toHaveCount(exhibitCount);
});

test('a scenario link reopens exact inputs and invalid inputs keep the last valid result', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('Clipboard denied')) },
    });
  });
  await page.goto('/models#housing');
  const mortgage = page.locator('#housing');
  const rate = mortgage.getByRole('spinbutton', { name: 'Annual mortgage rate (%)' });
  await rate.fill('8.25');
  const values = await mortgage.locator('[data-value]').allTextContents();
  await rate.fill('99');
  await expect(mortgage.getByText(/previous valid inputs/)).toBeVisible();
  await expect(mortgage.getByRole('button', { name: 'Copy scenario link' })).toBeDisabled();
  expect(await mortgage.locator('[data-value]').allTextContents()).toEqual(values);
  await rate.fill('8.25');
  await mortgage.getByRole('button', { name: 'Copy scenario link' }).click();
  const url = await mortgage.getByRole('textbox', { name: 'Scenario link' }).inputValue();
  await page.goto(url);
  await expect(page.locator('#housing').getByRole('spinbutton', { name: 'Annual mortgage rate (%)' })).toHaveValue('8.25');
  expect(await page.locator('#housing [data-value]').allTextContents()).toEqual(values);
  await page.goto('/models?scenario=1&rate=99#housing');
  await expect(page.locator('#housing').getByRole('spinbutton', { name: 'Annual mortgage rate (%)' })).toHaveValue('6.12');
  await expect(page.locator('#housing').getByText(/scenario link contains invalid values/)).toBeVisible();
  await page.goto('/models?scenario=1&cutoff=invalid#bitcoin');
  await expect(page.locator('#bitcoin').getByRole('combobox')).toHaveValue('0');
});

test('the homepage Workbench leads directly to an open model', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Try an economic model' }).click();
  await expect(page).toHaveURL(/\/models#macro$/);
  await expect(page.locator('#macro').getByRole('spinbutton', { name: /rate increase/i })).toBeVisible();
});

test('keyboard navigation lands on the index and continues through a model at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/models');
  const jump = page.getByRole('link', { name: 'Find an interactive model' });
  await jump.focus();
  await page.keyboard.press('Enter');
  const index = page.locator('#examples');
  await expect(index).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(index.getByRole('link', { name: /browse all/i })).toBeFocused();
  await page.keyboard.press('Tab');
  const search = index.getByLabel('Search interactive models');
  await expect(search).toBeFocused();
  await page.keyboard.type('mortgage');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(index.getByRole('link', { name: /can i afford this mortgage/i })).toBeFocused();
  await page.keyboard.press('Enter');
  const mortgage = page.locator('#housing');
  await expect(mortgage).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(mortgage.locator('summary').first()).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  const rate = mortgage.getByRole('spinbutton', { name: 'Annual mortgage rate (%)' });
  await expect(rate).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(rate).toHaveValue('6.13');
  await expect(mortgage.getByText('Started at $2,911', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('the baseline and linked model navigation remain readable without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto('/models');
    await expect(page.locator('#macro').getByText('115.03%', { exact: true })).toBeVisible();
    const index = page.locator('#examples');
    await expect(index.getByLabel('Search interactive models')).toBeHidden();
    await index.getByRole('link', { name: /can i afford this mortgage/i }).click();
    const mortgage = page.locator('#housing');
    await mortgage.getByText('Starting results', { exact: true }).click();
    await expect(mortgage.getByRole('spinbutton')).toHaveCount(0);
    await expect(mortgage.getByText('$2,911', { exact: true })).toBeVisible();
  } finally {
    await context.close();
  }
});

test('returning to a shared model preserves edits and reset removes the shared inputs', async ({ page }) => {
  await page.goto('/models?scenario=1&growth=3.5&shock=250&year=2028#macro');
  const model = page.locator('#macro');
  const rate = model.getByRole('spinbutton', { name: /rate increase/i });
  await expect(rate).toHaveValue('250');
  await rate.fill('50');
  await page.getByRole('link', { name: 'Find an interactive model' }).click();
  await page.locator('#examples').getByRole('link', { name: /federal debt held by the public/i }).click();
  await expect(rate).toHaveValue('50');
  await model.getByRole('button', { name: 'Reset' }).click();
  await expect(page).toHaveURL(/\/models#macro$/);
  await page.reload();
  await expect(rate).toHaveValue('100');
});

test('a Firefox reload keeps the rate input and results in agreement', async ({ page }) => {
  await page.goto('/models#macro');
  const model = page.locator('#macro');
  const rate = model.getByRole('spinbutton', { name: /rate increase/i });
  const scenario = model.locator('[data-value]').nth(1);
  await expect(scenario).toHaveText('115.03%');
  await rate.fill('300');
  await expect(scenario).toHaveText('125.77%');
  await page.reload();
  const restoredRate = await rate.inputValue();
  expect(['100', '300']).toContain(restoredRate);
  await expect(scenario).toHaveText(restoredRate === '300' ? '125.77%' : '115.03%');
});
