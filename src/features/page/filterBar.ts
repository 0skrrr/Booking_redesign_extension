import { element } from '../../shared/dom.ts';
import { type MessageKey, message } from '../../shared/messages.ts';
import { type Settings, settingsKey, usualMinimumReviews } from '../../shared/settings.ts';
import { activeFilters } from '../saved-filters/searchUrl.ts';
import { createButton } from './controls.ts';
import { pressSiteFilter, readSiteFilter } from './siteFilters.ts';

const quickFilters: { filter: string; label: MessageKey }[] = [
  { filter: 'fc=2', label: 'filters.quick.freeCancellation' },
  { filter: 'review_score=80', label: 'filters.quick.score' },
  { filter: 'mealplan=1', label: 'filters.quick.breakfast' },
  { filter: 'hotelfacility=2', label: 'filters.quick.parking' },
];

export type Chip = { filter: string; label: string; isOn: boolean };

export function readChips(url: URL): Chip[] {
  const active = activeFilters(url).filter(Boolean);
  const quick = quickFilters
    .filter(({ filter }) => active.includes(filter) || readSiteFilter(filter))
    .map(({ filter, label }) => ({
      filter,
      label: message(label),
      isOn: active.includes(filter),
    }));
  const others = active
    .filter((filter) => !quickFilters.some((known) => known.filter === filter))
    .map((filter) => ({ filter, label: readSiteFilter(filter)?.label ?? '', isOn: true }));
  return [...quick, ...others.filter(({ label }) => label)];
}

function createChip(action: string, label: string, isOn: boolean, onPress: () => void) {
  const chip = createButton(action, label, 'chip', onPress);
  chip.setAttribute('aria-pressed', String(isOn));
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

export function createFilterBar(
  url: URL,
  chips: Chip[],
  settings: Settings,
  openPanel: () => void,
) {
  const count = activeFilters(url).filter(Boolean).length;
  const label = count
    ? message('filters.allActive', { count: String(count) })
    : message('filters.all');
  return element(
    'div',
    { className: 'bar' },
    createButton('filters', label, 'chip', openPanel),
    ...chips.map((chip) =>
      createChip(chip.filter, chip.label, chip.isOn, () => pressSiteFilter(chip.filter)),
    ),
    createReviewsChip(settings),
  );
}
