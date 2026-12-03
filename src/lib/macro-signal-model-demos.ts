import { input, select, type Demo } from './model-demo-types.ts';

const money = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 3, maximumFractionDigits: 3,
});
const dollarsBillions = (value: number) => money.format(Math.abs(value) < .0005 ? 0 : value) + 'B';
const basisPoints = (value: number) => value.toFixed(1) + ' bp';
const percent = (value: number) => value.toFixed(2) + '%';
const score = (value: number) => (value > 0 ? '+' : '') + value.toFixed(3) + 'σ';

type ReferenceMetric = { observed: number; mean: number; stdev: number; direction: 1 | -1 };

// Macro Lab MX-008, December 2, 2026 archive. Each mean and sample deviation uses
// the previous 36 valid observations of that measure for nominal 10-year auctions.
const cover: ReferenceMetric = { observed: 2.46, mean: 2.535, stdev: .10729132570449752, direction: -1 };
const dealer: ReferenceMetric = { observed: 9.771948619036646, mean: 11.856893378140548, stdev: 4.312301713437553, direction: 1 };
const dispersion: ReferenceMetric = { observed: 5.9, mean: 5.919444444444439, stdev: 1.2610244009068678, direction: 1 };

function standardized(metric: ReferenceMetric, value: number): number {
  return metric.direction * (value - metric.mean) / metric.stdev;
}

// Macro Lab MX-010 archived cutoffs. Percentiles were scored against the
// prior 365 calendar days for the source's own frequency and available data.
const fundingCases = [
  { cutoff: 'March 27, 2020', swaps: 206.051, dollar: 6.719933823812545, cp: 249, repo: -21,
    ranks: [100, 100, 99.58333333333333] },
  { cutoff: 'September 20, 2019', swaps: .039, dollar: -.37098854004521803, cp: 10, repo: 300,
    ranks: [21.153846153846153, 25.806451612903224, 38.68312757201646] },
  { cutoff: 'December 2, 2026', swaps: .145, dollar: 1.7402199344453613, cp: 5, repo: 3,
    ranks: [68.26923076923077, 87.55020080321285, 25.757575757575758] },
] satisfies { cutoff: string; swaps: number; dollar: number; cp: number; repo: number; ranks: [number, number, number] }[];

const sectorNames = [
  'Households and nonprofits', 'Nonfinancial business', 'Federal government',
  'State and local governments', 'Domestic financial sectors', 'Rest of world',
];

// Macro Lab MX-012, December 2, 2026 and December 31, 2025 archived Z.1 cohorts.
// Negative amounts are net borrowing. All values are quarterly billions of USD.
const sectorCases = [
  { label: 'Q2 2026 · December 2, 2026 vintage', sectors: [219.092, -92.411, -211.463, -99.396, 150.327, 129.098],
    published: 95.246, discrepancy: -95.246 },
  { label: 'Q2 2025 · December 31, 2025 vintage', sectors: [-169.765, -146.766, -132.634, -40.405, 109.846, 254.637],
    published: -125.086, discrepancy: 125.086 },
];

