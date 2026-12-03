import { input, number, select, type Demo } from './model-demo-types.ts';

const usdCents = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const cash = (cents: number) => usdCents.format(cents / 100);
const charge = (amount: number, bps: number) => Math.ceil(amount * bps / 10000);

export const defiRiskDemos = {
  'shared-collateral': {
    chart: 'Debt outcomes across eligible positions (USD)',
    controls: [
      input('oracle', 'Oracle collateral price (USD per lot)', 100, 50, 150, 1),
      input('secondTier', 'Lots available at the second bid', 3, 0, 10, 1),
    ],
    note: 'Three positions each hold five lots, with debts of $490, $490 and $400 in that order. A position enters liquidation when 80% of its oracle-marked collateral falls below debt. All eligible positions compete for the same five lots at $90 and your chosen number at $60.',
    calculate: ({ oracle, secondTier }) => {
      const thresholdValue = 5 * Number(oracle) * 80;
      const tiers = [{ lots: 5, price: 9000 }, { lots: Number(secondTier), price: 6000 }];
      let recovered = 0;
      let exhausted = 0;
      let unresolved = 0;
      let eligible = 0;
      for (const debt of [49000, 49000, 40000]) {
        if (thresholdValue >= debt) continue;
        eligible += 1;
        let lots = 5;
        let remainingDebt = debt;
        for (const tier of tiers) {
          const sold = Math.min(lots, tier.lots, Math.ceil(remainingDebt / tier.price));
          tier.lots -= sold;
          lots -= sold;
          remainingDebt = Math.max(0, remainingDebt - sold * tier.price);
        }
        recovered += debt - remainingDebt;
        if (lots === 0) exhausted += remainingDebt;
        else unresolved += remainingDebt;
      }
      return [
        ['Recovered debt', cash(recovered), recovered / 100],
        ['Shortfall after selling all collateral', cash(exhausted), exhausted / 100],
        ['Unresolved debt with collateral remaining', cash(unresolved), unresolved / 100],
        ['Eligible positions', number.format(eligible)],
      ];
    },
  },
  'cash-and-carry': {
    chart: 'Margin call and available top-up cash (USD)',
    controls: [
      select('lots', 'Spot and futures position size', ['2', 'Two lots'], ['1', 'One lot']),
      input('topup', 'Cash available for a margin call (USD)', 20000, 0, 30000, 0.01),
    ],
    note: 'Both legs close together. Entry and exit consume one lot per price level. The futures margin starts at $40,000, with a $34,000 maintenance threshold. Spot costs 10 basis points per trade and futures cost 5.',
    calculate: ({ lots, topup }) => {
      const size = Number(lots);
      const topupCash = Math.round(Number(topup) * 100);
      const secondLevel = (size - 1) * 1000;
      const spotEntry = size * 5001000 + secondLevel;
      const futureEntry = size * 5199000 - secondLevel;
      const margin = 4000000 + futureEntry - size * 5600000;
      const marginCall = margin < 3400000 ? 4000000 - margin : 0;
      const earlyExit = marginCall > topupCash;
      const spotExit = size * (earlyExit ? 5399000 : 5099000) - secondLevel;
      const futureExit = size * (earlyExit ? 5601000 : 5106000) + secondLevel;
      const fees = charge(spotEntry, 10) + charge(spotExit, 10) +
        charge(futureEntry, 5) + charge(futureExit, 5);
      const pnl = spotExit - spotEntry + futureEntry - futureExit - fees;
      return [
        ['Margin call', cash(marginCall), marginCall / 100],
        ['Available top-up cash', cash(topupCash), topupCash / 100],
        ['Net realized P&L', cash(pnl)],
        ['Entry spread at executable prices', cash(futureEntry - spotEntry)],
        ['Total trading fees', cash(fees)],
        ['Exit', earlyExit ? 'Forced after unfunded margin call' : 'Scheduled exit'],
      ];
    },
  },
  'rwa-cash-routes': {
    chart: 'Expected proceeds by the selected deadline (USD equivalent)',
    controls: [
      select('time', 'Request time (Eastern)', ['795', '1:15 p.m.'], ['805', '1:25 p.m.'], ['780', '1:00 p.m.'], ['765', '12:45 p.m.']),
      select('deadline', 'Funding deadline (Eastern)', ['1020', '5:00 p.m.'], ['840', '2:00 p.m.'], ['810', '1:30 p.m.']),
      input('haircut', 'Collateral haircut (%)', 20, 0, 60, 1),
      select('buyer', 'Peer buyer eligibility', ['verified', 'Verified for this scenario'], ['unknown', 'Unverified']),
    ],
    note: 'Test each route on its own against a $5,000 cash target. The holder is eligible for fund redemption. USDC is valued at par without conversion time. The synthetic peer bid appears at 1:10 p.m. and expires after ten minutes.',
    calculate: ({ time, deadline, haircut, buyer }) => {
      const now = Number(time);
      const due = Number(deadline);
      const usdAmount = now < 780 && now + 120 <= due ? 1000 * 1100 - 250 : 0;
      const usdcGross = 400 * 1100;
      const usdcAmount = now + 10 <= due ? usdcGross - charge(usdcGross, 25) : 0;
      const bidAvailable = buyer === 'verified' && now >= 790 && now <= 800;
      const bidGross = 300 * 1075;
      const bidNet = bidGross - charge(bidGross, 30) - 500;
      const sale = bidAvailable && now + 30 <= due ? bidNet : 0;
      const guaranteedSale = bidAvailable && now + 60 <= due ? bidNet : 0;
      const advance = Math.floor(500 * 1100 * (100 - Number(haircut)) / 100);
      const collateral = now + 45 <= due ? advance - charge(advance, 100) - 250 : 0;
      return [
        ['Fund redemption via USD', cash(usdAmount), usdAmount / 100],
        ['Fund redemption via USDC', cash(usdcAmount), usdcAmount / 100],
        ['Restricted peer-to-peer sale', cash(sale), sale / 100],
        ['Collateral advance net of fees', cash(collateral), collateral / 100],
        ['USDC redemption gap against target', cash(Math.max(0, 500000 - usdcAmount))],
        ['Peer sale guaranteed under scenario terms', cash(guaranteedSale)],
        ['Gross debt if collateral advance settles by deadline', cash(collateral ? advance : 0)],
      ];
    },
  },
} satisfies Record<string, Demo>;

