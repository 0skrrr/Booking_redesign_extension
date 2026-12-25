import baseStyles from '../../shared/base.css';
import { element } from '../../shared/dom.ts';
import { message } from '../../shared/messages.ts';
import type { Settings } from '../../shared/settings.ts';
import { replaceKeepingFocus, shadowOf } from '../../shared/shadow.ts';
import type { HotelMemory } from '../memory/hotelMemory.ts';
import type { RecentSearch } from '../memory/recentSearches.ts';
import { createFilterBar, readChips } from './filterBar.ts';
import { createFilterPanel } from './filterPanel.ts';
import { createSearchForm } from './searchForm.ts';
import shellStyles from './shell.css';
import { createRail, readRail } from './sideRail.ts';
import { readCurrency, readFilterGroups } from './siteFilters.ts';

export type PageContext = {
  settings: Settings;
  memory: HotelMemory;
  searches: RecentSearch[];
  onSearch: (address: URL) => void;
  showOriginal: () => void;
};

const pageMark = 'data-calm-page';

function createShell() {
  const host = element('div', { id: 'calm-stays' });
  const regions = {
    search: element('div'),
    filters: element('div'),
    rail: element('div'),
    panel: element('dialog'),
  };
  const { search, filters, rail, panel } = regions;
  panel.setAttribute('aria-label', message('filters.all'));
  const width = element('div', { className: 'width' }, search, filters, rail);
  shadowOf(host, baseStyles, shellStyles).append(
    element('div', { className: 'top' }, width),
    panel,
  );
  return { host, regions, signatures: new Map<Element, string>() };
}

let shell: ReturnType<typeof createShell> | null = null;

function redraw(region: Element, content: unknown, create: () => Element) {
  const signature = JSON.stringify(content);
  if (!shell || shell.signatures.get(region) === signature) return;
  shell.signatures.set(region, signature);
  replaceKeepingFocus(region, create());
}

function updatePanel(url: URL, { keepFilters }: Settings) {
  const panel = shell?.regions.panel;
  if (!panel?.open) return;
  const groups = readFilterGroups();
  const currency = readCurrency(url);
  redraw(panel, [url.search, groups, currency, keepFilters], () =>
    createFilterPanel(url, groups, currency, keepFilters, () => panel.close()),
  );
}

export function showCalmPage({ onSearch, searches }: PageContext) {
  shell ??= createShell();
  const { host, regions } = shell;
  if (!host.isConnected) document.documentElement.insertBefore(host, document.body);
  const isReady = document.querySelector('[data-calm-list]') !== null;
  document.documentElement.setAttribute(pageMark, isReady ? 'ready' : 'waiting');
  const url = new URL(location.href);
  redraw(regions.search, url.search, () => createSearchForm(url, searches, onSearch));
}

export function updateCalmPage(context: PageContext) {
  showCalmPage(context);
  if (!shell) return;
  const { settings, memory, searches, showOriginal } = context;
  const { filters, rail, panel } = shell.regions;
  const url = new URL(location.href);
  const chips = readChips(url);
  redraw(filters, [url.search, chips, settings], () =>
    createFilterBar(url, chips, settings, () => {
      panel.showModal();
      updatePanel(new URL(location.href), settings);
    }),
  );
  const content = readRail(url, memory, searches);
  redraw(rail, [url.search, content], () => createRail(url, content, showOriginal));
  updatePanel(url, settings);
}

export function openDates() {
  const field = shell?.regions.search.querySelector<HTMLInputElement>('input[name="checkin"]');
  field?.focus();
  field?.showPicker();
}

export function hideCalmPage() {
  document.documentElement.removeAttribute(pageMark);
  shell?.host.remove();
}
