# Calm Stays

A Chrome extension that makes searching for hotels on Booking.com calmer. It works on the English and Czech site.

Calm Stays is an independent project. It is not affiliated with, endorsed by or connected to Booking.com.

## What it does

- Rebuilds the search results page: one search bar, simple filters, larger photos and the price per night first
- Keeps your filters and sort order when you search another city
- Opens hotels in a new tab
- Remembers the hotels you viewed, hid or shortlisted, and your recent searches
- Hides ads, pressure messages and hotels with fewer than 20 reviews, and always says how many are hidden
- Closes the sign-in popup

Every part can be turned off, and the original page is one click away.

## Install

1. Download the zip from the [latest release](https://github.com/0skrrr/Booking_redesign_extension/releases/latest) and unzip it somewhere permanent.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and select the `calm-stays` folder.

To update, replace the folder and press the reload arrow on the extension's card.

## Privacy

Everything it remembers stays in your browser. The extension sends no requests of its own, collects no prices and books nothing. It only runs on `www.booking.com`.

## Known limits

- Pins on the map that do not fit your filters are still shown.
- The search box suggests your recent searches, not places.
- Ads and pressure messages are recognised in English and Czech only.
- It is an early version, tested automatically on stand-in pages. The real site can differ.

## Development

See [docs/install.md](docs/install.md) for building and testing, [docs/features](docs/features) for how each part works, and [AGENTS.md](AGENTS.md) for the working rules.

## Licence

Calm Stays is open source under the [MIT licence](LICENSE).
