import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { cardIn, czech, openResults, startSession, vienna } from './session.mjs';

let session;
let page;

const mapCard = (number) => page.locator('[data-testid="property-list-map-card"]').nth(number - 1);

async function openMap(address = vienna, name = 'Open the map') {
  await openResults(page, address);
  await page.getByRole('button', { name }).click();
  await mapCard(1).locator('.card').waitFor();
}

before(async () => {
  session = await startSession();
});

beforeEach(async () => {
  page = await session.openFreshPage();
});

after(() => session?.stop());

test('the map keeps its filters and fills the window', async () => {
  await openMap();
  const filters = page.locator('.overlay [data-testid="filters-sidebar"]');
  assert.equal(await filters.getByText('Parking').isVisible(), true);
  const { x, width } = await page.locator('.overlay .canvas').boundingBox();
  assert.equal(x + width, 1280);
  assert.equal(await page.getByRole('button', { name: 'Close map' }).isVisible(), true);
});

test('hotels beside the map get the calm cards in Czech', async () => {
  await openMap(czech(vienna), 'Otevřít mapu');
  for (const number of [1, 2]) {
    const card = mapCard(number).locator('.card');
    await card.waitFor();
    assert.equal(await card.getByText(`Hotel ${number}`).isVisible(), true);
    assert.equal(await card.getByText('8,2').isVisible(), true);
    assert.equal((await card.locator('.amount').textContent()).trim(), '1\u00a0490\u00a0Kč');
  }
  const decoration = await mapCard(1).evaluate((card) => getComputedStyle(card).textDecorationLine);
  assert.equal(decoration, 'none');
  assert.equal(await page.getByText('Za tuto cenu máme už jen 1.').isVisible(), false);
  assert.equal(await mapCard(3).isVisible(), false);
  assert.equal(await page.getByText('1 výsledek skryt. Zobrazit').isVisible(), true);
});

test('the hidden results button stays clear of the map', async () => {
  await openMap();
  const pill = await page.locator('.calm-pill').boundingBox();
  const map = await page.locator('.overlay .canvas').boundingBox();
  assert.ok(pill.x + pill.width < map.x);
  await page.locator('.calm-pill').click();
  assert.equal(await mapCard(3).isVisible(), true);
});

test('hiding and shortlisting beside the map does not open the hotel', async () => {
  await openMap();
  for (const number of [1, 2]) {
    await mapCard(number).locator('[data-action="shortlist"]').click();
    await mapCard(number).getByText('Shortlisted').waitFor();
  }
  await mapCard(1).locator('[data-action="hide"]').click();
  await mapCard(1).waitFor({ state: 'hidden' });
  assert.equal(session.browser.pages().length, 1);
});

test('a hotel beside the map opens once, in a new tab', async () => {
  await openMap();
  for (const number of [1, 2]) {
    await mapCard(number).locator('[data-action="open"]').click();
    await page.waitForTimeout(300);
    assert.equal(session.browser.pages().length, 1 + number);
  }
});

test('a filter used beside the map applies to the list as well', async () => {
  await openMap();
  await page.locator('.overlay').getByLabel('Parking').click();
  await page.waitForURL(/hotelfacility/);
  await page.getByRole('button', { name: 'Close map' }).click();
  await page.locator('.chip[aria-pressed="true"]', { hasText: 'Parking' }).waitFor();
  assert.equal(await cardIn(page, 1).isVisible(), true);
});

test('the map works without dates and can be reopened', async () => {
  await openMap(vienna.replace(/&check(?:in|out)=[\d-]+/g, ''));
  assert.equal(await page.locator('.overlay .primary').count(), 0);
  await page.getByRole('button', { name: 'Close map' }).click();
  await page.getByRole('button', { name: 'Open the map' }).click();
  await mapCard(1).locator('.card').waitFor();
});

test('a map card that cannot be read keeps the look of the site', async () => {
  await openResults(page);
  await page.evaluate(() => {
    const map = document.querySelector('#map').content;
    for (const price of map.querySelectorAll('[data-testid="price-and-discounted-price"]')) {
      price.remove();
    }
  });
  await page.getByRole('button', { name: 'Open the map' }).click();
  await mapCard(2).locator('.controls').waitFor();
  assert.equal(await mapCard(2).getByText('Location').isVisible(), true);
});

test('nothing fails while the map is used', async () => {
  await openMap();
  await page.getByRole('button', { name: 'Close map' }).click();
  await page.waitForTimeout(300);
  assert.deepEqual(session.errors, []);
});
