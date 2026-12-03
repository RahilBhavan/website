import assert from 'node:assert/strict';
import test from 'node:test';
import { bitcoinDemos } from '../src/lib/bitcoin-model-demos.ts';

test('Mining defaults reproduce opening production and a stopped fleet avoids division by zero', () => {
  const run = bitcoinDemos['mining-economics'].calculate;
  const input = {spot:'60000',power:'0.04',curtailment:'0'};
  const results = Object.fromEntries(run(input));
  assert.equal(results['Net operating cash'], '$263');
  assert.equal(results['Break-even BTC price'], '$55,953');
  assert.equal(Object.fromEntries(run({...input,curtailment:'100'}))['Break-even BTC price'],
    'Unavailable when mining stops');
});

test('The commercial pool counts existing unencumbered and pledged BTC separately', () => {
  const run = bitcoinDemos['bitcoin-inventory'].calculate;
  assert.deepEqual(run({spot:'50000',turnover:'2',haircut:'20'}), [
    ['Unencumbered inventory','30 BTC',30], ['Pledged inventory','25 BTC',25],
    ['Additional inventory required','38 BTC'],
  ]);
  assert.equal(Object.fromEntries(run({spot:'50000',turnover:'2',haircut:'50'}))['Additional inventory required'], '53 BTC');
});
