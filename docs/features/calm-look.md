# Calm look

## Colours

The site's class names are scrambled, so its blue and yellow areas are found by their computed colour and marked with `data-calm-colour`. The style sheet recolours the marks. Only the area behind the header, the search box and the small map are examined, once per address and once after loading.

The first version guessed the site's colour variables. They had no effect on the live site and were removed.

## Filter buttons

A row of buttons replaces the breadcrumbs. Each presses the matching checkbox in the site's own filter list, so the site does the filtering. A button without a matching checkbox is not shown. The reviews button changes the extension's own setting.
