import { mapOverlay, mapStyles } from './fixtureMap.mjs';
import { texts } from './fixtureTexts.mjs';

const styles = `
  body { margin: 0; font: 16px/1.4 Arial, sans-serif; }
  .blue { background: rgb(0, 59, 149); color: #fff; }
  .wide { max-width: 1100px; margin: auto; }
  .search { display: flex; gap: 4px; padding: 4px; background: rgb(255, 183, 0); transform: translateY(-28px); }
  .search div { flex: 1; padding: 14px; background: #fff; }
  .search button, .cta { background: rgb(0, 108, 228); color: #fff; border: 0; padding: 12px 18px; }
  .columns { display: grid; grid-template-columns: 260px 1fr; gap: 16px; }
  .shell { border: 1px solid #ccc; border-radius: 8px; padding: 16px; margin-bottom: 16px; }
  .inner { display: flex; gap: 16px; }
  .inner img { width: 240px; height: 240px; }
`;

const datedOffer = (text) => `
  <div data-testid="recommended-units"><h4>${text.room}</h4><div>${text.bed}</div>
    <div><strong>${text.freeCancellation}</strong></div></div>
  <div data-testid="price-for-x-nights">${text.stay}</div>
  <span data-testid="price-and-discounted-price">${text.price}</span>
  <div data-testid="taxes-and-charges">${text.taxes}</div>
  <div data-testid="genius-rate-sharing-sign-in-prompt">${text.signIn}</div>
  <a class="cta" data-testid="availability-cta-btn" target="_blank" href="/hotel/at/x.html">${text.availability}</a>`;

const undatedOffer = (text) => `
  <button class="cta" data-testid="availability-cta-btn" onclick="document.title='Dates opened'">${text.selectDates}</button>`;

function card(number, isDated, text) {
  const slug = `hotel-${number}`;
  const isAd = number === 2;
  const reviews = number === 3 ? 2 : 1200 + number;
  return `
    <div class="shell" data-testid="property-card">
      <div class="inner" data-testid="property-card-container">
        <a data-testid="property-card-desktop-single-image" target="_blank" href="/hotel/at/${slug}.html">
          <img data-testid="image" src="/photo.svg" alt="Hotel ${number}"></a>
        <div>
          ${isAd ? text.ad : ''}
          <a data-testid="title-link" target="_blank" href="/hotel/at/${slug}.html?aid=1">
            <div data-testid="title">Hotel ${number}</div>
          </a>
          <div data-testid="rating-stars">${'<span><svg width="8" height="8"></svg></span>'.repeat(3)}</div>
          <a data-testid="address-link" href="#map"><span>${text.place}</span><span>${text.map}</span></a>
          <span data-testid="distance">${text.distance}</span>
          <span data-testid="preferred-badge">${text.preferred}</span>
          <a data-testid="review-score-link" href="/hotel/at/${slug}.html#reviews">
            <div data-testid="review-score"><div>${text.scored}</div><div>${text.score}</div>
            <div><div>${text.scoreWord}</div><div>${text.reviews(reviews)}</div></div></div>
          </a>
          ${`<div><span>${text.room}</span><span>${text.bed}</span></div>`.repeat(6)}
          <div class="pressure">${number % 3 ? '' : text.pressure}</div>
          ${isDated ? datedOffer(text) : undatedOffer(text)}
        </div>
      </div>
    </div>`;
}

const filterItem = (filter, label) =>
  `<div data-filters-item="popular:${filter}"><label><input type="checkbox"
    onchange="toggleFilter('${filter}')"><span>${label}</span><span>1,234</span></label></div>`;

const script = `
  function openMap() {
    const map = document.querySelector('#map').content.cloneNode(true);
    document.querySelector('#portal').append(map);
    history.pushState({}, '', location.pathname + location.search + '#map_opened');
  }
  function closeMap() {
    document.querySelector('#portal').replaceChildren();
    history.pushState({}, '', location.pathname + location.search);
  }
  function loadMore() {
    document.querySelector('#list').append(document.querySelector('#more').content.cloneNode(true));
  }
  function toggleFilter(filter) {
    const url = new URL(location.href);
    const active = (url.searchParams.get('nflt') ?? '').split(';').filter(Boolean);
    const others = active.filter((name) => name !== filter);
    const next = others.length === active.length ? [...active, filter] : others;
    if (next.length) url.searchParams.set('nflt', next.join(';'));
    else url.searchParams.delete('nflt');
    history.pushState({}, '', url);
  }`;

export function resultsPage(count, isDated, language = 'en') {
  const text = texts[language];
  const cards = (first, total) =>
    Array.from({ length: total }, (_, index) => card(first + index, isDated, text)).join('');
  const filters = `<div data-testid="filters-sidebar"><h3>${text.filterBy}</h3>
        <div data-filters-group="popular"><h3>${text.popular}</h3>
        ${filterItem('fc=2', text.freeCancellation)}${filterItem('review_score=80', text.goodScore)}
        ${filterItem('hotelfacility=2', text.parking)}${filterItem('ht_id=204', text.hotels)}</div>
        <div data-filters-group="di"><h3>${text.neighbourhood}</h3>${filterItem('di=2308', `${text.city} 1`)}</div>
    </div>`;
  return `<!doctype html><html lang="${language}"><head><meta charset="utf-8"><title>Results</title>
    <style>${styles}${mapStyles}</style><script>${script}</script></head><body>
    <div data-testid="web-shell-header-mfe"><header class="blue"><div class="blue wide" style="padding:16px">
      Site name <button data-testid="header-currency-picker-trigger">CZK</button>
      <button data-testid="header-custom-action-button">${text.listProperty}</button>
      <nav data-testid="header-xpb" style="padding-top:20px">${text.products}</nav></div></header></div>
    <div class="blue" style="height:40px"></div>
    <div class="wide">
      <div class="search" data-testid="searchbox-layout-wide"><div>${text.city}</div><div>${text.dates}</div><div>${text.guests}</div>
        <button>${text.search}</button></div>
      <nav data-testid="breadcrumbs">${text.home} &gt; ${text.city}</nav>
      <div class="columns"><div class="side">
        <div data-testid="map-trigger-with-static-map"><img src="/photo.svg" alt="" width="240" height="120">
          <button onclick="openMap()">${text.showMap}</button></div>
        ${filters}</div>
      <div><h1>${text.found}</h1><div class="notice">${text.commission}</div>
        <div id="list">${cards(1, count)}</div>
        <div><button class="cta" onclick="loadMore()">${text.more}</button></div></div></div></div>
    <footer class="blue">${text.footer}</footer><div id="portal"></div>
    <div role="dialog">Cookie choices</div>
    <template id="map">${mapOverlay(isDated, text, filters)}</template>
    <template id="more">${cards(count + 1, 20)}</template></body></html>`;
}

export const photo = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240">
  <rect width="240" height="240" fill="#b9cfd6"/><path d="M50 240V110l70-50 70 50v130z" fill="#a8604a"/></svg>`;

export const hotelPage = `<!doctype html><html lang="en-gb"><head><meta charset="utf-8"><title>Hotel</title></head>
  <body><a id="other" href="/hotel/at/hotel-9.html">Another hotel</a>
  <a id="jump" href="#rooms">Rooms</a><div id="rooms"></div></body></html>`;
