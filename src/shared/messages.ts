import czech from '../../locales/cs.json' with { type: 'json' };
import english from '../../locales/en.json' with { type: 'json' };

type MessageName = keyof typeof english | keyof typeof czech;
type PluralKey<Key> = Key extends `${infer Base}.other` ? Base : never;
export type MessageKey = keyof typeof english;
export type Language = 'en' | 'cs';

const locales: Record<Language, { tag: string; texts: Partial<Record<MessageName, string>> }> = {
  en: { tag: 'en-GB', texts: english },
  cs: { tag: 'cs-CZ', texts: czech },
};

let language: Language = 'en';

export const toLanguage = (tag: unknown): Language => (/^cs\b/i.test(String(tag)) ? 'cs' : 'en');

export function useLanguage(chosen: Language) {
  language = chosen;
}

export const localeTag = () => locales[language].tag;

const perLanguage = <Value>(create: (tag: string) => Value) => {
  const created = new Map<string, Value>();
  return () => {
    const value = created.get(language) ?? create(localeTag());
    created.set(language, value);
    return value;
  };
};

const relativeDays = perLanguage((tag) => new Intl.RelativeTimeFormat(tag, { numeric: 'auto' }));
const pluralRules = perLanguage((tag) => new Intl.PluralRules(tag));
const counts = perLanguage((tag) => new Intl.NumberFormat(tag));

export const messageFormatters = [counts, pluralRules, relativeDays];

const textOf = (key: MessageName) => locales[language].texts[key];

const fill = (text: string, values: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (placeholder, name) => values[name] ?? placeholder);

export const message = (key: MessageKey, values: Record<string, string> = {}): string =>
  fill(textOf(key) ?? english[key], values);

export function countMessage(key: PluralKey<MessageKey>, count: number): string {
  const form = pluralRules().select(count) as 'one' | 'other';
  const text = textOf(`${key}.${form}`) ?? textOf(`${key}.other`) ?? '';
  return fill(text, { count: counts().format(count) });
}

export function relativeDay(timestamp: number, now: number): string {
  const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);
  const millisecondsPerDay = 86_400_000;
  const days = Math.round((startOfDay(timestamp) - startOfDay(now)) / millisecondsPerDay);
  return relativeDays().format(days, 'day');
}
