import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cohortVoteDefaults, evaluateCohortVotes, evaluateMerger, evaluateWinFrontier, mergerDefaults,
} from '../src/lib/tesla-spacex-merger.ts';

const evaluate = overrides => evaluateMerger({...mergerDefaults, ...overrides});
const near = (actual, expected, tolerance = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected}`);

const sample = {
  teslaEquityBn: 120, teslaSharesBn: 4,
  spaceXEquityBn: 180, spaceXSharesBn: 6,
  premiumPct: 25, teslaOwnsSpaceXPct: 0,
  annualGrossSynergyBn: 12, annualIncrementalCapexBn: 2, upfrontIntegrationCostBn: 5,
  discountRatePct: 0, synergyYears: 3, delayYears: 0,
  closeProbabilityPct: 100, teslaNoDealMovePct: 0, spaceXNoDealMovePct: 0,
};

test('a stock offer uses existing stand-alone denominators and preserves aggregate value at close', () => {
  const result = evaluate(sample);
  assert.equal(result.offerValueBn, 150);
  assert.equal(result.offerPerTeslaShare, 37.5);
  assert.equal(result.spaceXSharesIssuedBn, 5);
  assert.equal(result.combinedSharesBn, 11);
  assert.equal(result.exchangeRatio, 1.25);
  assert.equal(result.grossSynergyPvBn, 36);
  assert.equal(result.capexPvBn, 6);
  assert.equal(result.netMergerValueBn, 25);
  assert.equal(result.combinedEquityAtCloseBn, 325);
  near(result.tesla.ownershipPct, 100 * 5 / 11);
  near(result.spaceX.ownershipPct, 100 * 6 / 11);
  near(result.tesla.atClosePerShare, (325 / 11) * 1.25);
  near(result.spaceX.atClosePerShare, 325 / 11);
  near(result.tesla.atCloseBn + result.spaceX.atCloseBn, 325);
  near(result.tesla.atCloseGainBn + result.spaceX.atCloseGainBn, 25);
});

test('each side breaks even at its own net value and annual gross synergy requirement', () => {
  const result = evaluate(sample);
  near(result.tesla.netMergerValueBreakEvenBn, -36);
  near(result.spaceX.netMergerValueBreakEvenBn, 30);
  near(result.tesla.annualGrossSynergyBreakEvenBn, (-36 + 6 + 5) / 3);
  near(result.spaceX.annualGrossSynergyBreakEvenBn, (30 + 6 + 5) / 3);
  const spaceXNeutral = evaluate({...sample, annualGrossSynergyBn: result.spaceX.annualGrossSynergyBreakEvenBn});
  near(spaceXNeutral.spaceX.atCloseGainBn, 0);
  const teslaNeutral = evaluate({...sample, annualGrossSynergyBn: 0, annualIncrementalCapexBn: 31 / 3});
  near(teslaNeutral.tesla.atCloseGainBn, 0);
});

test('retiring a Tesla-owned stake avoids double counting value and recomputes external ownership', () => {
  const result = evaluate({...sample, teslaOwnsSpaceXPct: 20});
  near(result.teslaOwnedSpaceXSharesRetiredBn, 1.2);
  near(result.continuingSpaceXSharesBn, 4.8);
  near(result.crossHoldingValueEliminatedBn, 36);
  near(result.combinedStandaloneEquityBn, 264);
  near(result.combinedSharesBn, 9.8);
  assert.equal(result.offerValueBn, 150);
  assert.equal(result.exchangeRatio, 1.25);
  near(result.spaceX.standaloneBn, 144);
  near(result.spaceX.standalonePerShare, 30);
  near(result.spaceX.atClosePerShare, 289 / 9.8);
  near(result.tesla.atCloseGainBn + result.spaceX.atCloseGainBn, 25);
  near(result.spaceX.netMergerValueBreakEvenBn, 30);
});

test('conditional close value, discounted closing payoff and no deal have distinct bases', () => {
  const inputs = {...sample, synergyYears: 1, discountRatePct: 25, delayYears: 2,
    closeProbabilityPct: 30, teslaNoDealMovePct: -25, spaceXNoDealMovePct: 10};
  const result = evaluate(inputs);
  near(result.grossSynergyPvBn, 9.6);
  near(result.capexPvBn, 1.6);
  near(result.netMergerValueBn, 3);
  near(result.tesla.atCloseBn, 303 * 5 / 11);
  near(result.tesla.delayedDealPvBn, result.tesla.atCloseBn / 1.25 ** 2);
  near(result.tesla.noDealBn, 90);
  near(result.tesla.weightedPvBn, .3 * result.tesla.delayedDealPvBn + .7 * 90);
  near(result.spaceX.noDealBn, 198);
  const noClose = evaluate({...inputs, closeProbabilityPct: 0});
  near(noClose.tesla.weightedPvBn, noClose.tesla.noDealBn);
  const immediateClose = evaluate({...inputs, closeProbabilityPct: 100, delayYears: 0});
  near(immediateClose.spaceX.weightedPvBn, immediateClose.spaceX.atCloseBn);
  near(noClose.tesla.atCloseBn, immediateClose.tesla.atCloseBn);
});

test('zero-length operating horizon preserves close costs and leaves no annual break-even rate', () => {
  const result = evaluate({...sample, synergyYears: 0, discountRatePct: 10});
  assert.equal(result.grossSynergyPvBn, 0);
  assert.equal(result.capexPvBn, 0);
  assert.equal(result.netMergerValueBn, -5);
  assert.equal(result.spaceX.annualGrossSynergyBreakEvenBn, null);
  assert.equal(result.tesla.annualGrossSynergyBreakEvenBn, null);
  const tinyRate = evaluate({...sample, discountRatePct: 0.00000001});
  near(tinyRate.netMergerValueBn, 25, .000001);
});

test('invalid denominators, probabilities and ranges are rejected', () => {
  for (const overrides of [
    {teslaSharesBn: 0}, {spaceXSharesBn: Number.NaN}, {spaceXEquityBn: 0}, {teslaOwnsSpaceXPct: 100},
    {closeProbabilityPct: 101}, {synergyYears: 1.5}, {annualIncrementalCapexBn: -1}, {premiumPct: -100},
  ]) assert.throws(() => evaluate(overrides), RangeError);
  assert.throws(() => evaluate({...sample, upfrontIntegrationCostBn: 10000}), /costs exceed/);
});

test('cohort voting retires stake votes and separates voting from economic ownership', () => {
  const deal = evaluate({...sample, teslaOwnsSpaceXPct: 20});
  const inputs = {spaceXPreCloseVotesBn: 30, retiredVotesPerShare: 1, newVotesPerShare: 10};
  const result = evaluateCohortVotes(deal, inputs);
  near(result.retiredVotesBn, 1.2);
  near(result.continuingSpaceXVotesBn, 28.8);
  near(result.teslaCohortVotesBn, 50);
  near(result.combinedVotesBn, 78.8);
  near(result.teslaVotingPct, 100 * 50 / 78.8);
  near(result.teslaVotingPct + result.spaceXVotingPct, 100);
  near(result.teslaEconomicPct, 100 * 5 / 9.8);
  near(evaluateCohortVotes(deal, {...inputs, newVotesPerShare: 1}).teslaEconomicPct, result.teslaEconomicPct);
  assert.throws(() => evaluateCohortVotes(deal, {...inputs, spaceXPreCloseVotesBn: 1}), /no votes/);
  assert.throws(() => evaluateCohortVotes(deal, {...inputs, spaceXPreCloseVotesBn: 100}), /consistent/);
  assert.throws(() => evaluateCohortVotes(deal, {...inputs, newVotesPerShare: 3}), /one vote or ten/);
});

test('dated basic-count proxies match the engine defaults', () => {
  assert.equal(mergerDefaults.teslaSharesBn, 3.952757946);
  assert.equal(mergerDefaults.spaceXSharesBn, 13.581063709);
  near(cohortVoteDefaults.spaceXPreCloseVotesBn, 8.246541218 + 10 * 5.334522491);
  const votes = evaluateCohortVotes(evaluateMerger(mergerDefaults), cohortVoteDefaults);
  assert.ok(votes.teslaVotingPct < votes.teslaEconomicPct);
});

test('win frontier classifies two-sided outcomes and matches analytical SpaceX break-even', () => {
  const baseline = evaluateWinFrontier(mergerDefaults);
  assert.equal(baseline.currentZone, 'tesla-only');
  assert.equal(baseline.points.length, 7);
  const at20 = baseline.points.find(point => point.premiumPct === 20);
  const at5 = baseline.points.find(point => point.premiumPct === 5);
  assert.ok(at20 && at5);
  near(at20.spaceXBreakEvenNetBn, 300);
  near(at5.spaceXBreakEvenNetBn, 75);
  near(at20.teslaBreakEvenNetBn, -1000 * (0.2 / 1.2));
  assert.ok(baseline.teslaZeroCrossoverPct !== null);
  near(baseline.teslaZeroCrossoverPct, 7.694318805, 1e-4);
  const bothWin = evaluateWinFrontier({...mergerDefaults, annualGrossSynergyBn: 65});
  assert.equal(bothWin.currentZone, 'both-win');
  const lowerPremiumWin = evaluateWinFrontier({...mergerDefaults, premiumPct: 5});
  assert.equal(lowerPremiumWin.currentZone, 'both-win');
  const bothLose = evaluateWinFrontier({...mergerDefaults, annualGrossSynergyBn: 15, annualIncrementalCapexBn: 35, upfrontIntegrationCostBn: 75});
  assert.equal(bothLose.currentZone, 'both-lose');
  assert.ok(bothLose.teslaZeroCrossoverPct !== null);
  near(bothLose.teslaZeroCrossoverPct, 40.8569438, 1e-4);
});
