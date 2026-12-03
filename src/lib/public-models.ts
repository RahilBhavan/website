import { economicDemos } from './economic-model-demos.ts';
import { capitalDemos } from './capital-model-demos.ts';
import { onchainDemos } from './onchain-model-demos.ts';
import { bitcoinAccessDemos } from './bitcoin-access-model-demo.ts';
import { macroSignalDemos } from './macro-signal-model-demos.ts';
import { strategyCreditDemos } from './strategy-credit-model-demos.ts';
import { defiRiskDemos } from './defi-risk-model-demos.ts';
import { bitcoinDemos } from './bitcoin-model-demos.ts';
import { defiDemos } from './defi-model-demos.ts';
import { ethereumDemos } from './ethereum-model-demos.ts';
import { portfolioDemos } from './portfolio-model-demos.ts';
import { input, number, paymentFactor, percent, select, usd, type Demo, type Result } from './model-demo-types.ts';
import { additionalDemos } from './additional-model-demos.ts';

const usdCents = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const billions = (dollars: number) => '$' + number.format(dollars / 1e9) + 'B';

const btcPeriods = [
  { end: 'Dec 31, 2025', attributed: 1523226, scheduled: 19969815.625 },
  { end: 'Dec 31, 2024', attributed: 1051629, scheduled: 19803934.375 },
];
const redemptionDays = [
  { paid: 0, queued: 8e9, unsettled: 0 },
  { paid: 0, queued: 8e9, unsettled: 0 },
  { paid: 9.7e9, queued: 3.3e9, unsettled: 3.366e9 },
  { paid: 3.3e9, queued: 0, unsettled: 0 },
];
const marginChecks = [
  { cash: 53.4, maintenance: 34.6, transit: 100 },
  { cash: 0, maintenance: 0, transit: 0 },
  { cash: 53.4, maintenance: 0, transit: 100 },
  { cash: 0, maintenance: 0, transit: 0 },
];

function atomic(value: bigint, decimals: number): string {
  if (!decimals) return value.toLocaleString('en-US');
  const scale = 10n ** BigInt(decimals);
  const tail = (value % scale).toString().padStart(decimals, '0');
  return (value / scale).toLocaleString('en-US') + '.' + tail;
}

function debtRatio(growth: number, shock: number, years: number): number {
  let debt = 30298.28133869089;
  let gdp = 30478.0495;
  const rate = 0.04011812234925049 + shock / 10000;
  const primaryDeficitShare = 0.02096534362324827;
  for (let year = 0; year < years; year++) {
    gdp *= 1 + growth / 100;
    debt = debt * (1 + rate) + primaryDeficitShare * gdp;
  }
  return debt / gdp * 100;
}

