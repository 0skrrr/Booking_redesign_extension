# Search results

With the calm look on, the extension draws its own hotel cards and hides what the settings ask for. See `results-page.md` for the page around them.

## How a card is drawn

Each site card gets a shadow root holding our card. The site's own content stays in the page but is not shown, so the site's code keeps working. Card text is copied as plain text, never as HTML.

With the calm look off, or when a card has no image, the shadow root shows the site's card with a small row of controls below it. **Select dates** opens the date field of our own search form, because the site's calendar is hidden with its search box.

## How the page is recognised

All knowledge of the site lives in `src/shared/site.ts`: the `data-testid` names, address shapes and English phrases. The site's CSS class names are scrambled, so they are never used. If the site changes, start there.

Checked on the live site on 24 December 2026: the `data-testid` names, the `nflt` and `order` address parts, and the texts. **Not checked:** the exact nesting of a card and the structure of the sign-in popup.

Ads, perks and pressure messages are recognised by English and Czech wording. The Czech wordings are likely variants that have not been compared with the live Czech site. See `languages.md`.

## Hiding

A card is hidden when the user hid it, when it is an ad, or when it has fewer reviews than the setting. An unreadable review count never hides a card. The button in the corner always says how many are hidden and can show them.

## Speed

- The style sheet is applied by the browser before the page is drawn.
- Work happens in idle time, in slices of about 5 ms.
- Cards are drawn only for cards within 800 px of the screen, after the page has loaded. Loading first also avoids disturbing the site's own start-up code.
- Each card is read once and remembered until its link changes.
- Off-screen cards are skipped by the browser with `content-visibility`, which roughly halved the extra work.
- `Intl` formatters are slow to create, so each is created once, in an idle slice of its own, before the first card is drawn. The first one costs about 50 ms on a processor slowed four times.

## Limits

- Map pins are not filtered. The link between a pin and a hotel is unknown.
- When a price needs a sign-in, the price per night is based on that price. The site's own sign-in note stays visible.
- The sign-in popup is closed by pressing its own close button, and only if the user has not just interacted with the page. Cookie choices are never touched.
