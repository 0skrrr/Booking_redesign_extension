# Languages

The extension speaks English and Czech. On the site it follows the language of the page, and any other language gets English. The popup uses the language of the site page opened last, or the browser's language before that.

- Texts live in `locales/en.json` and `locales/cs.json`. A test checks that both have the same keys and placeholders.
- Counted texts have one key per plural form. Czech needs `few` and `many` in addition to `one` and `other`, so those keys exist only there.
- Chrome's own list of extensions reads its name and description from `_locales`, which the build generates from the same files.
- Prices, distances and review counts are copied from the page. The price per night is formatted in the page's language.

Wording used to recognise ads, perks and pressure messages is in `src/shared/site.ts`, together with the wording of the site's "load more" button. A new language needs a locale file, an entry in `src/shared/messages.ts` and `scripts/build.mjs`, and its wordings there.