export const defiRiskExhibits = [
  {
    id: 'shared-collateral', catalogTitle: 'Shared collateral liquidation', area: 'DeFi', basis: 'Synthetic collateral and bids',
    question: 'How much debt survives when multiple borrowers draw on the same order book?',
    result: '$630 recovered, $40 shortfall after exhaustion and $310 unresolved with collateral remaining',
    method: 'Check eligibility at the oracle price, then sell collateral in position order through shared bid tiers. Classify residual debt by whether collateral is exhausted.',
    limit: 'Oracle prices, debt balances and executable depth are illustrative. The position order is fixed and the model assumes lenders can sell at the specified tier prices.',
  },
  {
    id: 'cash-and-carry', catalogTitle: 'Executable crypto cash-and-carry', area: 'Crypto risk', basis: 'Synthetic spot and futures books',
    question: 'Can the hedge survive a margin call before the price spread closes?',
    result: '$3,474.94 at scheduled exit, or a $436.01 loss when the two-lot margin call cannot be funded',
    method: 'Buy spot at asks and sell futures at bids. Size both legs against displayed depth. Check variation margin during the price move and close at the applicable exit book.',
    limit: 'Prices, depth and account thresholds are illustrative. The cash model assumes an immediate paired unwind and excludes financing costs.',
    source: ['CME futures variation margin and settlement', 'https://www.cmegroup.com/education/articles-and-reports/can-cme-bitcoin-futures-be-used-effectively-by-crypto-fund-managers.html'],
  },
  {
    id: 'rwa-cash-routes', catalogTitle: 'Tokenized asset redemption and collateral', area: 'Tokenized assets', basis: 'Published terms and synthetic routes',
    question: 'Which route can raise cash after the USD redemption cutoff?',
    result: 'At 1:15 p.m., USD misses the same-day cutoff and modeled USDC redemption yields $4,389',
    method: 'Check each route against its cutoff, eligibility, price age and payout deadline. Estimate proceeds after fees and collateral haircuts. A collateral advance creates debt and the routes compete for the same shares.',
    limit: 'The issuer publishes the USD cutoff and conditional USDC route. Fees, quotes, caps, delays and guarantees are illustrative. Peer-to-peer liquidity requires a permitted counterparty.',
    source: ['Superstate USTB eligibility and redemption terms', 'https://superstate.com/assets/ustb'],
  },
] as const;
