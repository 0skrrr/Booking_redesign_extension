import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adDisclosure, hotelSlug, perkTexts, pressureText } from './site.ts';

test('pressure messages are recognised and room facts are not', () => {
  for (const text of ['We have 4 left at this price', 'Only 1 room left on our site']) {
    assert.match(text, pressureText);
  }
  assert.doesNotMatch('1 large double bed', pressureText);
  assert.doesNotMatch('2 nights, 2 adults', pressureText);
});

test('Czech pressure messages are recognised and room facts are not', () => {
  const pressure = [
    'Za tuto cenu máme už jen 1.',
    'Zbývá už jen 1 pokoj za tuto cenu',
    'Zbývají poslední 3 pokoje na našich stránkách',
    'Poslední 2 pokoje za tuto cenu',
    'O tento termín je velký zájem',
    'Naposledy rezervováno před 2 hodinami',
  ];
  for (const text of pressure) assert.match(text, pressureText);
  for (const text of ['1 velká manželská postel', '2 noci, 2 dospělí', 'Pokoj v posledním patře']) {
    assert.doesNotMatch(text, pressureText);
  }
});

test('ads and perks are recognised in Czech', () => {
  assert.match('Reklama Hotel', adDisclosure);
  assert.match('Toto místo je placená reklama ubytování Example', adDisclosure);
  assert.doesNotMatch('Hotel Reklamační', adDisclosure);
  const labelsFor = (text: string) =>
    perkTexts.filter(({ pattern }) => pattern.test(text)).map(({ label }) => label);
  assert.deepEqual(labelsFor('Zrušení zdarma Bez platby předem'), [
    'results.card.freeCancellation',
    'results.card.noPrepayment',
  ]);
  assert.deepEqual(labelsFor('Snídaně v ceně'), ['results.card.breakfast']);
});

test('hotels are identified whatever the language of the address', () => {
  const slugOf = (path: string) => hotelSlug(new URL(path, 'https://www.booking.com'));
  assert.equal(slugOf('/hotel/at/topazz.en-gb.html?aid=1'), 'at/topazz');
  assert.equal(slugOf('/hotel/at/topazz.cs.html'), 'at/topazz');
  assert.equal(slugOf('/hotel/index.en-gb.html'), null);
});
