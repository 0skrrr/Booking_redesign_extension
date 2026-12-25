import { startBrowser, startSite } from './browser.mjs';

const cardCount = 100;
const runs = 11;
const slowdown = 4;
const settleTime = 1200;
const address =
  'https://www.booking.com/searchresults.html?ss=Vienna&checkin=2027-02-12&checkout=2027-02-14';

const median = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];

async function measure(withExtension) {
  const server = await startSite(cardCount);
  const browser = await startBrowser(server.port, { withExtension });
  const samples = [];
  for (let run = 0; run <= runs; run += 1) {
    const page = await browser.newPage();
    const session = await browser.newCDPSession(page);
    await session.send('Emulation.setCPUThrottlingRate', { rate: slowdown });
    await session.send('Performance.enable');
    await page.addInitScript(() => {
      window.longest = 0;
      new PerformanceObserver((list) => {
        for (const { duration } of list.getEntries()) {
          window.longest = Math.max(window.longest, duration);
        }
      }).observe({ type: 'longtask', buffered: true });
    });
    await page.goto(address);
    await page.waitForTimeout(settleTime);
    const { metrics } = await session.send('Performance.getMetrics');
    const read = (name) => metrics.find((metric) => metric.name === name).value * 1000;
    const paint = await page.evaluate(
      () => performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
    );
    const longest = await page.evaluate(() => window.longest);
    if (run > 0) samples.push({ paint, work: read('TaskDuration'), longest });
    await page.close();
  }
  await browser.close();
  server.stop();
  const summary = (name) => Math.round(median(samples.map((sample) => sample[name])));
  return {
    firstPaint: summary('paint'),
    mainThreadWork: summary('work'),
    longestTask: summary('longest'),
  };
}

const without = await measure(false);
const withIt = await measure(true);
process.stdout.write(
  `${JSON.stringify({ cardCount, slowdown, without, with: withIt }, null, 2)}\n`,
);
