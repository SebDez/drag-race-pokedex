import { vi } from 'vitest';
import { getFocusableElements, trapTabKeyInContainer } from './focusable.util';

describe('focusable.util', () => {
  let root: HTMLElement;
  let getClientRectsSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    root = document.createElement('div');
    document.body.appendChild(root);

    // jsdom does not lay out elements; stub rects so visibility filtering works.
    getClientRectsSpy = vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(
      function (this: HTMLElement) {
        if (this.style.display === 'none' || this.hasAttribute('hidden')) {
          return [] as unknown as DOMRectList;
        }
        return [{ width: 10, height: 10 }] as unknown as DOMRectList;
      },
    );
  });

  afterEach(() => {
    getClientRectsSpy.mockRestore();
    root.remove();
  });

  it('lists only visible enabled focusables', () => {
    root.innerHTML = `
      <button type="button">A</button>
      <button type="button" disabled>B</button>
      <a href="#">C</a>
      <button type="button" style="display:none">D</button>
    `;
    expect(getFocusableElements(root).map((el) => el.textContent?.trim())).toEqual(['A', 'C']);
  });

  it('traps Tab from last focusable back to first', () => {
    root.innerHTML = `
      <button type="button" id="first">First</button>
      <button type="button" id="last">Last</button>
    `;
    const first = root.querySelector('#first') as HTMLButtonElement;
    const last = root.querySelector('#last') as HTMLButtonElement;
    last.focus();

    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    const handled = trapTabKeyInContainer(event, root, last);
    expect(handled).toBe(true);
    expect(document.activeElement).toBe(first);
  });
});
