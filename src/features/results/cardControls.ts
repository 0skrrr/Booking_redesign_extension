import { countMessage, message, relativeDay } from '../../shared/messages.ts';
import { type HotelMemory, setHidden, setShortlisted } from '../memory/hotelMemory.ts';
import type { CardFacts } from './cardReader.ts';
import { pricePerNight } from './prices.ts';

function createElement<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  className: string,
  text = '',
) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function createButton(label: string, hotelName: string, onPress: () => void) {
  const button = createElement('button', 'calm-button', label);
  button.type = 'button';
  button.setAttribute('aria-label', `${label}: ${hotelName}`);
  button.addEventListener('click', onPress);
  return button;
}

export function createControls(facts: CardFacts, memory: HotelMemory, nights: number) {
  const { slug, name } = facts;
  const row = createElement('div', 'calm-controls');
  row.addEventListener('click', (event) => event.stopPropagation());

  const viewedAt = memory.viewed.get(slug);
  const viewedText = viewedAt
    ? message('results.card.viewed', { when: relativeDay(viewedAt, Date.now()) })
    : '';
  row.append(createElement('span', 'calm-viewed', viewedText));

  const perNight = pricePerNight(facts.priceText, nights, document.documentElement.lang);
  if (perNight) {
    const text = message('results.card.perNight', { price: perNight });
    row.append(createElement('span', 'calm-per-night', text));
  }

  const isHidden = memory.hidden.has(slug);
  const hideLabel = message(isHidden ? 'results.card.unhide' : 'results.card.hide');
  row.append(createButton(hideLabel, name, () => void setHidden(slug, !isHidden)));

  const isSaved = memory.shortlist.has(slug);
  const saveLabel = message(isSaved ? 'results.card.shortlisted' : 'results.card.shortlist');
  const save = createButton(
    saveLabel,
    name,
    () => void setShortlisted(slug, isSaved ? null : name),
  );
  save.setAttribute('aria-pressed', String(isSaved));
  row.append(save);
  return row;
}

const revealAttribute = 'data-calm-reveal';
const pill = { element: null as HTMLButtonElement | null };

function createPill() {
  const button = createElement('button', 'calm-pill');
  button.type = 'button';
  button.addEventListener('click', () => {
    document.documentElement.toggleAttribute(revealAttribute);
    updatePill(Number(button.dataset.count));
  });
  document.documentElement.append(button);
  return button;
}

export function updatePill(count: number) {
  if (!count) {
    pill.element?.remove();
    pill.element = null;
    return;
  }
  pill.element ??= createPill();
  const isRevealed = document.documentElement.hasAttribute(revealAttribute);
  const text = countMessage(isRevealed ? 'results.pill.shown' : 'results.pill.hidden', count);
  if (pill.element.textContent !== text) pill.element.textContent = text;
  pill.element.dataset.count = String(count);
}
