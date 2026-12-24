import { element } from '../../shared/dom.ts';
import { countMessage } from '../../shared/messages.ts';

const revealAttribute = 'data-calm-reveal';
let pill: HTMLButtonElement | null = null;

function createPill() {
  const button = element('button', { className: 'calm-pill', type: 'button' });
  button.addEventListener('click', () => {
    document.documentElement.toggleAttribute(revealAttribute);
    updatePill(Number(button.dataset.count));
  });
  document.documentElement.append(button);
  return button;
}

export function updatePill(count: number) {
  if (!count) {
    pill?.remove();
    pill = null;
    return;
  }
  pill ??= createPill();
  const isRevealed = document.documentElement.hasAttribute(revealAttribute);
  const text = countMessage(isRevealed ? 'results.pill.shown' : 'results.pill.hidden', count);
  if (pill.textContent !== text) pill.textContent = text;
  pill.dataset.count = String(count);
}
