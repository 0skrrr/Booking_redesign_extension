import { element } from '../../shared/dom.ts';
import { message } from '../../shared/messages.ts';
import type { RecentSearch } from '../memory/recentSearches.ts';
import { createField } from './controls.ts';
import { buildSearch, readTrip, type Trip } from './searchAddress.ts';

const maximumGuests = '30';
const suggestionsId = 'recent-places';

function localToday(): string {
  const now = new Date();
  const parts = [now.getFullYear(), now.getMonth() + 1, now.getDate()];
  return parts.map((part) => String(part).padStart(2, '0')).join('-');
}

function readForm(form: HTMLFormElement): Trip {
  const data = new FormData(form);
  const read = (name: keyof Trip) => String(data.get(name) ?? '');
  return {
    place: read('place'),
    checkin: read('checkin'),
    checkout: read('checkout'),
    adults: read('adults'),
    rooms: read('rooms'),
    childAges: read('childAges'),
  };
}

function requireDatesTogether(form: HTMLFormElement) {
  const [checkin, checkout] = ['checkin', 'checkout'].map(
    (name) => form.elements.namedItem(name) as HTMLInputElement,
  );
  if (!checkin || !checkout) return;
  const update = () => {
    checkin.required = Boolean(checkout.value);
    checkout.required = Boolean(checkin.value);
    if (!checkin.value) return;
    const nextDay = new Date(`${checkin.value}T12:00:00Z`);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    checkout.min = nextDay.toISOString().slice(0, 10);
  };
  form.addEventListener('input', update);
  update();
}

function createSuggestions(searches: RecentSearch[]) {
  const places = new Set(searches.map(({ place }) => place));
  const options = [...places].map((value) => element('option', { value }));
  return element('datalist', { id: suggestionsId }, ...options);
}

export function createSearchForm(
  url: URL,
  searches: RecentSearch[],
  onSearch: (address: URL) => void,
) {
  const trip = readTrip(url);
  const place = createField('place', message('page.search.place'), 'place', {
    value: trip.place,
    required: true,
  });
  place.querySelector('input')?.setAttribute('list', suggestionsId);
  const date = { type: 'date', min: localToday() };
  const people = { type: 'number', min: '1', max: maximumGuests, required: true };
  const submit = element(
    'button',
    { type: 'submit', className: 'primary' },
    message('page.search.submit'),
  );
  submit.dataset.action = 'search';
  const form = element(
    'form',
    { className: 'search' },
    place,
    createSuggestions(searches),
    createField('checkin', message('page.search.checkin'), '', { ...date, value: trip.checkin }),
    createField('checkout', message('page.search.checkout'), '', { ...date, value: trip.checkout }),
    createField('adults', message('page.search.adults'), 'number', {
      ...people,
      value: trip.adults,
    }),
    createField('rooms', message('page.search.rooms'), 'number', { ...people, value: trip.rooms }),
    createField('childAges', message('page.search.childAges'), 'ages', {
      value: trip.childAges,
      placeholder: message('page.search.childAgesExample'),
    }),
    submit,
  );
  requireDatesTogether(form);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    onSearch(buildSearch(new URL(location.href), readForm(form)));
  });
  return form;
}
