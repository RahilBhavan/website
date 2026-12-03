import assert from 'node:assert/strict';
import test from 'node:test';
import { onchainDemos, onchainExhibits } from '../src/lib/onchain-model-demos.ts';

function result(id, overrides = {}) {
  const demo = onchainDemos[id];
  const initial = Object.fromEntries(demo.controls.map(control => [
    control.name, control.kind === 'select' ? control.options[0].value : String(control.initial),
  ]));
  return Object.fromEntries(demo.calculate({ ...initial, ...overrides }));
}

test('Chainlink gives the retained UTC-close gap and recomputes the screening outcome', () => {
  const id = 'ustb-chainlink-nav';
  assert.equal(result(id)['Chainlink at UTC close'], '$10.290755 per share');
  assert.equal(result(id)['Issuer’s same-date label'], '$10.296792 per share');
  assert.equal(result(id)['Signed gap (Chainlink minus issuer)'], '-5.863 bp');
  assert.equal(result(id)['Retrospective screen'], 'Exceeds threshold');
  assert.equal(result(id,{threshold:'6'})['Retrospective screen'], 'Within threshold');
  const weekend = result(id,{date:'2026-10-03'});
  assert.equal(weekend['Signed gap (Chainlink minus issuer)'], '-1.0505 bp');
  assert.equal(weekend['Retrospective screen'], 'Within threshold');
});

test('Chronicle exact counts preserve the common denominator and near writes remain separate', () => {
  const id = 'ustb-chronicle-nav';
  const exact = result(id);
  assert.equal(exact['Shared issuer labels'], '224');
  assert.equal(exact['Chainlink on the next change date'], '222');
  assert.equal(exact['Chronicle on the next change date'], '205');
  assert.equal(exact['Exact values unseen by Chronicle'], '11');
  const near = result(id,{tolerance:'near'});
  assert.deepEqual(Object.keys(near),Object.keys(exact));
  assert.equal(exact['Unseen Chronicle values with a write within 0.1 bp'], 'Near-write check off');
  assert.equal(near['Exact values unseen by Chronicle'], '11');
  assert.equal(near['Unseen Chronicle values with a write within 0.1 bp'], '3');
  assert.equal(near['Unseen Chronicle values without a near write'], '8');
  const activation = result(id,{cohort:'2025',tolerance:'near'});
  assert.equal(activation['Chronicle on the next change date'], '31');
  assert.equal(activation['Unseen Chronicle values without a near write'], '82');
  assert.equal(result(id,{cohort:'all'})['Chainlink on the next change date'], '337');
  assert.equal(result(id,{cohort:'all'})['Chronicle on the next change date'], '236');
});

test('Allow-list evidence treatments preserve the published bounds and change the threshold verdict', () => {
  const id = 'tokenized-allowlist';
  assert.equal(result(id)['Verified lower share (rounded down)'], '0.98%');
  assert.equal(result(id)['Conditional upper share (rounded up)'], '62.20%');
  assert.equal(result(id)['Threshold result'], 'Threshold remains unresolved');
  assert.equal(result(id,{scope:'noDust'})['Backing counted under this treatment'], '$15.04M');
  assert.equal(result(id,{scope:'custodyChain'})['Verified lower share (rounded down)'], '2.67%');
  assert.equal(result(id,{scope:'custodyAll'})['Verified lower share (rounded down)'], '6.78%');
  assert.equal(result(id,{scope:'custodyAll'})['Threshold result'], 'Lower bound meets threshold');
  assert.equal(result(id,{threshold:'62.25'})['Threshold result'], 'Upper bound falls below threshold');
});

test('All three catalog exhibits use finite, nonnegative plot values', () => {
  assert.equal(new Set(onchainExhibits.map(item => item.id)).size,3);
  for (const exhibit of onchainExhibits) {
    const demo = onchainDemos[exhibit.id];
    for (const edge of ['min','max']) {
      const settings = Object.fromEntries(demo.controls.map(control => [
        control.name, control.kind === 'number' ? String(control[edge]) : control.options.at(-1).value,
      ]));
      const plotted = demo.calculate(settings).flatMap(row => row[2] === undefined ? [] : [row[2]]);
      assert.ok(plotted.length >= 2 && plotted.every(value => Number.isFinite(value) && value >= 0));
    }
  }
});
