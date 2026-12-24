import english from '../../locales/en.json' with { type: 'json' };

const once = <Value>(create: () => Value) => {
  let value: Value | undefined;
  return () => {
    value ??= create();
    return value;
  };
};

const relativeDays = once(() => new Intl.RelativeTimeFormat('en', { numeric: 'auto' }));
const pluralRules = once(() => new Intl.PluralRules('en'));
const counts = once(() => new Intl.NumberFormat('en'));

export type MessageKey = keyof typeof english;
type PluralKey<Key> = Key extends `${infer Base}.other` ? Base : never;

export function message(key: MessageKey, values: Record<string, string> = {}): string {
  return english[key].replace(/\{(\w+)\}/g, (placeholder, name) => values[name] ?? placeholder);
}

export function countMessage(key: PluralKey<MessageKey>, count: number): string {
  const form = pluralRules().select(count) === 'one' ? 'one' : 'other';
  return message(`${key}.${form}`, { count: counts().format(count) });
}

export function relativeDay(timestamp: number, now: number): string {
  const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);
  const millisecondsPerDay = 86_400_000;
  const days = Math.round((startOfDay(timestamp) - startOfDay(now)) / millisecondsPerDay);
  return relativeDays().format(days, 'day');
}
