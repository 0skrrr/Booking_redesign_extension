import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expiredViewKeys, parseHotelMemory } from './hotelMemory.ts';
import { addRecentSearch, parseRecentSearches, readRecentSearch } from './recentSearches.ts';

const search = (query: string) => {
  const found = readRecentSearch(new URL(`https://www.booking.com/searchresults.html?${query}`));
  assert.ok(found);
  return found;
};

test('stored hotels are grouped by what is remembered about them', () => {
  const memory = parseHotelMemory({
    'viewed:at/a': 5,
    'hidden:at/b': true,
    'shortlist:at/c': 'Hotel C',
    settings: {},
  });
  assert.equal(memory.viewed.get('at/a'), 5);
  assert.ok(memory.hidden.has('at/b'));
  assert.equal(memory.shortlist.get('at/c'), 'Hotel C');
});

test('only views older than half a year expire', () => {
  const now = Date.UTC(2027, 0, 1);
  const stored = { 'viewed:at/old': Date.UTC(2026, 0, 1), 'viewed:at/new': now, 'hidden:at/b': 1 };
  assert.deepEqual(expiredViewKeys(stored, now), ['viewed:at/old']);
});

test('recent searches keep every child age and drop tracking', () => {
  const { address } = search('ss=Vienna&age=4&age=7&label=track');
  assert.match(address, /age=4&age=7/);
  assert.doesNotMatch(address, /label/);
});

test('repeating a trip moves it to the front', () => {
  const vienna = search('ss=Vienna&checkin=2027-02-12');
  const salzburg = search('ss=Salzburg');
  const searches = addRecentSearch(addRecentSearch([vienna], salzburg), vienna);
  assert.deepEqual(
    searches.map(({ place }) => place),
    ['Vienna', 'Salzburg'],
  );
});

test('stored links to other sites are discarded', () => {
  const foreign = { place: 'x', checkin: '', checkout: '', address: 'javascript:alert(1)' };
  assert.deepEqual(parseRecentSearches([foreign, null]), []);
});
