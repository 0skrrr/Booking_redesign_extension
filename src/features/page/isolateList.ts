import { moreResults, selectors } from '../../shared/site.ts';

const outside = 'data-calm-outside';
const path = 'data-calm-path';
const listMark = 'data-calm-list';
const moreMark = 'data-calm-more';

let list: Element | null = null;
const judged = new WeakSet<Element>();

function commonParent(first: Element, last: Element): Element | null {
  let candidate = first.parentElement;
  while (candidate && !candidate.contains(last)) candidate = candidate.parentElement;
  return candidate;
}

function findMoreButton(part: Element): Element | undefined {
  return [...part.querySelectorAll('button')].find((button) =>
    moreResults.test(button.textContent ?? ''),
  );
}

function belongsOutside(part: Element): boolean {
  if (part.parentElement !== document.body) return true;
  if (part.matches(selectors.header) || part.querySelector(selectors.header)) return true;
  const isRendered = part.getBoundingClientRect().height > 0;
  return isRendered && getComputedStyle(part).position !== 'fixed';
}

function judge(parts: Element[]) {
  const unjudged = parts.filter((part) => !judged.has(part));
  const verdicts = unjudged.map((part) => {
    const moreButton = findMoreButton(part);
    return { part, moreButton, isOutside: !moreButton && belongsOutside(part) };
  });
  for (const { part, moreButton, isOutside } of verdicts) {
    judged.add(part);
    moreButton?.setAttribute(moreMark, '');
    if (isOutside) part.setAttribute(outside, '');
  }
}

function partsBetweenCards(container: Element, lastCard: Element): Element[] {
  const children = [...container.children];
  const lastWithCard = children.findIndex((child) => child.contains(lastCard));
  return children.slice(0, lastWithCard).filter((child) => {
    return !child.matches(selectors.listCard) && !child.querySelector(selectors.listCard);
  });
}

function partsAround(container: Element): Element[] {
  const parts: Element[] = [];
  let current = container;
  while (current !== document.body && current.parentElement) {
    const { parentElement } = current;
    parts.push(...[...parentElement.children].filter((sibling) => sibling !== current));
    current = parentElement;
  }
  return parts;
}

function markPath(container: Element) {
  for (const marked of document.querySelectorAll(`[${path}],[${listMark}]`)) {
    marked.removeAttribute(path);
    marked.removeAttribute(listMark);
  }
  container.setAttribute(listMark, '');
  let current = container.parentElement;
  while (current && current !== document.body) {
    current.setAttribute(path, '');
    current.removeAttribute(outside);
    current = current.parentElement;
  }
}

export function isolateList(): boolean {
  const cards = document.querySelectorAll(selectors.listCard);
  const [first, last] = [cards[0], cards[cards.length - 1]];
  if (!first || !last) return list?.isConnected ?? false;
  if (!list?.isConnected || !list.contains(first) || !list.contains(last)) {
    const found = commonParent(first, last);
    if (!found || found === document.body) return false;
    list = found;
  }
  judge([...partsAround(list), ...partsBetweenCards(list, last)]);
  if (!list.hasAttribute(listMark)) markPath(list);
  const moreButton = findMoreButton(list);
  if (moreButton && !moreButton.hasAttribute(moreMark)) moreButton.setAttribute(moreMark, '');
  return true;
}
