import assert from 'node:assert/strict';
import test from 'node:test';
import { portfolioDemos, portfolioExhibits } from '../src/lib/portfolio-model-demos.ts';

function evaluate(id, overrides = {}) {
  const demo = portfolioDemos[id];
  const inputs = Object.fromEntries(demo.controls.map(control => [
    control.name, control.kind === 'number' ? String(control.initial) : control.options[0].value,
  ]));
  return demo.calculate({ ...inputs, ...overrides });
}

const result = (id, overrides) => Object.fromEntries(evaluate(id, overrides));

test('replay reconciles the Portfolio Risk Lab hand fixture', () => {
  const id = 'portfolio-replay';
  const rows = evaluate(id);
  assert.ok(Math.abs(rows[1][2] - 1075.206227191781) < .000001);
  const values = Object.fromEntries(rows);
  assert.equal(values['BTC mark P&L'], '$40.00');
  assert.equal(values['EUR mark and carry'], '$50.05');
  assert.equal(values['Treasury mark and carry'], '-$14.67');
  assert.equal(values['Cash financing cost'], '$0.03');
  assert.equal(values['Gross traded notional'], '$59.51');
  assert.equal(values['Closing cash balance'], '-$215.22');
  assert.equal(result(id, {fee: '0'})['Closing net asset value'], '$1,075.36');
  assert.equal(result(id, {rebalance: 'no'})['Closing net asset value'], '$1,075.36');
  assert.equal(result(id, {rebalance: 'no'})['Closing cash balance'], '-$200.03');
});

test('stress reproduces the original joint scenario and varies funding with duration', () => {
  const id = 'portfolio-stress';
  const rows = evaluate(id);
  assert.ok(Math.abs(rows[0][2] - 678256.388833558) < .000001);
  assert.ok(Math.abs(rows[1][2] - 552141.3311253971) < .000001);
  const values = Object.fromEntries(rows);
  assert.equal(values['Total stress P&L'], '-$126,115.06');
  assert.equal(values['Portfolio return'], '-18.59%');
  assert.equal(values['Cash financing cost'], '$43.55');
  const longer = result(id, {days: '14'});
  assert.equal(longer['BTC mark P&L'], values['BTC mark P&L']);
  assert.equal(longer['Cash financing cost'], '$87.11');
  assert.equal(result(id, {yieldMove: '0'})['Treasury mark and carry'], '$127.44');
});

test('empirical VaR and expected shortfall match the original model on the synthetic moves', () => {
  const id = 'portfolio-tail';
  const rows = evaluate(id);
  assert.ok(Math.abs(rows[0][2] - 40.04512) < .000001);
  assert.ok(Math.abs(rows[1][2] - 45.49243) < .000001);
  const fractional = evaluate(id, {confidence: '92.5'});
  assert.equal(fractional[0][1], '$40.05');
  assert.ok(Math.abs(fractional[1][2] - (45.49243 + .5 * 40.04512) / 1.5) < .000001);
  const lower = result(id, {confidence: '90'});
  assert.equal(lower['Value at risk'], '$25.75');
  assert.equal(lower['Expected shortfall'], '$42.77');
  const breached = evaluate(id, {btc: '-20'});
  assert.deepEqual(breached.slice(0, 2), rows.slice(0, 2));
  assert.equal(Object.fromEntries(breached)['Value at risk breached'], 'Yes');
  assert.equal(Object.fromEntries(rows)['Value at risk breached'], 'No');
});

test('each exhibit charts only nonnegative, comparable USD values across control bounds', () => {
  assert.deepEqual(portfolioExhibits.map(exhibit => exhibit.id), Object.keys(portfolioDemos));
  for (const exhibit of portfolioExhibits) {
    const controls = portfolioDemos[exhibit.id].controls;
    for (const end of ['min', 'max']) {
      const values = Object.fromEntries(controls.filter(control => control.kind === 'number')
        .map(control => [control.name, String(control[end])]));
      const plot = evaluate(exhibit.id, values).filter(([, , amount]) => amount !== undefined);
      assert.equal(plot.length, 2);
      for (const [, formatted, amount] of plot) {
        assert.match(formatted, /^\$/);
        assert.ok(Number.isFinite(amount) && amount >= 0);
      }
    }
  }
});
