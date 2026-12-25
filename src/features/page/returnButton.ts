import { element } from '../../shared/dom.ts';
import { message } from '../../shared/messages.ts';

let button: HTMLButtonElement | null = null;

export function updateReturnButton(isNeeded: boolean, onPress: () => void) {
  if (!isNeeded) {
    button?.remove();
    button = null;
    return;
  }
  if (button) return;
  button = element(
    'button',
    { type: 'button', className: 'calm-pill calm-return' },
    message('page.original.leave'),
  );
  button.addEventListener('click', onPress);
  document.documentElement.append(button);
}
