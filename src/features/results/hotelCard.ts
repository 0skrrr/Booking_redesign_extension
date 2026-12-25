import { type Child, element } from '../../shared/dom.ts';
import { countMessage, message, relativeDay } from '../../shared/messages.ts';
import { type HotelMemory, setHidden, setShortlisted } from '../memory/hotelMemory.ts';
import type { CardDetails } from './cardDetails.ts';
import type { CardFacts } from './cardReader.ts';
import { pricePerNight } from './prices.ts';

export type HotelCard = {
  facts: CardFacts;
  details: CardDetails;
  memory: HotelMemory;
  nights: number;
  pressure: string;
  openDates: (() => void) | null;
};

const line = (className: string, text: string) => (text ? [element('p', { className }, text)] : []);

function actionButton(action: string, label: string, hotelName: string, onPress: () => void) {
  const button = element('button', { type: 'button' }, label);
  button.dataset.action = action;
  button.setAttribute('aria-label', `${label}: ${hotelName}`);
  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    onPress();
  });
  return button;
}

export function memoryButtons({ slug, name }: CardFacts, memory: HotelMemory): Child[] {
  const isHidden = memory.hidden.has(slug);
  const isSaved = memory.shortlist.has(slug);
  const hideLabel = message(isHidden ? 'results.card.unhide' : 'results.card.hide');
  const saveLabel = message(isSaved ? 'results.card.shortlisted' : 'results.card.shortlist');
  const hide = actionButton('hide', hideLabel, name, () => void setHidden(slug, !isHidden));
  const save = actionButton(
    'shortlist',
    saveLabel,
    name,
    () => void setShortlisted(slug, isSaved ? null : name),
  );
  save.setAttribute('aria-pressed', String(isSaved));
  return [hide, save];
}

export function viewedNote(slug: string, memory: HotelMemory): Child[] {
  const viewedAt = memory.viewed.get(slug);
  if (!viewedAt) return [];
  const when = relativeDay(viewedAt, Date.now());
  return line('note', message('results.card.viewed', { when }));
}

function factsColumn({ facts, details, memory, pressure }: HotelCard) {
  const link = element('a', { href: facts.address, target: '_blank', rel: 'noopener' }, facts.name);
  link.dataset.action = 'open';
  link.addEventListener('click', (event) => event.stopPropagation());
  const stars = details.starCount ? countMessage('results.card.stars', details.starCount) : '';
  const where = [details.place, details.distance, stars].filter(Boolean).join(', ');
  const reviews = element('p', {});
  if (details.score) reviews.append(element('strong', {}, details.score), ' ');
  reviews.append(
    element('span', { className: 'quiet' }, [details.scoreWord, details.reviews].join(' ').trim()),
  );
  const perks = details.perks.map((perk) => message(perk));
  return element(
    'div',
    { className: 'facts' },
    ...line('quiet', details.paidLabel ? message(details.paidLabel) : ''),
    element('h3', {}, link),
    ...line('quiet', where),
    reviews,
    ...line('quiet', [details.room, ...perks].filter(Boolean).join(', ')),
    ...viewedNote(facts.slug, memory),
    ...line('quiet', pressure),
  );
}

function priceLines({ facts, details, nights }: HotelCard): Child[] {
  const perNight = pricePerNight(facts.priceText, nights, document.documentElement.lang);
  if (!perNight) return line('amount', facts.priceText);
  return [
    ...line('amount', perNight),
    ...line('quiet', message('results.card.perNight')),
    ...line('quiet', message('results.card.total', { price: facts.priceText.trim() })),
    ...line('quiet', details.taxes),
    ...line('note', details.memberNote),
  ];
}

function offerColumn(card: HotelCard) {
  const offer = element('div', { className: 'offer' }, ...priceLines(card));
  if (!card.facts.priceText && card.openDates) {
    const label = message('results.card.selectDates');
    const dates = actionButton('dates', label, card.facts.name, card.openDates);
    dates.className = 'primary';
    offer.append(dates);
  }
  const buttons = memoryButtons(card.facts, card.memory);
  offer.append(element('div', { className: 'actions' }, ...buttons));
  return offer;
}

export const canDrawCard = ({ facts, details, nights }: HotelCard) =>
  facts.hasTitle && details.imageAddress !== '' && (nights === 0 || facts.priceText !== '');

export function createHotelCard(card: HotelCard) {
  const photo = element('img', { className: 'photo', alt: '', decoding: 'async' });
  photo.src = card.details.imageAddress;
  const content = element(
    'div',
    { className: 'card' },
    photo,
    factsColumn(card),
    offerColumn(card),
  );
  return element('div', { className: 'sizer' }, content);
}

export function createControlsRow({ facts, memory, nights }: HotelCard) {
  const perNight = pricePerNight(facts.priceText, nights, document.documentElement.lang);
  const price = perNight ? message('results.card.pricePerNight', { price: perNight }) : '';
  return element(
    'div',
    { className: 'controls' },
    ...viewedNote(facts.slug, memory),
    ...line('', price),
    ...memoryButtons(facts, memory),
  );
}
