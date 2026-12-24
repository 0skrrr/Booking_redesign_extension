export const siteOrigin = 'https://www.booking.com';

const testId = (name: string) => `[data-testid="${name}"]`;

export const selectors = {
  card: `${testId('property-card')},${testId('property-list-map-card')}`,
  titleLink: `a${testId('title-link')}`,
  title: testId('title'),
  reviewScore: testId('review-score'),
  price: testId('price-and-discounted-price'),
};

export const adDisclosure = /\bpaid ad by\b/i;
export const pressureText =
  /(?:\d+ (?:\w+ ){0,3}left\b|in high demand|booked \d+ times|last booked|just booked)/i;

export const isResultsPage = (url: URL) => url.pathname.startsWith('/searchresults');

export function hotelSlug(url: URL): string | null {
  const match = /^\/hotel\/([a-z]{2})\/([^/.]+)/.exec(url.pathname);
  return match && url.origin === siteOrigin ? `${match[1]}/${match[2]}` : null;
}

export function parseUrl(address: string): URL | null {
  return URL.canParse(address, siteOrigin) ? new URL(address, siteOrigin) : null;
}
