# Saved filters

The site keeps filters in the `nflt` part of the address and the sort order in `order`. A search from the search box drops both.

The latest filters and order are stored in the browser. The background script turns them into a Chrome redirect rule, which adds them before the request is sent. The page therefore loads once, not twice.

- The rule applies only to searches from the search box (`sb=1`) that have no filters or order of their own.
- If the site changes city without loading a page, the content script reloads once with the filters added.
- Clearing filters in the same search also clears the saved ones.
- Only filters on the list in `searchUrl.ts` are kept. District and landmark filters mean nothing in another city.
- Stored values are checked again whenever they are read.
