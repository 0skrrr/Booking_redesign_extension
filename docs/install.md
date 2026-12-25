# Install

## From the ready-made folder

1. Unzip the file and keep the folder somewhere permanent.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and select the folder.

After replacing the folder with a newer version, press the reload arrow on the extension's card.

## From the source

You need Node 22.18 or newer.

```sh
npm ci
npm run build
```

Then load the `dist` folder as above.

## Checks

- `npm run check` runs the linter, type checker, unit tests and browser tests.
- `npm run speed` compares a stand-in results page with and without the extension.

The browser tests need Playwright's Chromium (`npx playwright install chromium`) and `openssl`.
They use a local stand-in page and never contact the real site.
