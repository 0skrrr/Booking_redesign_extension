import assert from 'node:assert/strict';
import { test } from 'node:test';
import { summarizeReviews } from './cardDetails.ts';

test('score, word and review count are separated', () => {
  assert.deepEqual(summarizeReviews(['Scored 7.5', '7.5', 'Good', '22,696 reviews']), {
    score: '7.5',
    scoreWord: 'Good',
    reviews: '22,696 reviews',
  });
});

test('Czech scores are separated too', () => {
  assert.deepEqual(summarizeReviews(['Skóre: 8,2', '8,2', 'Velmi dobré', '1\u00a0201 hodnocení']), {
    score: '8,2',
    scoreWord: 'Velmi dobré',
    reviews: '1\u00a0201 hodnocení',
  });
});

test('missing reviews leave everything empty', () => {
  assert.deepEqual(summarizeReviews([]), { score: '', scoreWord: '', reviews: '' });
});
