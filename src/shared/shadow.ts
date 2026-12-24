import styles from './shadow.css';

const roots = new WeakMap<Element, ShadowRoot>();
let sharedSheet: CSSStyleSheet | undefined;

function createSheet(): CSSStyleSheet {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(styles);
  return sheet;
}

export function shadowOf(host: Element): ShadowRoot {
  const known = roots.get(host);
  if (known) return known;
  sharedSheet ??= createSheet();
  const root = host.attachShadow({ mode: 'open' });
  root.adoptedStyleSheets = [sharedSheet];
  roots.set(host, root);
  return root;
}

export function replaceKeepingFocus(root: ShadowRoot, ...children: Node[]) {
  const focused = root.activeElement?.getAttribute('data-action');
  root.replaceChildren(...children);
  if (!focused) return;
  root.querySelector<HTMLElement>(`[data-action="${focused}"]`)?.focus({ preventScroll: true });
}
