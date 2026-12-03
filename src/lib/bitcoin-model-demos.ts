import { input, number, usd, type Demo } from './model-demo-types.ts';

// Opening fleet and block-production assumptions from mining_stress.json.
// Power and spot inputs change the opening day's production economics only.
function miningDay(spot: number, electricity: number, curtailment: number) {
  const running = 1 - curtailment / 100;
  const btc = 86400 * 1e15 / (1e14 * 2 ** 32) * (3.125 + 0.1) * 100 * running;
  const cost = 100 * 30 * 24 * running * electricity + 750;
  return { btc, cost, revenue: btc * spot };
}

// Commercial pool from inventory.json. Existing BTC is assigned once within its
// custody and encumbrance bucket. The other pool is outside this calculator.
function commercialInventory(spot: number, turnover: number, haircut: number) {
  const reserve = 1e6 / spot;
  const settlement = 500000 * turnover * 1.5 / spot;
  const unencumbered = Math.max(reserve, settlement);
  const pledged = 1e6 / (1 - haircut / 100) / spot;
  return { unencumbered, pledged, additional: Math.max(0, unencumbered - 12) + Math.max(0, pledged - 5) };
}

export const bitcoinDemos = {
  'mining-economics': {
    chart: 'Daily proceeds and operating cost (USD)',
    controls: [
      input('spot', 'Assumed Bitcoin price (USD)', 60000, 10000, 250000, 1000),
      input('power', 'Electricity price (USD per kWh)', 0.04, 0, 0.5, 0.001),
      input('curtailment', 'Operating time curtailed (%)', 0, 0, 100, 1),
    ],
    note: 'Uses a synthetic 100 PH/s fleet at 30 J/TH, difficulty of 100 trillion, and $750 daily fixed costs. No curtailment credit is assumed.',
    calculate: ({ spot, power, curtailment }) => {
      const { btc, cost, revenue } = miningDay(Number(spot), Number(power), Number(curtailment));
      return [
        ['Mining proceeds', usd.format(revenue), revenue],
        ['Operating costs', usd.format(cost), cost],
        ['Net operating cash', usd.format(revenue - cost)],
        ['Expected BTC mined', btc.toFixed(4) + ' BTC'],
        ['Break-even BTC price', btc > 0 ? usd.format(cost / btc) : 'Unavailable when mining stops'],
      ];
    },
  },
  'bitcoin-inventory': {
    chart: 'Commercial inventory required by use (BTC)',
    controls: [
      input('spot', 'Assumed Bitcoin price (USD)', 50000, 10000, 250000, 1000),
      input('turnover', 'Settlement turnover (days)', 2, 0.5, 10, 0.5),
      input('haircut', 'Collateral haircut (%)', 20, 0, 80, 1),
    ],
    note: 'This commercial pool has a $1M reserve target, $500,000 in daily settlement, a 1.5× settlement buffer and $1M collateral exposure. It already holds 12 free and 5 pledged BTC.',
    calculate: ({ spot, turnover, haircut }) => {
      const { unencumbered, pledged, additional } = commercialInventory(Number(spot), Number(turnover), Number(haircut));
      return [
        ['Unencumbered inventory', number.format(unencumbered) + ' BTC', unencumbered],
        ['Pledged inventory', number.format(pledged) + ' BTC', pledged],
        ['Additional inventory required', number.format(additional) + ' BTC'],
      ];
    },
  },
} satisfies Record<string, Demo>;

export const bitcoinExhibits = [
  {
    id: 'mining-economics', catalogTitle: 'Bitcoin mining treasury and hedging',
    area: 'Bitcoin mining', basis: 'Single-day synthetic fleet',
    question: 'What Bitcoin price covers the miner’s operating costs?',
    result: 'Change power cost, spot price or downtime to see the daily cash result',
    method: 'Estimate daily production from the fleet’s effective hash rate, network difficulty and assumed reward. Use electricity and fixed costs to compute the break-even price.',
    limit: 'This is the production component of the mining treasury model. Financing, equipment replacement and the hedge are outside this example.',
  },
  {
    id: 'bitcoin-inventory', catalogTitle: 'Bitcoin monetary inventory',
    area: 'Bitcoin inventory', basis: 'Synthetic commercial settlement pool',
    question: 'How much BTC does a settlement and collateral pool need?',
    result: 'See how turnover and collateral haircuts change required inventory',
    method: 'Share reserve and settlement capacity in the unencumbered bucket. Account for pledged collateral separately, then subtract existing BTC in each bucket.',
    limit: 'This estimates inventory at the selected price for one hypothetical pool. It does not estimate market-wide demand or Bitcoin’s fair value.',
  },
] as const;
