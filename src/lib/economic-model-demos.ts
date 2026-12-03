import { input, percent, select, type Demo } from './model-demo-types.ts';

const points = (value: number) => (value > 0 ? '+' : '') + value.toFixed(3) + ' pp';
const elasticity = (value: number) => value.toFixed(3) + ' bp per pp';

// MX-006. Both cohorts use the exact archived set of observations available on
// November 2 and December 2, 2026, respectively. The November fit supplies the weights.
const gdpBefore = 2.193128031627163;
const gdpRefit = -.014870110338008224;
const release = {
  payrolls: { expected: -.07635127360973869, actual: .10363639004222211, weight: -.047222374936071856 },
  industry: { expected: -.09523227905788731, actual: -.4259217079444041, weight: 1.5073561169099239 },
  consumption: { expected: .055600806258688525, actual: -.03410581066700479, weight: .5020926749109845 },
  retail: { expected: .12306917397225074, actual: .21179291286436613, weight: .42866764715610534 },
};

function releaseEffect({ expected, actual, weight }: typeof release.industry, shift = 0): number {
  return (actual + shift - expected) * weight;
}

// MX-009, December 2, 2026 report. The last observation is October 2026.
const inflationFit = {
  level: 3.185082828800144,
  scale: .5630546066324773,
  processVariance: .1045300991045314,
  observationVariance: 1.2785557586797869,
  trailing12m: 3.2090715076735403,
};

// MX-003, week ending November 25, 2026. Reserve share and elasticity are
// observed inputs to this classification replay. Editing either is hypothetical.
const reserveSnapshot = {
  share: 11.296,
  estimate: -.3996391631721495,
  lower: -.6972593592216363,
  upper: -.17036389567336785,
};
const scarceThreshold = 11;
const abundantThreshold = 13;

function reserveClassification(share: number, upper: number | null): string {
  if (upper === null) return 'Unavailable without a confidence band';
  if (upper < 0) return share < scarceThreshold ? 'Scarce-leaning ample' : 'Ample';
  return share >= abundantThreshold ? 'Abundant' : 'Near satiation';
}

export const economicDemos = {
  'gdp-release-attribution': {
    chart: 'Q4 2026 real GDP growth estimates (annualized %)',
    controls: [input('industryShift', 'Change in the October industrial production print (percentage points)', 0, -.5, .5, .01)],
    note: 'Zero replays the October releases as archived. Changing industrial production holds the November forecast weights, the other three releases and the saved refit adjustment fixed.',
    calculate: ({ industryShift }) => {
      const shift = Number(industryShift);
      const payrolls = releaseEffect(release.payrolls);
      const industry = releaseEffect(release.industry, shift);
      const consumption = releaseEffect(release.consumption);
      const retail = releaseEffect(release.retail);
      const fixed = gdpBefore + payrolls + industry + consumption + retail;
      const after = fixed + gdpRefit;
      return [
        ['November 2 estimate', percent(gdpBefore), gdpBefore],
        ['December 2 releases under the November fit', percent(fixed), fixed],
        ['Estimate with the saved refit adjustment', percent(after), after],
        ['Industrial production monthly log growth', percent(release.industry.actual + shift)],
        ['Industrial production contribution', points(industry)],
        ['Payrolls contribution', points(payrolls)],
        ['Real consumption contribution', points(consumption)],
        ['Retail sales contribution', points(retail)],
        ['Saved refit adjustment', points(gdpRefit)],
      ];
    },
  },
  'core-pce-trend': {
    chart: 'Estimated core PCE trend (annualized %)',
    controls: [input('monthlyPrint', 'Hypothetical next monthly core PCE price change (%)', .3, -.5, 1.5, .01)],
    note: 'Starts from the October 2026 Core PCE trend known on December 2. The next print is hypothetical and the fitted variances stay fixed.',
    calculate: ({ monthlyPrint }) => {
      const print = 1200 * Math.log1p(Number(monthlyPrint) / 100);
      const priorVariance = inflationFit.scale ** 2 + inflationFit.processVariance;
      const gain = priorVariance / (priorVariance + inflationFit.observationVariance);
      const updated = inflationFit.level + gain * (print - inflationFit.level);
      const posteriorScale = Math.sqrt(priorVariance * (1 - gain));
      return [
        ['Starting filtered trend', percent(inflationFit.level), inflationFit.level],
        ['Updated trend after the hypothetical print', percent(updated), updated],
        ['Hypothetical annualized monthly print', percent(print)],
        ['Weight given to the new print', percent(100 * gain)],
        ['Updated trend conditional standard deviation', posteriorScale.toFixed(3) + ' pp'],
        ['Starting trailing 12-month inflation', percent(inflationFit.trailing12m)],
      ];
    },
  },
  'reserve-scarcity': {
    chart: 'Reserves as a share of bank assets (%)',
    controls: [
      input('reserveShare', 'Reserves as a share of bank assets (%)', reserveSnapshot.share, 7, 18, .001),
      input('elasticityShift', 'Shift the estimate and confidence band (bp per percentage point)', 0, -1, 1, .001),
      select('band', 'Confidence band', ['available', 'Available'], ['missing', 'Unavailable']),
    ],
    note: 'Starts from the week ending November 25, 2026. Edits rerun the classification rule while the underlying reserve-demand fit and the width of the archived interval stay fixed.',
    calculate: ({ reserveShare, elasticityShift, band }) => {
      const share = Number(reserveShare);
      const shift = Number(elasticityShift);
      const upper = band === 'available' ? reserveSnapshot.upper + shift : null;
      const confidence = upper === null ? 'Unavailable' : (reserveSnapshot.lower + shift).toFixed(3) + ' to ' + elasticity(upper);
      return [
        ['Reserve share in this case', share.toFixed(3) + '%', share],
        ['Scarce-leaning threshold', percent(scarceThreshold), scarceThreshold],
        ['Upper end of the satiation band', percent(abundantThreshold), abundantThreshold],
        ['Estimated rate sensitivity', elasticity(reserveSnapshot.estimate + shift)],
        ['95% confidence band', confidence],
        ['Classification', reserveClassification(share, upper)],
      ];
    },
  },
} satisfies Record<string, Demo>;

