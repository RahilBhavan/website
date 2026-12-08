import { test, expect } from '@playwright/test';

const cases = [
  ['the-recall-line', 'recall', '19', 'What happens at the 14:12 dock dispatch?'],
  ['run-it-as-of-tuesday', 'replay', '+40.48 pp', 'Compare the two most different prediction attributions'],
  ['the-declined-file', 'declined-regret', '$3,222', 'Compare the cost of choosing by defaults'],
  ['the-last-week-of-cash', 'cash', '$15.7m', 'See where another week of delay hurts'],
];

test('the home receipts and project index list the four decision cases', async ({ page }) => {
  for (const index of ['/', '/projects']) {
    await page.goto(index);
    for (const [slug] of cases) {
      await expect(page.locator(`main a[href="/projects/${slug}"]`).first()).toBeVisible();
    }
  }
});

for (const [slug, evidence, result, appendix] of cases) {
  for (const width of [320, 1440]) {
    test(`${slug}: keyboard evidence and download at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/projects/${slug}`);
      await page.evaluate(() => document.fonts.ready);
      const exhibit = page.getByRole('region', { name: 'Decision exhibit' });
      await expect(exhibit.locator('figure figcaption')).toBeVisible();
      const toggle = exhibit.getByText(appendix, { exact: true });
      await toggle.focus();
      await page.keyboard.press('Enter');
      await expect(exhibit.locator('details')).toHaveAttribute('open', '');
      await expect(exhibit.locator('details table')).toContainText(result);
      const download = exhibit.getByRole('link', { name: 'Download exhibit data' });
      await expect(download).toHaveAttribute('href', `/evidence/four/${evidence}.json`);
      const response = await page.request.get(`/evidence/four/${evidence}.json`);
      expect(response.ok()).toBe(true);
      expect(await response.json()).toBeTruthy();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
  }
}
