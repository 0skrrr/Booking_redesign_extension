import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findReviewTexts, summarizeReviews } from './cardDetails.ts';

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

test('reviews are found among the other texts of a map card', () => {
  const texts = ['Hotel', '6,8', 'Dostačující', '·', '5674 hodnocení', '7,9', 'Lokalita'];
  assert.deepEqual(summarizeReviews(findReviewTexts(texts)), {
    score: '6,8',
    scoreWord: 'Dostačující',
    reviews: '5674 hodnocení',
  });
  assert.deepEqual(findReviewTexts(['Hotel', '1 noc, 2 dospělí']), []);
});

test('missing reviews leave everything empty', () => {
  assert.deepEqual(summarizeReviews([]), { score: '', scoreWord: '', reviews: '' });
});
