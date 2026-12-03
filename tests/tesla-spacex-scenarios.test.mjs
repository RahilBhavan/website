import assert from 'node:assert/strict';
import test from 'node:test';
import {mergerEvidence} from '../src/data/tesla-spacex-evidence.ts';
import {evaluateMerger, mergerDefaults} from '../src/lib/tesla-spacex-merger.ts';
import {evaluateTslaImpact, mergerScenarios} from '../src/lib/tesla-spacex-scenarios.ts';

test('all five scenario presets evaluate and retain comparable standalone inputs', () => {
  assert.deepEqual(mergerScenarios.map(({id}) => id), ['baseline', 'cost-pressure', 'delayed-close', 'lower-premium', 'synergy-upside']);
  assert.deepEqual(mergerScenarios[0].inputs, mergerDefaults);
  const [baseline, costs, later, lowerPremium, upside] = mergerScenarios.map(({inputs}) => evaluateMerger(inputs).tesla);
  for (const result of [costs, later, lowerPremium, upside]) {
    assert.equal(result.standalonePerShare, baseline.standalonePerShare);
  }
  assert.ok(costs.atClosePerShare < baseline.atClosePerShare);
  assert.equal(later.atClosePerShare, baseline.atClosePerShare);
  assert.ok(later.delayedDealPvPerShare < baseline.delayedDealPvPerShare);
  assert.ok(later.weightedPvPerShare < baseline.weightedPvPerShare);
  assert.ok(lowerPremium.atClosePerShare < baseline.atClosePerShare);
  assert.ok(lowerPremium.ownershipPct < baseline.ownershipPct);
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

test('preset payoffs reconcile to independently reviewed per-share figures', () => {
  const reference = mergerEvidence.teslaReferenceClose;
  assert.equal(reference.date, '2026-12-02');
  assert.equal(reference.price, 424.59);
  const computed = mergerScenarios.map(({inputs}) => {
    const impact = evaluateTslaImpact(evaluateMerger(inputs), reference.price);
    return Object.values(impact).map(({price}) => price.toFixed(2));
  });
  assert.deepEqual(computed, [
    ['379.48', '424.95', '386.32', '383.58'],
    ['379.48', '374.40', '340.37', '356.01'],
    ['349.12', '424.95', '319.27', '338.67'],
    ['379.48', '404.32', '367.56', '372.33'],
    ['379.48', '459.92', '438.52', '423.76'],
  ]);
});
