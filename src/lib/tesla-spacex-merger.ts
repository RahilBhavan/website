// USD billions and share-count billions throughout, except where named per share or percent.
export type MergerInputs = {
  teslaEquityBn: number;
  spaceXEquityBn: number;
  teslaSharesBn: number;
  spaceXSharesBn: number;
  teslaOwnsSpaceXPct: number;
  premiumPct: number;
  annualGrossSynergyBn: number;
  annualIncrementalCapexBn: number;
  upfrontIntegrationCostBn: number;
  synergyYears: number;
  discountRatePct: number;
  closeProbabilityPct: number;
  delayYears: number;
  teslaNoDealMovePct: number;
  spaceXNoDealMovePct: number;
};

type Side = {
  standaloneBn: number;
  standaloneSharesBn: number;
  standalonePerShare: number;
  ownershipPct: number;
  atCloseBn: number;
  atClosePerShare: number;
  atCloseGainBn: number;
  netMergerValueBreakEvenBn: number;
  annualGrossSynergyBreakEvenBn: number | null;
  delayedDealPvBn: number;
  delayedDealPvPerShare: number;
  noDealBn: number;
  noDealPerShare: number;
  weightedPvBn: number;
  weightedPvPerShare: number;
};

export type MergerResult = {
  exchangeRatio: number;
  spaceXSharesIssuedBn: number;
  teslaOwnedSpaceXSharesRetiredBn: number;
  continuingSpaceXSharesBn: number;
  combinedSharesBn: number;
  offerValueBn: number;
  offerPerTeslaShare: number;
  crossHoldingValueEliminatedBn: number;
  combinedStandaloneEquityBn: number;
  grossSynergyPvBn: number;
  capexPvBn: number;
  netMergerValueBn: number;
  combinedEquityAtCloseBn: number;
  tesla: Side;
  spaceX: Side;
};

export const mergerDefaults: Readonly<MergerInputs> = {
  teslaEquityBn: 1500,
  spaceXEquityBn: 1000,
  teslaSharesBn: 3.952757946,
  spaceXSharesBn: 13.581063709,
  teslaOwnsSpaceXPct: 0,
  premiumPct: 20,
  annualGrossSynergyBn: 30,
  annualIncrementalCapexBn: 10,
  upfrontIntegrationCostBn: 10,
  synergyYears: 10,
  discountRatePct: 10,
  closeProbabilityPct: 60,
  delayYears: 1,
  teslaNoDealMovePct: 0,
  spaceXNoDealMovePct: 0,
};

export const mergerInputBounds = {
  teslaEquityBn: {min: .000001, max: 1000000},
  spaceXEquityBn: {min: .000001, max: 1000000},
  teslaSharesBn: {min: .000001, max: 10000},
  spaceXSharesBn: {min: .000001, max: 10000},
  teslaOwnsSpaceXPct: {min: 0, max: 99},
  premiumPct: {min: -99, max: 1000},
  annualGrossSynergyBn: {min: 0, max: 100000},
  annualIncrementalCapexBn: {min: 0, max: 100000},
  upfrontIntegrationCostBn: {min: 0, max: 100000},
  synergyYears: {min: 0, max: 50},
  discountRatePct: {min: 0, max: 100},
  closeProbabilityPct: {min: 0, max: 100},
  delayYears: {min: 0, max: 30},
  teslaNoDealMovePct: {min: -100, max: 1000},
  spaceXNoDealMovePct: {min: -100, max: 1000},
} as const satisfies Record<keyof MergerInputs, {min: number; max: number}>;

function validate(inputs: Readonly<MergerInputs>) {
  for (const key in mergerInputBounds) {
    if (!isInputKey(key)) continue;
    const value = inputs[key];
    const {min, max} = mergerInputBounds[key];
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new RangeError(key + ' must be between ' + min + ' and ' + max + '.');
    }
  }
  if (!Number.isInteger(inputs.synergyYears)) throw new RangeError('Synergy years must be a whole number.');
}

