export const siteOrigin = 'https://www.booking.com';

const testId = (name: string) => `[data-testid="${name}"]`;

export const selectors = {
  header: testId('web-shell-header-mfe'),
  listCard: testId('property-card'),
  mapCard: testId('property-list-map-card'),
  titleLink: `a${testId('title-link')}`,
  hotelLink: 'a[href*="/hotel/"]',
  heading: 'h2,h3,h4',
  title: testId('title'),
  reviewScore: testId('review-score'),
  price: testId('price-and-discounted-price'),
  address: testId('address-link'),
  distance: testId('distance'),
  star: `${testId('rating-stars')} svg,${testId('rating-squares')} svg`,
  room: testId('recommended-units'),
  taxes: testId('taxes-and-charges'),
  memberPrice: testId('genius-rate-sharing-sign-in-prompt'),
  mapTrigger: testId('map-trigger-with-static-map'),
  filterGroup: '[data-filters-group]',
  currency: testId('header-currency-picker-trigger'),
};

export const moreResults = /load more results|(?:načíst|zobrazit) další/i;
export const adDisclosure = /\bpaid ad by\b|placen(?:á|ou|é) reklam|(?<!\p{L})reklama(?!\p{L})/iu;
export const paidPlacement = /higher commission|vyšší proviz/i;
export const perkTexts = [
  {
    pattern:
      /free cancellation|(?:zrušení|storno)(?: rezervace)? zdarma|bezplatné (?:zrušení|storno)/i,
    label: 'results.card.freeCancellation',
  },
  {
    pattern: /breakfast included|snídaně (?:je )?(?:v ceně|zahrnuta|zdarma)|včetně snídaně/i,
    label: 'results.card.breakfast',
  },
  {
    pattern: /no prepayment needed|bez (?:nutnosti )?platby předem|platba předem není/i,
    label: 'results.card.noPrepayment',
  },
] as const;
const englishPressure =
  /\d+ (?:\w+ ){0,3}left\b|in high demand|booked \d+ times|last booked|just booked/;
const czechPressure =
  /(?<!\p{L})(?:zbýv(?:á|ají)|už jen \d|poslední(?:ch)? (?:\d+ )?(?:pokoj|možnost|šance|voln)|(?:velký|vysoký) zájem|velmi žádan|naposledy rezervován|(?:za)?rezervováno \d+)/u;
export const pressureText = new RegExp(`${englishPressure.source}|${czechPressure.source}`, 'iu');

export const isResultsPage = (url: URL) => url.pathname.startsWith('/searchresults');

export function hotelSlug(url: URL): string | null {
  const match = /^\/hotel\/([a-z]{2})\/([^/.]+)/.exec(url.pathname);
  return match && url.origin === siteOrigin ? `${match[1]}/${match[2]}` : null;
}

export function parseUrl(address: string): URL | null {
  return URL.canParse(address, siteOrigin) ? new URL(address, siteOrigin) : null;
}
