import { visibleTexts } from '../../shared/dom.ts';
import type { MessageKey } from '../../shared/messages.ts';
import { adDisclosure, paidPlacement, perkTexts, selectors } from '../../shared/site.ts';
import { labelledCount } from './prices.ts';

export type CardDetails = {
  imageAddress: string;
  place: string;
  distance: string;
  starCount: number;
  score: string;
  scoreWord: string;
  reviews: string;
  room: string;
  perks: MessageKey[];
  taxes: string;
  memberNote: string;
  paidLabel: MessageKey | null;
};

export type ReviewSummary = Pick<CardDetails, 'score' | 'scoreWord' | 'reviews'>;

const plainScore = /^\d{1,2}(?:[.,]\d)?$/;

export function summarizeReviews(texts: string[]): ReviewSummary {
  const score = texts.find((text) => plainScore.test(text)) ?? '';
  const last = texts.at(-1) ?? '';
  return {
    score,
    scoreWord: texts.find((text) => !/\d/.test(text) && /\p{L}/u.test(text)) ?? '',
    reviews: /\d.*\p{L}/u.test(last) && !(score && last.endsWith(score)) ? last : '',
  };
}

export function findReviewTexts(texts: string[]): string[] {
  const start = texts.findIndex((text) => plainScore.test(text));
  const end = texts.findIndex((text, index) => index > start && labelledCount.test(text));
  return start >= 0 && end > start ? texts.slice(start, end + 1) : [];
}

function readReviews(card: Element): ReviewSummary {
  const score = card.querySelector(selectors.reviewScore);
  return summarizeReviews(score ? visibleTexts(score) : findReviewTexts(visibleTexts(card)));
}

function readPaidLabel(cardText: string): MessageKey | null {
  if (adDisclosure.test(cardText)) return 'results.card.ad';
  return paidPlacement.test(cardText) ? 'results.card.paidPlacement' : null;
}

export function readDetails(card: Element): CardDetails {
  const firstText = (selector: string) => visibleTexts(card.querySelector(selector))[0] ?? '';
  const cardText = card.textContent ?? '';
  return {
    imageAddress: card.querySelector('img')?.src ?? '',
    place: firstText(selectors.address),
    distance: firstText(selectors.distance),
    starCount: card.querySelectorAll(selectors.star).length,
    ...readReviews(card),
    room: firstText(selectors.room),
    perks: perkTexts.filter(({ pattern }) => pattern.test(cardText)).map(({ label }) => label),
    taxes: firstText(selectors.taxes),
    memberNote: firstText(selectors.memberPrice),
    paidLabel: readPaidLabel(cardText),
  };
}
