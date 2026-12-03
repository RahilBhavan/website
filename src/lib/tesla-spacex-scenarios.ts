import {mergerDefaults, type MergerInputs, type MergerResult} from './tesla-spacex-merger.ts';

type MergerScenario = {
  id: string;
  label: string;
  description: string;
  inputs: Readonly<MergerInputs>;
};

// The scenarios share the October 15, 2026 basic share counts and illustrative standalone valuations.
// The operating horizon starts at close. Any closing delay is measured from the model's valuation date.
export const mergerScenarios: readonly MergerScenario[] = [
  {
    id: 'baseline',
    label: 'Baseline',
    description: 'The original model assumptions, with a one-year delay and a 60% chance of closing.',
    inputs: mergerDefaults,
  },
  {
    id: 'cost-pressure',
    label: 'Cost pressure',
    description: 'Lower annual synergies and higher capex and integration costs reduce the payoff at close.',
    inputs: {
      ...mergerDefaults,
      annualGrossSynergyBn: 15,
      annualIncrementalCapexBn: 35,
      upfrontIntegrationCostBn: 75,
    },
  },
  {
    id: 'delayed-close',
    label: 'Delayed close',
    description: 'The same closing economics with a three-year delay, a 35% chance of closing and an 8% TSLA decline if the deal fails.',
    inputs: {
      ...mergerDefaults,
      delayYears: 3,
      closeProbabilityPct: 35,
      teslaNoDealMovePct: -8,
    },
  },
  {
    id: 'lower-premium',
    label: 'Lower premium',
    description: 'A 5% offer premium issues fewer SpaceX shares to Tesla holders. All other inputs match Baseline.',
    inputs: { ...mergerDefaults, premiumPct: 5 },
  },
  {
    id: 'synergy-upside',
    label: 'Synergy upside',
    description: 'Higher annual synergies, a six-month delay and a 75% chance of closing lift the probability-weighted value.',
    inputs: {
      ...mergerDefaults,
      annualGrossSynergyBn: 65,
      delayYears: 0.5,
      closeProbabilityPct: 75,
    },
  },
];

export function evaluateTslaImpact(result: MergerResult, referencePrice: number) {
  if (!Number.isFinite(referencePrice) || referencePrice <= 0) {
    throw new RangeError('The TSLA reference price must be a finite number greater than zero.');
  }

  const compare = (price: number) => {
    const change = price - referencePrice;
    return {price, change, percent: change / referencePrice * 100};
  };

  return {
    noDeal: compare(result.tesla.noDealPerShare),
    atClose: compare(result.tesla.atClosePerShare),
    delayed: compare(result.tesla.delayedDealPvPerShare),
    weighted: compare(result.tesla.weightedPvPerShare),
  };
}
