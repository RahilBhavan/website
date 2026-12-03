import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { ethereumDemos, ethereumExhibits } from '../src/lib/ethereum-model-demos.ts';

const supply = ethereumDemos['ethereum-daily-issuance-and-burn'];
const staking = ethereumDemos['ethereum-staking-and-fee-demand'];
const float = ethereumDemos['ethereum-value-capture-and-tradable-float'];

function calculate(demo, changes = {}) {
  const defaults = Object.fromEntries(demo.controls.map(control => [control.name, String(control.initial)]));
  return demo.calculate({ ...defaults, ...changes });
}

const result = (demo, changes) => Object.fromEntries(calculate(demo, changes));

test('The daily supply ledger matches the synthetic expansion and contraction days', () => {
  assert.equal(result(supply)['Net supply change'], '-305 ETH');
  const expansion = result(supply, { issuance:'2500', executionBurn:'1800', blobBurn:'0', adjustment:'-1' });
  assert.equal(expansion['Net supply change'], '699 ETH');
  const unchanged = result(supply, { issuance:'1000', executionBurn:'750', blobBurn:'250', adjustment:'0' });
  assert.equal(unchanged['Net supply change'], '0 ETH');
});

test('The staking scenarios apply square-root issuance and separate blob gas prices', () => {
  assert.equal(result(staking)['Net daily supply change'], '498.3616 ETH');
  assert.equal(result(staking)['Annualized issuance yield on stake'], '2.92%');
  const expensiveBlobs = result(staking, { stake:'36', executionFee:'10', blobs:'45000', blobFee:'300' });
  assert.equal(expensiveBlobs['Gross issuance'], '2,400 ETH');
  assert.equal(expensiveBlobs['Blob fee burn'], '1,769.472 ETH');
  assert.equal(expensiveBlobs['Net daily supply change'], '-369.472 ETH');
  assert.equal(result(staking, { blobs:'0', blobFee:'300' })['Blob fee burn'], '0 ETH');
});

test('The inventory bridge counts collateral-backed stake once and reconciles its reverse hurdle', () => {
  const baseline = result(float);
  assert.equal(baseline['Closing supply'], '120,009,000 ETH');
  assert.equal(baseline['Closing tradable float'], '78,009,000 ETH');
  assert.equal(baseline['Gross collateral requirement'], '8,000,000 ETH');
  assert.equal(baseline['Collateral outside consensus stake'], '5,000,000 ETH');
  assert.equal(baseline['Gas working inventory'], '5,000 ETH');
  assert.equal(baseline['Unallocated float'], '28,004,000 ETH');
  assert.equal(baseline['Monetary budget to hold 75% of post-gas float'], '$117,006,000,000');
  assert.equal(result(float, { overlap:'0' })['Closing tradable float'], '75,009,000 ETH');
});

test('Inventory demand above float stays unsigned and allocates no residual ETH', () => {
  const excess = result(float, { budget:'180' });
  assert.equal(excess['Unallocated float'], '0 ETH');
  assert.equal(excess['Inventory demand exceeding float'], '11,996,000 ETH');
  const harder = result(float, { spot:'500', overlap:'0', executionBurn:'250000' });
  assert.equal(harder['Closing tradable float'], '50,819,000 ETH');
});

test('The public exhibits match three distinct catalog entries and use only nonnegative ETH bars', () => {
  const catalog = JSON.parse(readFileSync(new URL('../src/data/model-catalog.json', import.meta.url), 'utf8'));
  const titles = new Set(Object.values(catalog).flat());
  assert.equal(ethereumExhibits.length, 3);
  assert.deepEqual(ethereumExhibits.map(exhibit => exhibit.id).sort(), Object.keys(ethereumDemos).sort());
  for (const exhibit of ethereumExhibits) {
    assert.ok(titles.has(exhibit.catalogTitle));
    const demo = ethereumDemos[exhibit.id];
    assert.ok(demo.controls.length >= 2);
    for (const [, display, plot] of calculate(demo)) {
      if (plot === undefined) continue;
      assert.match(display, / ETH$/);
      assert.ok(Number.isFinite(plot) && plot >= 0);
    }
  }
});
