import { input, percent, select, type Demo, type Result } from './model-demo-types.ts';

const dollars = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', maximumFractionDigits: 0});
const cents = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'});
const decimal = new Intl.NumberFormat('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const millions = (value: number) => '$' + decimal.format(value) + 'M';

const preferredRoutes = {
  STRC: {close: 96.40, dividends: 12, dailyVolume: 215.1, atmCapacity: 17510.8},
  STRF: {close: 98.01, dividends: 10, dailyVolume: 8.2, atmCapacity: 1619.3},
};

// October 21, 2026 anchor and month-end fitted coefficients from STRC Rate Controller.
const controller = {
  btc: 84047.9, coveragePrice: 23889.916171390792, notionalMillions: 8598.2656,
  rate: 12, sofr: 3.88, horizonMonths: 24,
  log: {intercept: 15.747233262296485, slope: -5.986387590999899},
  distance: {intercept: 4.359922045141015, slope: 9.712066275522634},
};

function strcStress(btcMovePct: number, extraSpreadBps: number, form: 'log' | 'distance') {
  const btc = controller.btc * (1 + btcMovePct / 100);
  const coverage = btc / controller.coveragePrice;
  const fit = controller[form];
  const noFiniteRate = form === 'distance' && coverage <= 1;
  const variable = form === 'log' ? Math.log(coverage) : 1 / (coverage - 1);
  const yieldForPar = noFiniteRate ? Infinity : controller.sofr + fit.intercept + fit.slope * variable + extraSpreadBps / 100;
  const quotedPrice = (rate: number) => Math.min(101, 100 * rate / yieldForPar);
  const firstPrice = quotedPrice(controller.rate);
  let rate = controller.rate;
  let firstMonth: number | undefined;
  for (let month = 0; month <= controller.horizonMonths; month++) {
    const price = quotedPrice(rate);
    if (price >= 99 && firstMonth === undefined) firstMonth = month;
    if (month === controller.horizonMonths) break;
    const adjustment = price < 95 ? .50 : price < 99 ? .25 : price < 101 ? 0 : -.25;
    rate = adjustment === 0 ? rate : Math.max(rate + adjustment, rate - .25, controller.sofr);
  }
  return {firstPrice, firstMonth, rate, lastPrice: quotedPrice(rate), yieldForPar, noFiniteRate};
}

// SML-011 November 29, 2026 snapshot. Rank 2 notes share proceeds pro rata.
const waterfall = {
  btc: 852500, cash: 4520600000, price: 59938.8,
  claims: [
    ['Secured loans', 39894000], ['Convertible notes', 6713659000], ['STRF', 1283968900],
    ['STRC', 7352251500], ['STRE', 879083000], ['STRK', 1402074400], ['STRD', 1402422100],
  ] satisfies [string, number][],
};

export const capitalDemos = {
  'preferred-funding-window': {
    chart: 'Funding against the $100 million target (USD millions)',
    controls: [
      select('ticker', 'Preferred issuance route', ['STRC', 'STRC'], ['STRF', 'STRF']),
      input('treasury', '30-year Treasury yield move (basis points)', -75, -300, 300, 5),
      input('spread', 'Preferred spread move (basis points)', 200, -300, 500, 5),
      input('volume', 'Trading volume retained (%)', 50, 0, 100, 5),
      input('ceiling', 'Maximum annual dividend cost (%)', 13, 5, 25, .1),
    ],
    note: 'Uses the Nov 27, 2026 market inputs. Assumes five sessions, 10% participation and 50 bp commission. Each route is evaluated independently against the $100M net target.',
    calculate: ({ticker, treasury, spread, volume, ceiling}) => {
      const route = ticker === 'STRF' ? preferredRoutes.STRF : preferredRoutes.STRC;
      const baseYield = 100 * route.dividends / route.close;
      const requiredYield = baseYield + (Number(treasury) + Number(spread)) / 100;
      const currentPrice = 100 * route.dividends / requiredYield;
      const netAfterCommission = .995;
      const capacity = Math.min(route.atmCapacity, 5 * route.dailyVolume * .1 * Number(volume) / 100) * netAfterCommission;
      const cost = requiredYield / netAfterCommission;
      const withinCeiling = cost <= Number(ceiling);
      const raised = withinCeiling ? Math.min(100, capacity) : 0;
      return [
        ['Modeled net proceeds', millions(raised), raised],
        ['Funding gap', millions(100 - raised), 100 - raised],
        ['Volume-limited net capacity before cost gate', millions(capacity)],
        ['Annual dividend cost per net dollar', percent(cost)],
        ['Implied preferred share price', cents.format(currentPrice)],
        ['Carry requirement', withinCeiling ? 'Within the assumed limit' : 'Above the assumed limit'],
      ];
    },
  },
  'strc-rate-stress': {
    chart: 'Modeled STRC share price at two checkpoints (USD)',
    controls: [
      input('btc', 'Permanent Bitcoin price move (%)', -40, -90, 50, 1),
      input('spread', 'Additional credit spread shock (basis points)', 0, -300, 500, 5),
      select('form', 'BTC-to-spread relationship', ['log', 'Log of coverage'], ['distance', 'Distance from 1× coverage']),
    ],
    note: 'Starts at the October 21, 2026 model anchor. Holds SOFR at 3.88% and STRC notional at $8.60B. Applies the stated-tier proxy for 24 months with a $101 modeled price cap.',
    calculate: ({btc, spread, form}) => {
      const result = strcStress(Number(btc), Number(spread), form === 'distance' ? 'distance' : 'log');
      return [
        ['Share price immediately after shock', cents.format(result.firstPrice), result.firstPrice],
        ['Share price after 24 months', cents.format(result.lastPrice), result.lastPrice],
        ['Rate required for $100', result.noFiniteRate ? 'No finite rate' : result.yieldForPar.toFixed(3) + '%'],
        ['Months to the $99 band', result.firstMonth === undefined ? 'More than 24' : String(result.firstMonth)],
        ['Annual dividend at the required rate', result.noFiniteRate ? 'No finite amount' :
          millions(controller.notionalMillions * result.yieldForPar / 100)],
        ['Modeled rate at month 24', percent(result.rate)],
      ];
    },
  },
  'liquidation-waterfall': {
    chart: 'Recovery as a percentage of each stated claim',
    controls: [
      input('drawdown', 'Bitcoin drawdown from the reference close (%)', 80, 0, 100, 1),
      input('haircut', 'Additional haircut on Bitcoin proceeds (%)', 5, 0, 50, 1),
    ],
    note: 'Uses the Nov 29, 2026 snapshot with 852,500 BTC, a $59,938.80 BTC mark and $4.52B of combined USD Cash and Reserve. The model allocates stressed assets by claim rank.',
    calculate: ({drawdown, haircut}) => {
      const price = waterfall.price * (1 - Number(drawdown) / 100);
      const assets = waterfall.cash + waterfall.btc * price * (1 - Number(haircut) / 100);
      let remaining = assets;
      const rows: Result = waterfall.claims.map(([name, claim]) => {
        const paid = Math.min(remaining, claim);
        remaining -= paid;
        const recovery = paid / claim * 100;
        return [name, percent(recovery), recovery];
      });
      return [...rows, ['Bitcoin price before sale haircut', dollars.format(price)],
        ['Assets available for the modeled claims', dollars.format(assets)],
        ['Common equity residual', dollars.format(remaining)]];
    },
  },
} satisfies Record<string, Demo>;

export const capitalExhibits = [
  {
    id: 'preferred-funding-window', catalogTitle: 'Strategy preferred funding window', area: 'Strategy financing',
    basis: 'Dated market inputs and funding scenarios',
    question: 'Can a Treasury rally still close the preferred funding window?',
    result: 'STRC misses the $100M target when spreads rise 200 bp despite a 75 bp Treasury rally',
    method: 'Add Treasury and preferred spread moves to current yield. Compare dividend cost with a carry ceiling and cap net proceeds using trading volume and remaining ATM authorization.',
    limit: 'The price, capacity and proceeds are modeled. The calculation assumes fixed dividends and omits price impact and settlement timing.',
    source: ['Strategy November 30 8-K', 'https://www.sec.gov/Archives/edgar/data/1050446/000119312526480940/mstr-20261130.htm'],
  },
  {
    id: 'strc-rate-stress', catalogTitle: 'STRC rate rule and stress test', area: 'Strategy financing',
    basis: 'October 2026 anchor and modeled shocks',
    question: 'What rate does the model need to bring STRC back to $100?',
    result: '15.155% required after a 40% BTC decline in the log-spread case',
    method: 'Reprice STRC as a perpetual preferred. Apply the fitted spread curve to shocked BTC and then iterate the stated dividend adjustment tiers for 24 months.',
    limit: 'The framework is discretionary. The assumed spread response and modeled price cap do not guarantee a reset or a market price.',
    source: ['Strategy February 5 dividend framework filing', 'https://www.sec.gov/Archives/edgar/data/1050446/000105044626000012/mstr-20260205.htm'],
  },
  {
    id: 'liquidation-waterfall', catalogTitle: 'Liquidation waterfall', area: 'Strategy financing',
    basis: 'Filed claim stack and hypothetical liquidation',
    question: 'Which claims absorb losses as Bitcoin proceeds fall?',
    result: 'STRC recovers 84.21% in the 80% BTC drawdown and 5% sale-haircut case',
    method: 'Haircut Bitcoin sale proceeds and add reported cash. Pay secured loans and then convertible notes before preferred shares. The notes share their rank pro rata.',
    limit: 'Uses the simplified November 29 claim stack. Software assets, other operating liabilities, tax and wind-down costs are omitted.',
    source: ['Strategy November 30 8-K', 'https://www.sec.gov/Archives/edgar/data/1050446/000119312526480940/mstr-20261130.htm'],
  },
] as const;
