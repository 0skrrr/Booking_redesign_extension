import { activeFilters } from '../saved-filters/searchUrl.ts';

export type Trip = {
  place: string;
  checkin: string;
  checkout: string;
  adults: string;
  rooms: string;
  childAges: string;
};

const placeParameters = ['dest_id', 'dest_type'];
const oldestChild = 17;

export function readTrip(url: URL): Trip {
  const read = (name: string) => url.searchParams.get(name) ?? '';
  return {
    place: read('ss'),
    checkin: read('checkin'),
    checkout: read('checkout'),
    adults: read('group_adults') || '2',
    rooms: read('no_rooms') || '1',
    childAges: url.searchParams.getAll('age').join(', '),
  };
}

export function parseChildAges(text: string): string[] {
  const ages = text.match(/\d+/g) ?? [];
  return ages.filter((age) => Number(age) <= oldestChild).map((age) => String(Number(age)));
}

export function buildSearch(current: URL, trip: Trip): URL {
  const ages = parseChildAges(trip.childAges);
  const query = new URLSearchParams({ ss: trip.place.trim() });
  if (trip.checkin && trip.checkout) {
    query.set('checkin', trip.checkin);
    query.set('checkout', trip.checkout);
  }
  query.set('group_adults', trip.adults);
  query.set('no_rooms', trip.rooms);
  query.set('group_children', String(ages.length));
  for (const age of ages) query.append('age', age);
  const isSamePlace = trip.place.trim() === readTrip(current).place;
  for (const name of isSamePlace ? [...placeParameters, 'nflt', 'order'] : []) {
    const value = current.searchParams.get(name);
    if (value) query.set(name, value);
  }
  return new URL(`${current.pathname}?${query}`, current);
}

export function withOrder(current: URL, order: string): URL {
  const next = new URL(current);
  next.searchParams.set('order', order);
  next.searchParams.delete('offset');
  return next;
}

const priceFilter = /^price=[A-Z]{3}-\w+-(\d+)-1$/;

export const readMaximumPrice = (url: URL): string =>
  activeFilters(url)
    .map((filter) => priceFilter.exec(filter)?.[1])
    .find(Boolean) ?? '';

export function withMaximumPrice(current: URL, currency: string, maximum: number): URL {
  const others = activeFilters(current).filter((filter) => filter && !filter.startsWith('price='));
  const added = maximum > 0 ? [`price=${currency}-min-${maximum}-1`] : [];
  const next = new URL(current);
  next.searchParams.set('nflt', [...others, ...added].join(';'));
  next.searchParams.delete('offset');
  return next;
}
