import { element } from '../../shared/dom.ts';
import { type MessageKey, message } from '../../shared/messages.ts';
import { type Settings, settingsKey, usualMinimumReviews } from '../../shared/settings.ts';
import { replaceKeepingFocus, shadowOf } from '../../shared/shadow.ts';
import { selectors } from '../../shared/site.ts';
import { activeFilters } from '../saved-filters/searchUrl.ts';

const quickFilters: { filter: string; label: MessageKey }[] = [
  { filter: 'fc=2', label: 'filters.quick.freeCancellation' },
  { filter: 'review_score=80', label: 'filters.quick.score' },
  { filter: 'mealplan=1', label: 'filters.quick.breakfast' },
  { filter: 'hotelfacility=2', label: 'filters.quick.parking' },
];

const drawn = new WeakMap<Element, string>();

const findCheckbox = (filter: string) =>
  document.querySelector<HTMLInputElement>(`[data-filters-item$=":${filter}"] input`);

function createChip(action: string, label: string, isOn: boolean, onPress: () => void) {
  const chip = element('button', { type: 'button', className: 'chip' }, label);
  chip.dataset.action = action;
  chip.setAttribute('aria-pressed', String(isOn));
  chip.addEventListener('click', onPress);
  return chip;
}

function createReviewsChip(settings: Settings) {
  const isOn = settings.minimumReviews > 0;
  const count = String(settings.minimumReviews || usualMinimumReviews);
  return createChip('reviews', message('filters.quick.reviews', { count }), isOn, () => {
    const minimumReviews = isOn ? 0 : usualMinimumReviews;
    void chrome.storage.local.set({ [settingsKey]: { ...settings, minimumReviews } });
  });
}

export function updateQuickFilters(settings: Settings) {
  const host = document.querySelector(selectors.breadcrumbs);
  if (!host) return;
  const active = activeFilters(new URL(location.href));
  const available = quickFilters.filter(({ filter }) => findCheckbox(filter));
  const signature = JSON.stringify([settings, active, available]);
  if (drawn.get(host) === signature) return;
  if (!settings.calmLook && !drawn.has(host)) return;
  drawn.set(host, signature);
  if (!settings.calmLook) {
    shadowOf(host).replaceChildren(document.createElement('slot'));
    return;
  }
  const chips = available.map(({ filter, label }) =>
    createChip(filter, message(label), active.includes(filter), () =>
      findCheckbox(filter)?.click(),
    ),
  );
  const note = settings.keepFilters ? message('filters.quick.kept') : '';
  const bar = element('div', { className: 'bar' }, ...chips, createReviewsChip(settings));
  bar.append(element('span', { className: 'quiet' }, note));
  replaceKeepingFocus(shadowOf(host), bar);
}
