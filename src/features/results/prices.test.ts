import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  countNights,
  parseLabelledReviewCount,
  parseReviewCount,
  pricePerNight,
} from './prices.ts';

const stay = (checkin: string, checkout: string) =>
  new URL(`https://www.booking.com/searchresults.html?checkin=${checkin}&checkout=${checkout}`);

test('nights are counted across a clock change', () => {
  assert.equal(countNights(stay('2027-03-27', '2027-03-29')), 2);
  assert.equal(countNights(stay('', '')), 0);
});

test('the total is divided and keeps its currency', () => {
  assert.equal(pricePerNight('2,980 Kč', 2, 'en-gb'), '1,490 Kč');
  assert.equal(pricePerNight('€ 1.234,50', 2, 'de'), '€ 617');
  assert.equal(pricePerNight('CZK\u00a011,212', 4, 'en'), 'CZK\u00a02,803');
  assert.equal(pricePerNight('10\u00a0091 Kč', 1, 'en'), '10,091 Kč');
  assert.equal(pricePerNight('12\u00a0980\u00a0Kč', 2, 'cs'), '6\u00a0490\u00a0Kč');
});

test('no price is shown without an amount or dates', () => {
  assert.equal(pricePerNight('Sold out', 2, 'en'), null);
  assert.equal(pricePerNight('2,980 Kč', 0, 'en'), null);
});

test('review counts are read from the score text', () => {
  assert.equal(parseReviewCount('Scored 8.28.2Very good5,996 reviews'), 5996);
  assert.equal(parseReviewCount('Scored 1010Exceptional 2 reviews'), 2);
  assert.equal(parseReviewCount('8,2 5 996 hodnocení'), 5996);
  assert.equal(parseReviewCount('Skóre 8,28,2Velmi dobré1\u00a0201\u00a0hodnocení'), 1201);
});

test('review counts are found among the other texts of a map card', () => {
  assert.equal(parseLabelledReviewCount(['2,5', 'Velmi špatné', '417 hodnocení']), 417);
  assert.equal(parseLabelledReviewCount(['8.5', '· 2,713 reviews', '8.5 Location']), 2713);
  assert.equal(parseLabelledReviewCount(['4,4 Lokalita', '1 noc, 2 dospělí']), null);
});

test('a score without a review count stays unknown', () => {
  assert.equal(parseReviewCount('Scored 9.1Superb'), null);
  assert.equal(parseReviewCount(''), null);
});
