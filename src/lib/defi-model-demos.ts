import { input, number, select, usd, type Demo } from './model-demo-types.ts';

const q128 = 1n << 128n;
const token1 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 });

export const defiDemos = {
  'token-flows': {
    chart: 'Opening and closing treasury cash (USD)',
    controls: [
      input('subsidy', 'January cash subsidies (USD)', 2500, 0, 15000, 500),
      input('burnOutflow', 'January burn-linked cash outflow (USD)', 5000, 0, 25000, 500),
    ],
    note: 'This two-month example starts with $100,000 cash. The protocol collects $32,000 after provider shares, pays $10,000 in direct costs and distributes $6,000 to holders. It receives $7,500 in external funding.',
    calculate: ({ subsidy, burnOutflow }) => {
      const openingCash = 100000;
      const netFeeRevenue = 32000;
      const cashSubsidies = Number(subsidy);
      const burnCash = Number(burnOutflow);
      const retained = netFeeRevenue - 10000 - cashSubsidies - 6000 - burnCash;
      const closingCash = openingCash + retained + 7500;
      return [
        ['Opening treasury cash', usd.format(openingCash), openingCash],
        ['Closing treasury cash', usd.format(closingCash), closingCash],
        ['Cash retained after costs and allocations', usd.format(retained)],
        ['Cash paid to holders', usd.format(6000)],
        ['Burn-linked cash outflow', usd.format(burnCash)],
        ['Tokens burned across both months', '21,250 illustrative token units'],
        ['Token incentives tracked separately', '700 illustrative token units'],
      ];
    },
  },
  'concentrated-lp': {
    chart: 'Terminal value (token1 atomic units)',
    controls: [
      select('rootQuarter', 'Terminal price (token1 per token0, atomic units)',
        ['16', '16 · above range'],
        ['12', '9 · upper boundary'],
        ['8', '4 · inside range'],
        ['4', '1 · lower boundary'],
        ['3', '0.5625 · below range']),
      input('feeGrowth', 'Share of fixture fee growth (%)', 100, 0, 200, 5),
    ],
    note: 'The range is 1–9 token1 atomic units per token0 atomic unit. Hold starts with 200 token0 units and 1,200 token1 units. The terminal mark can vary independently of already accrued fees.',
    calculate: ({ rootQuarter, feeGrowth }) => {
      const terminalRoot = Number(rootQuarter);
      const clampedRoot = Math.min(12, Math.max(4, terminalRoot));
      const liquidity = 1200;
      // Square roots are scaled in quarters. Withdrawable token inventories floor to whole atomic units.
      const amount0 = Math.floor(liquidity * 4 * (12 - clampedRoot) / (12 * clampedRoot));
      const amount1 = Math.floor(liquidity * (clampedRoot - 4) / 4);
      const price = terminalRoot ** 2 / 16;
      const principal = amount0 * price + amount1;
      const growthPercent = BigInt(feeGrowth);
      const growth0 = q128 * growthPercent / 1600n;
      const growth1 = q128 * growthPercent / 800n;
      const fees0 = Number(BigInt(liquidity) * growth0 / q128);
      const fees1 = Number(BigInt(liquidity) * growth1 / q128);
      const fees = fees0 * price + fees1;
      const netLP = principal + fees + 50 - 10;
      const passive = 200 * price + 1200;
      return [
        ['LP value after fees, incentives and costs', token1.format(netLP), netLP],
        ['Passive hold value', token1.format(passive), passive],
        ['LP minus passive hold', token1.format(netLP - passive)],
        ['Token0 principal (atomic units)', number.format(amount0)],
        ['Token1 principal (atomic units)', number.format(amount1)],
        ['Value of earned fees (token1 atomic units)', token1.format(fees)],
      ];
    },
  },
  'lending-vault': {
    chart: 'Requested and executable liquidity (loan-token atomic units)',
    controls: [
      input('drawn', 'Opening draws in the designated market (atomic units)', 95000, 40000, 100000, 1000),
      input('lossRate', 'Credit write-off (% of market supply after interest)', 10, 0, 30, 1),
      input('request', 'Withdrawal request (atomic units)', 40000, 1000, 100000, 1000),
    ],
    note: 'The vault starts with 10,000 idle units and claims on two markets. Only the designated market can add cash to a standard withdrawal. The other market’s 40,000 free units sit outside that route.',
    calculate: ({ drawn, lossRate, request }) => {
      const drawnAmount = Number(drawn);
      const requested = Number(request);
      const marketSupply = 100000;
      const grossInterest = Math.floor(drawnAmount / 10);
      const protocolShare = Math.floor(grossInterest / 5);
      const interestToVault = Math.floor((grossInterest - protocolShare) * 40000 / marketSupply);
      const supplyAfterInterest = marketSupply + grossInterest;
      const marketLoss = Math.floor(supplyAfterInterest * Number(lossRate) / 100);
      const accruedClaim = 40000 + interestToVault;
      const vaultLoss = Math.floor(marketLoss * accruedClaim / supplyAfterInterest);
      const closingClaim = accruedClaim - vaultLoss;
      const assets = 40000 + closingClaim;
      const idle = 10000;
      const designatedCash = marketSupply - drawnAmount;
      const available = idle + Math.min(closingClaim, designatedCash);
      const payout = Math.min(requested, available);
      const gap = Math.max(0, Math.min(requested, assets) - available);
      return [
        ['Withdrawal requested', number.format(requested), requested],
        ['Maximum payout on this request', number.format(payout), payout],
        ['Liquidity gap on covered request', number.format(gap), gap],
        ['Amount requested above vault assets', number.format(Math.max(0, requested - assets))],
        ['Vault assets after interest and credit loss', number.format(assets)],
        ['Credit loss allocated to vault', number.format(vaultLoss)],
        ['External rewards (loan-token equivalent)', '700'],
      ];
    },
  },
} satisfies Record<string, Demo>;

