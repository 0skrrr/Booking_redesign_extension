# Search results

The extension restyles hotel cards, adds a row of controls and hides what the settings ask for.

## How the page is recognised

All knowledge of the site lives in `src/shared/site.ts`: the `data-testid` names, address shapes and English phrases. The site's CSS class names are scrambled, so they are never used. If the site changes, start there.

Checked on the live site on 24 December 2026: the `data-testid` names, the `nflt` and `order` address parts, and the texts. **Not checked:** the `--bui_*` colour variables in `results.css`, the exact nesting of a card, and the structure of the sign-in popup. If a colour variable is wrong the site keeps its own colour.

Ads and pressure messages are recognised by English wording only.

## Hiding

A card is hidden when the user hid it, when it is an ad, or when it has fewer reviews than the setting. An unreadable review count never hides a card. The button in the corner always says how many are hidden and can show them.

## Speed

- The style sheet is applied by the browser before the page is drawn.
- Work happens in idle time, in slices of about 5 ms.
- Controls are created only for cards within 800 px of the screen, after the page has loaded. Loading first also avoids disturbing the site's own start-up code.
- Space for the controls is reserved in CSS, so adding them does not move the page.
- Each card is read once and remembered until its link changes.
- `Intl` formatters are slow to create, so each is created once, on first use.

## Limits

- Map pins are not filtered. The link between a pin and a hotel is unknown.
- When a price needs a sign-in, the price per night is based on that price. The site's own sign-in note stays visible.
- The sign-in popup is closed by pressing its own close button, and only if the user has not just interacted with the page. Cookie choices are never touched.