const demos = {
  ...economicDemos,
  ...capitalDemos,
  ...onchainDemos,
  ...bitcoinAccessDemos,
  ...macroSignalDemos,
  ...strategyCreditDemos,
  ...defiRiskDemos,
  ...additionalDemos,
  ...bitcoinDemos,
  ...defiDemos,
  ...ethereumDemos,
  ...portfolioDemos,
  strategy: {
    chart: 'Funding at the cutoff (USD)',
    controls: [
      select('timing', 'Settlement', ['after', 'After the payment cutoff'], ['before', 'Before the payment cutoff']),
      input('shares', 'Preferred shares sold', 2500000, 1, 2500000, 1),
    ],
    note: 'Assumes $100 per share and a 0.50% fee. The payment shortfall without proceeds at the cutoff is $239,294,000 in this case.',
    calculate: ({ timing, shares }) => {
      const proceeds = Number(shares) * 99.5;
      const atCutoff = timing === 'before' ? proceeds : 0;
      return [['Net issuance proceeds', usdCents.format(proceeds)], ['Proceeds usable by the cutoff', usdCents.format(atCutoff), atCutoff],
        ['Principal unpaid at the cutoff', usdCents.format(Math.max(0, 239294000 - atCutoff)), Math.max(0, 239294000 - atCutoff)]];
    },
  },
  bitcoin: {
    chart: 'Attributed holdings and issuance upper bound (BTC)',
    controls: [select('cutoff', 'Filings available by', ['0', 'April 1, 2026'], ['1', 'April 1, 2025'])],
    note: 'The denominator is scheduled issuance, an upper bound. Each selection uses the corresponding year-end filing panel.',
    calculate: ({ cutoff }) => {
      const row = btcPeriods[Number(cutoff)] ?? btcPeriods[0];
      return [['Holdings date', row.end], ['Attributed BTC', number.format(row.attributed), row.attributed],
        ['Scheduled issuance upper bound', number.format(row.scheduled) + ' BTC', row.scheduled],
        ['Share of scheduled issuance', percent(row.attributed / row.scheduled * 100)]];
    },
  },
  ethereum: {
    chart: 'Posting fee components',
    controls: [select('unit', 'Fee unit', ['wei', 'Wei'], ['gwei', 'Gwei'], ['eth', 'ETH'])],
    note: 'The same six-blob Base posting is shown in each unit.',
    calculate: ({ unit }) => {
      const places = unit === 'eth' ? 18 : unit === 'gwei' ? 9 : 0;
      const suffix = unit === 'eth' ? 'ETH' : unit;
      return [
        ['Execution burned', atomic(199336763766000n, places) + ' ' + suffix, 199336763766000 / 10 ** places],
        ['Validator tip', atomic(5252100000000n, places) + ' ' + suffix, 5252100000000 / 10 ** places],
        ['Blob fee burned', atomic(405800226127872n, places) + ' ' + suffix, 405800226127872 / 10 ** places],
        ['Total posting fee', atomic(610389089893872n, places) + ' ' + suffix],
      ];
    },
  },
  macro: {
    chart: 'Debt as a share of GDP (%)',
    controls: [
      input('growth', 'Annual nominal GDP growth (%)', 4, 0, 10, 0.1),
      input('shock', 'Effective interest rate increase (basis points)', 100, 0, 500, 1),
      input('year', 'End fiscal year', 2030, 2026, 2030, 1),
    ],
    note: 'The FY2025 debt and GDP anchor stays fixed. Both paths use your growth rate and the same primary deficit as a share of GDP.',
    calculate: ({ growth, shock, year }) => {
      const years = Number(year) - 2025;
      const baseline = debtRatio(Number(growth), 0, years);
      const stressed = debtRatio(Number(growth), Number(shock), years);
      return [['Baseline debt-to-GDP', percent(baseline), baseline], ['Higher-rate debt-to-GDP', percent(stressed), stressed],
        ['Difference', (stressed - baseline).toFixed(2) + ' percentage points']];
    },
  },
  'crypto-risk': {
    chart: 'Redemption checkpoint (USD)',
    controls: [select('day', 'Scenario checkpoint', ['0', 'March 11, 2023'], ['1', 'March 12, 2023'],
      ['2', 'March 13, 2023'], ['3', 'March 14, 2023'])],
    note: 'The reserve disclosures anchor this replay. Orders and liquidations are simulated.',
    calculate: ({ day }) => {
      const row = redemptionDays[Number(day)] ?? redemptionDays[0];
      return [['End-of-day queue', billions(row.queued), row.queued], ['Paid that day', billions(row.paid), row.paid],
        ['Unsettled sale proceeds', billions(row.unsettled), row.unsettled]];
    },
  },
  credit: {
    chart: 'Refinance and owner funding (USD)',
    controls: [
      input('occupancy', 'Occupancy (%)', 82, 40, 100, 0.1),
      input('rate', 'Refinance interest rate (%)', 8, 0, 20, 0.1),
      input('cap', 'Property cap rate (%)', 8.5, 2, 20, 0.1),
    ],
    note: 'Holds the $1.16M payoff, 60% loan-to-value cap, 1.35× minimum coverage, 25-year amortization and 2% fee fixed.',
    calculate: ({ occupancy, rate, cap }) => {
      const payoff = 1160529.8292976632;
      const income = Number(occupancy) / 100 * 240000 - 84000;
      const payment = paymentFactor(Number(rate), 300);
      const value = income / (Number(cap) / 100);
      const ltvCap = value * 0.6;
      const coverageCap = income / (1.35 * 12 * payment);
      const gross = Math.min(payoff / 0.98, ltvCap, coverageCap);
      const net = gross * 0.98;
      const equity = Math.max(0, payoff - net);
      const constraint = gross >= payoff / 0.98 ? 'Payoff covered' : ltvCap <= coverageCap ? 'Loan-to-value cap' : 'Debt service coverage';
      return [['Net refinance proceeds', usd.format(net), net], ['Cash equity needed', usd.format(equity), equity],
        ['Binding condition', constraint]];
    },
  },
  portfolio: {
    chart: 'Venue A at the selected checkpoint (USD)',
    controls: [select('time', 'Checkpoint on Nov 9, 2022 (UTC)', ['0', '15:00 · First deadline'], ['1', '14:00 · Opening'],
      ['2', '15:30 · Collateral posted'], ['3', '16:00 · Transfer settled'])],
    note: 'Reads the after-action balances at each checkpoint in the hypothetical two-venue simulation.',
    calculate: ({ time }) => {
      const row = marginChecks[Number(time)] ?? marginChecks[0];
      return [['Venue A cash gap', usdCents.format(row.cash), row.cash], ['Venue A maintenance gap', usdCents.format(row.maintenance), row.maintenance],
        ['Transfer still in transit', usdCents.format(row.transit), row.transit]];
    },
  },
  tokenized: {
    chart: 'USDC transfer amounts',
    controls: [select('unit', 'Receipt units', ['token', 'Token amounts'], ['atomic', 'Atomic units'])],
    note: 'The manager payout and terminal transfer differ by seven USDC atomic units. The source does not attribute the difference.',
    calculate: ({ unit }) => {
      const places = unit === 'atomic' ? 0 : 6;
      const suffix = unit === 'atomic' ? ' atomic units' : '';
      return [['USTB burned', atomic(10236033n, places) + ' USTB' + suffix],
        ['Manager payout', atomic(115599031n, places) + ' USDC' + suffix, 115599031 / 10 ** places],
        ['Received by transaction sender', atomic(115599024n, places) + ' USDC' + suffix, 115599024 / 10 ** places],
        ['Unattributed difference', atomic(7n, places) + ' USDC' + suffix]];
    },
  },
} satisfies Record<string, Demo>;

export type DemoId = keyof typeof demos;

export function getDemo(id: string): Demo | undefined {
  return Object.entries(demos).find(([candidate]) => candidate === id)?.[1];
}

export function initialResult(demo: Demo): Result {
  return demo.calculate(Object.fromEntries(demo.controls.map(control => [
    control.name,
    control.kind === 'select' ? control.options[0].value : String(control.initial),
  ])));
}

export function plotScale(results: Result) {
  const peak = results.reduce<(typeof results)[number] | undefined>((largest, row) =>
    row[2] !== undefined && row[2] > (largest?.[2] ?? 0) ? row : largest, undefined);
  return { maximum: peak?.[2] ?? 0, label: peak ? 'Scale: 0 to ' + peak[1] : 'All plotted values are zero.' };
}
