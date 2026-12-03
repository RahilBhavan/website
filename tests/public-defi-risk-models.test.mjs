import assert from 'node:assert/strict';
import test from 'node:test';
import { defiRiskDemos, defiRiskExhibits } from '../src/lib/defi-risk-model-demos.ts';

const collateral = defiRiskDemos['shared-collateral'];
const carry = defiRiskDemos['cash-and-carry'];
const rwa = defiRiskDemos['rwa-cash-routes'];

function result(demo, overrides = {}) {
  const inputs = Object.fromEntries(demo.controls.map(control => [
    control.name, control.kind === 'select' ? control.options[0].value : String(control.initial),
  ]));
  return Object.fromEntries(demo.calculate({ ...inputs, ...overrides }));
}

test('Liquidation shares bid depth and distinguishes unresolved debt from exhausted collateral', () => {
  const initial = result(collateral);
  assert.equal(initial['Eligible positions'], '2');
  assert.equal(initial['Recovered debt'], '$630.00');
  assert.equal(initial['Shortfall after selling all collateral'], '$40.00');
  assert.equal(initial['Unresolved debt with collateral remaining'], '$310.00');
  const noSecondTier = result(collateral,{secondTier:'0'});
  assert.equal(noSecondTier['Unresolved debt with collateral remaining'], '$490.00');
  const allIneligible = result(collateral,{oracle:'125'});
  assert.equal(allIneligible['Eligible positions'], '0');
  assert.equal(allIneligible['Recovered debt'], '$0.00');
});

test('Cash-and-carry reproduces scheduled and forced exits at the cent boundary', () => {
  const initial = result(carry);
  assert.equal(initial['Margin call'], '$8,030.00');
  assert.equal(initial['Net realized P&L'], '$3,474.94');
  assert.equal(initial['Entry spread at executable prices'], '$3,940.00');
  assert.equal(initial['Total trading fees'], '$305.06');
  assert.equal(result(carry,{topup:'8030'})['Exit'], 'Scheduled exit');
  assert.equal(result(carry,{topup:'8029.99'})['Net realized P&L'], '-$436.01');
  assert.equal(result(carry,{lots:'1',topup:'0'})['Margin call'], '$0.00');
});

test('Tokenized asset routes honor cutoff, quote eligibility, and the payout deadline', () => {
  const initial = result(rwa);
  assert.equal(initial['Fund redemption via USD'], '$0.00');
  assert.equal(initial['Fund redemption via USDC'], '$4,389.00');
  assert.equal(initial['Restricted peer-to-peer sale'], '$3,210.32');
  assert.equal(initial['Collateral advance net of fees'], '$4,353.50');
  assert.equal(initial['Gross debt if collateral advance settles by deadline'], '$4,400.00');
  assert.equal(result(rwa,{time:'780'})['Fund redemption via USD'], '$0.00');
  assert.equal(result(rwa,{time:'765'})['Fund redemption via USD'], '$10,997.50');
  assert.equal(result(rwa,{buyer:'unknown'})['Restricted peer-to-peer sale'], '$0.00');
  assert.equal(result(rwa,{time:'805'})['Restricted peer-to-peer sale'], '$0.00');
  const earlier = result(rwa,{deadline:'840'});
  assert.equal(earlier['Restricted peer-to-peer sale'], '$3,210.32');
  assert.equal(earlier['Peer sale guaranteed under scenario terms'], '$0.00');
  assert.equal(earlier['Collateral advance net of fees'], '$4,353.50');
  assert.equal(result(rwa,{haircut:'40'})['Collateral advance net of fees'], '$3,264.50');
});

test('Exhibits have bounded, nonnegative zero-baseline plot values', () => {
  assert.equal(new Set(defiRiskExhibits.map(item => item.id)).size,3);
  for (const exhibit of defiRiskExhibits) {
    const demo = defiRiskDemos[exhibit.id];
    for (const edge of ['min','max']) {
      const settings = Object.fromEntries(demo.controls.map(control => [
        control.name, control.kind === 'number' ? String(control[edge]) : control.options.at(-1).value,
      ]));
      const plotted = demo.calculate(settings).flatMap(row => row[2] === undefined ? [] : [row[2]]);
      assert.ok(plotted.length >= 2 && plotted.every(value => Number.isFinite(value) && value >= 0));
    }
  }
});
