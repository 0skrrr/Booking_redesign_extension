import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { site } from './browser.mjs';
import { cardIn, openResults, startSession, vienna } from './session.mjs';

let session;
let page;

const pressed = (name) => page.getByRole('button', { name, exact: true, pressed: true });

before(async () => {
  session = await startSession();
});

beforeEach(async () => {
  page = await session.openFreshPage();
});

after(() => session?.stop());

test('every filter button switches on and off', async () => {
  await openResults(page);
  for (const name of ['Free cancellation', 'Score 8 or higher', 'Parking']) {
    await page.getByRole('button', { name, exact: true }).click();
    await pressed(name).waitFor();
    await pressed(name).click();
    await pressed(name).waitFor({ state: 'detached' });
  }
  assert.equal(new URL(page.url()).searchParams.has('nflt'), false);
});

test('the reviews button brings small hotels back', async () => {
  await openResults(page);
  await page.getByRole('button', { name: 'At least 20 reviews' }).click();
  await cardIn(page, 3).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'At least 20 reviews' }).click();
  await cardIn(page, 3).waitFor({ state: 'hidden' });
});

test('the filter panel closes with Escape and with its button', async () => {
  await openResults(page);
  const panel = page.getByRole('dialog', { name: 'All filters' });
  await page.getByRole('button', { name: 'All filters' }).click();
  await panel.waitFor();
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'hidden' });
  await page.getByRole('button', { name: 'All filters' }).click();
  await panel.getByRole('button', { name: 'Show results' }).click();
  await panel.waitFor({ state: 'hidden' });
});

test('several filters can be chosen in a row without the panel closing', async () => {
  await openResults(page);
  await page.getByRole('button', { name: 'All filters' }).click();
  const panel = page.getByRole('dialog', { name: 'All filters' });
  for (const name of [/Parking/, /Hotels/, /Prague 1/]) {
    await panel.getByRole('checkbox', { name }).click();
    await page.waitForTimeout(200);
    assert.equal(await panel.getByRole('checkbox', { name }).isChecked(), true);
  }
  assert.equal(new URL(page.url()).searchParams.get('nflt').split(';').length, 3);
});

test('a highest price can be removed again', async () => {
  await openResults(page, `${vienna}&nflt=price%3DCZK-min-2000-1`);
  await page.getByRole('button', { name: 'All filters (1)' }).click();
  const field = page.getByLabel('Highest price per night, CZK');
  assert.equal(await field.inputValue(), '2000');
  await field.fill('');
  await field.press('Enter');
  await page.waitForURL((url) => !url.searchParams.get('nflt'));
});

test('a search needs a place and both dates or none', async () => {
  await openResults(page, `${site}/searchresults.html?ss=Prague`);
  const before = page.url();
  await page.getByLabel('Check-in').fill('2027-03-05');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.waitForTimeout(300);
  assert.equal(page.url(), before);
  assert.equal(await page.getByLabel('Check-out').getAttribute('min'), '2027-03-06');
  await page.getByLabel('Check-out').fill('2027-03-07');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.waitForURL(/checkin=2027-03-05&checkout=2027-03-07/);
});

test('typing in the search form survives updates of the page', async () => {
  await openResults(page);
  await page.getByLabel('Where to').fill('Graz');
  await page.evaluate(() => document.querySelector('#list').append(document.createElement('p')));
  await page.waitForTimeout(400);
  assert.equal(await page.getByLabel('Where to').inputValue(), 'Graz');
});

test('every sort order opens and is shown as chosen', async () => {
  await openResults(page);
  for (const label of ['Lowest price', 'Best score', 'Nearest to centre', "Site's choice"]) {
    await page.getByLabel('Sort by').selectOption({ label });
    await page.waitForURL(/order=/);
    await page.locator('.rail').waitFor();
    const chosen = page.getByLabel('Sort by').locator('option:checked');
    assert.equal(await chosen.textContent(), label);
  }
});

test('the back button returns to the earlier search', async () => {
  await openResults(page);
  await page.getByLabel('Where to').fill('Graz');
  await page.getByLabel('Where to').press('Enter');
  await page.waitForURL(/ss=Graz/);
  await page.locator('.rail').waitFor();
  await page.goBack();
  await page.waitForURL(/ss=Vienna/);
  await page.locator('.rail').waitFor();
  assert.equal(await page.getByLabel('Where to').inputValue(), 'Vienna');
});

