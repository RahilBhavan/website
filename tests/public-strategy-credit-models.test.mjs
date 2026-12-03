import assert from 'node:assert/strict';
import test from 'node:test';
import { strategyCreditDemos, strategyCreditExhibits } from '../src/lib/strategy-credit-model-demos.ts';

function evaluate(id, overrides = {}) {
  const demo = strategyCreditDemos[id];
  const values = Object.fromEntries(demo.controls.map(control => [
    control.name, control.kind === 'number' ? String(control.initial) : control.options[0].value,
  ]));
  return demo.calculate({ ...values, ...overrides });
}

const result = (id, overrides) => Object.fromEntries(evaluate(id, overrides));

test('STRC buyback annual carry reproduces the published reference and stress cases', () => {
  const id = 'strc-cash-carry';
  const reference = evaluate(id);
  assert.equal(reference[0][2], 27.794916);
  assert.equal(reference[1][2], 9.084);
  assert.equal(reference[2][1], '$18.71M');
  assert.equal(reference[3][1], '12.24%');
  assert.equal(reference[4][1], '$60.60M');
  const stress = evaluate(id, {dividend: '10', cashYield: '5.5'});
  assert.equal(stress[0][2], 23.16243);
  assert.equal(stress[1][2], 12.4905);
  assert.equal(stress[2][1], '$10.67M');
  assert.equal(stress[3][1], '10.20%');
  assert.equal(result(id, {dividend: '0'})['Annual net carry change'], '-$9.08M');
  assert.equal(result(id, {cashFloor: '850'})['Cash headroom above the assumed floor'], '-$39.40M');
});

test('the earnings bridge matches source thresholds and changes classification across bases', () => {
  const id = 'bitcoin-fair-value';
  const reference = evaluate(id);
  assert.equal(reference[1][2], 86459.04159545898);
  assert.equal(reference[2][1], '$2.93B');
  assert.equal(reference[4][1], '$2.07B');
  assert.equal(reference[5][1], '$0.33B');
  assert.equal(reference[6][1], 'Both earnings tests pass');
  const afterPreferred = evaluate(id, {basis: 'after'});
  assert.equal(afterPreferred[1][2], 88825.59967041016);
  assert.equal(afterPreferred[5][1], '-$1.10B');
  assert.equal(afterPreferred[6][1], 'At least one earnings test fails');
  const lowPrice = result(id, {price: '50000'});
  assert.equal(lowPrice['Bitcoin fair-value gain or loss'], '-$28.46B');
  assert.equal(lowPrice['Quarterly earnings on selected basis'], '-$26.51B');
});

test('Apple reverse DCF matches the case and rejects an out-of-range solution', () => {
  const id = 'corporate-reverse-dcf';
  const reference = evaluate(id);
  assert.ok(Math.abs(reference[0][2] - 1792.8416610741923) < .000001);
  assert.equal(reference[1][2], 3000);
  assert.equal(reference[2][1], '16.87%');
  assert.equal(reference[3][1], '$50.02B');
  const alternate = evaluate(id, {target: '2500', wacc: '9', terminalGrowth: '3'});
  assert.ok(Math.abs(alternate[0][2] - 1762.3141221416611) < .000001);
  assert.equal(alternate[2][1], '12.65%');
  const unreachable = result(id, {target: '7000', wacc: '15', terminalGrowth: '0'});
  assert.equal(unreachable['Implied annual revenue growth'], 'Outside the −50% to 50% model range');
});

test('all three exhibits place only nonnegative amounts in their respective shared chart unit', () => {
  assert.deepEqual(strategyCreditExhibits.map(exhibit => exhibit.id), Object.keys(strategyCreditDemos));
  for (const exhibit of strategyCreditExhibits) {
    const controls = strategyCreditDemos[exhibit.id].controls;
    for (const boundary of ['min', 'max']) {
      const overrides = Object.fromEntries(controls.filter(control => control.kind === 'number')
        .map(control => [control.name, String(control[boundary])]));
      const plotted = evaluate(exhibit.id, overrides).filter(([, , amount]) => amount !== undefined);
      assert.equal(plotted.length, 2);
      assert.ok(plotted.every(([, , amount]) => Number.isFinite(amount) && amount >= 0));
    }
  }
});
