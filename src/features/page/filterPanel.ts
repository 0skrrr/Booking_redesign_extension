import { type Child, element } from '../../shared/dom.ts';
import { message } from '../../shared/messages.ts';
import { createButton, createField } from './controls.ts';
import { readMaximumPrice, withMaximumPrice } from './searchAddress.ts';
import { type FilterGroup, pressSiteFilter, type SiteFilter } from './siteFilters.ts';

function createOption({ filter, label, count, isOn }: SiteFilter, group: string) {
  const checkbox = element('input', { type: 'checkbox', checked: isOn });
  checkbox.dataset.action = `${group}:${filter}`;
  checkbox.addEventListener('change', () => pressSiteFilter(filter));
  const amount = element('span', { className: 'quiet' }, count);
  return element('label', { className: 'option' }, checkbox, label, amount);
}

function createGroup({ title, filters, more }: FilterGroup) {
  const options: Child[] = filters.map((filter) => createOption(filter, title));
  if (more) {
    const showMore = message('filters.showMore');
    options.push(createButton(`more-${title}`, showMore, '', () => more.click()));
  }
  return element('section', { className: 'group' }, element('h2', {}, title), ...options);
}

function createPriceForm(url: URL, currency: string) {
  const field = createField('maximum', message('filters.maximumPrice', { currency }), '', {
    type: 'number',
    min: '0',
    step: '1',
    value: readMaximumPrice(url),
  });
  const apply = element('button', { type: 'submit' }, message('filters.apply'));
  const form = element('form', {}, field, apply);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const maximum = Number(new FormData(form).get('maximum'));
    location.assign(withMaximumPrice(new URL(location.href), currency, maximum));
  });
  return form;
}

export function createFilterPanel(
  url: URL,
  groups: FilterGroup[],
  currency: string,
  isKept: boolean,
  close: () => void,
) {
  return element(
    'div',
    { className: 'panel' },
    element('p', { className: 'quiet' }, isKept ? message('filters.quick.kept') : ''),
    ...(currency ? [createPriceForm(url, currency)] : []),
    ...groups.map(createGroup),
    createButton('done', message('filters.close'), 'primary done', close),
  );
}
