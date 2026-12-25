const cardBody = (number, isDated, text, title) => `
  <img src="/photo.svg" alt="" width="120" height="200">
  <div>${title}
    <div><span>${text.score}</span> <span>${text.scoreWord}</span> · <span>${text.reviews(number === 3 ? 2 : 1200 + number)}</span></div>
    <div>${text.score} ${text.location}</div>
    ${
      isDated
        ? `<div>${text.stay}</div><span data-testid="price-and-discounted-price">${text.price}</span>
      <div data-testid="taxes-and-charges">${text.taxes}</div>`
        : ''
    }
    ${number === 4 ? `<div>${text.onlyOne}</div>` : ''}
  </div>`;

function mapCard(number, isDated, text) {
  const address = `/hotel/at/hotel-${number}.html?from=map`;
  const mark = 'data-testid="property-list-map-card"';
  if (number % 2) {
    const title = `<h3>Hotel ${number}</h3>`;
    return `<a ${mark} class="row" target="_blank" href="${address}">
      <div class="inner">${cardBody(number, isDated, text, title)}</div></a>`;
  }
  const title = `<a href="${address}" target="_blank"><h3>Hotel ${number}</h3></a>`;
  return `<div ${mark} class="row inner">${cardBody(number, isDated, text, title)}</div>`;
}

export const mapStyles = `
  .overlay { position: fixed; inset: 0; z-index: 1000; display: flex; background: #f7f7f7; }
  .overlay > .filters { flex: 0 0 255px; overflow: auto; }
  .overlay > .hotels { flex: 0 0 364px; overflow: auto; background: #fff; }
  .overlay > .canvas { flex: 1; position: relative; background: #dfeedd; }
  .overlay .close { position: absolute; top: 16px; right: 16px; }
  .overlay .row { display: block; border-bottom: 1px solid #ccc; padding: 10px; color: inherit; }
`;

export function mapOverlay(isDated, text, filters) {
  const cards = [1, 2, 3, 4, 5, 6].map((number) => mapCard(number, isDated, text)).join('');
  return `<div class="overlay"><div class="filters">${filters}</div><div class="hotels">${cards}</div>
    <div class="canvas"><button class="close" onclick="closeMap()">${text.closeMap}</button></div></div>`;
}
