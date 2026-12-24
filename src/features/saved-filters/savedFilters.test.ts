import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildRedirectRules } from './redirectRules.ts';
import {
  keepPortableFilters,
  nextSearchStep,
  parseSavedSearch,
  readSavedSearch,
  withSavedSearch,
} from './searchUrl.ts';

const results = (query: string) => new URL(`https://www.booking.com/searchresults.html?${query}`);
const saved = { filters: 'fc=2;review_score=80', order: 'price' };

test('district filters are left behind while general ones are kept', () => {
  assert.equal(keepPortableFilters('fc=2;di=2308;review_score=80'), 'fc=2;review_score=80');
});

test('malformed stored filters are discarded', () => {
  assert.equal(keepPortableFilters('fc=2&aid=1;fc=<b>'), '');
  assert.deepEqual(parseSavedSearch({ filters: 5, order: 'a b' }), { filters: '', order: '' });
  assert.deepEqual(parseSavedSearch(undefined), { filters: '', order: '' });
});

test('filters and order are read from and written to the address', () => {
  const url = withSavedSearch(results('ss=Salzburg'), saved);
  assert.equal(url.searchParams.get('nflt'), saved.filters);
  assert.deepEqual(readSavedSearch(url), saved);
});

test('a new city without filters gets the saved ones', () => {
  assert.equal(
    nextSearchStep(results('ss=Vienna&nflt=fc%3D2'), results('ss=Salzburg'), saved),
    'reapply',
  );
});

test('new dates without filters get the saved ones', () => {
  const before = results('ss=Vienna&checkin=2027-02-12&nflt=fc%3D2');
  assert.equal(nextSearchStep(before, results('ss=Vienna&checkin=2027-03-12'), saved), 'reapply');
});

test('clearing filters in the same search is respected', () => {
  assert.equal(
    nextSearchStep(results('ss=Vienna&nflt=fc%3D2'), results('ss=Vienna'), saved),
    'remember',
  );
});

test('opening the map of an unfiltered search does not erase saved filters', () => {
  assert.equal(
    nextSearchStep(results('ss=Vienna'), results('ss=Vienna#map_opened'), saved),
    'nothing',
  );
});

test('no redirect exists when nothing is saved', () => {
  assert.deepEqual(buildRedirectRules({ filters: '', order: '' }), []);
});