export const defiExhibits = [
  {
    id: 'token-flows', catalogTitle: 'Protocol-to-token cash flows', area: 'DeFi', basis: 'Synthetic cash ledger',
    question: 'How much cash does the protocol keep after paying for growth and allocating fees?',
    result: '$8,500 retained across two months and $116,000 in closing cash',
    method: 'Vary cash subsidies and the burn-linked cash outflow. Reconcile provider shares, direct costs, distributions and external funding to closing cash. Track token burns and incentives in a separate unit ledger.',
    limit: 'The scenario amounts and holder distributions are illustrative. Uniswap governance documents the burn-linked mechanism.',
    source: ['Executed Uniswap UNIfication proposal', 'https://gov.uniswap.org/t/executed-unification-proposal/25881'],
  },
  {
    id: 'concentrated-lp', catalogTitle: 'Concentrated-liquidity LP economics', area: 'DeFi', basis: 'Synthetic position and prices',
    question: 'Do earned fees make up for the change in inventory as price moves out of range?',
    result: '3,790 token1 atomic units for liquidity provision versus 4,400 for holding',
    method: 'Hold liquidity fixed. Recompute withdrawable inventory at the selected price, mark accrued fees in token1 and compare with holding the opening inventory. Include 50 units of incentives and 10 units of costs.',
    limit: 'Prices, earned fees and costs are synthetic. The result marks inventory at the chosen price and excludes exit slippage.',
    source: ['Uniswap v3 liquidity amount formulas', 'https://github.com/Uniswap/v3-periphery/blob/268ceeba9686544f90db2593e700c59bf56971f2/contracts/libraries/LiquidityAmounts.sol'],
  },
  {
    id: 'lending-vault', catalogTitle: 'Lending vault liquidity and credit loss', area: 'DeFi', basis: 'Synthetic lending vault',
    question: 'How much can a depositor withdraw when most of the designated market is borrowed?',
    result: '15,000 of 40,000 requested units can be paid from 78,736 of vault assets',
    method: 'Accrue simple interest, allocate credit losses and check the payout against idle assets plus cash available through the designated route.',
    limit: 'Balances and losses are illustrative. The calculation assumes one standard withdrawal route and omits forced deallocation, gates and individual share conversions.',
    source: ['Morpho Vault V2 withdrawal liquidity', 'https://docs.morpho.org/curate/tutorials-v2/liquidity-curation/'],
  },
] as const;
