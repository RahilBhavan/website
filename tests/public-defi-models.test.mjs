import assert from 'node:assert/strict';
import test from 'node:test';
import { defiDemos, defiExhibits } from '../src/lib/defi-model-demos.ts';

const tokenFlows = defiDemos['token-flows'];
const liquidity = defiDemos['concentrated-lp'];
const vault = defiDemos['lending-vault'];

function result(demo, overrides = {}) {
  const initial = Object.fromEntries(demo.controls.map(control => [
    control.name, control.kind === 'select' ? control.options[0].value : String(control.initial),
  ]));
  return Object.fromEntries(demo.calculate({ ...initial, ...overrides }));
}

test('Protocol cash and token unit ledgers reproduce the owner fixture', () => {
  const opening = result(tokenFlows);
  assert.equal(opening['Closing treasury cash'], '$116,000');
  assert.equal(opening['Cash retained after costs and allocations'], '$8,500');
  assert.equal(opening['Tokens burned across both months'], '21,250 illustrative token units');
  assert.equal(opening['Token incentives tracked separately'], '700 illustrative token units');
  const noBurnCash = result(tokenFlows, { burnOutflow:'0' });
  const highSubsidy = result(tokenFlows, { subsidy:'15000' });
  assert.equal(noBurnCash['Closing treasury cash'], '$121,000');
  assert.equal(noBurnCash['Cash paid to holders'], '$6,000');
  assert.equal(noBurnCash['Tokens burned across both months'], opening['Tokens burned across both months']);
  assert.equal(highSubsidy['Cash retained after costs and allocations'], '-$4,000');
});

test('Concentrated LP marks and inventory agree with the fixture and range boundaries', () => {
  const end = result(liquidity);
  assert.equal(end['LP value after fees, incentives and costs'], '3,790');
  assert.equal(end['Passive hold value'], '4,400');
  assert.equal(end['LP minus passive hold'], '-610');
  assert.equal(end['Value of earned fees (token1 atomic units)'], '1,350');
  const upper = result(liquidity, { rootQuarter:'12' });
  assert.equal(upper['Token0 principal (atomic units)'], '0');
  assert.equal(upper['Token1 principal (atomic units)'], '2,400');
  assert.equal(upper['LP minus passive hold'], '265');
  const lower = result(liquidity, { rootQuarter:'4', feeGrowth:'0' });
  assert.equal(lower['Token0 principal (atomic units)'], '800');
  assert.equal(lower['Token1 principal (atomic units)'], '0');
  const below = result(liquidity, { rootQuarter:'3', feeGrowth:'0' });
  assert.equal(below['Passive hold value'], '1,312.5');
  assert.equal(below['LP minus passive hold'], '-822.5');
  assert.equal(result(liquidity,{ feeGrowth:'20' })['Value of earned fees (token1 atomic units)'], '253');
});

test('Vault credit loss changes assets while designated market cash stays fixed', () => {
  const baseline = result(vault);
  assert.equal(baseline['Vault assets after interest and credit loss'], '78,736');
  assert.equal(baseline['Maximum payout on this request'], '15,000');
  assert.equal(baseline['Liquidity gap on covered request'], '25,000');
  const noLoss = result(vault, { lossRate:'0' });
  assert.equal(noLoss['Vault assets after interest and credit loss'], '83,040');
  assert.equal(noLoss['Maximum payout on this request'], '15,000');
  const fullyDrawn = result(vault, { drawn:'100000', request:'100000' });
  assert.equal(fullyDrawn['Maximum payout on this request'], '10,000');
  assert.equal(fullyDrawn['Liquidity gap on covered request'], '68,880');
  assert.equal(fullyDrawn['Amount requested above vault assets'], '21,120');
});

test('Each published exhibit has a demo with finite, nonnegative chart data at bounds', () => {
  assert.equal(defiExhibits.length,3);
  assert.equal(new Set(defiExhibits.map(exhibit => exhibit.id)).size,3);
  for (const exhibit of defiExhibits) {
    const demo = defiDemos[exhibit.id];
    for (const edge of ['min','max']) {
      const controls = Object.fromEntries(demo.controls.map(control => [
        control.name, control.kind === 'select' ? control.options.at(-1).value : String(control[edge]),
      ]));
      const plotted = demo.calculate(controls).flatMap(row => row[2] === undefined ? [] : [row[2]]);
      assert.ok(plotted.length >= 2 && plotted.every(value => Number.isFinite(value) && value >= 0));
    }
  }
});
