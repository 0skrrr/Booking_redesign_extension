import type { Settings } from '../../shared/settings.ts';
import { selectors } from '../../shared/site.ts';
import type { HotelMemory } from '../memory/hotelMemory.ts';
import { createControls, updatePill } from './cardControls.ts';
import {
  type CardFacts,
  findPressureMessages,
  findTitleLink,
  readCard,
  readSlug,
} from './cardReader.ts';
import { countNights } from './prices.ts';

type CardState = {
  link: Element;
  address: string;
  facts: CardFacts;
  signature: string;
  controls: Element | null;
};

export type ResultsContext = {
  settings: Settings;
  memory: HotelMemory;
  canAddControls: boolean;
  watchCard: (card: Element) => void;
};

const cardStates = new WeakMap<Element, CardState>();
const nearbyCards = new WeakSet<Element>();
const nearbyMargin = '800px';

export function watchNearbyCards(onArrival: () => void): (card: Element) => void {
  const observer = new IntersectionObserver(
    (entries) => {
      const arrivals = entries.filter((entry) => entry.isIntersecting);
      for (const { target } of arrivals) {
        nearbyCards.add(target);
        observer.unobserve(target);
      }
      if (arrivals.length) onArrival();
    },
    { rootMargin: nearbyMargin },
  );
  return (card) => observer.observe(card);
}

function isCurrent({ link, address, facts }: CardState): boolean {
  return link.isConnected && link.getAttribute('href') === address && facts.priceText !== '';
}

function stateFor(card: Element): CardState | null {
  const known = cardStates.get(card);
  if (known && isCurrent(known)) return known;
  const link = findTitleLink(card);
  const address = link?.getAttribute('href') ?? '';
  const slug = readSlug(address);
  if (!link || !slug) return null;
  for (const element of findPressureMessages(card)) element.setAttribute('data-calm-pressure', '');
  const facts = readCard(card, slug);
  const state = { link, address, facts, signature: '', controls: known?.controls ?? null };
  cardStates.set(card, state);
  return state;
}

export function isCardHidden(facts: CardFacts, settings: Settings, hidden: Set<string>): boolean {
  if (hidden.has(facts.slug)) return true;
  if (settings.hideAds && facts.isAd) return true;
  return facts.reviewCount !== null && facts.reviewCount < settings.minimumReviews;
}

function updateControls(card: Element, state: CardState, memory: HotelMemory, nights: number) {
  const { slug, priceText } = state.facts;
  const signature = [
    slug,
    priceText,
    nights,
    memory.viewed.get(slug),
    memory.hidden.has(slug),
    memory.shortlist.has(slug),
  ].join('|');
  if (signature === state.signature && state.controls?.parentNode === card) return false;
  const controls = createControls(state.facts, memory, nights);
  if (state.controls?.parentNode === card) state.controls.replaceWith(controls);
  else card.append(controls);
  state.controls = controls;
  state.signature = signature;
  return true;
}

export function updateResults(context: ResultsContext, hasTimeLeft: () => boolean): boolean {
  const { settings, memory, canAddControls, watchCard } = context;
  const nights = countNights(new URL(location.href));
  let hiddenCount = 0;
  let updatedCount = 0;
  for (const card of document.querySelectorAll(selectors.card)) {
    if (updatedCount > 0 && !hasTimeLeft()) return false;
    const isNew = !cardStates.has(card);
    const state = stateFor(card);
    if (!state) continue;
    if (isNew) {
      watchCard(card);
      updatedCount += 1;
    }
    const isHidden = isCardHidden(state.facts, settings, memory.hidden);
    if (isHidden) hiddenCount += 1;
    if (card.hasAttribute('data-calm-hidden') !== isHidden) {
      card.toggleAttribute('data-calm-hidden', isHidden);
    }
    const needsControls = canAddControls && nearbyCards.has(card);
    if (needsControls && updateControls(card, state, memory, nights)) updatedCount += 1;
  }
  updatePill(hiddenCount);
  return true;
}
