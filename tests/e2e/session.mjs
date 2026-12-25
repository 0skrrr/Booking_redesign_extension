import { site, startBrowser, startSite } from './browser.mjs';

const longestWait = 8000;

export const vienna = `${site}/searchresults.html?ss=Vienna&checkin=2027-02-12&checkout=2027-02-14&sb=1`;
export const czech = (address) => address.replace('searchresults.html', 'searchresults.cs.html');

export async function startSession() {
  const server = await startSite(25);
  const browser = await startBrowser(server.port, { withExtension: true });
  browser.setDefaultTimeout(longestWait);
  const worker = browser.serviceWorkers()[0] ?? (await browser.waitForEvent('serviceworker'));
  const errors = [];
  browser.on('page', (page) => page.on('pageerror', (error) => errors.push(error.message)));

  async function openFreshPage() {
    const page = await browser.newPage();
    for (const open of browser.pages()) if (open !== page) await open.close();
    await worker.evaluate(() => chrome.storage.local.clear());
    errors.length = 0;
    return page;
  }

  async function stop() {
    await browser.close();
    server.stop();
  }

  const popupAddress = worker.url().replace('background.js', 'popup.html');
  return { browser, worker, errors, popupAddress, openFreshPage, stop };
}

export const cardIn = (page, number) =>
  page.locator('[data-testid="property-card"]').nth(number - 1);

export async function openResults(page, address = vienna) {
  await page.goto(address);
  await page.locator('.rail').waitFor();
  await page.locator('.card').first().waitFor();
}
