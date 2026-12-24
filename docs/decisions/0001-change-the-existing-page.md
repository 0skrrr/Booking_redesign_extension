# 0001: Change the existing page, without a framework

**Context.** The extension should fix the site's annoyances without slowing it down. The site's terms restrict automated access and collecting prices.

**Decision.** Restyle and repair the page the user opened, in plain TypeScript bundled by esbuild. The extension sends no requests, collects no prices and books nothing.

**Alternatives.**

- Replacing the page with our own interface gives more design freedom but breaks more often and costs more start-up time.
- CSS alone cannot keep filters or remember hotels.
- A UI framework or schema library would outweigh the rest of the extension. Stored values are checked by small parsers.

**Consequences.** Fixes depend on the site's `data-testid` names. Text lives in `locales/en.json` and is bundled, because Chrome's own translation folder would need a second copy. Whether the terms allow restyling is not settled and should be reviewed before a public release.
