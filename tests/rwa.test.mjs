import assert from 'node:assert/strict';
import test from 'node:test';
import { usyc } from '../public/tools/rwa/calculations.mjs';
import snapshot from '../public/tools/rwa/snapshot.mjs';

const smallTreasury = { budget: 150_000, need: 120_000, cap: 150_000, days: 30,
  yieldPct: 3.5, benchmark: 0, haircut: 0 };

test('USYC searches the investable interval above the subscription minimum', () => {
  const terms = snapshot.usyc_terms;
  assert.equal(usyc(terms, smallTreasury).buffer, 0);
  const cutoff = usyc(terms, { ...smallTreasury, cap: 70_000 });
  assert.equal(cutoff.buffer, 50_000);
  assert.equal(cutoff.principal, 100_000);
  const belowCutoff = usyc(terms, { ...smallTreasury, cap: 69_999.99 });
  assert.equal(belowCutoff.buffer, 150_000);
  assert.equal(belowCutoff.principal, 0);
});

test('cent-denominated budgets keep an exactly funded minimum subscription eligible', () => {
  const terms = snapshot.usyc_terms;
  for (let cents = 0; cents < 100; cents++) {
    const budget = 150_000 + cents / 100;
    assert.equal(usyc(terms, { ...smallTreasury, budget }).buffer, 0);
    const cutoff = usyc(terms, { ...smallTreasury, budget, cap: 220_000 - budget });
    assert.equal(cutoff.buffer, 50_000 + cents / 100);
    assert.equal(cutoff.principal, 100_000);
  }
});
