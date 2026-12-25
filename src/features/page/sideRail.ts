import { type Child, element } from '../../shared/dom.ts';
import { message } from '../../shared/messages.ts';
import { selectors } from '../../shared/site.ts';
import { type HotelMemory, hotelAddress } from '../memory/hotelMemory.ts';
import type { RecentSearch } from '../memory/recentSearches.ts';
import { createButton } from './controls.ts';
import { createSortMenu } from './sortMenu.ts';

export type RailContent = {
  heading: string;
  hasMap: boolean;
  mapImage: string;
  shortlist: [slug: string, name: string][];
  searches: RecentSearch[];
};

const findMapTrigger = () => document.querySelector<HTMLElement>(selectors.mapTrigger);

function openMap() {
  const trigger = findMapTrigger();
  (trigger?.querySelector<HTMLElement>('button,a') ?? trigger)?.click();
}

export function readRail(url: URL, memory: HotelMemory, searches: RecentSearch[]): RailContent {
  const trigger = findMapTrigger();
  const place = url.searchParams.get('ss');
  return {
    heading: document.querySelector('h1')?.textContent?.trim() ?? '',
    hasMap: trigger !== null,
    mapImage: trigger?.querySelector('img')?.src ?? '',
    shortlist: [...memory.shortlist],
    searches: searches.filter((search) => search.place !== place),
  };
}

function createMapButton(image: string) {
  const button = createButton('map', '', 'map', openMap);
  if (image) button.append(element('img', { src: image, alt: '' }));
  button.append(element('span', {}, message('page.map.open')));
  return button;
}

function createList(title: string, links: Child[], empty: string) {
  const content = links.length ? links : [element('p', { className: 'quiet' }, empty)];
  return element('section', { className: 'list' }, element('h2', {}, title), ...content);
}

export function createRail(url: URL, content: RailContent, showOriginal: () => void) {
  const hotels = content.shortlist.map(([slug, name]) =>
    element(
      'a',
      { className: 'link', href: hotelAddress(slug), target: '_blank', rel: 'noopener' },
      name,
    ),
  );
  const searches = content.searches.map(({ place, address }) =>
    element('a', { className: 'link', href: address }, place),
  );
  const parts: Child[] = [
    element(
      'section',
      { className: 'summary' },
      element('h2', {}, content.heading),
      createSortMenu(url),
      element('p', { className: 'quiet' }, message('page.sort.note')),
    ),
  ];
  if (content.hasMap) parts.push(createMapButton(content.mapImage));
  parts.push(createList(message('page.shortlist.title'), hotels, message('page.shortlist.empty')));
  if (searches.length) parts.push(createList(message('page.recent.title'), searches, ''));
  parts.push(createButton('original', message('page.original.show'), 'original', showOriginal));
  return element('aside', { className: 'rail' }, ...parts);
}
