import { expect, test } from '@playwright/test';

const simulator = '/models/tesla-spacex';
const paths = ['noDeal', 'atClose', 'delayed', 'weighted'];
const chartPrices = '#outcomes-chart [data-value]';

function readNumber(text) {
  return Number(text.trim().replace(/[,$%]/g, '').replace('−', '-'));
}

async function readAssumptions(page) {
  return page.locator('#merger-form input[name]').evaluateAll(inputs =>
    Object.fromEntries(inputs.map(input => [input.name, input.value])),
  );
}

test('scenario presets replace every economic assumption and reset restores the default', async ({ page }) => {
  await page.goto(simulator);
  const presets = page.locator('#tsla-presets button[data-preset]');
  const selected = page.locator('#tsla-presets button[aria-pressed="true"]');
  const description = page.locator('#tsla-preset-description');
  const reset = page.getByRole('button', { name: 'Reset assumptions' });
  const reference = page.locator('#tsla-reference');
  await expect(selected).toHaveCount(1);
  const defaultPreset = await selected.getAttribute('data-preset');
  const defaults = await readAssumptions(page);
  const baselinePrice = await page.locator('#headline-value').innerText();
  const presetCount = await presets.count();
  expect(presetCount).toBe(5);
  expect(Object.keys(defaults)).toHaveLength(15);

  const profiles = [];
  for (const button of await presets.all()) {
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(selected).toHaveCount(1);
    profiles.push(await readAssumptions(page));
  }
  expect(new Set(profiles.map(profile => JSON.stringify(profile))).size).toBe(presetCount);

  const alternateIndex = profiles.findIndex(profile =>
    Object.entries(profile).some(([name, value]) => value !== defaults[name]),
  );
  expect(alternateIndex).toBeGreaterThanOrEqual(0);
  const alternate = presets.nth(alternateIndex);
  const profile = profiles[alternateIndex];
  await reference.fill('310');
  await page.locator('summary').filter({ hasText: 'Standalone values and share counts' }).click();
  for (const [name, value] of Object.entries(profile)) {
    const field = page.locator(`#merger-form input[name="${name}"]`);
    const next = Number(value) === Number(await field.getAttribute('max')) ? Number(value) - 1 : Number(value) + 1;
    await field.fill(String(next));
  }
  await expect(selected).toHaveCount(0);
  await expect(description).toContainText(/custom/i);
  expect(await readAssumptions(page)).not.toEqual(profile);

  await alternate.click();
  await expect(alternate).toHaveAttribute('aria-pressed', 'true');
  expect(await readAssumptions(page)).toEqual(profile);
  await expect(reference).toHaveValue('310');

  await reset.click();
  await expect(selected).toHaveAttribute('data-preset', defaultPreset);
  expect(await readAssumptions(page)).toEqual(defaults);
  await expect(reference).toHaveValue('');
  await expect(page.locator('#headline-value')).toHaveText(baselinePrice);
});

