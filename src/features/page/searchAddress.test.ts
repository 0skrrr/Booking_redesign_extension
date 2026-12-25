import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildSearch,
  parseChildAges,
  readMaximumPrice,
  readTrip,
  withMaximumPrice,
  withOrder,
} from './searchAddress.ts';

const prague = new URL(
  'https://www.booking.com/searchresults.cs.html?ss=Praha&dest_id=-553173&dest_type=city&checkin=2027-02-12&checkout=2027-02-14&group_adults=2&no_rooms=1&age=4&age=7&nflt=fc%3D2&order=price&label=track',
);

test('a trip survives being read and built again', () => {
  const next = buildSearch(prague, readTrip(prague));
  assert.equal(next.pathname, '/searchresults.cs.html');
  assert.deepEqual(next.searchParams.getAll('age'), ['4', '7']);
  assert.equal(next.searchParams.get('group_children'), '2');
  assert.equal(next.searchParams.get('dest_id'), '-553173');
  assert.equal(next.searchParams.get('nflt'), 'fc=2');
  assert.equal(next.searchParams.has('label'), false);
});

test('a new place drops what belongs to the old one', () => {
  const { searchParams } = buildSearch(prague, { ...readTrip(prague), place: ' Brno ' });
  assert.equal(searchParams.get('ss'), 'Brno');
  for (const name of ['dest_id', 'dest_type', 'nflt', 'order']) {
    assert.equal(searchParams.has(name), false, name);
  }
});

test('dates are sent only as a pair', () => {
  const { searchParams } = buildSearch(prague, { ...readTrip(prague), checkout: '' });
  assert.equal(searchParams.has('checkin'), false);
});

test('child ages are read from loose text', () => {
  assert.deepEqual(parseChildAges('4, 07 a 35'), ['4', '7']);
  assert.deepEqual(parseChildAges(''), []);
});

test('the highest price replaces an earlier one and can be removed', () => {
  const limited = withMaximumPrice(prague, 'CZK', 2000);
  assert.equal(limited.searchParams.get('nflt'), 'fc=2;price=CZK-min-2000-1');
  assert.equal(readMaximumPrice(limited), '2000');
  const changed = withMaximumPrice(limited, 'CZK', 1500);
  assert.equal(readMaximumPrice(changed), '1500');
  assert.equal(withMaximumPrice(changed, 'CZK', 0).searchParams.get('nflt'), 'fc=2');
});

test('sorting starts again from the first result', () => {
  const next = withOrder(new URL(`${prague}&offset=25`), 'class');
  assert.equal(next.searchParams.get('order'), 'class');
  assert.equal(next.searchParams.has('offset'), false);
});
