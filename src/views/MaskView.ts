import type { EntityType, Segment } from '../models/types';
import { Mascot } from './components/Mascot';
import { copyText, h, isSubmitShortcut, query } from './dom';
import { prefersReducedMotion, replayClass, wait } from './effects/motion';
import { countUp, scrambleIn, startTypewriter } from './effects/text';

export interface MaskViewState {
  segments: readonly Segment[];
  maskedText: string;
  instruction: string | null;
  summary: string;
  chips: readonly { type: EntityType; count: number }[];
}

const TYPEWRITER_PHRASES = [
  'Hi, I am Priya Sharma, you can reach me at priya@example.com...',
  'Why does this fail? AWS_ACCESS_KEY_ID=AKIA...',
  'Summarise this ticket from Daniel, card ending 1111...',
  'Server 203.0.113.42 keeps timing out, logs below...',
];

const CONFIRM_MS = 3500;

/**
 * The hero input and the review panes. It shows what the controller gives it and
 * reports what the user does. It never decides what is private.
 */
export class MaskView {
  private readonly form: HTMLFormElement;
  private readonly input: HTMLTextAreaElement;
  private readonly hint: HTMLElement;
  private readonly original: HTMLElement;
  private readonly masked: HTMLElement;
  private readonly summary: HTMLElement;
  private readonly chips: HTMLElement;
  private readonly copyButton: HTMLButtonElement;
  private readonly clearButton: HTMLButtonElement;
  private readonly emptyOriginal: Node[];
  private readonly emptyMasked: Node[];
  private readonly mascot: Mascot;
  /** Remembers which segment each highlight stands for, without putting values in attributes. */
  private segmentOf = new WeakMap<Element, Segment>();
  private readonly hintNodes: Node[];
  private maskedText = '';
  private confirmTimer = 0;
  private hintTimer = 0;

  constructor(private readonly root: HTMLElement) {
    this.form = query(root, '#mask-form', HTMLFormElement);
    this.input = query(root, '#mask-input', HTMLTextAreaElement);
    this.hint = query(root, '#mask-hint');
    this.hintNodes = [...this.hint.childNodes];
    this.original = query(root, '#original-output');
    this.masked = query(root, '#masked-output');
    this.summary = query(root, '#summary');
    this.chips = query(root, '#summary-chips');
    this.copyButton = query(root, '#copy-masked', HTMLButtonElement);
    this.clearButton = query(root, '#clear-button', HTMLButtonElement);
    this.emptyOriginal = [...this.original.childNodes];
    this.emptyMasked = [...this.masked.childNodes];
    this.mascot = new Mascot(query(root, '[data-mascot="mask"]'), 'Mascot, a small ghost that puts on a mask when your text is masked');

    startTypewriter(query(root, '[data-typewriter]'), TYPEWRITER_PHRASES);
    this.input.addEventListener('input', () => {
      this.mascot.setMood('typing', 1200);
    });
    this.copyButton.addEventListener('click', () => void this.copy());
    this.bindLinkedHover();
  }

  // ---- User actions, reported to the controller ----

  onMask(handler: (text: string) => void): void {
    this.form.addEventListener('submit', (event) => {
      event.preventDefault();
      handler(this.input.value);
    });
    this.input.addEventListener('keydown', (event) => {
      if (isSubmitShortcut(event)) {
        event.preventDefault();
        handler(this.input.value);
      }
    });
  }

  onExample(handler: () => void): void {
    for (const button of this.root.querySelectorAll('#example-button, [data-example]')) {
      button.addEventListener('click', handler);
    }
  }

  /** `masked` tells the controller whether the clicked item is currently hidden. */
  onToggleItem(handler: (value: string, masked: boolean) => void): void {
    this.original.addEventListener('click', (event) => {
      const button = event.target instanceof Element ? event.target.closest('.hl') : null;
      const segment = button ? this.segmentOf.get(button) : undefined;
      if (segment && segment.kind !== 'text') handler(segment.text, segment.kind === 'masked');
    });
  }

  /** Two clicks are needed, because clearing loses the mapping needed to restore a reply. */
  onClear(handler: () => void): void {
    const label = query(this.clearButton, '[data-label]');
    this.clearButton.addEventListener('click', () => {
      if (!this.clearButton.classList.contains('is-confirming')) {
        this.clearButton.classList.add('is-confirming');
        label.textContent = 'Click again to clear';
        this.confirmTimer = window.setTimeout(() => { this.resetClearButton(); }, CONFIRM_MS);
        return;
      }
      this.resetClearButton();
      handler();
    });
  }

  // ---- Rendering, called by the controller ----

  setInputText(text: string): void {
    this.input.value = text;
    replayClass(this.input, 'is-filled');
    this.mascot.setMood('typing', 900);
    query(this.root, '#mask-button').focus({ preventScroll: true });
    replayClass(query(this.root, '#mask-button'), 'is-attention');
  }

  showNeedText(): void {
    replayClass(this.form, 'is-shaking');
    this.mascot.setMood('alert', 1400);
    this.flashHint('Paste some text first, or try the example.');
    this.input.focus();
  }

  render(state: MaskViewState, options: { animate: boolean }): void {
    this.segmentOf = new WeakMap();
    this.renderOriginal(state.segments, options.animate);
    this.renderMasked(state, options.animate);
    this.renderSummary(state, options.animate);
    this.maskedText = state.maskedText;
    this.copyButton.disabled = false;
    this.mascot.setBaseMood(state.chips.length > 0 ? 'masked' : 'idle');
    if (options.animate) void this.playMaskSequence(state.chips.length > 0);
  }