test('TSLA impact compares all four Tesla paths to an editable reference', async ({ page }) => {
  await page.goto(simulator);
  const reference = page.locator('#tsla-reference');
  const rows = page.locator('#tsla-impact [data-impact-row]');
  const error = page.locator('#tsla-reference-error');
  await expect(reference).toBeEditable();
  await expect(reference).toHaveValue('');
  await expect(reference).toHaveAccessibleDescription(/Leave blank to use modeled standalone value/);
  await expect(reference).not.toHaveAccessibleDescription(/whole cents/);
  await expect(rows).toHaveCount(paths.length);
  await expect(rows.first().locator('[data-impact-change]')).toHaveText(/\$0\.00/);
  const offerPrices = await page.locator('#offer-chart [data-value]').allTextContents();
  const teslaPrices = await page.locator(chartPrices).allTextContents();

  const manualReference = 400;
  await reference.fill(String(manualReference));
  for (const [index, path] of paths.entries()) {
    const row = page.locator(`#tsla-impact [data-impact-row="${path}"]`);
    const price = readNumber(teslaPrices[index]);
    const change = row.locator('[data-impact-change]');
    const percent = row.locator('[data-impact-percent]');
    await expect(row.locator('[data-impact-price]')).toHaveText(teslaPrices[index]);
    if (path === 'atClose') {
      await expect(row.locator('[data-impact-timing]')).toHaveText('After 1 year');
      await expect(change).toHaveText('—');
      await expect(percent).toHaveText('—');
      continue;
    }
    expect(Math.abs(readNumber(await change.innerText()) - (price - manualReference))).toBeLessThanOrEqual(0.011);
    expect(Math.abs(readNumber(await percent.innerText()) - (price / manualReference - 1) * 100)).toBeLessThan(0.06);
  }
  await expect(page.locator('#offer-chart [data-value]')).toHaveText(offerPrices);
  await expect(page.locator(chartPrices)).toHaveText(teslaPrices);

  await page.getByRole('button', { name: 'SpaceX', exact: true }).click();
  await expect(page.locator('#outcome-unit')).toContainText('SpaceX holders');
  await expect(rows.locator('[data-impact-price]')).toHaveText(teslaPrices);

  const quote = page.locator('#tsla-historical-close');
  await quote.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#tsla-reference-status')).toContainText('historical close of $424.59');
  await expect(page.locator('#tsla-reference-gap')).toContainText('$379.48 (-$45.11 versus the reference)');
  await expect(rows.first().locator('[data-impact-change]')).toHaveText('-$45.11');
  await expect(rows.first().locator('[data-impact-percent]')).toHaveText('-10.62%');
  const closingDelay = page.locator('input[name="delayYears"]');
  await closingDelay.fill('31');
  await reference.fill('400');
  await expect(page.locator('#tsla-stale')).toBeVisible();
  await closingDelay.fill('0');
  await expect(page.locator('#tsla-stale')).toBeHidden();
  await expect(rows.nth(1).locator('[data-impact-change]')).toHaveText('+$24.95');
  await quote.click();
  await expect(reference).toHaveValue('424.59');
  await expect(page.locator('#tsla-reference-used')).toHaveText('$424.59');
  for (const invalid of ['0.005', '1000000001']) {
    await reference.fill(invalid);
    await expect(error).toBeVisible();
    await quote.click();
    await expect(error).toBeHidden();
  }
  await reference.fill('0.014');
  await expect(error).toBeVisible();
  await expect(reference).toHaveAttribute('aria-invalid', 'true');
  await expect(reference).toHaveAccessibleDescription(/whole cents/);
  await expect(rows.first()).toBeVisible();
  await expect(page.locator('#tsla-reference-used')).toHaveText('$424.59');
  await reference.fill('0');
  await expect(error).toBeVisible();
  await expect(page.locator('#merger-error')).toBeHidden();
  await reference.clear();
  await expect(error).toBeHidden();

  // With no deal move, an empty reference should keep up with a changed standalone value.
  await page.locator('summary').filter({ hasText: 'Standalone values and share counts' }).click();
  await page.locator('#merger-form input[name="teslaEquityBn"]').fill('2000');
  await expect(rows.first().locator('[data-impact-price]')).not.toHaveText(teslaPrices[0]);
  await expect(rows.first().locator('[data-impact-change]')).toHaveText(/\$0\.00/);
});

