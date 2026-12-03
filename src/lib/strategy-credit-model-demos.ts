import { input, percent, select, type Demo } from './model-demo-types.ts';

const dollars = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', maximumFractionDigits: 0});
const decimal = new Intl.NumberFormat('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const millions = (amount: number) => (amount < 0 ? '-' : '') + '$' + decimal.format(Math.abs(amount)) + 'M';
const billions = (amount: number) => (amount < 0 ? '-' : '') + '$' + decimal.format(Math.abs(amount)) + 'B';

// November 23–29, 2026 transaction and week-end cash from Strategy's November 30 8-K.
const repurchase = {cost: 227100000, shares: 2316243, cashAfter: 810600000};

// Frozen October 2026 state from fve.simulate.state().
const earnings = {
  openingFairValue: 70820000000, openingCost: 63950000000, closingCost: 64020000000,
  closingBtc: 848517, blendedDeferredTax: .28718147284077544, otherIncome: -14805500,
  priorThree: -1747103500, priorThreeAfterPreferred: -2777952500, quarterlyPreferred: 400661000,
};

function quarterEarnings(price: number, afterPreferred: boolean) {
  const fairValue = earnings.closingBtc * price;
  const gain = fairValue - earnings.openingFairValue - (earnings.closingCost - earnings.openingCost);
  const changeInTaxableGain = Math.max(fairValue - earnings.closingCost, 0)
    - Math.max(earnings.openingFairValue - earnings.openingCost, 0);
  const deferredTax = changeInTaxableGain * earnings.blendedDeferredTax;
  const quarter = gain - deferredTax + earnings.otherIncome - (afterPreferred ? earnings.quarterlyPreferred : 0);
  const trailing = quarter + (afterPreferred ? earnings.priorThreeAfterPreferred : earnings.priorThree);
  return {gain, deferredTax, quarter, trailing};
}

function earningsThreshold(afterPreferred: boolean): number {
  let low = 1000;
  let high = 1000000;
  while (high - low > 1) {
    const mid = (low + high) / 2;
    const {quarter, trailing} = quarterEarnings(mid, afterPreferred);
    if (quarter > 0 && trailing > 0) high = mid;
    else low = mid;
  }
  return high;
}

// Apple FY2024 filing amounts in USD millions and Credit Economics Lab case assumptions.
const apple = {revenue: 391035, operatingIncome: 123216, depreciation: 11445, capex: 9447, netCash: 50021};
const caseAssumptions = {tax: .21, incrementalWorkingCapital: .05, terminalCapex: .035, years: 5};

function appleEquity(growth: number, wacc: number, terminalGrowth: number): number {
  const operatingCashRate = (apple.operatingIncome * (1 - caseAssumptions.tax) + apple.depreciation) / apple.revenue;
  let revenue = apple.revenue;
  let discountedCash = 0;
  for (let year = 1; year <= caseAssumptions.years; year++) {
    const nextRevenue = revenue * (1 + growth);
    const cashFlow = nextRevenue * (operatingCashRate - apple.capex / apple.revenue)
      - (nextRevenue - revenue) * caseAssumptions.incrementalWorkingCapital;
    discountedCash += cashFlow / (1 + wacc) ** year;
    revenue = nextRevenue;
  }
  const terminalCashFlow = revenue * ((1 + terminalGrowth) * (operatingCashRate - caseAssumptions.terminalCapex)
    - terminalGrowth * caseAssumptions.incrementalWorkingCapital);
  const discountedTerminalValue = terminalCashFlow / (wacc - terminalGrowth) / (1 + wacc) ** caseAssumptions.years;
  return discountedCash + discountedTerminalValue + apple.netCash;
}

function reverseGrowth(target: number, wacc: number, terminalGrowth: number): number | undefined {
  let low = -.5;
  let high = .5;
  if (target < appleEquity(low, wacc, terminalGrowth) || target > appleEquity(high, wacc, terminalGrowth)) return;
  for (let step = 0; step < 55; step++) {
    const midpoint = (low + high) / 2;
    if (appleEquity(midpoint, wacc, terminalGrowth) < target) low = midpoint;
    else high = midpoint;
  }
  return (low + high) / 2;
}

export const strategyCreditDemos = {
  'strc-cash-carry': {
    chart: 'Annual cash flows (USD millions)',
    controls: [
      input('dividend', 'Annual STRC dividend per share (USD)', 12, 0, 20, .25),
      input('cashYield', 'Cash yield (%)', 4, 0, 20, .25),
      input('cashFloor', 'Illustrative cash floor (USD millions)', 750, 0, 1200, 1),
    ],
    note: 'The filing reported $227.1M spent to repurchase 2,316,243 shares and $810.6M in USD Cash after the purchase. The reserve is a separate balance.',
    calculate: ({dividend, cashYield, cashFloor}) => {
      const avoided = repurchase.shares * Number(dividend);
      const foregone = repurchase.cost * Number(cashYield) / 100;
      const floor = Number(cashFloor) * 1000000;
      return [
        ['Annual dividends avoided', millions(avoided / 1e6), avoided / 1e6],
        ['Annual cash interest forgone', millions(foregone / 1e6), foregone / 1e6],
        ['Annual net carry change', millions((avoided - foregone) / 1e6)],
        ['Break-even cash yield', percent(avoided / repurchase.cost * 100)],
        ['Cash headroom above the assumed floor', millions((repurchase.cashAfter - floor) / 1e6)],
      ];
    },
  },
  'bitcoin-fair-value': {
    chart: 'Quarter-end Bitcoin price and modeled threshold (USD per BTC)',
    controls: [
      input('price', 'Quarter-end Bitcoin price (USD)', 87000, 30000, 160000, 100),
      select('basis', 'Earnings basis', ['net', 'GAAP net income'], ['after', 'After preferred dividends sensitivity']),
    ],
    note: 'October 2026 model vintage for December 31, 2026. The screen requires positive earnings for the quarter and the last four quarters combined. The holdings, cost and other income assumptions stay fixed.',
    calculate: ({price, basis}) => {
      const close = Number(price);
      const afterPreferred = basis === 'after';
      const result = quarterEarnings(close, afterPreferred);
      const threshold = earningsThreshold(afterPreferred);
      const passes = result.quarter > 0 && result.trailing > 0;
      return [
        ['Assumed Bitcoin close', dollars.format(close), close],
        ['Modeled earnings-screen threshold', dollars.format(threshold), threshold],
        ['Bitcoin fair-value gain or loss', billions(result.gain / 1e9)],
        ['Modeled deferred tax change', billions(result.deferredTax / 1e9)],
        ['Quarterly earnings on selected basis', billions(result.quarter / 1e9)],
        ['Trailing-four-quarter earnings on selected basis', billions(result.trailing / 1e9)],
        ['Modeled earnings screen', passes ? 'Both earnings tests pass' : 'At least one earnings test fails'],
      ];
    },
  },
  'corporate-reverse-dcf': {
    chart: 'Equity value in the illustrative DCF (USD billions)',
    controls: [
      input('target', 'Target equity value (USD billions)', 3000, 500, 7000, 10),
      input('wacc', 'Weighted average cost of capital (%)', 8.5, 6, 15, .1),
      input('terminalGrowth', 'Terminal growth (%)', 2.5, 0, 4, .1),
    ],
    note: 'Uses Apple’s FY2024 filing as the anchor. The base case grows revenue at 4% for five years and holds operating margins, tax assumptions and the historical net cash bridge fixed.',
    calculate: ({target, wacc, terminalGrowth}) => {
      const targetBillions = Number(target);
      const discountRate = Number(wacc) / 100;
      const perpetuity = Number(terminalGrowth) / 100;
      const base = appleEquity(.04, discountRate, perpetuity) / 1000;
      const growth = reverseGrowth(targetBillions * 1000, discountRate, perpetuity);
      return [
        ['Equity value at 4% annual growth', billions(base), base],
        ['Target equity value', billions(targetBillions), targetBillions],
        ['Implied annual revenue growth', growth === undefined ? 'Outside the −50% to 50% model range' : percent(growth * 100)],
        ['Filing net cash bridge', billions(apple.netCash / 1000)],
      ];
    },
  },
} satisfies Record<string, Demo>;

export const strategyCreditExhibits = [
  {
    id: 'strc-cash-carry', catalogTitle: 'STRC buyback cash carry', area: 'Strategy financing',
    basis: 'Reported transaction and carry assumptions',
    question: 'How much annual carry did the STRC buyback change?',
    result: '$18.71 million more annual carry at a 4% cash yield and $12 payout',
    method: 'Compare the annual dividends avoided on 2,316,243 shares with the interest forgone on $227.1 million of cash. Check the remaining cash against an illustrative floor.',
    limit: 'The cash yield and future STRC dividends are assumptions. The annualized calculation excludes tax, liquidity needs, and changes in execution and payout terms.',
    source: ['Strategy November 30 8-K', 'https://www.sec.gov/Archives/edgar/data/1050446/000119312526480940/mstr-20261130.htm'],
  },
  {
    id: 'bitcoin-fair-value', catalogTitle: 'Bitcoin fair-value earnings bridge', area: 'Strategy financing',
    basis: 'Filed holdings and conditional earnings',
    question: 'How much does the Bitcoin close move modeled earnings?',
    result: 'About $86,459 per BTC to pass both modeled net-income tests',
    method: 'Bridge opening and closing Bitcoin fair value, cost basis and deferred taxes. Compare the modeled quarter with the sum of four quarters, including preliminary Q3 figures available at the October vintage.',
    limit: 'This is an earnings-condition screen, with no estimate of index selection. The six-quarter model had $326.77 million mean absolute net-income error. After-preferred treatment is a sensitivity.',
    source: ['Strategy June 2026 10-Q', 'https://www.sec.gov/Archives/edgar/data/1050446/000105044626000044/mstr-20260630.htm'],
  },
  {
    id: 'corporate-reverse-dcf', catalogTitle: 'Corporate DCF, reverse DCF and refinancing', area: 'Credit and real estate',
    basis: 'Apple FY2024 filing and valuation scenario',
    question: 'What annual growth does a $3 trillion target imply?',
    result: '16.87% implied annual growth in the reference case',
    method: 'Discount five years of unlevered cash flows and a terminal value. Add the filing net cash bridge, then solve for the constant near-term growth rate that reaches the chosen equity target.',
    limit: 'This is a reverse valuation scenario. Margins and cash-flow ratios are held constant, and the discount rate and terminal growth are assumptions.',
    source: ['Apple FY2024 Form 10-K', 'https://www.sec.gov/Archives/edgar/data/320193/000032019324000123/aapl-20240928.htm'],
  },
] as const;