function isInputKey(key: string): key is keyof MergerInputs {
  return Object.hasOwn(mergerInputBounds, key);
}

type DealTerms = {
  combinedStandalone: number;
  closeEquity: number;
  annuityFactor: number;
  capexPv: number;
  integrationCost: number;
  delayDiscount: number;
  probability: number;
};

function valueSide(
  standaloneBn: number,
  standaloneSharesBn: number,
  ownership: number,
  noDealMovePct: number,
  terms: DealTerms,
): Side {
  const atCloseBn = ownership * terms.closeEquity;
  const netMergerValueBreakEvenBn = standaloneBn / ownership - terms.combinedStandalone;
  const delayedDealPvBn = atCloseBn * terms.delayDiscount;
  const noDealBn = standaloneBn * (1 + noDealMovePct / 100);
  const weightedPvBn = terms.probability * delayedDealPvBn + (1 - terms.probability) * noDealBn;
  return {
    standaloneBn, standaloneSharesBn, standalonePerShare: standaloneBn / standaloneSharesBn,
    ownershipPct: ownership * 100,
    atCloseBn, atClosePerShare: atCloseBn / standaloneSharesBn, atCloseGainBn: atCloseBn - standaloneBn,
    netMergerValueBreakEvenBn,
    annualGrossSynergyBreakEvenBn: terms.annuityFactor > 0
      ? (netMergerValueBreakEvenBn + terms.capexPv + terms.integrationCost) / terms.annuityFactor
      : null,
    delayedDealPvBn, delayedDealPvPerShare: delayedDealPvBn / standaloneSharesBn,
    noDealBn, noDealPerShare: noDealBn / standaloneSharesBn,
    weightedPvBn, weightedPvPerShare: weightedPvBn / standaloneSharesBn,
  };
}

export function evaluateMerger(input: Readonly<MergerInputs>): MergerResult {
  validate(input);
  const stake = input.teslaOwnsSpaceXPct / 100;
  const teslaOwnedSpaceXSharesRetiredBn = input.spaceXSharesBn * stake;
  const continuingSpaceXSharesBn = input.spaceXSharesBn * (1 - stake);
  const crossHoldingValueEliminatedBn = input.spaceXEquityBn * stake;
  const continuingSpaceXEquity = input.spaceXEquityBn * (1 - stake);
  const combinedStandaloneEquityBn = input.teslaEquityBn + continuingSpaceXEquity;
  const offerValueBn = input.teslaEquityBn * (1 + input.premiumPct / 100);
  const offerPerTeslaShare = offerValueBn / input.teslaSharesBn;
  const spaceXStandalonePerShare = input.spaceXEquityBn / input.spaceXSharesBn;
  const exchangeRatio = offerPerTeslaShare / spaceXStandalonePerShare;
  const spaceXSharesIssuedBn = offerValueBn / spaceXStandalonePerShare;
  const combinedSharesBn = continuingSpaceXSharesBn + spaceXSharesIssuedBn;
  const teslaOwnership = spaceXSharesIssuedBn / combinedSharesBn;
  const spaceXOwnership = continuingSpaceXSharesBn / combinedSharesBn;

  const discount = input.discountRatePct / 100;
  const logDiscount = Math.log1p(discount);
  const annuityFactor = discount === 0 ? input.synergyYears
    : -Math.expm1(-input.synergyYears * logDiscount) / discount;
  const grossSynergyPvBn = input.annualGrossSynergyBn * annuityFactor;
  const capexPvBn = input.annualIncrementalCapexBn * annuityFactor;
  const netMergerValueBn = grossSynergyPvBn - capexPvBn - input.upfrontIntegrationCostBn;
  const combinedEquityAtCloseBn = combinedStandaloneEquityBn + netMergerValueBn;
  if (combinedEquityAtCloseBn < 0) {
    throw new RangeError('Merger costs exceed the combined standalone equity in this scenario.');
  }

  // The delayed-close branch discounts the whole closing payoff, with no distributions before close.
  const terms: DealTerms = {
    combinedStandalone: combinedStandaloneEquityBn, closeEquity: combinedEquityAtCloseBn, annuityFactor,
    capexPv: capexPvBn, integrationCost: input.upfrontIntegrationCostBn,
    delayDiscount: Math.exp(-input.delayYears * logDiscount), probability: input.closeProbabilityPct / 100,
  };
  return {
    exchangeRatio, spaceXSharesIssuedBn, teslaOwnedSpaceXSharesRetiredBn, continuingSpaceXSharesBn,
    combinedSharesBn, offerValueBn, offerPerTeslaShare, crossHoldingValueEliminatedBn, combinedStandaloneEquityBn,
    grossSynergyPvBn, capexPvBn, netMergerValueBn, combinedEquityAtCloseBn,
    tesla: valueSide(input.teslaEquityBn, input.teslaSharesBn, teslaOwnership, input.teslaNoDealMovePct, terms),
    spaceX: valueSide(continuingSpaceXEquity, continuingSpaceXSharesBn, spaceXOwnership, input.spaceXNoDealMovePct, terms),
  };
}

