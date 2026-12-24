export const savedSearchKey = 'savedSearch';

export type SavedSearch = { filters: string; order: string };

const portableFilters = new Set([
  'fc',
  'hotelfacility',
  'roomfacility',
  'mealplan',
  'review_score',
  'price',
  'ht_id',
  'class',
  'tdb',
  'distance',
  'pmt',
  'stay_type',
  'privacy_type',
  'popular_activities',
  'accessible_facilities',
  'accessible_room_facilities',
  'SustainablePropertyLevelFilter',
  'oos',
]);

const safeFilter = /^(\w+)=[\w.-]+$/;
const safeOrder = /^\w*$/;

export function keepPortableFilters(filters: string): string {
  return filters
    .split(';')
    .filter((filter) => portableFilters.has(safeFilter.exec(filter)?.[1] ?? ''))
    .join(';');
}

export const activeFilters = (url: URL) => (url.searchParams.get('nflt') ?? '').split(';');

export function readSavedSearch(url: URL): SavedSearch {
  const order = url.searchParams.get('order') ?? '';
  return {
    filters: keepPortableFilters(url.searchParams.get('nflt') ?? ''),
    order: safeOrder.test(order) ? order : '',
  };
}

export function parseSavedSearch(stored: unknown): SavedSearch {
  const { filters, order } = (stored ?? {}) as Record<string, unknown>;
  return {
    filters: typeof filters === 'string' ? keepPortableFilters(filters) : '',
    order: typeof order === 'string' && safeOrder.test(order) ? order : '',
  };
}

export const isEmptySearch = (saved: SavedSearch) => !saved.filters && !saved.order;

const hasOwnFilters = (url: URL) => url.searchParams.has('nflt') || url.searchParams.has('order');

const destination = (url: URL) =>
  url.searchParams.get('ss') || url.searchParams.get('dest_id') || '';

const trip = (url: URL) =>
  [
    destination(url),
    ...['checkin', 'checkout', 'group_adults', 'no_rooms'].map((name) =>
      url.searchParams.get(name),
    ),
  ].join('|');

export type SearchStep = 'remember' | 'reapply' | 'nothing';

export function nextSearchStep(previous: URL | null, current: URL, saved: SavedSearch): SearchStep {
  if (hasOwnFilters(current)) return 'remember';
  if (!previous) return 'nothing';
  if (trip(previous) === trip(current)) return hasOwnFilters(previous) ? 'remember' : 'nothing';
  return isEmptySearch(saved) ? 'nothing' : 'reapply';
}

export function withSavedSearch(url: URL, saved: SavedSearch): URL {
  const updated = new URL(url);
  if (saved.filters) updated.searchParams.set('nflt', saved.filters);
  if (saved.order) updated.searchParams.set('order', saved.order);
  return updated;
}
