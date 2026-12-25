import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { site, startBrowser, startSite } from './browser.mjs';

const vienna = `${site}/searchresults.html?ss=Vienna&checkin=2027-02-12&checkout=2027-02-14&sb=1`;
const filtered = `${vienna}&nflt=fc%3D2%3Bdi%3D2308&order=price`;
const salzburg = vienna.replace('Vienna', 'Salzburg');

const longestWait = 8000;

let server;
let browser;
let page;
let worker;

const cardFor = (number) => page.locator('[data-testid="property-card"]').nth(number - 1);
const stored = () => worker.evaluate(() => chrome.storage.local.get(null));

async function openResults(address = vienna) {
  await page.goto(address);
  await page.locator('.card').first().waitFor();
}

async function waitForRules(count) {
  const readRules = () => worker.evaluate(() => chrome.declarativeNetRequest.getDynamicRules());
  while ((await readRules()).length !== count) await page.waitForTimeout(20);
}

before(async () => {
  server = await startSite(25);
  browser = await startBrowser(server.port, { withExtension: true });
  browser.setDefaultTimeout(longestWait);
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

test('cards are redrawn with price per night first and without clutter', async () => {
  await openResults();
  const card = cardFor(1);
  assert.equal((await card.locator('.amount').textContent()).trim(), '1,490 Kč');
  for (const text of ['2,980 Kč in total', '8.2', 'Very good 1201 reviews', 'Sign in for this']) {
    assert.equal(await card.locator('.card').getByText(text).first().isVisible(), true, text);
  }
  assert.equal(
    await card.getByText('Prague 4, Prague, 5.7 km from centre, 3 stars').isVisible(),
    true,
  );
  assert.equal(await card.getByText('Preferred').isVisible(), false);
  assert.equal(await cardFor(2).isVisible(), false);
  assert.equal(await cardFor(3).isVisible(), false);
  assert.equal(await cardFor(6).getByText('left at this price').isVisible(), false);
  await page.getByText('2 results hidden. Show them').click();
  await cardFor(2).locator('.card').getByText('Ad', { exact: true }).waitFor();
});

test('the Czech site gets the same treatment, in Czech', async () => {
  await openResults(vienna.replace('searchresults.html', 'searchresults.cs.html'));
  const card = cardFor(1).locator('.card');
  assert.equal((await card.locator('.amount').textContent()).trim(), '1\u00a0490\u00a0Kč');
  for (const text of [
    'za noc',
    'Praha 4, Praha, 5,7 km od centra, 3 hvězdičky',
    'Velmi dobré 1 201 hodnocení',
    'Dvoulůžkový pokoj, Bezplatné zrušení',
    'Skrýt',
  ]) {
    assert.equal(await card.getByText(text, { exact: true }).isVisible(), true, text);
  }
  assert.equal(await cardFor(2).isVisible(), false);
  assert.equal(await cardFor(3).isVisible(), false);
  assert.equal(await cardFor(6).getByText('Zbývají').isVisible(), false);
  assert.equal(await page.getByText('2 výsledky skryty. Zobrazit').isVisible(), true);
  assert.equal(await page.getByRole('button', { name: 'Alespoň 20 hodnocení' }).isVisible(), true);
  const popup = await browser.newPage();
  await popup.goto(worker.url().replace('background.js', 'popup.html'));
  assert.equal(await popup.getByLabel('Skrýt reklamy').isChecked(), true);
  assert.match(
    await popup.getByRole('link', { name: 'Vienna' }).getAttribute('href'),
    /searchresults\.cs\.html/,
  );
});

test('a new city on the Czech site keeps the filters', async () => {
  await openResults(filtered.replace('.html', '.cs.html'));
  await waitForRules(2);
  await openResults(salzburg.replace('.html', '.cs.html'));
  assert.equal(new URL(page.url()).searchParams.get('nflt'), 'fc=2');
});

test('cards look different before dates are chosen and still open the dates', async () => {
  await openResults(`${site}/searchresults.html?ss=Prague`);
  assert.equal(await cardFor(1).locator('.amount').count(), 0);
  await cardFor(1).locator('.primary').click();
  assert.equal(
    await page.getByLabel('Check-in').evaluate((field) => field.matches(':focus')),
    true,
  );
});

test('the whole page is rebuilt around the hotel list', async () => {
  await openResults();
  await page.locator('.rail').waitFor();
  for (const text of [
    'List your property',
    'Stays Flights Cars',
    'Home > Prague',
    'Commission paid on bookings may affect',
    'About the site',
    'Filter by:',
  ]) {
    assert.equal(await page.getByText(text).first().isVisible(), false, text);
  }
  assert.equal(await page.getByText('Prague: 4,227 properties found').last().isVisible(), true);
  assert.equal(await page.getByText('Cookie choices').isVisible(), true);
  assert.equal(await page.getByLabel('Where to').inputValue(), 'Vienna');
  assert.equal(await page.getByLabel('Check-in').inputValue(), '2027-02-12');
});

test('a filter button and the filter panel use the filters of the site', async () => {
  await openResults();
  await page.getByRole('button', { name: 'Free cancellation', exact: true }).click();
  await page.waitForURL(/nflt=fc%3D2/);
  await page.locator('.chip[aria-pressed="true"]', { hasText: 'Free cancellation' }).waitFor();
  await page.getByRole('button', { name: 'All filters (1)' }).click();
  const panel = page.getByRole('dialog', { name: 'All filters' });
  assert.equal(await panel.getByRole('checkbox', { name: 'Free cancellation' }).isChecked(), true);
  await panel.getByRole('checkbox', { name: /Hotels/ }).check();
  await page.waitForURL(/ht_id/);
  await panel.getByRole('button', { name: 'Show results' }).click();
  await page.locator('.chip[aria-pressed="true"]', { hasText: 'Hotels' }).waitFor();
});

test('a highest price is added to the search', async () => {
  await openResults(`${vienna}&nflt=fc%3D2`);
  await page.getByRole('button', { name: 'All filters (1)' }).click();
  await page.getByLabel('Highest price per night, CZK').fill('2000');
  await page.getByRole('button', { name: 'Apply' }).click();
  await page.waitForURL((url) => {
    return url.searchParams.get('nflt') === 'fc=2;price=CZK-min-2000-1';
  });
});

test('searching from the new form keeps filters and changes the trip', async () => {
  await openResults(filtered);
  await waitForRules(2);
  await page.getByLabel('Where to').fill('Salzburg');
  await page.getByLabel('Adults').fill('3');
  await page.getByLabel("Children's ages").fill('4, 7');
  await page.getByLabel("Children's ages").press('Enter');
  await page.waitForURL(/ss=Salzburg/);
  const query = new URL(page.url()).searchParams;
  assert.equal(query.get('group_adults'), '3');
  assert.deepEqual(query.getAll('age'), ['4', '7']);
  assert.equal(query.get('checkin'), '2027-02-12');
  assert.equal(query.get('nflt'), 'fc=2');
  assert.equal(query.get('order'), 'price');
});

test('sorting, the map and more results still work', async () => {
  await openResults();
  await page.getByRole('button', { name: 'Load more results' }).click();
  await cardFor(45).waitFor();
  await page.getByRole('button', { name: 'Open the map' }).click();
  await page.locator('#portal [role="dialog"]').waitFor();
  await page.evaluate(() => document.querySelector('#portal').replaceChildren());
  await page.getByLabel('Sort by').selectOption({ label: 'Lowest price' });
  await page.waitForURL(/order=price/);
});

test('the original page is one click away and so is the way back', async () => {
  await openResults();
  await page.getByRole('button', { name: 'Original page' }).click();
  await page.getByText('Home > Prague').waitFor();
  assert.equal(await page.locator('.rail').count(), 0);
  await page.getByRole('button', { name: 'Back to the calm page' }).click();
  await page.locator('.rail').waitFor();
  assert.equal(await page.getByText('Home > Prague').isVisible(), false);
});

test('a results page without hotels stays as the site made it', async () => {
  await page.goto(`${vienna}&empty=1`);
  await page.getByText('Home > Prague').waitFor();
  assert.equal(await page.locator('.rail').count(), 0);
});

test('turning the calm look off brings the original page back', async () => {
  await openResults();
  await worker.evaluate(() => chrome.storage.local.set({ settings: { calmLook: false } }));
  await cardFor(1).getByText('Preferred').waitFor();
  assert.equal(await cardFor(1).getByText('1,490 Kč per night').isVisible(), true);
  assert.equal(await page.getByText('Home > Prague').isVisible(), true);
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
  await cardFor(45).locator('.amount').waitFor();
});

test('a card the site replaces is redrawn, and focus survives pressing a button', async () => {
  await openResults();
  await cardFor(1).evaluate((card) => {
    const copy = card.cloneNode(true);
    card.replaceWith(copy);
  });
  const shortlist = cardFor(1).locator('[data-action="shortlist"]');
  await shortlist.focus();
  await page.keyboard.press('Enter');
  await cardFor(1).getByText('Shortlisted').waitFor();
  assert.equal(
    await shortlist.evaluate((button) => button.getRootNode().activeElement === button),
    true,
  );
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
