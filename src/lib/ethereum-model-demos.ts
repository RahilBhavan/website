import { input, percent, usd, type Demo } from './model-demo-types.ts';

const ETH_IN_WEI = 10n ** 18n;
const BLOB_GAS_PER_BLOB = 131072;
const ethNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 5 });
const eth = (amount: number) => ethNumber.format(amount === 0 ? 0 : amount) + ' ETH';
const weiAsEth = (amount: bigint) => Number(amount) / Number(ETH_IN_WEI);
const wholeEth = (amount: string) => BigInt(Number(amount)) * ETH_IN_WEI;
const ceilDivide = (dividend: bigint, divisor: bigint) => (dividend + divisor - 1n) / divisor;

export const ethereumDemos = {
  'ethereum-daily-issuance-and-burn': {
    chart: 'Issuance and fee burn for one modeled day (ETH)',
    controls: [
      input('issuance', 'Gross issuance (ETH)', 2500, 0, 10000, 1),
      input('executionBurn', 'Execution fee burn (ETH)', 2800, 0, 15000, 1),
      input('blobBurn', 'Blob fee burn (ETH)', 5, 0, 5000, 1),
      input('adjustment', 'Other supply change (ETH)', 0, -5000, 5000, 1),
    ],
    note: 'Use one complete UTC day. Include adjustments such as validator penalties separately. Tips, MEV transfers, validator deposits and withdrawals do not change total supply.',
    calculate: ({ issuance, executionBurn, blobBurn, adjustment }) => {
      const issued = Number(issuance);
      const execution = Number(executionBurn);
      const blob = Number(blobBurn);
      const other = Number(adjustment);
      const net = issued - execution - blob + other;
      return [
        ['Gross issuance', eth(issued), issued],
        ['Execution fee burn', eth(execution), execution],
        ['Blob fee burn', eth(blob), blob],
        ['Other supply change', eth(other)],
        ['Net supply change', eth(net)],
      ];
    },
  },
  'ethereum-staking-and-fee-demand': {
    chart: 'Modeled daily issuance and fee burn (ETH)',
    controls: [
      input('stake', 'Active effective stake (million ETH)', 25, 1, 100, 0.1),
      input('executionFee', 'Execution base fee (gwei per gas)', 15, 0, 100, 0.1),
      input('blobs', 'Blobs per day', 25000, 0, 100000, 1),
      input('blobFee', 'Blob base fee (gwei per blob gas)', 0.5, 0, 1000, 0.1),
    ],
    note: 'Starts from 2,000 ETH daily issuance at 25 million ETH staked. Holds execution use at 100 billion gas per day and opening supply at 120 million ETH. Fees are gas-weighted assumptions.',
    calculate: ({ stake, executionFee, blobs, blobFee }) => {
      const staked = Number(stake);
      const issued = 2000 * Math.sqrt(staked / 25);
      const execution = 100e9 * Number(executionFee) / 1e9;
      const blob = Number(blobs) * BLOB_GAS_PER_BLOB * Number(blobFee) / 1e9;
      const net = issued - execution - blob;
      return [
        ['Gross issuance', eth(issued), issued],
        ['Execution fee burn', eth(execution), execution],
        ['Blob fee burn', eth(blob), blob],
        ['Net daily supply change', eth(net)],
        ['Annualized issuance yield on stake', percent(issued * 365 * 100 / (staked * 1e6))],
        ['Annualized supply change', percent(net * 365 * 100 / 120e6)],
      ];
    },
  },
  'ethereum-value-capture-and-tradable-float': {
    chart: 'Opening and closing native ETH float (ETH)',
    controls: [
      input('spot', 'ETH spot assumption (USD)', 2000, 500, 5000, 1),
      input('executionBurn', '30-day execution burn (ETH)', 60000, 0, 250000, 1),
      input('overlap', 'Stake-backed collateral overlap (ETH)', 3000000, 0, 3000000, 1),
      input('budget', 'Independent monetary budget (USD billions)', 100, 0, 250, 1),
    ],
    note: 'The opening case has 120M ETH in supply and 80M ETH in float. After 30 days, 36M ETH is staked and 1M ETH is otherwise unavailable. The case holds $10B of ETH-backed debt at 160% required collateral and funds two days of fees.',
    calculate: ({ spot, executionBurn, overlap, budget }) => {
      const price = BigInt(Number(spot));
      const execution = wholeEth(executionBurn);
      const blob = 5000n * ETH_IN_WEI;
      const tips = 10000n * ETH_IN_WEI;
      const closingSupply = 120_000_000n * ETH_IN_WEI + 75_000n * ETH_IN_WEI
        - execution - blob - 1000n * ETH_IN_WEI;
      const grossCollateral = ceilDivide(16_000_000_000n * ETH_IN_WEI, price);
      const distinctCollateral = grossCollateral - wholeEth(overlap);
      const closingFloat = closingSupply - 37_000_000n * ETH_IN_WEI - distinctCollateral;
      const gasBuffer = ceilDivide((execution + blob + tips) * 2n, 30n);
      const floatAfterGas = closingFloat - gasBuffer;
      const monetaryBudget = BigInt(Number(budget)) * 1_000_000_000n;
      const impliedInventory = monetaryBudget * ETH_IN_WEI / price;
      const residual = floatAfterGas - impliedInventory;
      const hurdle = ceilDivide(floatAfterGas * 75n, 100n);
      return [
        ['Opening tradable float', eth(80e6), 80e6],
        ['Closing tradable float', eth(weiAsEth(closingFloat)), weiAsEth(closingFloat)],
        ['Closing supply', eth(weiAsEth(closingSupply))],
        ['Gross collateral requirement', eth(weiAsEth(grossCollateral))],
        ['Collateral outside consensus stake', eth(weiAsEth(distinctCollateral))],
        ['Gas working inventory', eth(weiAsEth(gasBuffer))],
        ['Implied independent monetary holdings', eth(weiAsEth(impliedInventory))],
        ['Unallocated float', eth(weiAsEth(residual > 0n ? residual : 0n))],
        ['Inventory demand exceeding float', eth(weiAsEth(residual < 0n ? -residual : 0n))],
        ['Monetary budget to hold 75% of post-gas float', usd.format(weiAsEth(hurdle * price))],
      ];
    },
  },
} satisfies Record<string, Demo>;

