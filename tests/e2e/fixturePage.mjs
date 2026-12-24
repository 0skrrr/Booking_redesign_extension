const pressure = 'We have 2 left at this price';

function card(number) {
  const slug = `hotel-${number}`;
  const isAd = number === 2;
  const reviews = number === 3 ? 2 : 1200 + number;
  return `
    <div data-testid="property-card">
      <div data-testid="property-card-container" style="border:1px solid #ccc;display:flex">
        <a data-testid="property-card-desktop-single-image" target="_blank" href="/hotel/at/${slug}.html"></a>
        <div>
          ${isAd ? '<span>Ad</span><span>This slot is a paid ad by Example.</span>' : ''}
          <a data-testid="title-link" target="_blank" href="/hotel/at/${slug}.html?aid=1">
            <div data-testid="title">Hotel ${number}</div>
          </a>
          <span data-testid="preferred-badge">Preferred</span>
          <a data-testid="review-score-link" href="/hotel/at/${slug}.html#reviews">
            <div data-testid="review-score"><div>Scored 8.2</div><div>8.2</div>
            <div><div>Very good</div><div>${reviews} reviews</div></div></div>
          </a>
          ${'<div><span>Room detail</span><span>1 large double bed</span></div>'.repeat(12)}
          <div class="pressure">${number % 3 ? '' : pressure}</div>
          <span data-testid="price-and-discounted-price">2,980 Kč</span>
        </div>
      </div>
    </div>`;
}

const cards = (first, count) =>
  Array.from({ length: count }, (_, index) => card(first + index)).join('');

export function resultsPage(count) {
  return `<!doctype html><html lang="en-gb"><head><meta charset="utf-8"><title>Results</title></head>
    <body><h1>Results</h1><div id="list">${cards(1, count)}</div>
    <template id="more">${cards(count + 1, 20)}</template></body></html>`;
}

export const hotelPage = `<!doctype html><html lang="en-gb"><head><meta charset="utf-8"><title>Hotel</title></head>
  <body><a id="other" href="/hotel/at/hotel-9.html">Another hotel</a>
  <a id="jump" href="#rooms">Rooms</a><div id="rooms"></div></body></html>`;
