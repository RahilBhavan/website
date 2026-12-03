import assert from 'node:assert/strict';
import test from 'node:test';
import {evaluateMerger, mergerDefaults} from '../src/lib/tesla-spacex-merger.ts';
import {evaluateTslaImpact, mergerScenarios} from '../src/lib/tesla-spacex-scenarios.ts';

test('all four scenario presets evaluate and retain comparable standalone inputs', () => {
  assert.deepEqual(mergerScenarios.map(({id}) => id), ['baseline', 'cost-pressure', 'delayed-close', 'synergy-upside']);
  assert.deepEqual(mergerScenarios[0].inputs, mergerDefaults);
  const [baseline, costs, later, upside] = mergerScenarios.map(({inputs}) => evaluateMerger(inputs).tesla);
  for (const result of [costs, later, upside]) {
    assert.equal(result.standalonePerShare, baseline.standalonePerShare);
  }
  assert.ok(costs.atClosePerShare < baseline.atClosePerShare);
  assert.equal(later.atClosePerShare, baseline.atClosePerShare);
  assert.ok(later.delayedDealPvPerShare < baseline.delayedDealPvPerShare);
  assert.ok(later.weightedPvPerShare < baseline.weightedPvPerShare);
  assert.ok(upside.weightedPvPerShare > baseline.weightedPvPerShare);
});

test('each share value uses the corresponding merger outcome and the same comparison price', () => {
  const result = evaluateMerger({
    teslaEquityBn: 100,
    spaceXEquityBn: 100,
    teslaSharesBn: 1,
    spaceXSharesBn: 1,
    teslaOwnsSpaceXPct: 0,
    premiumPct: 0,
    annualGrossSynergyBn: 0,
    annualIncrementalCapexBn: 0,
    upfrontIntegrationCostBn: 0,
    synergyYears: 0,
    discountRatePct: 100,
    closeProbabilityPct: 50,
    delayYears: 1,
    teslaNoDealMovePct: -25,
    spaceXNoDealMovePct: 0,
  });

  assert.deepEqual(evaluateTslaImpact(result, result.tesla.standalonePerShare), {
    noDeal: {price: 75, change: -25, percent: -25},
    atClose: {price: 100, change: 0, percent: 0},
    delayed: {price: 50, change: -50, percent: -50},
    weighted: {price: 62.5, change: -37.5, percent: -37.5},
  });
  assert.deepEqual(evaluateTslaImpact(result, 50), {
    noDeal: {price: 75, change: 25, percent: 50},
    atClose: {price: 100, change: 50, percent: 100},
    delayed: {price: 50, change: 0, percent: 0},
    weighted: {price: 62.5, change: 12.5, percent: 25},
  });
});

test('the comparison rejects nonpositive and nonfinite reference prices', () => {
  const result = evaluateMerger(mergerDefaults);
  for (const price of [0, -1, NaN, Infinity, -Infinity]) {
    assert.throws(() => evaluateTslaImpact(result, price), RangeError);
  }
});
