import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { exhibits } from '../src/data/model-exhibits.ts';
import { getDemo, initialResult, plotScale } from '../src/lib/public-models.ts';

const catalog = new Set(Object.values(JSON.parse(readFileSync(new URL('../src/data/model-catalog.json', import.meta.url)))).flat());

test('Every interactive exhibit has a unique ID and a searchable catalog entry', () => {
  assert.equal(new Set(exhibits.map(item => item.id)).size, exhibits.length);
  assert.equal(new Set(exhibits.map(item => item.catalogTitle)).size, exhibits.length);
  for (const item of exhibits) {
    assert(catalog.has(item.catalogTitle), item.catalogTitle);
    assert(getDemo(item.id), item.id);
  }
});

test('Admitted endpoint combinations keep the live result rows and chart marks valid', () => {
  for (const item of exhibits) {
    const demo = getDemo(item.id);
    const baseline = initialResult(demo);
    assert(baseline.some(row => row[2] !== undefined), item.id);
    const endpoints = demo.controls.reduce((cases, control) => {
      const choices = control.kind === 'number' ? [control.min, control.max] : control.options.map(option => option.value);
      return cases.flatMap(values => choices.map(value => ({...values, [control.name]: String(value)})));
    }, [{}]);
    for (const inputs of endpoints) {
      const rows = demo.calculate(inputs);
      assert.deepEqual(rows.map(row => row[0]), baseline.map(row => row[0]), item.id);
      assert.deepEqual(rows.map(row => row[2] !== undefined), baseline.map(row => row[2] !== undefined), item.id);
      for (const [, value, amount] of rows) {
        assert(!/\b(?:NaN|Infinity)\b/.test(value), item.id);
        assert(amount === undefined || (Number.isFinite(amount) && amount >= 0), item.id);
      }
      assert(Number.isFinite(plotScale(rows).maximum), item.id);
    }
  }
});

test('named scenario presets use valid inputs on published demos', async () => {
  const { modelPresets } = await import('../src/data/model-presets.ts');
  assert.deepEqual(new Set(Object.keys(modelPresets)), new Set(exhibits.map(item => item.id)));
  for (const [id, presets] of Object.entries(modelPresets)) {
    const demo = getDemo(id);
    assert(demo, id);
    const defaults = Object.fromEntries(demo.controls.map(control => [
      control.name, control.kind === 'number' ? String(control.initial) : control.options[0].value,
    ]));
    for (const [label, inputs] of presets) {
      assert.notDeepEqual(demo.calculate({ ...defaults, ...inputs }), initialResult(demo), label);
      for (const [name, value] of Object.entries(inputs)) {
        const control = demo.controls.find(item => item.name === name);
        assert(control, label);
        if (control.kind === 'select') {
          assert(control.options.some(option => option.value === value), label);
        } else {
          const amount = Number(value);
          assert(amount >= control.min && amount <= control.max, label);
          const steps = (amount - control.min) / control.step;
          assert(Math.abs(steps - Math.round(steps)) < 1e-8, label);
        }
      }
    }
  }
});