export const macroSignalDemos = {
  'macro-auction-absorption': {
    chart: 'Bid-to-cover ratio',
    controls: [
      input('coverShift', 'Change in bid-to-cover ratio', 0, -1, 1, .01),
      input('dealerShift', 'Change in dealer share (percentage points)', 0, -5, 20, .1),
      input('yieldShift', 'Change in yield dispersion (basis points)', 0, -5, 20, .1),
    ],
    note: 'Zero shifts reproduce the November 10, 2026 auction. Changes are illustrative. Prior same-tenor averages and standard deviations stay fixed.',
    calculate: ({ coverShift, dealerShift, yieldShift }) => {
      const bidCover = cover.observed + Number(coverShift);
      const dealerShare = dealer.observed + Number(dealerShift);
      const yieldDispersion = dispersion.observed + Number(yieldShift);
      const coverSignal = standardized(cover, bidCover);
      const dealerSignal = standardized(dealer, dealerShare);
      const yieldSignal = standardized(dispersion, yieldDispersion);
      return [
        ['Bid to cover in this case', bidCover.toFixed(3) + '×', bidCover],
        ['Prior 36-auction mean', cover.mean.toFixed(3) + '×', cover.mean],
        ['Dealer share of competitive awards', percent(dealerShare)],
        ['High minus median accepted yield', basisPoints(yieldDispersion)],
        ['Bid-to-cover signal', score(coverSignal)],
        ['Dealer share signal', score(dealerSignal)],
        ['Yield dispersion signal', score(yieldSignal)],
        ['Combined absorption stress', score((coverSignal + dealerSignal + yieldSignal) / 3)],
      ];
    },
  },
  'macro-dollar-funding': {
    chart: 'Offshore component percentile ranks (0–100)',
    controls: [select('episode', 'Archived cutoff', ...fundingCases.map(({cutoff}, index): [string, string] => [String(index), cutoff]))],
    note: 'The offshore proxy averages three percentile ranks. The domestic repo spread is reported separately in basis points.',
    calculate: ({ episode }) => {
      const { cutoff, swaps, dollar, cp, repo, ranks: [swapRank, dollarRank, cpRank] } = fundingCases[Number(episode)] ?? fundingCases[0];
      return [
        ['Swap line use rank', swapRank.toFixed(2), swapRank],
        ['Broad dollar momentum rank', dollarRank.toFixed(2), dollarRank],
        ['Financial commercial paper spread rank', cpRank.toFixed(2), cpRank],
        ['Offshore proxy average rank', ((swapRank + dollarRank + cpRank) / 3).toFixed(2)],
        ['Swap line balances', dollarsBillions(swaps)],
        ['Broad dollar change over 20 observations', percent(dollar)],
        ['Financial CP minus 3-month Treasury bills', basisPoints(cp)],
        ['Seven-day peak SOFR minus Fed target upper bound', basisPoints(repo)],
        ['Archive cutoff', cutoff],
      ];
    },
  },
  'macro-sectoral-balances': {
    chart: 'Combined lending and borrowing magnitudes (USD billions)',
    controls: [
      select('quarter', 'Published quarter and vintage', ...sectorCases.map(({label}, index): [string, string] => [String(index), label])),
      input('householdShift', 'Add to household net lending (USD billions)', 0, -250, 250, 1),
    ],
    note: 'Changing the household entry illustrates how the reconciliation gap moves. The other five sectors and the published totals stay fixed.',
    calculate: ({ quarter, householdShift }) => {
      const { sectors: [households, ...others], published, discrepancy } = sectorCases[Number(quarter)] ?? sectorCases[0];
      const sectors = [households + Number(householdShift), ...others];
      const lending = sectors.reduce((total, value) => total + Math.max(0, value), 0);
      const borrowing = sectors.reduce((total, value) => total + Math.max(0, -value), 0);
      const total = lending - borrowing;
      return [
        ['Net lending sectors, combined', dollarsBillions(lending), lending],
        ['Net borrowing sectors, combined', dollarsBillions(borrowing), borrowing],
        ...sectors.map((value, index): [string, string] => [sectorNames[index], dollarsBillions(value)]),
        ['Sum of the six sectors', dollarsBillions(total)],
        ['Published all-sector total', dollarsBillions(published)],
        ['Published instrument discrepancy', dollarsBillions(discrepancy)],
        ['Sum minus published total', dollarsBillions(total - published)],
        ['Published total plus instrument discrepancy', dollarsBillions(published + discrepancy)],
      ];
    },
  },
} satisfies Record<string, Demo>;

export const macroSignalExhibits = [
  {
    id: 'macro-auction-absorption', catalogTitle: 'Treasury auction absorption', area: 'Economics',
    basis: 'Observed auction and conditional shifts',
    question: 'What made this 10-year auction look normal?',
    result: 'Below-average bid coverage was offset by a smaller dealer share, leaving the November 10, 2026 stress score at +0.067σ.',
    method: 'Measure lower bid coverage, higher dealer share and wider accepted-yield dispersion against their preceding 36 valid 10-year auctions. Average the three signed standard scores.',
    limit: 'The stresses are relative to the same tenor’s history. Yield dispersion is the high minus median accepted yield. Measuring a when-issued tail requires a separate market quote.',
    source: ['Treasury’s auction results and data dictionary', 'https://fiscaldata.treasury.gov/datasets/treasury-securities-auctions-data/treasury-securities-auctions-data-updated'],
  },
  {
    id: 'macro-dollar-funding', catalogTitle: 'Domestic and offshore dollar funding stress', area: 'Economics',
    basis: 'Three archived funding snapshots',
    question: 'How did the 2019 repo spike compare with March 2020?',
    result: 'The offshore proxy averaged 28.55 on September 20, 2019 and 99.86 on March 27, 2020.',
    method: 'Rank swap line usage, broad dollar momentum and the financial commercial paper spread against their prior-year histories. Average those ranks and show the seven-day peak domestic repo spread separately.',
    limit: 'Swap use also reflects policy and facility design. These proxy ranks give no direct EUR or JPY cross-currency basis reading or calibrated probability of stress.',
    source: ['Federal Reserve report on March 2020 funding stress', 'https://www.federalreserve.gov/publications/2020-may-financial-stability-report-overview.htm'],
  },
  {
    id: 'macro-sectoral-balances', catalogTitle: 'US sectoral financial balances', area: 'Economics',
    basis: 'Published Z.1 transactions and illustrative edits',
    question: 'Do the six financial sectors reconcile?',
    result: 'The Q2 2026 sector sum was $95.247 billion, within $1 million of the published all-sector total.',
    method: 'Add net lending and subtract net borrowing across households, businesses, governments, financial sectors and the rest of the world. Check the result against the published total and show the instrument discrepancy separately.',
    limit: 'Flows are quarterly and not seasonally adjusted. Editing a sector changes the illustrative reconciliation gap while the source figures stay fixed.',
    source: ['Federal Reserve Z.1 transactions matrix', 'https://www.federalreserve.gov/releases/z1/current/html/default.htm'],
  },
] as const;
