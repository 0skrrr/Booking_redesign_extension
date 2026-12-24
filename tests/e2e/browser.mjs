import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { hotelPage, resultsPage } from './fixturePage.mjs';

export const site = 'https://www.booking.com';

function createCertificate() {
  const folder = mkdtempSync(join(tmpdir(), 'calm-stays-'));
  const [key, cert] = [join(folder, 'key.pem'), join(folder, 'cert.pem')];
  const subject = ['-subj', '/CN=www.booking.com', '-days', '1', '-nodes'];
  const files = ['-keyout', key, '-out', cert];
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', ...subject, ...files], {
    stdio: 'ignore',
  });
  return { key: readFileSync(key), cert: readFileSync(cert) };
}

export async function startSite(cardCount) {
  const requests = [];
  const results = resultsPage(cardCount);
  const server = createServer(createCertificate(), (request, response) => {
    requests.push(request.url);
    response.setHeader('content-type', 'text/html');
    response.end(request.url.startsWith('/searchresults') ? results : hotelPage);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return { requests, port: server.address().port, stop: () => server.close() };
}

export async function startBrowser(port, { withExtension }) {
  const extension = resolve('dist');
  const profile = mkdtempSync(join(tmpdir(), 'calm-profile-'));
  const extensionFlags = [
    `--disable-extensions-except=${extension}`,
    `--load-extension=${extension}`,
  ];
  return chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    ignoreHTTPSErrors: true,
    viewport: { width: 1280, height: 900 },
    args: [
      `--host-resolver-rules=MAP * 127.0.0.1:${port}`,
      '--no-proxy-server',
      ...(withExtension ? extensionFlags : []),
    ],
  });
}
