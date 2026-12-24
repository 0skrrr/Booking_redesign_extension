import { adDisclosure, hotelSlug, parseUrl, pressureText, selectors } from '../../shared/site.ts';
import { parseReviewCount } from './prices.ts';

const longestPressureText = 80;

export type CardFacts = {
  slug: string;
  name: string;
  isAd: boolean;
  reviewCount: number | null;
  priceText: string;
};

export const findTitleLink = (card: Element) =>
  card.querySelector<HTMLAnchorElement>(selectors.titleLink);

export function readSlug(address: string): string | null {
  const url = parseUrl(address);
  return url && hotelSlug(url);
}

export function readCard(card: Element, slug: string): CardFacts {
  const textOf = (selector: string) => card.querySelector(selector)?.textContent ?? '';
  return {
    slug,
    name: textOf(selectors.title).trim() || slug,
    isAd: adDisclosure.test(card.textContent ?? ''),
    reviewCount: parseReviewCount(textOf(selectors.reviewScore)),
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