export const economicExhibits = [
  {
    id: 'gdp-release-attribution', catalogTitle: 'GDP nowcast and release attribution', area: 'Economics',
    basis: 'Archived Q4 2026 releases and a fixed model',
    question: 'Which October release lowered the GDP estimate?',
    result: 'Industrial production accounted for −0.50 percentage points of the move from 2.19% to 1.66% annualized growth.',
    method: 'Use exact ALFRED cohorts from November 2 and December 2, 2026. Multiply each October release surprise by its weight under the earlier Gaussian bridge. Add the separate refit adjustment to reconcile the archived December estimate.',
    limit: 'The adjustable print tests one contribution with all other inputs and coefficients held fixed. The model covers four of twelve possible monthly features and reports an estimate before the official GDP release.',
    source: ['Bańbura and Modugno on news in data releases', 'https://www.ecb.europa.eu/pub/pdf/scpwps/ecbwp1189.pdf'],
  },
  {
    id: 'core-pce-trend', catalogTitle: 'Core PCE inflation trend', area: 'Economics',
    basis: 'October 2026 trend and a hypothetical release',
    question: 'How much does one new price print move the trend?',
    result: 'The December 2 archive put the October core PCE trend at 3.19% annualized, close to 3.21% over twelve months.',
    method: 'Use the archived trend uncertainty and fitted model variances to find the weight on one additional print. Convert the monthly price change to an annualized log rate and move the trend partway toward that reading.',
    limit: 'This is a one-step update with fixed variances. The next price print is hypothetical, and the conditional standard deviation excludes parameter uncertainty.',
    source: ['ALFRED core PCE price index vintages', 'https://alfred.stlouisfed.org/series?seid=PCEPILFE'],
  },
  {
    id: 'reserve-scarcity', catalogTitle: 'Reserve scarcity', area: 'Economics',
    basis: 'Archived weekly model and classification scenarios',
    question: 'What moves bank reserves out of the ample range?',
    result: 'The week ending November 25, 2026 read as ample, with reserves at 11.296% of bank assets and a negative confidence band for rate sensitivity.',
    method: 'Replay Macro Lab’s weekly adaptation of the New York Fed reserve demand method. A confidence band entirely below zero signals sensitivity. Below 11% that sensitivity reads as scarce-leaning ample, while an inconclusive band at 13% or above reads as abundant.',
    limit: 'These are classification thresholds for the model. Changing the inputs illustrates the rule without re-fitting the two-year weekly model or measuring a new rate response.',
    source: ['New York Fed Staff Report 1019 on reserve demand', 'https://www.newyorkfed.org/research/staff_reports/sr1019'],
  },
] as const;