export type CohortVoteInputs = {
  spaceXPreCloseVotesBn: number;
  retiredVotesPerShare: 1 | 10;
  newVotesPerShare: 1 | 10;
};

export type CohortVoteResult = {
  retiredVotesBn: number;
  continuingSpaceXVotesBn: number;
  teslaCohortVotesBn: number;
  combinedVotesBn: number;
  teslaVotingPct: number;
  spaceXVotingPct: number;
  teslaEconomicPct: number;
  spaceXEconomicPct: number;
};

// October 15 basic vote-count proxy: 8.246541218B single-vote shares plus 5.334522491B ten-vote shares.
export const cohortVoteDefaults: Readonly<CohortVoteInputs> = {
  spaceXPreCloseVotesBn: 61.591766128,
  retiredVotesPerShare: 1,
  newVotesPerShare: 1,
};

export function evaluateCohortVotes(deal: MergerResult, input: Readonly<CohortVoteInputs>): CohortVoteResult {
  const {spaceXPreCloseVotesBn, retiredVotesPerShare, newVotesPerShare} = input;
  if (!Number.isFinite(spaceXPreCloseVotesBn) || spaceXPreCloseVotesBn <= 0 || spaceXPreCloseVotesBn > 10000000) {
    throw new RangeError('The pre-close SpaceX vote count must be greater than zero and at most 10,000,000 billion.');
  }
  if (![1, 10].includes(retiredVotesPerShare) || ![1, 10].includes(newVotesPerShare)) {
    throw new RangeError('Vote assumptions must use one vote or ten votes per share.');
  }
  const retiredVotesBn = deal.teslaOwnedSpaceXSharesRetiredBn * retiredVotesPerShare;
  const continuingSpaceXVotesBn = spaceXPreCloseVotesBn - retiredVotesBn;
  if (continuingSpaceXVotesBn <= 0) {
    throw new RangeError('The retirement assumption leaves no votes for continuing SpaceX holders.');
  }

  // Use the aggregate vote budget to reject assumptions incompatible with 1–10 votes per surviving share.
  const maximumContinuingVotes = 10 * deal.continuingSpaceXSharesBn;
  const tolerance = 1e-10 * Math.max(continuingSpaceXVotesBn, maximumContinuingVotes);
  if (continuingSpaceXVotesBn + tolerance < deal.continuingSpaceXSharesBn
      || continuingSpaceXVotesBn - tolerance > maximumContinuingVotes) {
    throw new RangeError('The continuing SpaceX vote count must be consistent with one to ten votes per surviving share.');
  }

  const teslaCohortVotesBn = deal.spaceXSharesIssuedBn * newVotesPerShare;
  const combinedVotesBn = continuingSpaceXVotesBn + teslaCohortVotesBn;
  return {
    retiredVotesBn, continuingSpaceXVotesBn, teslaCohortVotesBn, combinedVotesBn,
    teslaVotingPct: teslaCohortVotesBn / combinedVotesBn * 100,
    spaceXVotingPct: continuingSpaceXVotesBn / combinedVotesBn * 100,
    teslaEconomicPct: deal.tesla.ownershipPct, spaceXEconomicPct: deal.spaceX.ownershipPct,
  };
}

