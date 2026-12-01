import { test, expect } from '@playwright/test';

// The home catalogue: every project as a question, filters, search and the probe readout.
// CI runs headless Firefox without WebGL, so this also covers the flat fallback.
test('receipts filter, search and readout work', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const problems = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  await page.goto('/');

  const rows = page.locator('.rc');
  const total = await rows.count();
  expect(total).toBeGreaterThan(10);
  await expect(page.locator('[data-count]')).toHaveText(`${total} questions`);

  // Focusing a question's link moves the readout to it.
  const third = rows.nth(2);
  await third.locator('.rc-q a').focus();
  await expect(third).toHaveClass(/\bon\b/);
  await expect(page.locator('[data-readout] .ro-q')).toHaveText(await third.locator('.rc-q').innerText());

  await page.getByRole('button', { name: /^Hardware/ }).click();
  const shown = await page.locator('.rc:not([hidden])').count();
  expect(shown).toBeGreaterThan(0);
  expect(shown).toBeLessThan(total);
  for (const track of await page.locator('.rc:not([hidden])').evaluateAll((els) => els.map((e) => e.dataset.track))) {
    expect(track).toBe('hardware');
  }
  await expect(page.locator('[data-count]')).toHaveText(`${shown} of ${total} questions`);

  await page.getByRole('searchbox', { name: 'Search the questions' }).fill('zzzz no such project');
  await expect(page.locator('[data-empty]')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('[data-count]')).toHaveText(`${total} questions`);

  // Without WebGL the illustration stays as the stage; with it, a canvas replaces it.
  const is3d = await page.locator('.stage.is-3d').count();
  if (!is3d) await expect(page.locator('.stage-poster')).toBeVisible();

  expect(problems).toEqual([]);
});

test('rack current tool computes three-phase amps', async ({ page }) => {
  await page.goto('/#rack-current');
  await expect(page.locator('#amps')).toHaveText('120');
  await page.getByRole('button', { name: '208 V' }).click();
  await expect(page.locator('#amps')).toHaveText('278');
});