test('shortlisted hotels and earlier searches are listed beside the hotels', async () => {
  await openResults(page, vienna.replace('Vienna', 'Graz'));
  await openResults(page);
  await page.locator('.rail').getByRole('link', { name: 'Graz' }).waitFor();
  await cardIn(page, 4).locator('[data-action="shortlist"]').click();
  await page.locator('.rail').getByRole('link', { name: 'Hotel 4' }).waitFor();
  await cardIn(page, 4).locator('[data-action="shortlist"]').click();
  await page.locator('.rail').getByRole('link', { name: 'Hotel 4' }).waitFor({ state: 'detached' });
  await page.locator('.rail').getByRole('link', { name: 'Graz' }).click();
  await page.waitForURL(/ss=Graz/);
});

test('a hidden hotel can be shown and unhidden', async () => {
  await openResults(page);
  await cardIn(page, 1).locator('[data-action="hide"]').click();
  await page.getByText('3 results hidden. Show them').click();
  await cardIn(page, 1).getByText('Stop hiding').click();
  await page.getByText('Hide 2 results again').click();
  assert.equal(await cardIn(page, 1).isVisible(), true);
  assert.equal(await cardIn(page, 2).isVisible(), false);
});

test('a hotel opens once, in a new tab', async () => {
  await openResults(page);
  await cardIn(page, 1).locator('[data-action="open"]').click();
  await page.waitForTimeout(400);
  assert.equal(session.browser.pages().length, 2);
});

test('a hotel without rooms on the dates keeps the message of the site', async () => {
  await openResults(page);
  await cardIn(page, 1).evaluate((card) => {
    card.querySelector('[data-testid="price-and-discounted-price"]').remove();
    card.querySelector('.pressure').textContent = 'No availability on our site';
    document.body.append(document.createElement('i'));
  });
  await cardIn(page, 1).getByText('No availability on our site').waitFor();
  await page.waitForTimeout(400);
  assert.equal(await cardIn(page, 1).getByText('Select dates').count(), 0);
});

test('nothing sticks out sideways at any window width', async () => {
  await openResults(page);
  for (const width of [1920, 1280, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.waitForTimeout(100);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    assert.equal(overflow, 0, String(width));
  }
});

test('the whole search bar can be used with the keyboard', async () => {
  await openResults(page);
  await page.getByLabel('Where to').focus();
  for (let presses = 0; presses < 20; presses += 1) await page.keyboard.press('Tab');
  const focused = await page.evaluate(
    () => document.querySelector('#calm-stays').shadowRoot.activeElement?.className ?? '',
  );
  assert.notEqual(focused, '');
});

test('every popup switch is saved, and lists can be emptied', async () => {
  await openResults(page);
  await cardIn(page, 4).locator('[data-action="shortlist"]').click();
  await cardIn(page, 5).locator('[data-action="hide"]').click();
  await cardIn(page, 5).waitFor({ state: 'hidden' });
  const popup = await session.browser.newPage();
  await popup.goto(session.popupAddress);
  await popup.getByRole('button', { name: 'Remove Hotel 4' }).click();
  await popup.getByText('Hotels you shortlist show up here.').waitFor();
  await popup.getByRole('button', { name: 'Bring back 1 hidden hotel' }).click();
  await cardIn(page, 5).waitFor({ state: 'visible' });
  const switches = await popup.getByRole('checkbox').all();
  for (const toggle of switches) await toggle.uncheck();
  const { settings } = await session.worker.evaluate(() => chrome.storage.local.get('settings'));
  assert.equal(Object.values(settings).filter((value) => value === true).length, 0);
  await page.getByText('Home > Prague').waitFor();
  for (const toggle of switches) await toggle.check();
  await page.locator('.rail').waitFor();
});

test('other pages of the site are left alone', async () => {
  for (const path of ['/', '/hotel/at/hotel-1.html']) {
    await page.goto(`${site}${path}`);
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#calm-stays, .calm-pill').count(), 0, path);
  }
});

test('no interaction leaves an error behind', async () => {
  await openResults(page);
  await page.getByRole('button', { name: 'Original page' }).click();
  await page.getByRole('button', { name: 'Back to the calm page' }).click();
  await page.getByRole('button', { name: 'Load more results' }).click();
  await page.waitForTimeout(400);
  assert.deepEqual(session.errors, []);
});
