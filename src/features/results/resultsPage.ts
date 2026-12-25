import baseStyles from '../../shared/base.css';
import type { Settings } from '../../shared/settings.ts';
import { replaceKeepingFocus, shadowOf } from '../../shared/shadow.ts';
import { selectors } from '../../shared/site.ts';
import type { HotelMemory } from '../memory/hotelMemory.ts';
import cardStyles from './card.css';
import { readDetails } from './cardDetails.ts';
import { type CardFacts, findPressureMessages, findTitleLink, readCard } from './cardReader.ts';
import { updatePill } from './hiddenPill.ts';
import { createControlsRow, createHotelCard, type HotelCard } from './hotelCard.ts';
import { countNights } from './prices.ts';

type CardState = { link: Element; address: string; facts: CardFacts; signature: string };

export type ResultsContext = {
  settings: Settings;
  memory: HotelMemory;
  watchCard: (card: Element) => void;
  openDates: () => void;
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

const priceOf = (card: Element) => card.querySelector(selectors.price)?.textContent ?? '';

function stateFor(card: Element): CardState | null {
  const known = cardStates.get(card);
  const isSameLink = known?.link.isConnected && known.link.getAttribute('href') === known.address;
  if (known && isSameLink && known.facts.priceText === priceOf(card)) return known;
  const link = findTitleLink(card);
  const address = link?.getAttribute('href') ?? '';
  const facts = readCard(card, address);
  if (!link || !facts) return null;
  const state = { link, address, facts, signature: '' };
  cardStates.set(card, state);
  return state;
}

function isCardHidden(facts: CardFacts, settings: Settings, hidden: Set<string>): boolean {
  if (hidden.has(facts.slug)) return true;
  if (settings.hideAds && facts.isAd) return true;
  return facts.reviewCount !== null && facts.reviewCount < settings.minimumReviews;
}

function draw(card: Element, state: CardState, context: ResultsContext, nights: number) {
  const { settings, memory } = context;
  const pressureMessages = findPressureMessages(card);
  for (const found of pressureMessages) found.setAttribute('data-calm-pressure', '');
  const hotel: HotelCard = {
    facts: state.facts,
    details: readDetails(card),
    memory,
    nights,
    pressure: settings.hidePressure ? '' : (pressureMessages[0]?.textContent?.trim() ?? ''),
    openDates: context.openDates,
  };
  const root = shadowOf(card, baseStyles, cardStyles);
  if (settings.calmLook && hotel.details.imageAddress) {
    replaceKeepingFocus(root, createHotelCard(hotel));
  } else {
    replaceKeepingFocus(root, document.createElement('slot'), createControlsRow(hotel));
  }
}

function updateCard(card: Element, state: CardState, context: ResultsContext, nights: number) {
  const { settings, memory } = context;
  const { slug } = state.facts;
  const signature = [
    nights,
    settings.calmLook,
    settings.hidePressure,
    memory.viewed.get(slug),
    memory.hidden.has(slug),
    memory.shortlist.has(slug),
  ].join('|');
  if (signature === state.signature) return false;
  draw(card, state, context, nights);
  state.signature = signature;
  return true;
}

export function updateResults(context: ResultsContext, hasTimeLeft: () => boolean): boolean {
  const { settings, memory, watchCard } = context;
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
    if (nearbyCards.has(card) && updateCard(card, state, context, nights)) updatedCount += 1;
  }
  updatePill(hiddenCount);
  return true;
}
