import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shouldOpenInNewTab } from './newTabs.ts';

const home = new URL('https://www.booking.com/index.html');
const hotel = new URL('https://www.booking.com/hotel/at/topazz.html');

test('hotels open in a new tab from any page', () => {
  assert.ok(shouldOpenInNewTab(home, '/hotel/at/topazz.html'));
  assert.ok(shouldOpenInNewTab(hotel, '/hotel/at/other.html'));
});

test('results open in a new tab only from a hotel page', () => {
  assert.ok(shouldOpenInNewTab(hotel, '/searchresults.html?ss=Vienna'));
  assert.ok(!shouldOpenInNewTab(home, '/searchresults.html?ss=Vienna'));
});

test('jumps within a page and other sites are untouched', () => {
  assert.ok(
    !shouldOpenInNewTab(hotel, 'https://www.booking.com/hotel/at/topazz.html#availability'),
  );
  assert.ok(!shouldOpenInNewTab(home, 'https://account.booking.com/auth'));
  assert.ok(!shouldOpenInNewTab(home, 'javascript:void(0)'));
});