  reset(): void {
    this.input.value = '';
    this.original.replaceChildren(...this.emptyOriginal);
    this.masked.replaceChildren(...this.emptyMasked);
    this.summary.textContent = 'Everything cleared. Nothing is stored.';
    this.chips.replaceChildren();
    this.maskedText = '';
    this.copyButton.disabled = true;
    this.mascot.setBaseMood('idle');
    this.mascot.setMood('sleep', 2600);
  }

  // ---- Private helpers ----

  private renderOriginal(segments: readonly Segment[], animate: boolean): void {
    let index = 0;
    const nodes = segments.map((segment) => {
      if (segment.kind === 'text') return document.createTextNode(segment.text);
      const isMasked = segment.kind === 'masked';
      const tag = isMasked ? segment.placeholder.slice(1, -1) : 'VISIBLE';
      const button = h(
        'button',
        {
          className: `hl${isMasked ? '' : ' hl--kept'}${animate ? ' is-new' : ''}`,
          attrs: {
            type: 'button',
            'data-type': segment.type,
            'data-ph': isMasked ? segment.placeholder : '',
            // Starts with the visible text, so voice-control users can say what they see.
            'aria-label': `${tag} ${segment.text}, ${isMasked ? 'masked. Press to keep it visible.' : 'kept visible. Press to mask it again.'}`,
            title: isMasked ? 'Click to keep this visible' : 'Click to mask this again',
          },
        },
        [h('span', { className: 'hl__tag', text: tag }), document.createTextNode(' '), h('span', { className: 'hl__text', text: segment.text })],
      );
      button.style.setProperty('--i', String(Math.min(index++, 30)));
      this.segmentOf.set(button, segment);
      return button;
    });
    this.original.replaceChildren(...nodes);
  }

  private renderMasked(state: MaskViewState, animate: boolean): void {
    const nodes: Node[] = [];
    // Shown as a block; the Copy button still uses maskedText, which has the real line breaks.
    if (state.instruction) nodes.push(h('span', { className: 'ai-note', text: state.instruction }));
    let index = 0;
    for (const segment of state.segments) {
      if (segment.kind !== 'masked') {
        nodes.push(document.createTextNode(segment.text));
        continue;
      }
      const chip = h('span', { className: 'ph', attrs: { 'data-type': segment.type, 'data-ph': segment.placeholder } });
      if (animate) scrambleIn(chip, segment.placeholder, 420 + Math.min(index++, 30) * 45);
      else chip.textContent = segment.placeholder;
      nodes.push(chip);
    }
    this.masked.replaceChildren(...nodes);
  }

  private renderSummary(state: MaskViewState, animate: boolean): void {
    this.summary.textContent = state.summary;
    this.chips.replaceChildren(
      ...state.chips.map(({ type, count }) => {
        const number = h('strong', { text: String(count) });
        if (animate) countUp(number, count);
        return h('li', { className: 'type-chip', attrs: { 'data-type': type } }, [number, h('span', { text: type })]);
      }),
    );
  }

  private async playMaskSequence(foundSomething: boolean): Promise<void> {
    this.mascot.setMood('scanning');
    replayClass(this.form, 'is-scanning');
    this.spawnRipples();
    await wait(prefersReducedMotion() ? 0 : 700);
    this.mascot.setMood(foundSomething ? 'masked' : 'idle');
    const review = query(document, '#review');
    if (review.getBoundingClientRect().top > window.innerHeight * 0.4) {
      review.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
  }

  /** Rings that spread out from the card, like the pulse in the reference animation. */
  private spawnRipples(): void {
    if (prefersReducedMotion()) return;
    const hero = query(document, '.portal');
    replayClass(hero, 'is-pulsing');
    for (let i = 0; i < 3; i++) {
      const ring = h('span', { className: 'ripple' });
      ring.style.setProperty('animation-delay', `${String(i * 140)}ms`);
      ring.addEventListener('animationend', () => { ring.remove(); });
      this.form.append(ring);
    }
  }

  private async copy(): Promise<void> {
    if (!this.maskedText) return;
    const label = query(this.copyButton, '[data-label]');
    const copied = await copyText(this.maskedText, this.masked);
    label.textContent = copied ? 'Copied' : 'Press Ctrl+C';
    this.copyButton.classList.toggle('is-copied', copied);
    if (copied) this.mascot.wink();
    window.setTimeout(() => {
      label.textContent = 'Copy';
      this.copyButton.classList.remove('is-copied');
    }, 1800);
  }

  /** Hovering "Priya" lights up every [PERSON_1] in both panes. */
  private bindLinkedHover(): void {
    const highlight = (event: Event, on: boolean): void => {
      const target = event.target instanceof Element ? event.target.closest('[data-ph]') : null;
      const placeholder = target?.getAttribute('data-ph');
      if (!placeholder) return;
      for (const el of this.root.querySelectorAll(`[data-ph="${CSS.escape(placeholder)}"]`)) {
        el.classList.toggle('is-linked', on);
      }
    };
    for (const pane of [this.original, this.masked]) {
      pane.addEventListener('pointerover', (e) => { highlight(e, true); });
      pane.addEventListener('pointerout', (e) => { highlight(e, false); });
      pane.addEventListener('focusin', (e) => { highlight(e, true); });
      pane.addEventListener('focusout', (e) => { highlight(e, false); });
    }
  }

  private flashHint(message: string): void {
    window.clearTimeout(this.hintTimer);
    this.hint.textContent = message;
    this.hint.classList.add('is-warning');
    this.hintTimer = window.setTimeout(() => {
      this.hint.replaceChildren(...this.hintNodes);
      this.hint.classList.remove('is-warning');
    }, 3200);
  }

  private resetClearButton(): void {
    window.clearTimeout(this.confirmTimer);
    this.clearButton.classList.remove('is-confirming');
    query(this.clearButton, '[data-label]').textContent = 'Clear everything';
  }
}
