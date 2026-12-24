import { siteOrigin } from '../../shared/site.ts';

const viewedPrefix = 'viewed:';
const hiddenPrefix = 'hidden:';
const shortlistPrefix = 'shortlist:';
const daysToKeepViews = 180;
const millisecondsPerDay = 86_400_000;

export type HotelMemory = {
  viewed: Map<string, number>;
  hidden: Set<string>;
  shortlist: Map<string, string>;
};

export function parseHotelMemory(stored: Record<string, unknown>): HotelMemory {
  const memory: HotelMemory = { viewed: new Map(), hidden: new Set(), shortlist: new Map() };
  for (const [key, value] of Object.entries(stored)) {
    if (key.startsWith(viewedPrefix) && typeof value === 'number') {
      memory.viewed.set(key.slice(viewedPrefix.length), value);
    } else if (key.startsWith(hiddenPrefix)) {
      memory.hidden.add(key.slice(hiddenPrefix.length));
    } else if (key.startsWith(shortlistPrefix) && typeof value === 'string') {
      memory.shortlist.set(key.slice(shortlistPrefix.length), value);
    }
  }
  return memory;
}

export function expiredViewKeys(stored: Record<string, unknown>, now: number): string[] {
  const oldest = now - daysToKeepViews * millisecondsPerDay;
  return Object.entries(stored)
    .filter(([key, value]) => key.startsWith(viewedPrefix) && Number(value) < oldest)
    .map(([key]) => key);
}

export const hotelAddress = (slug: string) => `${siteOrigin}/hotel/${slug}.html`;

export const rememberView = (slug: string) =>
  chrome.storage.local.set({ [viewedPrefix + slug]: Date.now() });

export const setHidden = (slug: string, isHidden: boolean) =>
  isHidden
    ? chrome.storage.local.set({ [hiddenPrefix + slug]: true })
    : chrome.storage.local.remove(hiddenPrefix + slug);

export const setShortlisted = (slug: string, name: string | null) =>
  name === null
    ? chrome.storage.local.remove(shortlistPrefix + slug)
    : chrome.storage.local.set({ [shortlistPrefix + slug]: name });

export const restoreHidden = (slugs: Iterable<string>) =>
  chrome.storage.local.remove([...slugs].map((slug) => hiddenPrefix + slug));
