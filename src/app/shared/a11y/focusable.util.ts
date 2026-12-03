/** CSS selector for keyboard-focusable controls inside a dialog / overlay. */
export const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/** Visible, enabled focusable elements inside `container`. */
export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
    (el) => !el.hasAttribute('disabled') && el.getClientRects().length > 0,
  );
}

/**
 * Keeps Tab / Shift+Tab cycling inside `container`.
 * Returns true when the event was handled (caller may skip further handling).
 */
export function trapTabKeyInContainer(
  event: KeyboardEvent,
  container: HTMLElement,
  activeElement: Element | null,
): boolean {
  if (event.key !== 'Tab') {
    return false;
  }

  const focusables = getFocusableElements(container);
  if (focusables.length === 0) {
    event.preventDefault();
    container.focus();
    return true;
  }

  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = activeElement instanceof HTMLElement ? activeElement : null;

  if (event.shiftKey) {
    if (active === first || !container.contains(active)) {
      event.preventDefault();
      last.focus();
      return true;
    }
    return false;
  }

  if (active === last || !container.contains(active)) {
    event.preventDefault();
    first.focus();
    return true;
  }

  return false;
}
