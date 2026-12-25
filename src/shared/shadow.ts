const roots = new WeakMap<Element, ShadowRoot>();
const sheets = new Map<string, CSSStyleSheet>();

function sheetFor(styles: string): CSSStyleSheet {
  const known = sheets.get(styles);
  if (known) return known;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(styles);
  sheets.set(styles, sheet);
  return sheet;
}

export function shadowOf(host: Element, ...styles: string[]): ShadowRoot {
  const known = roots.get(host);
  if (known) return known;
  const root = host.attachShadow({ mode: 'open' });
  root.adoptedStyleSheets = styles.map(sheetFor);
  roots.set(host, root);
  return root;
}

export function replaceKeepingFocus(container: ShadowRoot | Element, ...children: Node[]) {
  const root = container.getRootNode() as ShadowRoot;
  const active = root.activeElement;
  const focused = active && container.contains(active) ? active.getAttribute('data-action') : null;
  container.replaceChildren(...children);
  if (!focused) return;
  const target = container.querySelector<HTMLElement>(`[data-action="${CSS.escape(focused)}"]`);
  target?.focus({ preventScroll: true });
}
