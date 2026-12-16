import { test, expect } from '@playwright/test';
import { readingContrast } from './contrast.mjs';

const book = '/textbooks/recruiting-ib';
const root = '/textbooks/library-editions/recruiting-ib/v2/';
test.use({ reducedMotion: 'reduce' });

test('the IB library entry leads to the diagnostic and a separate solution', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/textbooks');
  await page.getByLabel('Search books').fill('IB recruiting');
  await page.getByLabel('Subject', { exact: true }).selectOption('Recruiting');
  const card = page.locator('a[href="' + book + '"]');
  await expect(card).toContainText('20 chapters');
  await card.press('Enter');
  await expect(page).toHaveURL(book);
  await expect(page.locator('#chapters .list a')).toHaveCount(20);
  expect((await page.evaluate(readingContrast)).failures).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: /Start the diagnostic/ }).click();
  await expect(page.locator('.questions')).toBeHidden();
  await page.locator('.attempt > summary').press('Enter');
  await expect(page.locator('.questions h2[id^="d"]')).toHaveCount(10);
  await expect(page.locator('.watch')).toBeVisible();
  await page.locator('.end .go').click();
  await expect(page).toHaveURL(root + 'read/review-diagnostic.html');
  await page.getByRole('link', { name: 'Show feedback' }).click();
  await expect(page).toHaveURL(root + 'read/keys-diagnostic.html');
});

test('DCF inputs recalculate and the source filter keeps the chapter context', async ({ page }) => {
  await page.goto(root + 'read/book-09.html');
  const lab = page.locator('[data-lab="9"]');
  await expect(lab.locator('.numbers')).toContainText('632.31');
  await lab.getByRole('spinbutton', { name: 'WACC (%)' }).fill('10');
  await expect(lab.locator('.numbers')).toContainText('541.39');
  await lab.getByRole('button', { name: 'Reset example' }).click();
  await expect(lab.locator('.numbers')).toContainText('632.31');
  await page.getByRole('link', { name: /Readings for this chapter/ }).click();
  await expect(page.locator('#topic')).toHaveValue('09');
  await expect(page.locator('.collection li:visible')).toHaveCount(15);
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(page.locator('.collection li:visible')).toHaveCount(96);
  await page.locator('#needle').fill('F09');
  await expect(page.locator('#F09 .jump')).toHaveAttribute('href', /^https:\/\/www\.sec\.gov\/Archives\/.*a2229104zdefm14a\.htm/);
  await expect(page.locator('#F09 .jump')).toHaveAttribute('target', '_blank');
});
