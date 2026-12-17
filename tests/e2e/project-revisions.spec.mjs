import { test, expect } from '@playwright/test';

const cases = [
  ['Filing research assistant', '/projects/filing-research-assistant', '20%', '705e62b9084e7d2ff330e522cbae394c87e2a37f'],
  ['MARA credit case', '/projects/mara-credit-case', '$2.1M', 'ff2f0d0deda9a2a61bf9443a566d936ec0bf372b'],
  ['Bitcoin workbench', '/models', 'Chrome', null],
];

for (const width of [320, 390, 1280]) {
  for (const javaScriptEnabled of [false, true]) {
    test.describe(`${width}px · scripts ${javaScriptEnabled ? 'on' : 'off'}`, () => {
      test.use({ viewport: { width, height: 880 }, javaScriptEnabled, reducedMotion: 'reduce' });
      test('read the change and try a different constraint from Receipts', async ({ page }) => {
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        for (const [project, path, fact, revision] of cases) {
          await page.goto('/#receipts');
          const nav = page.getByRole('navigation', { name: 'Decisions and revisions' });
          await expect(nav.getByRole('link')).toHaveCount(3);
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
          const link = nav.getByRole('link', { name: project, exact: true });
          expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
          await link.focus();
          await page.keyboard.press('Enter');
          await page.waitForURL('**' + path + '#revision');
          const section = page.locator('#revision');
          await expect(section).toHaveCount(1);
          await expect(section).toContainText(fact);
          const question = section.locator('summary');
          const answer = section.locator('details p');
          await expect(answer).not.toBeVisible();
          await question.focus();
          await page.keyboard.press('Space');
          await expect(answer).toBeVisible();
          expect((await question.boundingBox()).height).toBeGreaterThanOrEqual(44);
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
          if (revision) await expect(section.getByRole('link')).toHaveAttribute('href', new RegExp(revision + '$'));
          await page.keyboard.press('Enter');
          await expect(answer).toBeHidden();
        }
        expect(errors).toEqual([]);
      });
    });
  }
}