export const ethereumExhibits = [
  {
    id: 'ethereum-daily-issuance-and-burn',
    catalogTitle: 'Ethereum daily issuance and burn',
    area: 'Ethereum',
    basis: 'Illustrative daily inputs',
    question: 'When does Ethereum’s supply shrink over a day?',
    result: 'The example loses 305 ETH after issuance and both fee burns',
    method: 'Start with gross issuance, subtract the execution and blob burns, and apply any signed supply adjustment.',
    limit: 'The entries are synthetic. A measured day needs complete execution and consensus coverage over the same UTC window.',
    source: ['Ethereum supply and issuance', 'https://ethereum.org/roadmap/merge/issuance/'],
  },
  {
    id: 'ethereum-staking-and-fee-demand',
    catalogTitle: 'Ethereum staking and fee demand',
    area: 'Ethereum',
    basis: 'Illustrative scenario',
    question: 'How do stake and paid fees change net issuance?',
    result: 'More effective stake raises modeled issuance, while higher base fees raise burn',
    method: 'Scale gross issuance by the square root of effective stake relative to the reference case. Multiply execution and blob gas by their respective base fees.',
    limit: 'This is a sensitivity at supplied prices and volumes. Participation and reward rules stay fixed. It excludes penalties, tips, MEV and feedback between demand and fees.',
    source: ['Ethereum attestation rewards', 'https://ethereum.org/developers/docs/consensus-mechanisms/pos/attestations/'],
  },
  {
    id: 'ethereum-value-capture-and-tradable-float',
    catalogTitle: 'Ethereum value capture and tradable float',
    area: 'Ethereum',
    basis: 'Illustrative 30-day inventory',
    question: 'Can ETH supply grow while tradable float shrinks?',
    result: 'The example adds 9,000 ETH to supply while 1.991 million ETH leaves modeled float',
    method: 'Reconcile supply with issuance and burn. Subtract stake and other locked balances. Count collateral backed by the same stake once, then separate the gas buffer from independent monetary holdings.',
    limit: 'The scenario holds spot and monetary demand as inputs. The reverse hurdle is the dollar budget needed at that price to hold 75% of post-gas float. The modeled float measures balances and says nothing about order-book depth.',
    source: ['Ethereum pooled staking and underlying ETH', 'https://ethereum.org/staking/pools/'],
  },
] as const;
