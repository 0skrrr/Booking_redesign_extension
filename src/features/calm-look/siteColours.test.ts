import assert from 'node:assert/strict';
import { test } from 'node:test';
import { colourRole } from './siteColours.ts';

test('blue and yellow areas are recognised', () => {
  assert.equal(colourRole('rgb(0, 59, 149)'), 'brand');
  assert.equal(colourRole('rgb(0, 108, 228)'), 'brand');
  assert.equal(colourRole('rgb(255, 183, 0)'), 'accent');
});

test('white, grey, transparent and calm colours are left alone', () => {
  for (const colour of ['rgb(255, 255, 255)', 'rgb(245, 245, 245)', 'rgba(0, 59, 149, 0)']) {
    assert.equal(colourRole(colour), null);
  }
  assert.equal(colourRole('rgb(11, 93, 99)'), null);
});
