import { element } from '../../shared/dom.ts';

export function createButton(
  action: string,
  label: string,
  className: string,
  onPress: () => void,
): HTMLButtonElement {
  const button = element('button', { type: 'button', className }, label);
  button.dataset.action = action;
  button.addEventListener('click', onPress);
  return button;
}

export function createField(
  name: string,
  label: string,
  className: string,
  properties: Partial<HTMLInputElement>,
): HTMLLabelElement {
  const input = element('input', { name, ...properties });
  input.dataset.action = `field-${name}`;
  return element('label', { className }, label, input);
}
