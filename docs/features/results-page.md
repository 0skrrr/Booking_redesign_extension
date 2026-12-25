# Results page

The calm page keeps one part of the site: the list of hotels. Everything around it is hidden and replaced by our own search form, filter buttons, filter panel and side column.

## Keeping the list

`isolateList.ts` finds the closest element that holds every hotel card. Its ancestors are flattened into plain blocks and their other children are hidden. This needs no knowledge of the site's layout, only the `data-testid` of a card. The list itself is never moved, so the site can still add and replace hotels.

These always stay visible:

- anything that is or holds a dialog, such as the cookie prompt or the map
- fixed or empty parts directly in the body, where the site may put dialogs later
- the "load more" button, recognised by its text

Positions are measured before anything is changed. Measuring afterwards forces the browser to lay out the page twice.

Until the list is found, the header, search box, breadcrumbs and filters are hidden by their names, to avoid a flash of the original page.

## When it cannot work

If no list appears within four seconds of loading, for example when nothing was found, the original page is shown. **Original page** in the side column shows it for as long as the tab stays on that page. The setting **Calmer look** turns the calm page off for good.

## Search, filters and sorting

- The search form opens an ordinary results address. A new place drops the old place's identifiers and the filters that belong to it.
- The site's place suggestions are not available. The form suggests recent searches instead, and the site interprets the typed text.
- Filter buttons and the panel press the site's own hidden checkboxes. Groups without checkboxes are not shown.
- The highest price uses the site's `price=CZK-min-2000-1` filter and the currency shown in its header. Without a currency the field is not shown.
- **Open the map** presses the site's own map button.

## Not checked on the live site

The currency button's name, the filter group markup, the price filter, and the `bayesian_review_score` and `distance_from_search` sort names come from memory. A saved results page would settle them.
