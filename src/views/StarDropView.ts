import { query } from './dom';

const SLIDE_OUT_MS = 450;

/** Closing the card is not remembered, because the app stores nothing, so it shows on every visit. */
export class StarDropView {
  private readonly card: HTMLElement;

  constructor(root: HTMLElement) {
    this.card = query(root, '#star-drop');
    query(this.card, '[data-close]').addEventListener('click', () => {
      this.hide();
    });
  }

  showAfter(delayMs: number): void {
    window.setTimeout(() => {
      this.card.hidden = false;
      // Force a layout first, so the browser animates from the hidden position.
      void this.card.getBoundingClientRect();
      this.card.classList.add('is-open');
    }, delayMs);
  }

  private hide(): void {
    this.card.classList.remove('is-open');
    window.setTimeout(() => {
      this.card.hidden = true;
    }, SLIDE_OUT_MS);
  }
}
