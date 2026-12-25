import { visibleTexts } from '../../shared/dom.ts';
import { adDisclosure, hotelSlug, parseUrl, pressureText, selectors } from '../../shared/site.ts';
import { parseLabelledReviewCount, parseReviewCount } from './prices.ts';

const longestPressureText = 80;

export type CardFacts = {
  slug: string;
  name: string;
  hasTitle: boolean;
  address: string;
  isAd: boolean;
  reviewCount: number | null;
  priceText: string;
};

export const findTitleLink = (card: Element) =>
  card.querySelector<HTMLAnchorElement>(selectors.titleLink) ??
  (card instanceof HTMLAnchorElement ? card : null) ??
  card.querySelector<HTMLAnchorElement>(selectors.hotelLink);

const readableSlug = (slug: string) => slug.slice(slug.indexOf('/') + 1).replaceAll('-', ' ');

function countReviews(card: Element): number | null {
  const score = card.querySelector(selectors.reviewScore)?.textContent ?? '';
  return parseReviewCount(score) ?? parseLabelledReviewCount(visibleTexts(card));
}

export function readCard(card: Element, address: string): CardFacts | null {
  const url = parseUrl(address);
  const slug = url && hotelSlug(url);
  if (!slug) return null;
  const textOf = (selector: string) => card.querySelector(selector)?.textContent?.trim() ?? '';
  const title = textOf(selectors.title) || textOf(selectors.heading);
  return {
    slug,
    name: title || readableSlug(slug),
    hasTitle: title !== '',
    address: url.href,
    isAd: adDisclosure.test(card.textContent ?? ''),
    reviewCount: countReviews(card),
    priceText: textOf(selectors.price),
  };
}

export function findPressureMessages(card: Element): Element[] {
  if (!pressureText.test(card.textContent ?? '')) return [];
  const found = new Set<Element>();
  const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const parent = walker.currentNode.parentElement;
    const text = parent?.textContent?.trim() ?? '';
    if (parent && text.length <= longestPressureText && pressureText.test(text)) found.add(parent);
  }
  return [...found];
}