export type FrontierPoint = {
  premiumPct: number;
  teslaBreakEvenNetBn: number;
  spaceXBreakEvenNetBn: number;
  teslaBreakEvenSynergyBn: number | null;
  spaceXBreakEvenSynergyBn: number | null;
};

export type FrontierZone =
  | 'both-win'
  | 'both-breakeven'
  | 'tesla-only'
  | 'spacex-only'
  | 'both-lose';

export type WinFrontierResult = {
  points: FrontierPoint[];
  currentZone: FrontierZone;
  currentPremiumPct: number;
  currentAnnualGrossSynergyBn: number;
  currentTeslaBreakEvenSynergyBn: number | null;
  currentSpaceXBreakEvenSynergyBn: number | null;
  teslaZeroCrossoverPct: number | null;
};

export const defaultFrontierPremiums = [0, 5, 10, 15, 20, 25, 30] as const;

export function evaluateWinFrontier(
  input: Readonly<MergerInputs>,
  premiums: readonly number[] = defaultFrontierPremiums,
): WinFrontierResult {
  const current = evaluateMerger(input);
  const points = premiums.map(premiumPct => {
    const modeled = evaluateMerger({ ...input, premiumPct });
    return {
      premiumPct,
      teslaBreakEvenNetBn: modeled.tesla.netMergerValueBreakEvenBn,
      spaceXBreakEvenNetBn: modeled.spaceX.netMergerValueBreakEvenBn,
      teslaBreakEvenSynergyBn: modeled.tesla.annualGrossSynergyBreakEvenBn,
      spaceXBreakEvenSynergyBn: modeled.spaceX.annualGrossSynergyBreakEvenBn,
    };
  });
  const eps = 1e-6;
  const tGain = current.tesla.atCloseGainBn;
  const sGain = current.spaceX.atCloseGainBn;
  const currentZone: FrontierZone =
    Math.abs(tGain) <= eps && Math.abs(sGain) <= eps
      ? 'both-breakeven'
      : tGain >= -eps && sGain >= -eps
        ? 'both-win'
        : tGain > eps
          ? 'tesla-only'
          : sGain > eps
            ? 'spacex-only'
            : 'both-lose';

  // Exact offer premium (%) where Tesla's break-even annual gross synergy crosses $0/yr:
  // S_c * p / (1 + p) = capexPv + upfrontIntegrationCost  =>  p = costPv / (S_c - costPv)
  const continuingSpaceXEquity = input.spaceXEquityBn * (1 - input.teslaOwnsSpaceXPct / 100);
  const costPv = current.capexPvBn + input.upfrontIntegrationCostBn;
  const teslaZeroCrossoverPct =
    input.synergyYears > 0 && continuingSpaceXEquity > costPv
      ? (costPv / (continuingSpaceXEquity - costPv)) * 100
      : null;

  return {
    points,
    currentZone,
    currentPremiumPct: input.premiumPct,
    currentAnnualGrossSynergyBn: input.annualGrossSynergyBn,
    currentTeslaBreakEvenSynergyBn: current.tesla.annualGrossSynergyBreakEvenBn,
    currentSpaceXBreakEvenSynergyBn: current.spaceX.annualGrossSynergyBreakEvenBn,
    teslaZeroCrossoverPct,
  };
}
