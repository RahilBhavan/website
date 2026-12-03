import { input, percent, select, type Demo, type Result } from './model-demo-types.ts';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const usd = (value: number) => money.format(Math.abs(value) < 0.005 ? 0 : value);

type Positions = { btc: number; eth: number; equity: number; treasury: number; eur: number; cash: number };
type Move = { btc: number; eth: number; equity: number; yieldBps: number; eur: number };
type Carry = { duration: number; convexity: number; treasuryRate: number; cashRate: number; euroRate: number };

const handBook: Positions = {btc: 400, eth: 0, equity: 0, treasury: 300, eur: 500, cash: -200};
const handCarry: Carry = {duration: 5, convexity: 20, treasuryRate: .04, cashRate: .04, euroRate: .0365};

// Derived holdings from the final ledger row of the archived 2022 replay.
const yearEndBook: Positions = {
  btc: 137402.2797850346, eth: 66005.58334283893, equity: 231572.6304526362,
  treasury: 171268.67674609224, eur: 107380.81624707405, cash: -35373.59774011801,
};
const yearEndCarry: Carry = {duration: 8, convexity: 70, treasuryRate: .0388, cashRate: .0442, euroRate: 0};

function netAssetValue(book: Positions): number {
  return book.btc + book.eth + book.equity + book.treasury + book.eur + book.cash;
}

function mark(book: Positions, rates: Carry, move: Move, days: number) {
  const yearFraction = days / 365;
  const yieldMove = move.yieldBps / 10000;
  const treasuryMove = -rates.duration * yieldMove + rates.convexity * yieldMove ** 2 / 2;
  const financing = book.cash * (rates.cashRate + (book.cash < 0 ? .02 : 0)) * yearFraction;
  const euroCarry = rates.euroRate * yearFraction;
  const treasuryPnl = book.treasury * (treasuryMove + rates.treasuryRate * yearFraction);
  const eurPnl = book.eur * (euroCarry + move.eur + euroCarry * move.eur);
  const closed = {
    btc: book.btc * (1 + move.btc), eth: book.eth * (1 + move.eth),
    equity: book.equity * (1 + move.equity), treasury: book.treasury + treasuryPnl,
    eur: book.eur + eurPnl, cash: book.cash + financing,
  };
  return {closed, financing};
}

function navRows(opening: number, closing: number): Result {
  return [['Opening net asset value', usd(opening), opening], ['Closing net asset value', usd(closing), closing],
    ['Portfolio return', percent((closing / opening - 1) * 100)]];
}

// Invented prior joint BTC, 10-year-yield and EUR/USD moves. BTC and EUR use percentages. Yields use bp.
const training: [btcPct: number, yieldBps: number, eurPct: number][] = [
  [-7, 14, -2], [-2, 7, -1], [1, -2, .5], [2.5, 3, 1], [-4, 11, -1.5],
  [3, -9, 1.2], [-.5, 0, 0], [1.4, 3, .2], [-2.8, 8, -.7], [-5, 12, -.8],
  [4.1, -12, 1], [-3, 5, -.4], [.5, 8, -1], [1.2, 7, -.1], [-2, 4, .8],
  [5, -15, 2], [-8, 17, -2.2], [-4.4, 9, -.6], [1, -3, -.7], [2, -4, .6],
];

function tailRisk(losses: number[], confidencePercent: number) {
  const sorted = losses.slice().sort((left, right) => right - left);
  const tailHundredths = sorted.length * (100 - confidencePercent);
  const whole = Math.floor(tailHundredths / 100);
  const fraction = tailHundredths % 100 / 100;
  const tailSum = sorted.slice(0, whole).reduce((sum, current) => sum + current, 0);
  const weightedBoundary = fraction ? fraction * sorted[whole] : 0;
  return {
    valueAtRisk: sorted[whole],
    expectedShortfall: (tailSum + weightedBoundary) / (tailHundredths / 100),
  };
}

