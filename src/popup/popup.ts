import {
  type HotelMemory,
  hotelAddress,
  parseHotelMemory,
  restoreHidden,
  setShortlisted,
} from '../features/memory/hotelMemory.ts';
import {
  parseRecentSearches,
  type RecentSearch,
  recentSearchesKey,
} from '../features/memory/recentSearches.ts';
import { countMessage, message } from '../shared/messages.ts';
import { parseSettings, type Settings, settingsKey, toggleNames } from '../shared/settings.ts';

type Child = Node | string;

function element<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  properties: Partial<HTMLElementTagNameMap[Tag]> = {},
  ...children: Child[]
) {
  const created = document.createElement(tag);
  Object.assign(created, properties);
  created.append(...children);
  return created;
}

const row = (...children: Child[]) => element('div', { className: 'row' }, ...children);
const link = (href: string, text: string) => element('a', { href, target: '_blank' }, text);

function changeSettings(settings: Settings, change: Partial<Settings>) {
  Object.assign(settings, change);
  void chrome.storage.local.set({ [settingsKey]: settings });
}

function settingsSection(settings: Settings): Child[] {
  const toggles = toggleNames.map((name) => {
    const input = element('input', { type: 'checkbox', checked: settings[name] });
    input.addEventListener('change', () => changeSettings(settings, { [name]: input.checked }));
    return element('label', { className: 'row' }, message(`popup.settings.${name}`), input);
  });
  const reviews = element('input', { type: 'number', min: '0', step: '1' });
  reviews.value = String(settings.minimumReviews);
  reviews.addEventListener('change', () => {
    const minimumReviews = Math.max(0, Math.floor(reviews.valueAsNumber || 0));
    changeSettings(settings, { minimumReviews });
  });
  const label = element(
    'label',
    { className: 'row' },
    message('popup.settings.minimumReviews'),
    reviews,
  );
  return [element('h2', {}, message('popup.settings.title')), ...toggles, label];
}

function shortlistSection({ shortlist, hidden }: HotelMemory): Child[] {
  const hotels = [...shortlist].map(([slug, name]) => {
    const remove = element('button', { type: 'button' }, '×');
    remove.setAttribute('aria-label', message('popup.shortlist.remove', { name }));
    remove.addEventListener('click', () => void setShortlisted(slug, null));
    return row(link(hotelAddress(slug), name), remove);
  });
  const empty = element('p', {}, message('popup.shortlist.empty'));
  const section: Child[] = [element('h2', {}, message('popup.shortlist.title'))];
  section.push(...(hotels.length ? hotels : [empty]));
  if (hidden.size) {
    const label = countMessage('popup.hidden.restore', hidden.size);
    const restore = element('button', { type: 'button' }, label);
    restore.addEventListener('click', () => void restoreHidden(hidden));
    section.push(restore);
  }
  return section;
}

function formatDates({ checkin, checkout }: RecentSearch): string {
  const dates = [checkin, checkout].map((date) => new Date(`${date}T00:00`));
  const [from, to] = dates;
  if (!from || !to || dates.some((date) => Number.isNaN(date.getTime()))) return '';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).formatRange(from, to);
}

function recentSection(searches: RecentSearch[]): Child[] {
  const rows = searches.map((search) =>
    row(link(search.address, search.place), element('span', {}, formatDates(search))),
  );
  const empty = element('p', {}, message('popup.recent.empty'));
  return [element('h2', {}, message('popup.recent.title')), ...(rows.length ? rows : [empty])];
}

async function render() {
  const stored = await chrome.storage.local.get(null);
  document.title = message('app.name');
  document
    .querySelector('main')
    ?.replaceChildren(
      element('h1', {}, message('app.name')),
      ...shortlistSection(parseHotelMemory(stored)),
      ...recentSection(parseRecentSearches(stored[recentSearchesKey])),
      ...settingsSection(parseSettings(stored[settingsKey])),
    );
}

chrome.storage.local.onChanged.addListener((changes) => {
  if (Object.keys(changes).some((key) => key !== settingsKey)) void render();
});
void render();
