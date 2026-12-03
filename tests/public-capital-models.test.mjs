import assert from 'node:assert/strict';
import test from 'node:test';
import { capitalDemos, capitalExhibits } from '../src/lib/capital-model-demos.ts';

function evaluate(id, overrides = {}) {
  const demo = capitalDemos[id];
  const defaults = Object.fromEntries(demo.controls.map(control => [
    control.name, control.kind === 'number' ? String(control.initial) : control.options[0].value,
  ]));
  return demo.calculate({ ...defaults, ...overrides });
}

const result = (id, overrides) => Object.fromEntries(evaluate(id, overrides));

test('funding window separates the dividend gate from executable capacity', () => {
  const id = 'preferred-funding-window';
  const base = result(id);
  assert.equal(base['Modeled net proceeds'], '$0.00M');
  assert.equal(base['Volume-limited net capacity before cost gate'], '$53.51M');
  assert.equal(base['Annual dividend cost per net dollar'], '13.77%');
  assert.equal(result(id, {ceiling: '14'})['Modeled net proceeds'], '$53.51M');
  const orderly = result(id, {spread: '-25', volume: '100'});
  assert.equal(orderly['Modeled net proceeds'], '$100.00M');
  assert.equal(orderly['Annual dividend cost per net dollar'], '11.51%');
  const strf = evaluate(id, {ticker: 'STRF'});
  assert.ok(Math.abs(strf[0][2] - 2.03975) < .0000001);
  assert.equal(strf[1][1], '$97.96M');
  assert.equal(result(id, {ticker: 'STRF', volume: '0'})['Modeled net proceeds'], '$0.00M');
});

test('the 24-month stated-tier model agrees with both frozen spread fits', () => {
  const id = 'strc-rate-stress';
  const logarithmic = result(id);
  assert.equal(logarithmic['Share price immediately after shock'], '$79.18');
  assert.equal(logarithmic['Rate required for $100'], '15.155%');
  assert.equal(logarithmic['Months to the $99 band'], '8');
  assert.equal(logarithmic['Modeled rate at month 24'], '15.25%');
  const distance = result(id, {form: 'distance'});
  assert.equal(distance['Rate required for $100'], '16.983%');
  assert.equal(distance['Share price immediately after shock'], '$70.66');
  assert.equal(distance['Months to the $99 band'], '11');
  assert.equal(result(id, {btc: '-60', form: 'distance'})['Months to the $99 band'], 'More than 24');
  assert.equal(result(id, {btc: '-90', form: 'distance'})['Rate required for $100'], 'No finite rate');
});

test('waterfall matches the archived grid and recovers residual cash only after stated claims', () => {
  const id = 'liquidation-waterfall';
  const stress = result(id);
  assert.equal(stress['Assets available for the modeled claims'], '$14,229,187,130');
  assert.equal(stress.STRF, '100.00%');
  assert.equal(stress.STRC, '84.21%');
  assert.equal(stress.STRE, '0.00%');
  assert.equal(stress['Common equity residual'], '$0');
  assert.equal(result(id, {haircut: '15'}).STRC, '70.31%');
  assert.equal(result(id, {drawdown: '100'}).STRF, '0.00%');
  const solvent = result(id, {drawdown: '0', haircut: '0'});
  assert.equal(solvent.STRD, '100.00%');
  assert.equal(solvent['Common equity residual'], '$36,545,074,100');
});

test('chart values remain nonnegative and each demo keeps one chart unit', () => {
  assert.deepEqual(capitalExhibits.map(item => item.id), Object.keys(capitalDemos));
  for (const {id} of capitalExhibits) {
    const controls = capitalDemos[id].controls.filter(control => control.kind === 'number');
    for (const boundary of ['min', 'max']) {
      const overrides = Object.fromEntries(controls.map(control => [control.name, String(control[boundary])]));
      const plotted = evaluate(id, overrides).filter(([, , amount]) => amount !== undefined);
      assert.equal(plotted.length, id === 'liquidation-waterfall' ? 7 : 2);
      assert.ok(plotted.every(([, , amount]) => Number.isFinite(amount) && amount >= 0));
    }
  }
});
