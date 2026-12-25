import { siteOrigin } from '../../shared/site.ts';

export const recentSearchesKey = 'recentSearches';
const maximumSearches = 6;

const keptParameters = [
  'ss',
  'dest_id',
  'dest_type',
  'checkin',
  'checkout',
  'group_adults',
  'group_children',
  'age',
  'no_rooms',
  'nflt',
  'order',
];

export type RecentSearch = { place: string; checkin: string; checkout: string; address: string };

export function readRecentSearch(url: URL): RecentSearch | null {
  const place = url.searchParams.get('ss');
  if (!place) return null;
  const query = new URLSearchParams();
  for (const name of keptParameters) {
    for (const value of url.searchParams.getAll(name)) query.append(name, value);
  }
  return {
    place,
    checkin: url.searchParams.get('checkin') ?? '',
    checkout: url.searchParams.get('checkout') ?? '',
    address: `${siteOrigin}${url.pathname}?${query}`,
  };
}

const resultsAddress = /^https:\/\/www\.booking\.com\/searchresults(?:\.[a-z-]+)?\.html\?/;

const isRecentSearch = (value: unknown): value is RecentSearch => {
  if (typeof value !== 'object' || value === null) return false;
  const { place, checkin, checkout, address } = value as Record<string, unknown>;
  const areStrings = [place, checkin, checkout, address].every((text) => typeof text === 'string');
  return areStrings && resultsAddress.test(String(address));
};

export function parseRecentSearches(stored: unknown): RecentSearch[] {
  return Array.isArray(stored) ? stored.filter(isRecentSearch).slice(0, maximumSearches) : [];
}

export function addRecentSearch(searches: RecentSearch[], added: RecentSearch): RecentSearch[] {
  const isSameTrip = (search: RecentSearch) =>
    search.place === added.place &&
    search.checkin === added.checkin &&
    search.checkout === added.checkout;
  return [added, ...searches.filter((search) => !isSameTrip(search))].slice(0, maximumSearches);
}
