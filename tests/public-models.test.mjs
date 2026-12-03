import assert from 'node:assert/strict';
import test from 'node:test';
import { getDemo, initialResult } from '../src/lib/public-models.ts';

const result = (id, values) => Object.fromEntries(getDemo(id).calculate(values));
const initial = id => Object.fromEntries(initialResult(getDemo(id)));

test('Strategy cutoff values agree with the archived before and after runs', () => {
  assert.equal(initial('strategy')['Principal unpaid at the cutoff'], '$239,294,000.00');
  assert.equal(result('strategy',{timing:'before',shares:'2500000'})['Principal unpaid at the cutoff'], '$0.00');
  assert.equal(result('strategy',{timing:'before',shares:'1000000'})['Principal unpaid at the cutoff'], '$139,794,000.00');
});

test('The fiscal calculator reproduces the published anchor paths', () => {
  assert.deepEqual(Object.values(initial('macro')), ['109.95%', '115.03%', '5.08 percentage points']);
  assert.equal(result('macro',{growth:'4',shock:'0',year:'2030'}).Difference, '0.00 percentage points');
});

test('The credit calculator matches the synthetic downside and handles a zero rate', () => {
  assert.deepEqual(Object.values(initial('credit')), ['$780,311', '$380,219', 'Loan-to-value cap']);
  const zeroRate = result('credit',{occupancy:'100',rate:'0',cap:'2'});
  assert.equal(zeroRate['Cash equity needed'], '$0');
});

test('Unit and evidence selectors preserve the retained observations', () => {
  assert.equal(result('ethereum',{unit:'eth'})['Total posting fee'], '0.000610389089893872 ETH');
  assert.equal(result('tokenized',{unit:'atomic'})['Unattributed difference'], '7 USDC atomic units');
  assert.equal(result('bitcoin',{cutoff:'1'})['Attributed BTC'], '1,051,629');
  assert.equal(result('crypto-risk',{day:'3'})['End-of-day queue'], '$0B');
  assert.equal(result('portfolio',{time:'3'})['Transfer still in transit'], '$0.00');
});
