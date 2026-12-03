import { input, number, paymentFactor, usd, type Demo } from './model-demo-types.ts';

const eth = (amount: number) => amount.toFixed(5) + ' ETH';
const msat = (amount: number) => number.format(amount) + ' msat';
const millions = (amount: number) => '$' + amount.toFixed(2) + 'M';

export const additionalDemos = {
  housing: {
    chart: 'Monthly underwriting cost and income limit (USD)',
    controls: [
      input('price', 'Purchase price (USD)', 400000, 50000, 1500000, 1000),
      input('rate', 'Annual mortgage rate (%)', 6.12, 0, 15, 0.01),
      input('down', 'Down payment (%)', 10, 0, 50, 1),
    ],
    note: 'The example household earns $100,000 a year, has $400 in other monthly debt and can spend $60,000 at closing after reserves.',
    calculate: ({ price, rate, down }) => {
      const purchase = Number(price);
      const downFraction = Number(down) / 100;
      const loan = purchase * (1 - downFraction);
      const principalInterest = loan * paymentFactor(Number(rate), 360);
      const mortgageInsurance = downFraction < 0.2 ? loan * 0.005 / 12 : 0;
      const cost = principalInterest + purchase * 0.012 / 12 + 175 + mortgageInsurance;
      const incomeLimit = Math.min(100000 / 12 * 0.30, 100000 / 12 * 0.40 - 400);
      return [['Monthly underwriting cost', usd.format(cost), cost], ['Monthly housing limit', usd.format(incomeLimit), incomeLimit],
        ['Cash to close', usd.format(purchase * (downFraction + 0.03))]];
    },
  },
  'bank-runoff': {
    chart: 'Deposit withdrawals (USD millions)',
    controls: [
      input('runoff', 'Deposits withdrawn (%)', 35, 0, 100, 1),
      input('haircut', 'Securities sale haircut (%)', 12, 0, 75, 1),
    ],
    note: 'Starts with $85M deposits, $5M cash above the minimum, $8M in additional funding capacity and $30M of securities.',
    calculate: ({ runoff, haircut }) => {
      const withdrawals = 85 * Number(runoff) / 100;
      const cash = Math.min(5, withdrawals);
      const funding = Math.min(8, withdrawals - cash);
      const recovery = 1 - Number(haircut) / 100;
      const securitiesSold = Math.min(30, (withdrawals - cash - funding) / recovery);
      const sale = securitiesSold * recovery;
      const funded = Math.min(withdrawals, cash + funding + sale);
      const shortfall = withdrawals - funded;
      const equity = 8 - (securitiesSold - sale);
      return [['Withdrawals funded', millions(funded), funded], ['Unfunded withdrawals', millions(shortfall), shortfall],
        ['Common equity after sale losses', millions(equity)]];
    },
  },
  lightning: {
    chart: 'Needed versus available route liquidity (msat)',
    controls: [
      input('payment', 'Payment to C (msat)', 20000, 1, 60000, 1),
      input('balance', 'Balance from B to C (msat)', 3000, 1000, 99000, 1),
    ],
    note: 'Tests one A → B → C payment from the opening balances. Each channel keeps 1,000 msat in reserve. B charges 100 msat plus 1,000 parts per million, rounded down.',
    calculate: ({ payment, balance }) => {
      const sent = Number(payment);
      const available = Number(balance) - 1000;
      const fee = 100 + Math.floor(sent / 1000);
      const first = sent + fee;
      const success = sent <= available && first <= 59000;
      return [['Needed on A → B', msat(first), first], ['Available on A → B', msat(59000), 59000],
        ['Needed on B → C', msat(sent), sent], ['Available on B → C', msat(available), available],
        ['Route result', success ? 'Payment can clear' : 'Insufficient directional liquidity']];
    },
  },
  'rollup-economics': {
    chart: 'Daily rollup revenue and costs (ETH)',
    controls: [
      input('fees', 'User fees per day (ETH)', 8, 0, 100, 0.1),
      input('gas', 'Execution gas price (gwei)', 20, 0, 1000, 1),
      input('blob', 'Blob base fee (gwei)', 10, 0, 1000, 1),
    ],
    note: 'Holds 100,000 user transactions, 5 million execution gas, 1,000 blobs and 1 ETH in other daily costs fixed.',
    calculate: ({ fees, gas, blob }) => {
      const revenue = Number(fees);
      const execution = 5000000 * Number(gas) / 1e9;
      const blobCost = 1000 * 131072 * Number(blob) / 1e9;
      const total = execution + blobCost + 1;
      return [['Fee revenue', eth(revenue), revenue], ['Total modeled cost', eth(total), total],
        ['Execution cost', eth(execution)], ['Blob cost', eth(blobCost)],
        ['Contribution', eth(revenue - total)], ['Cost per transaction', (total * 10).toFixed(2) + ' µETH']];
    },
  },
} satisfies Record<string, Demo>;
