import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import czech from '../../locales/cs.json' with { type: 'json' };
import english from '../../locales/en.json' with { type: 'json' };
import { countMessage, message, relativeDay, toLanguage, useLanguage } from './messages.ts';

const pluralForm = /\.(one|few|many|other)$/;
const baseKeys = (texts: object) =>
  [...new Set(Object.keys(texts).map((key) => key.replace(pluralForm, '')))].sort();
const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

afterEach(() => useLanguage('en'));

test('every language has the same texts and placeholders', () => {
  assert.deepEqual(baseKeys(czech), baseKeys(english));
  for (const [key, text] of Object.entries(english)) {
    assert.deepEqual(placeholders(czech[key as keyof typeof english]), placeholders(text), key);
  }
});

test('every counted text has each plural form its language uses', () => {
  for (const [tag, texts] of Object.entries({ en: english, cs: czech })) {
    const forms = new Intl.PluralRules(tag).resolvedOptions().pluralCategories;
    for (const key of Object.keys(texts).filter((name) => name.endsWith('.other'))) {
      for (const form of forms)
        assert.ok(key.replace('other', form) in texts, `${tag} ${key} ${form}`);
    }
  }
});

test('Czech counts and days use Czech forms', () => {
  useLanguage('cs');
  assert.equal(countMessage('results.card.stars', 1), '1 hvězdička');
  assert.equal(countMessage('results.card.stars', 3), '3 hvězdičky');
  assert.equal(countMessage('results.card.stars', 5), '5 hvězdiček');
  const today = Date.parse('2027-02-12T12:00');
  assert.equal(
    message('results.card.viewed', { when: relativeDay(today, today) }),
    'Zobrazeno dnes',
  );
});

test('the page language picks the texts and anything else falls back to English', () => {
  assert.equal(toLanguage('cs'), 'cs');
  assert.equal(toLanguage('cs-CZ'), 'cs');
  assert.equal(toLanguage('en-gb'), 'en');
  assert.equal(toLanguage('de'), 'en');
  assert.equal(toLanguage(undefined), 'en');
});
