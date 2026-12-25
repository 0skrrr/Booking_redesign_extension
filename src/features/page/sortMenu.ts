import { element } from '../../shared/dom.ts';
import { type MessageKey, message } from '../../shared/messages.ts';
import { withOrder } from './searchAddress.ts';

const orders: { order: string; label: MessageKey }[] = [
  { order: 'popularity', label: 'page.sort.popularity' },
  { order: 'price', label: 'page.sort.price' },
  { order: 'bayesian_review_score', label: 'page.sort.score' },
  { order: 'distance_from_search', label: 'page.sort.distance' },
];

export function createSortMenu(url: URL) {
  const current = url.searchParams.get('order') || 'popularity';
  const select = element('select', {});
  select.dataset.action = 'sort';
  for (const { order, label } of orders) {
    select.append(element('option', { value: order, selected: order === current }, message(label)));
  }
  if (!orders.some(({ order }) => order === current)) select.selectedIndex = -1;
  select.addEventListener('change', () =>
    location.assign(withOrder(new URL(location.href), select.value)),
  );
  return element('label', { className: 'sort' }, message('page.sort.label'), select);
}