export const portfolioDemos = {
  'portfolio-replay': {
    chart: 'Net asset value over the replay (USD)',
    controls: [
      input('btc', 'BTC return (%)', 10, -80, 80, 1),
      input('fee', 'Trading fee (basis points)', 25, 0, 100, 1),
      select('rebalance', 'At the month turn', ['yes', 'Rebalance'], ['no', 'Hold positions']),
    ],
    note: 'Uses the Jan 31 to Feb 1 hand fixture. EUR/USD rises 10% and the 10-year yield rises 100 bp. Rebalancing restores 40% BTC, 50% EUR and 30% Treasury exposure before fees. Borrowing fills the cash shortfall.',
    calculate: ({btc, fee, rebalance}) => {
      const opening = netAssetValue(handBook);
      const {closed, financing} = mark(handBook, handCarry,
        {btc: Number(btc) / 100, eth: 0, equity: 0, yieldBps: 100, eur: .1}, 1);
      const gross = netAssetValue(closed);
      const target = {btc: gross * .4, eur: gross * .5, treasury: gross * .3};
      const turnover = rebalance === 'yes' ? Math.abs(target.btc - closed.btc)
        + Math.abs(target.eur - closed.eur) + Math.abs(target.treasury - closed.treasury) : 0;
      const cost = turnover * Number(fee) / 10000;
      const cash = rebalance === 'yes' ? gross - target.btc - target.eur - target.treasury - cost : closed.cash;
      return [...navRows(opening, gross - cost), ['BTC mark P&L', usd(closed.btc - handBook.btc)],
        ['EUR mark and carry', usd(closed.eur - handBook.eur)], ['Treasury mark and carry', usd(closed.treasury - handBook.treasury)],
        ['Cash financing cost', usd(-financing)], ['Gross traded notional', usd(turnover)],
        ['Trading cost', usd(cost)], ['Closing cash balance', usd(cash)]];
    },
  },
  'portfolio-stress': {
    chart: 'Net asset value before and after stress (USD)',
    controls: [
      input('btc', 'BTC shock (%)', -30, -80, 40, 1),
      input('yieldMove', '10-year yield shock (basis points)', 100, -100, 300, 5),
      input('days', 'Stress horizon (calendar days)', 7, 1, 31, 1),
    ],
    note: 'Starts from the modeled Dec 30, 2022 book and holds positions fixed. ETH falls 40%, the equity index falls 15% and EUR/USD falls 10%. Financing uses the opening cash rate plus a 2 percentage point spread.',
    calculate: ({btc, yieldMove, days}) => {
      const opening = netAssetValue(yearEndBook);
      const {closed, financing} = mark(yearEndBook, yearEndCarry,
        {btc: Number(btc) / 100, eth: -.4, equity: -.15, yieldBps: Number(yieldMove), eur: -.1}, Number(days));
      const closing = netAssetValue(closed);
      return [...navRows(opening, closing), ['Total stress P&L', usd(closing - opening)],
        ['BTC mark P&L', usd(closed.btc - yearEndBook.btc)], ['Treasury mark and carry', usd(closed.treasury - yearEndBook.treasury)],
        ['Cash financing cost', usd(-financing)]];
    },
  },
  'portfolio-tail': {
    chart: 'One-day loss estimates (USD)',
    controls: [
      select('confidence', 'Confidence level', ['95', '95%'], ['92.5', '92.5%'], ['90', '90%'], ['80', '80%']),
      input('btc', 'Next-day BTC move (%)', -8, -40, 20, 1),
    ],
    note: 'Reprices the $1,000 hand book on 20 invented prior one-day moves. The next-day BTC move changes the evaluated loss only. The example holds the next-day EUR/USD and Treasury yield marks fixed.',
    calculate: ({confidence, btc}) => {
      const initial = netAssetValue(handBook);
      const loss = (move: Move) => initial - netAssetValue(mark(handBook, handCarry, move, 1).closed);
      const losses = training.map(([btcPct, yieldBps, eurPct]) => loss({
        btc: btcPct / 100, eth: 0, equity: 0, yieldBps, eur: eurPct / 100,
      }));
      const {valueAtRisk, expectedShortfall} = tailRisk(losses, Number(confidence));
      const nextLoss = loss({btc: Number(btc) / 100, eth: 0, equity: 0, yieldBps: 0, eur: 0});
      return [['Value at risk', usd(valueAtRisk), valueAtRisk], ['Expected shortfall', usd(expectedShortfall), expectedShortfall],
        ['Evaluated next-day loss', usd(nextLoss)], ['Value at risk breached', nextLoss > valueAtRisk ? 'Yes' : 'No']];
    },
  },
} satisfies Record<string, Demo>;

export const portfolioExhibits = [
  {
    id: 'portfolio-replay', catalogTitle: 'Cross-asset portfolio replay and attribution', area: 'Portfolio risk',
    basis: 'Observed marks and modeled positions',
    question: 'Which moves changed portfolio value?',
    result: 'The modeled $1 million book fell 32.17% in the 2022 replay',
    method: 'Align 249 archived marks and attribute BTC, ETH, equity, Treasury and currency moves separately from carry, borrowing and trading costs. The controls step through the hand-reconciled two-mark fixture.',
    limit: 'The archived marks come from different market clocks. The Treasury sleeve uses duration and convexity, and the interactive fixture uses invented marks.',
    source: ['FRED 10-year Treasury yield series', 'https://fred.stlouisfed.org/series/DGS10'],
  },
  {
    id: 'portfolio-stress', catalogTitle: 'Cross-asset portfolio stress', area: 'Portfolio risk',
    basis: 'Hypothetical shocks on a dated book',
    question: 'What does a joint shock do to the year-end book?',
    result: '$126,115 lost under the default seven-day stress',
    method: 'Apply separate price, rate and currency shocks to the archived replay’s Dec 30, 2022 closing holdings. Accrue carry and borrowing over the chosen horizon.',
    limit: 'The market moves are hypothetical. The model keeps positions fixed, omits forced sales and attaches no probability to the scenario.',
  },
  {
    id: 'portfolio-tail', catalogTitle: 'Portfolio VaR and expected shortfall', area: 'Portfolio risk',
    basis: 'Archived backtest and synthetic demo',
    question: 'How much can the worst days cost?',
    result: 'The archived 95% VaR was breached on 10 of 136 forecast days',
    method: 'Apply prior one-day market moves to the opening holdings. Take the empirical loss quantile and average the upper loss tail, weighting the last loss fractionally when needed. The next-day move is evaluated after the estimate is formed.',
    limit: 'The interactive sample contains 20 invented market moves. The archived backtest covers one market year and has the same breach count as its rolling-loss benchmark.',
  },
] as const;
