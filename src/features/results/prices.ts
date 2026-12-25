const amountPattern = /\d[\d.,'’\s]*\d|\d/;
const decimalPart = /[.,](\d{1,2})$/;
const millisecondsPerDay = 86_400_000;

export function countNights(url: URL): number {
  const checkin = Date.parse(url.searchParams.get('checkin') ?? '');
  const checkout = Date.parse(url.searchParams.get('checkout') ?? '');
  const nights = Math.round((checkout - checkin) / millisecondsPerDay);
  if (!(nights > 0)) return 0;
  return nights;
}

const formatters = new Map<string, Intl.NumberFormat>();

export function priceFormatter(language: string): Intl.NumberFormat {
  const known = formatters.get(language);
  if (known) return known;
  const formatter = new Intl.NumberFormat(language || undefined);
  formatters.set(language, formatter);
  return formatter;
}

function parseAmount(text: string): number {
  const decimals = decimalPart.exec(text)?.[1] ?? '';
  const digits = text.replace(/\D/g, '');
  return Number(digits) / 10 ** decimals.length;
}

export function pricePerNight(totalText: string, nights: number, language: string): string | null {
  const amountText = amountPattern.exec(totalText)?.[0];
  if (!amountText || nights < 1) return null;
  const perNight = Math.round(parseAmount(amountText) / nights);
  const formatted = priceFormatter(language).format(perNight);
  return totalText.replace(amountText, formatted).trim();
}

const countBeforeLastWord = /(?<!\d[.,]?)(\d{1,3}(?:[.,\s]\d{3})+|\d+)\s*\p{L}+\s*$/u;

export function parseReviewCount(scoreText: string): number | null {
  const match = countBeforeLastWord.exec(scoreText);
  const hasScoreBefore = match && /\d/.test(scoreText.slice(0, match.index));
  if (!match?.[1] || !hasScoreBefore) return null;
  return Number(match[1].replace(/\D/g, ''));
}

export const labelledCount = /(\d{1,3}(?:[.,\s]\d{3})+|\d+)\s*(?:hodnocení|reviews?)$/i;

export function parseLabelledReviewCount(texts: string[]): number | null {
  const count = texts.map((text) => labelledCount.exec(text)?.[1]).find(Boolean);
  return count ? Number(count.replace(/\D/g, '')) : null;
}
