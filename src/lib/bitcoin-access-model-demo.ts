import { input, type Demo } from './model-demo-types.ts';

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const startingCash = 100000;
const openingPrice = 60000;

function cashInterest(balance: number, days: number) {
  return balance * Math.expm1(days * Math.log1p(0.04 / 365));
}

function fundedRoute(btc: number, exitPrice: number, etf: boolean, exitPremium: number) {
  const feeRate = etf ? 0.0005 : 0.001;
  const fixedFee = etf ? 0 : 20;
  const entryGross = btc * openingPrice * (etf ? 1.001 : 1);
  const committed = entryGross * (1 + feeRate) + fixedFee;
  const exitBtc = btc * (etf ? (1 - 0.0025 / 365) ** 4 : 1);
  const proceeds = exitBtc * exitPrice * (etf ? 1 + exitPremium : 1) * (1 - feeRate) - fixedFee;
  const unusedCash = startingCash - committed;
  const endingCash = unusedCash + proceeds + cashInterest(unusedCash, 7) + cashInterest(proceeds, etf ? 0 : 3);
  return { committed, endingCash };
}

export const bitcoinAccessDemos = {
  'bitcoin-access-settlement': {
    chart: 'Cash at the common settlement horizon (USD)',
    controls: [
      input('exposure', 'Starting exposure (BTC equivalent)', 1, 0.1, 1.5, 0.1),
      input('exit', 'Bitcoin price at exit (USD)', 64000, 10000, 150000, 100),
      input('premium', 'ETF exit premium or discount (%)', -0.05, -10, 10, 0.05),
    ],
    note: 'Both routes start with $100,000. The four-day case assumes spot cash settles on Friday and ETF cash settles Monday. Unused cash earns 4% annualized through Monday.',
    calculate: ({ exposure, exit, premium }) => {
      const spot = fundedRoute(Number(exposure), Number(exit), false, 0);
      const etf = fundedRoute(Number(exposure), Number(exit), true, Number(premium) / 100);
      const difference = etf.endingCash - spot.endingCash;
      return [
        ['Spot route ending cash', usd.format(spot.endingCash), spot.endingCash],
        ['ETF route ending cash', usd.format(etf.endingCash), etf.endingCash],
        ['Spot cash committed at entry', usd.format(spot.committed)],
        ['ETF cash committed at entry', usd.format(etf.committed)],
        ['ETF minus spot ending cash', usd.format(difference)],
      ];
    },
  },
} satisfies Record<string, Demo>;

export const bitcoinAccessExhibits = [{
  id: 'bitcoin-access-settlement', catalogTitle: 'Bitcoin access and settlement',
  area: 'Bitcoin', basis: 'Illustrative funded exposure',
  question: 'How do fees and cash settlement change the outcome of matching BTC exposures?',
  result: 'Compare spot and ETF cash at the same Monday horizon',
  method: 'Start from equal BTC exposure and charge each route’s opening premium, trading fees and ETF expense accrual. Reinvest cash only after the relevant settlement date.',
  limit: 'Uses the spot and ETF routes of the retained March 2026 scenario. Execution costs, prices and settlement assumptions are illustrative. Wrapped Bitcoin and futures are outside this comparison.',
}] as const;
