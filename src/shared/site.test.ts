import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hotelSlug, pressureText } from './site.ts';

test('pressure messages are recognised and room facts are not', () => {
  for (const text of ['We have 4 left at this price', 'Only 1 room left on our site']) {
    assert.match(text, pressureText);
  }
  assert.doesNotMatch('1 large double bed', pressureText);
  assert.doesNotMatch('2 nights, 2 adults', pressureText);
});

test('hotels are identified whatever the language of the address', () => {
  const slugOf = (path: string) => hotelSlug(new URL(path, 'https://www.booking.com'));
  assert.equal(slugOf('/hotel/at/topazz.en-gb.html?aid=1'), 'at/topazz');
  assert.equal(slugOf('/hotel/at/topazz.cs.html'), 'at/topazz');
  assert.equal(slugOf('/hotel/index.en-gb.html'), null);
});