for (const width of [320, 390, 401, 430]) {
  test(`scenario presets and impact fit without numeric wrap at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(simulator);
    await expect(page.locator('#tsla-presets')).toBeVisible();
    await expect(page.locator('#tsla-impact')).toBeVisible();
    await expect(page.locator('#win-frontier')).toBeVisible();
    const spacing = await page.evaluate(() => {
      const label = document.querySelector('#tsla-reference-control label');
      const input = document.getElementById('tsla-reference');
      return input.getBoundingClientRect().top - label.getBoundingClientRect().bottom;
    });
    expect(spacing).toBeGreaterThanOrEqual(6);
    await page.locator('#tsla-historical-close').click();
    for (const preset of ['Baseline', 'Cost pressure', 'Delayed close', 'Lower premium', 'Synergy upside']) {
      await page.getByRole('button', { name: preset, exact: true }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const wrappedOrBleed = await page.locator('#tsla-impact-values td').evaluateAll(cells => cells.flatMap(cell => {
        const range = document.createRange();
        range.selectNodeContents(cell);
        const rects = range.getClientRects();
        const box = cell.getBoundingClientRect();
        const bleed = rects.length > 0 && (rects[0].left < box.left - 1 || rects[0].right > box.right + 1);
        return (rects.length > 1 || bleed) ? [cell.textContent] : [];
      }));
      expect(wrappedOrBleed).toEqual([]);
    }
    // Extreme $1B reference stays contained inside its own cell without column overlap or page overflow.
    await page.locator('#tsla-reference').fill('1000000000');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const extremeBleed = await page.locator('#tsla-impact-values td').evaluateAll(cells => cells.flatMap(cell => {
      const range = document.createRange();
      range.selectNodeContents(cell);
      const rects = range.getClientRects();
      const box = cell.getBoundingClientRect();
      return rects.length > 0 && (rects[0].left < box.left - 1 || rects[0].right > box.right + 1) ? [cell.textContent] : [];
    }));
    expect(extremeBleed).toEqual([]);
  });
}

test('mutual win frontier updates ticks, crossover, and unavailable state dynamically', async ({ page }) => {
  await page.goto(simulator);
  const summary = page.locator('#frontier-summary');
  await expect(summary).toContainText('Tesla gains at close');
  await page.getByRole('button', { name: 'Lower premium', exact: true }).click();
  await expect(summary).toContainText('Both shareholder groups are at or above break-even at close');
  await page.getByRole('button', { name: 'Cost pressure', exact: true }).click();
  await expect(summary).toContainText('Both shareholder groups lose economic value at close');
  await expect(page.locator('#frontier-tsla-tag')).toContainText('40.9%');

  // High custom premium rescales rendered X-axis ticks to match coordinates.
  await page.locator('input[name="premiumPct"]').fill('60');
  await expect(page.locator('[data-xtick-label]').last()).toHaveText('60%');

  // Zero-year operating horizon hides stale plot geometry and shows unavailable notice.
  await page.locator('input[name="synergyYears"]').fill('0');
  await expect(page.locator('#frontier-plot-geometry')).toBeHidden();
  await expect(page.locator('#frontier-unavailable')).toBeVisible();
});

test.describe('default scenario without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('renders the four TSLA impact paths and hides assumption controls', async ({ page }) => {
    await page.goto(simulator);
    await expect(page.locator('#tsla-presets')).toBeHidden();
    await expect(page.locator('#tsla-reference')).toBeHidden();
    await expect(page.locator('#tsla-impact')).toBeVisible();
    const teslaPrices = await page.locator(chartPrices).allTextContents();
    expect(teslaPrices).toHaveLength(paths.length);
    await expect(page.locator('#tsla-impact [data-impact-price]')).toHaveText(teslaPrices);
  });
});

test('preset changes reconcile to the historical benchmark without JavaScript errors', async ({page}) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', event => {
    if (event.type() === 'error') errors.push(event.text());
  });
  await page.goto(simulator);
  await page.locator('#tsla-historical-close').click();
  for (const [id, weighted] of [
    ['cost-pressure', '$356.01'],
    ['delayed-close', '$338.67'],
    ['lower-premium', '$372.33'],
    ['synergy-upside', '$423.76'],
  ]) {
    await page.locator(`[data-preset="${id}"]`).click();
    await expect(page.locator('[data-impact-row="weighted"] [data-impact-price]')).toHaveText(weighted);
    await expect(page.locator('#tsla-reference-used')).toHaveText('$424.59');
  }
  expect(errors).toEqual([]);
});
