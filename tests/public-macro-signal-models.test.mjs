import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { macroSignalDemos, macroSignalExhibits } from '../src/lib/macro-signal-model-demos.ts';

function evaluate(id, overrides = {}) {
  const demo = macroSignalDemos[id];
  const defaults = Object.fromEntries(demo.controls.map(control => [
    control.name, control.kind === 'number' ? String(control.initial) : control.options[0].value,
  ]));
  return demo.calculate({ ...defaults, ...overrides });
}

const result = (id, overrides) => Object.fromEntries(evaluate(id, overrides));
const plot = rows => rows.filter(([, , amount]) => amount !== undefined);

test('Treasury auction browser calculation replays the December 2 MX-008 artifact', () => {
  const id = 'macro-auction-absorption';
  const defaults = result(id);
  // Nov 10 auction was the latest 10-year result in out/auctions/2026-12-02.json.
  assert.equal(defaults['Bid to cover in this case'], '2.460×');
  assert.equal(defaults['Dealer share of competitive awards'], '9.77%');
  assert.equal(defaults['High minus median accepted yield'], '5.9 bp');
  assert.equal(defaults['Bid-to-cover signal'], '+0.699σ');
  assert.equal(defaults['Dealer share signal'], '-0.483σ');
  assert.equal(defaults['Yield dispersion signal'], '-0.015σ');
  assert.equal(defaults['Combined absorption stress'], '+0.067σ');
  const shifted = result(id, { coverShift: '-.1', dealerShift: '1', yieldShift: '2' });
  const exactStress = .06670803445167492 + (.1 / .10729132570449752 + 1 / 4.312301713437553 + 2 / 1.2610244009068678) / 3;
  assert.equal(shifted['Combined absorption stress'], '+' + exactStress.toFixed(3) + 'σ');
  assert.deepEqual(plot(evaluate(id, {coverShift: '.5'})).map(row => row[2]), [2.96, 2.535]);
});

test('the offshore average and separate repo peak retain their original vintage pairing', () => {
  const id = 'macro-dollar-funding';
  const fixtures = [
    ['March 27, 2020', '99.86', '-21.0 bp', '$206.051B'],
    ['September 20, 2019', '28.55', '300.0 bp', '$0.039B'],
    ['December 2, 2026', '60.53', '3.0 bp', '$0.145B'],
  ];
  for (const [index, [date, average, repo, swaps]] of fixtures.entries()) {
    const inputs = { episode: String(index) };
    const values = result(id, inputs);
    assert.equal(values['Archive cutoff'], date);
    assert.equal(values['Offshore proxy average rank'], average);
    assert.equal(values['Seven-day peak SOFR minus Fed target upper bound'], repo);
    assert.equal(values['Swap line balances'], swaps);
    const bars = plot(evaluate(id, inputs));
    assert.equal(bars.length, 3);
    assert.equal((bars.reduce((sum, [, , amount]) => sum + amount, 0) / 3).toFixed(2), average);
  }
});

test('the six sectors reproduce both matched Z.1 cohorts and expose a changed reconciliation gap', () => {
  const id = 'macro-sectoral-balances';
  const modern = result(id);
  assert.equal(modern['Sum of the six sectors'], '$95.247B');
  assert.equal(modern['Published all-sector total'], '$95.246B');
  assert.equal(modern['Published instrument discrepancy'], '-$95.246B');
  assert.equal(modern['Published total plus instrument discrepancy'], '$0.000B');
  assert.equal(modern['Sum minus published total'], '$0.001B');
  const earlier = result(id, {quarter: '1'});
  assert.equal(earlier['Sum of the six sectors'], '-$125.087B');
  assert.equal(earlier['Sum minus published total'], '-$0.001B');
  const shifted = result(id, {householdShift: '-250'});
  assert.equal(shifted['Households and nonprofits'], '-$30.908B');
  assert.equal(shifted['Sum minus published total'], '-$249.999B');
  assert.equal(shifted['Published all-sector total'], modern['Published all-sector total']);
});

test('exhibits match the exact catalog titles and chart only comparable nonnegative values', () => {
  const catalog = JSON.parse(readFileSync(new URL('../src/data/model-catalog.json', import.meta.url)));
  assert.deepEqual(macroSignalExhibits.map(exhibit => exhibit.id), Object.keys(macroSignalDemos));
  for (const exhibit of macroSignalExhibits) {
    assert.ok(catalog.Economics.includes(exhibit.catalogTitle));
    assert.ok(exhibit.source[1].startsWith('https://'));
    for (const bound of ['min', 'max']) {
      const overrides = Object.fromEntries(macroSignalDemos[exhibit.id].controls.map(control => [
        control.name, control.kind === 'number' ? String(control[bound]) :
          control.options[bound === 'min' ? 0 : control.options.length - 1].value,
      ]));
      const rows = plot(evaluate(exhibit.id, overrides));
      assert.ok(rows.length >= 2);
      for (const [, formatted, value] of rows) {
        assert.ok(Number.isFinite(value) && value >= 0);
        if (exhibit.id === 'macro-auction-absorption') assert.match(formatted, /×$/);
        if (exhibit.id === 'macro-dollar-funding') assert.match(formatted, /^\d+\.\d{2}$/);
        if (exhibit.id === 'macro-sectoral-balances') assert.match(formatted, /^\$[\d,.]+B$/);
      }
    }
  }
});
