# Map

The site opens its map as a layer above the results page, with its own copy of the filters, a list of hotels and the map itself. The extension keeps that layout and redraws the hotels in the list.

- The site's own filters, sorting and search on the map stay as they are.
- While the map is open, only the hotels beside it are counted as hidden, and the button that shows them moves to the left so it does not cover the map.
- A map card can itself be a link, and a link cannot hold a shadow root. The card is then drawn in its only child.
- Presses on our buttons stop there, so hiding a hotel does not also open it.
- A card keeps the site's look, with our controls below it, when its name, photo or price cannot be found. A hotel without rooms on the chosen dates therefore keeps the site's message.

Version 0.3.0 hid the site's filters by name everywhere, which left an empty strip on the map. Names are now used only until the hotel list has been found. After that, only the parts around that list are hidden.

## Not solved

Pins that do not fit the filters are still shown. How a pin is linked to a hotel is unknown without a saved map page.

The stand-in map in the tests is built from a screenshot, so the markup of the real map cards is an assumption.
