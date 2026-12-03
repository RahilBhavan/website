import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { economicDemos, economicExhibits } from '../src/lib/economic-model-demos.ts';

function evaluate(id, overrides = {}) {
  const demo = economicDemos[id];
  const defaults = Object.fromEntries(demo.controls.map(control => [
    control.name, control.kind === 'number' ? String(control.initial) : control.options[0].value,
  ]));
  return demo.calculate({ ...defaults, ...overrides });
}

const result = (id, overrides) => Object.fromEntries(evaluate(id, overrides));
const marks = rows => rows.filter(([, , plotted]) => plotted !== undefined).map(([, , plotted]) => plotted);
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);

test('GDP attribution reconciles exact ALFRED cohorts and only changes the selected surprise', () => {
  const id = 'gdp-release-attribution';
  const [prior, fixed, refit] = marks(evaluate(id));
  // MX-006 replay against exact November 2 and December 2, 2026 cohorts.
  close(prior, 2.193128031627163);
  close(fixed, 1.6791538144091214);
  close(refit, 1.6642837040711131);
  const base = result(id);
  assert.equal(base['Industrial production contribution'], '-0.498 pp');
  const [shiftedPrior, shiftedFit, shiftedAfter] = marks(evaluate(id, { industryShift: '.2' }));
  close(shiftedPrior, prior);
  close(shiftedFit - fixed, .2 * 1.5073561169099239);
  close(shiftedAfter - shiftedFit, refit - fixed);
  assert.equal(result(id, { industryShift: '.2' })['Real consumption contribution'], base['Real consumption contribution']);
});

test('core PCE applies the frozen October Kalman update for a hypothetical next print', () => {
  const id = 'core-pce-trend';
  const [starting, trend] = marks(evaluate(id));
  close(starting, 3.185082828800144); // MX-009 December 2, 2026 archive.
  const print = 1200 * Math.log(1.003);
  const prior = .5630546066324773 ** 2 + .1045300991045314;
  const noise = 1.2785557586797869;
  // Precision-weighted posterior is the independent form of the update.
  close(trend, (starting / prior + print / noise) / (1 / prior + 1 / noise));
  assert.equal(result(id)['Starting trailing 12-month inflation'], '3.21%');
  const [, low] = marks(evaluate(id, { monthlyPrint: '-.5' }));
  const [, high] = marks(evaluate(id, { monthlyPrint: '1.5' }));
  assert.ok(low < starting && starting < high);
});

test('reserve classes agree with the archived report and the original strict thresholds', () => {
  const id = 'reserve-scarcity';
  assert.equal(result(id)['Classification'], 'Ample');
  assert.equal(result(id)['Reserve share in this case'], '11.296%');
  assert.equal(result(id)['95% confidence band'], '-0.697 to -0.170 bp per pp');
  assert.equal(result(id, { reserveShare: '10.999' })['Classification'], 'Scarce-leaning ample');
  assert.equal(result(id, { reserveShare: '11' })['Classification'], 'Ample');
  const zeroUpper = { elasticityShift: '.17036389567336785' };
  assert.equal(result(id, { ...zeroUpper, reserveShare: '12.999' })['Classification'], 'Near satiation');
  assert.equal(result(id, { ...zeroUpper, reserveShare: '13' })['Classification'], 'Abundant');
  assert.equal(result(id, { band: 'missing' })['Classification'], 'Unavailable without a confidence band');
});

test('Economics catalog titles and zero-based chart units stay valid for all control bounds', () => {
  const catalog = JSON.parse(readFileSync(new URL('../src/data/model-catalog.json', import.meta.url)));
  assert.deepEqual(economicExhibits.map(exhibit => exhibit.id), Object.keys(economicDemos));
  for (const exhibit of economicExhibits) {
    assert.ok(catalog.Economics.includes(exhibit.catalogTitle));
    assert.ok(exhibit.source[1].startsWith('https://'));
    for (const end of ['min', 'max']) {
      const inputs = Object.fromEntries(economicDemos[exhibit.id].controls.map(control => [
        control.name, control.kind === 'number' ? String(control[end]) :
          control.options[end === 'min' ? 0 : control.options.length - 1].value,
      ]));
      const rows = evaluate(exhibit.id, inputs).filter(([, , value]) => value !== undefined);
      assert.ok(rows.length >= 2);
      for (const [, rendered, value] of rows) {
        assert.match(rendered, /^\d+(\.\d+)?%$/);
        assert.ok(Number.isFinite(value) && value > 0);
      }
    }
  }
});
