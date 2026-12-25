import { visibleTexts } from '../../shared/dom.ts';
import { selectors } from '../../shared/site.ts';

export type SiteFilter = { filter: string; label: string; count: string; isOn: boolean };
export type FilterGroup = { title: string; filters: SiteFilter[]; more: HTMLElement | null };

const itemAttribute = 'data-filters-item';
const amount = /^[\d.,\s+]+$/;

const findItem = (filter: string) =>
  document.querySelector(`[${itemAttribute}$=":${CSS.escape(filter)}"]`);

const checkboxIn = (item: Element | null) =>
  item?.querySelector<HTMLInputElement>('input[type="checkbox"]') ?? null;

function readItem(item: Element): SiteFilter | null {
  const name = item.getAttribute(itemAttribute) ?? '';
  const checkbox = checkboxIn(item);
  const texts = visibleTexts(item);
  const label = texts.find((text) => !amount.test(text));
  if (!checkbox || !label) return null;
  return {
    filter: name.slice(name.indexOf(':') + 1),
    label,
    count: texts.find((text) => amount.test(text)) ?? '',
    isOn: checkbox.checked,
  };
}

export const readSiteFilter = (filter: string): SiteFilter | null => {
  const item = findItem(filter);
  return item && readItem(item);
};

export const pressSiteFilter = (filter: string) => checkboxIn(findItem(filter))?.click();

export function readFilterGroups(): FilterGroup[] {
  const groups = [...document.querySelectorAll(selectors.filterGroup)].map((group) => ({
    title: visibleTexts(group)[0] ?? '',
    filters: [...group.querySelectorAll(`[${itemAttribute}]`)]
      .map(readItem)
      .filter((item) => item !== null),
    more: group.querySelector<HTMLElement>('button[aria-expanded="false"]'),
  }));
  return groups.filter(({ filters }) => filters.length);
}

export function readCurrency(url: URL): string {
  const shown = document.querySelector(selectors.currency)?.textContent ?? '';
  return /\b[A-Z]{3}\b/.exec(shown)?.[0] ?? url.searchParams.get('selected_currency') ?? '';
}
