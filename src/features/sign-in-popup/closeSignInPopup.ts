const signInLink = 'a[href*="account.booking.com"]';
const formField = 'input:not([type="hidden"]),select,textarea';

export function closeSignInPopup() {
  if (navigator.userActivation.isActive) return;
  for (const dialog of document.querySelectorAll('[role="dialog"]')) {
    if (!dialog.querySelector(signInLink) || dialog.querySelector(formField)) continue;
    const closeButton = [...dialog.querySelectorAll<HTMLButtonElement>('button[aria-label]')].find(
      (button) => !button.textContent?.trim(),
    );
    closeButton?.click();
  }
}
