import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { site, startBrowser, startSite } from './browser.mjs';

const vienna = `${site}/searchresults.html?ss=Vienna&checkin=2027-02-12&checkout=2027-02-14&sb=1`;
const filtered = `${vienna}&nflt=fc%3D2%3Bdi%3D2308&order=price`;
const salzburg = vienna.replace('Vienna', 'Salzburg');

let server;
let browser;
let page;
let worker;

const cardFor = (number) => page.locator('[data-testid="property-card"]').nth(number - 1);
const stored = () => worker.evaluate(() => chrome.storage.local.get(null));

async function openResults(address = vienna) {
  await page.goto(address);
  await page.locator('.calm-controls').first().waitFor({ state: 'attached' });
}

async function waitForRules(count) {
  const readRules = () => worker.evaluate(() => chrome.declarativeNetRequest.getDynamicRules());
  while ((await readRules()).length !== count) await page.waitForTimeout(20);
}

before(async () => {
  server = await startSite(25);
  browser = await startBrowser(server.port, { withExtension: true });
  worker = browser.serviceWorkers()[0] ?? (await browser.waitForEvent('serviceworker'));
});

beforeEach(async () => {
  for (const open of browser.pages().slice(1)) await open.close();
  page = browser.pages()[0] ?? (await browser.newPage());
  await page.goto('about:blank');
  await worker.evaluate(() => chrome.storage.local.clear());
  await waitForRules(0);
  server.requests.length = 0;
});

after(async () => {
  await browser?.close();
  server?.stop();
});

test('cards show the price per night and lose ads, pressure and tiny scores', async () => {
  await openResults();
  assert.match(await cardFor(1).locator('.calm-per-night').textContent(), /1,490 Kč per night/);
  assert.equal(await cardFor(1).getByText('Preferred').isVisible(), false);
  assert.equal(await cardFor(2).isVisible(), false);
  assert.equal(await cardFor(3).isVisible(), false);
  assert.equal(await cardFor(6).getByText('left at this price').isVisible(), false);
  await page.getByText('2 results hidden. Show them').click();
  assert.equal(await cardFor(2).isVisible(), true);
});

test('hidden and shortlisted hotels are remembered', async () => {
  await openResults();
  await cardFor(1).getByText('Hide', { exact: true }).click();
  await cardFor(1).waitFor({ state: 'hidden' });
  await cardFor(4).getByText('Shortlist', { exact: true }).click();
  await cardFor(4).getByText('Shortlisted').waitFor();
  await openResults();
  assert.equal(await cardFor(1).isVisible(), false);
  assert.equal(await cardFor(4).getByText('Shortlisted').isVisible(), true);
});

test('a viewed hotel is marked in the open results', async () => {
  await openResults();
  const hotel = await browser.newPage();
  await hotel.goto(`${site}/hotel/at/hotel-5.html`);
  await cardFor(5).getByText('Viewed today').waitFor();
});

test('a new city loads once with the general filters already applied', async () => {
  await openResults(filtered);
  await waitForRules(2);
  server.requests.length = 0;
  await openResults(salzburg);
  const query = new URL(page.url()).searchParams;
  assert.equal(query.get('ss'), 'Salzburg');
  assert.equal(query.get('nflt'), 'fc=2');
  assert.equal(query.get('order'), 'price');
  assert.equal(server.requests.filter((url) => url.startsWith('/searchresults')).length, 1);
});

test('clearing filters on the page stops them coming back', async () => {
  await openResults(filtered);
  await waitForRules(2);
  await page.evaluate((address) => history.pushState({}, '', address), vienna);
  await waitForRules(0);
  await openResults(salzburg);
  assert.equal(new URL(page.url()).searchParams.has('nflt'), false);
});

test('a new city chosen without a page load gets the filters', async () => {
  await openResults(filtered);
  await page.waitForTimeout(100);
  await page.evaluate((address) => history.pushState({}, '', address), salzburg);
  await page.waitForURL(/ss=Salzburg.*nflt=fc%3D2/);
});

test('hotels added while scrolling get the same treatment', async () => {
  await openResults();
  await page.evaluate(() => {
    const more = document.querySelector('#more').content.cloneNode(true);
    document.querySelector('#list').append(more);
  });
  await cardFor(45).scrollIntoViewIfNeeded();
  await cardFor(45).locator('.calm-per-night').waitFor({ state: 'attached' });
});

test('controls come back when the site redraws a card', async () => {
  await openResults();
  await cardFor(1)
    .locator('.calm-controls')
    .evaluate((row) => row.remove());
  await cardFor(1).locator('.calm-controls').waitFor({ state: 'attached' });
  assert.equal(await cardFor(1).locator('.calm-controls').count(), 1);
});

test('a hotel link opens in a new tab and an in-page jump does not', async () => {
  await page.goto(`${site}/hotel/at/hotel-5.html`);
  const opened = browser.waitForEvent('page');
  await page.locator('#other').click();
  assert.match((await opened).url(), /hotel-9|about:blank/);
  await page.locator('#jump').click();
  assert.match(page.url(), /hotel-5\.html#rooms$/);
});

test('settings in the popup change open results at once', async () => {
  await openResults();
  const popup = await browser.newPage();
  const errors = [];
  popup.on('pageerror', (error) => errors.push(error.message));
  await popup.goto(worker.url().replace('background.js', 'popup.html'));
  await popup.getByLabel('Hide ads').uncheck();
  await popup.getByLabel('Fewest reviews').fill('0');
  await popup.getByLabel('Fewest reviews').blur();
  await cardFor(2).waitFor({ state: 'visible' });
  await cardFor(3).waitFor({ state: 'visible' });
  assert.equal(await popup.getByText('Vienna').isVisible(), true);
  assert.deepEqual(errors, []);
  const { settings } = await stored();
  assert.equal(settings.hideAds, false);
  assert.equal(settings.minimumReviews, 0);
});

test('only the uninvited sign-in popup is closed', async () => {
  page = await browser.newPage();
  const addDialogs = () => {
    const signIn = '<a href="https://account.booking.com/auth">Sign in</a>';
    const close = '<button aria-label="Dismiss" onclick="this.parentNode.remove()"></button>';
    const list = document.querySelector('#list');
    list.insertAdjacentHTML('beforeend', `<div role="dialog" id="promo">${signIn}${close}</div>`);
    list.insertAdjacentHTML('beforeend', `<div role="dialog" id="cookies">Cookies${close}</div>`);
  };
  await page.addInitScript(`addEventListener('load', () => setTimeout(${addDialogs}, 100))`);
  await page.goto(vienna);
  await page.waitForTimeout(1000);
  await page.locator('#promo').waitFor({ state: 'detached', timeout: 2000 });
  assert.equal(await page.locator('#cookies').count(), 1);
});
