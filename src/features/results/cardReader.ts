import { adDisclosure, hotelSlug, parseUrl, pressureText, selectors } from '../../shared/site.ts';
import { parseReviewCount } from './prices.ts';

const longestPressureText = 80;

export type CardFacts = {
  slug: string;
  name: string;
  address: string;
  isAd: boolean;
  reviewCount: number | null;
  priceText: string;
};

export const findTitleLink = (card: Element) =>
  card.querySelector<HTMLAnchorElement>(selectors.titleLink);

export function readCard(card: Element, address: string): CardFacts | null {
  const url = parseUrl(address);
  const slug = url && hotelSlug(url);
  if (!slug) return null;
  const textOf = (selector: string) => card.querySelector(selector)?.textContent ?? '';
  return {
    slug,
    name: textOf(selectors.title).trim() || slug,
    address: url.href,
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
