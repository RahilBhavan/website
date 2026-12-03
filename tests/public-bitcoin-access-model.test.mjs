import assert from 'node:assert/strict';
import test from 'node:test';
import { bitcoinAccessDemos } from '../src/lib/bitcoin-access-model-demo.ts';

test('funded spot and ETF routes match the source at the common settlement horizon', () => {
  const run = bitcoinAccessDemos['bitcoin-access-settlement'].calculate;
  const initial = Object.fromEntries(run({exposure:'1',exit:'64000',premium:'-0.05'}));
  assert.equal(initial['Spot route ending cash'], '$103,887.65');
  assert.equal(initial['ETF route ending cash'], '$103,874.86');
  const changed = Object.fromEntries(run({exposure:'1.5',exit:'42000',premium:'2'}));
  assert.equal(changed['Spot route ending cash'], '$72,835.28');
  assert.equal(changed['ETF route ending cash'], '$74,098.64');
});
