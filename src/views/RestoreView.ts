import type { RestoredSegment, VaultEntry } from '../models/types';
import { Mascot } from './components/Mascot';
import { copyText, h, icon, isSubmitShortcut, query } from './dom';
import { prefersReducedMotion, replayClass } from './effects/motion';

export interface RestoreViewState {
  segments: readonly RestoredSegment[];
  text: string;
  restoredCount: number;
  unknownPlaceholders: readonly string[];
}

/** The reply box, the restored result, and the session vault table. */
export class RestoreView {
  private readonly form: HTMLFormElement;
  private readonly input: HTMLTextAreaElement;
  private readonly hint: HTMLElement;
  private readonly hintNodes: Node[];
  private readonly output: HTMLElement;
  private readonly emptyOutput: Node[];
  private readonly notice: HTMLElement;
  private readonly copyButton: HTMLButtonElement;
  private readonly sampleButton: HTMLButtonElement;
  private readonly vaultRows: HTMLElement;
  private readonly mascot: Mascot;
  private restoredText = '';
  private hintTimer = 0;
  private vaultFrame = 0;

  constructor(private readonly root: HTMLElement) {
    this.form = query(root, '#restore-form', HTMLFormElement);
    this.input = query(root, '#reply-input', HTMLTextAreaElement);
    this.hint = query(root, '#restore-hint');
    this.hintNodes = [...this.hint.childNodes];
    this.output = query(root, '#restored-output');
    this.emptyOutput = [...this.output.childNodes];
    this.notice = query(root, '#restore-notice');
    this.copyButton = query(root, '#copy-restored', HTMLButtonElement);
    this.sampleButton = query(root, '#sample-reply-button', HTMLButtonElement);
    this.vaultRows = query(root, '#vault-rows');
    this.mascot = new Mascot(query(root, '[data-mascot="restore"]'), 'Mascot, a small ghost that cheers when your details are restored');

    this.input.addEventListener('input', () => {
      this.mascot.setMood('typing', 1200);
    });
    this.copyButton.addEventListener('click', () => void this.copy());
  }

  // ---- User actions ----

  onRestore(handler: (reply: string) => void): void {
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

  onSampleReply(handler: () => void): void {
    this.sampleButton.addEventListener('click', handler);
  }

  /** The browser shows its own "Leave site?" dialog; custom text is no longer allowed. */
  guardPageLeave(shouldWarn: () => boolean): void {
    window.addEventListener('beforeunload', (event) => {
      if (shouldWarn()) event.preventDefault();
    });
  }

  // ---- Rendering ----

  setReplyText(text: string): void {
    this.input.value = text;
    replayClass(this.input, 'is-filled');
    this.mascot.setMood('typing', 900);
    query(this.root, '#restore-button').focus({ preventScroll: true });
    replayClass(query(this.root, '#restore-button'), 'is-attention');
  }

  showNeedReply(): void {
    replayClass(this.form, 'is-shaking');
    this.mascot.setMood('alert', 1400);
    window.clearTimeout(this.hintTimer);
    this.hint.textContent = 'Paste the AI reply first.';
    this.hint.classList.add('is-warning');
    this.hintTimer = window.setTimeout(() => {
      this.hint.replaceChildren(...this.hintNodes);
      this.hint.classList.remove('is-warning');
    }, 3200);
    this.input.focus();
  }

  render(state: RestoreViewState): void {
    let index = 0;
    this.output.replaceChildren(
      ...state.segments.map((segment) => {
        if (segment.kind === 'text') return document.createTextNode(segment.text);
        if (segment.kind === 'unknown') {
          return h('mark', { className: 'restored restored--unknown', text: segment.text, attrs: { title: 'Not in this session' } });
        }
        const mark = h('mark', {
          className: 'restored',
          text: segment.text,
          attrs: { 'data-type': segment.type, title: `Was ${segment.placeholder}` },
        });
        mark.style.setProperty('--i', String(Math.min(index++, 30)));
        return mark;
      }),
    );
    this.restoredText = state.text;
    this.copyButton.disabled = false;
    this.renderNotice(state);
    replayClass(this.form, 'is-scanning');
    replayClass(this.output, 'is-revealing');

    const hasUnknown = state.unknownPlaceholders.length > 0;
    this.mascot.setBaseMood(hasUnknown ? 'alert' : state.restoredCount > 0 ? 'happy' : 'idle');
    if (!prefersReducedMotion() && this.output.getBoundingClientRect().top > window.innerHeight) {
      this.output.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  /** Coalesced into one frame, because masking can add many entries in a row. */
  renderVault(entries: readonly VaultEntry[]): void {
    cancelAnimationFrame(this.vaultFrame);
    this.vaultFrame = requestAnimationFrame(() => {
      this.vaultRows.replaceChildren(
        ...entries.map((entry) =>
          h('tr', {}, [
            h('td', {}, [h('span', { className: 'ph', text: entry.placeholder, attrs: { 'data-type': entry.type } })]),
            h('td', { className: 'vault__value', text: entry.original }),
          ]),
        ),
      );
      const count = entries.length;
      query(this.root, '#vault-pill-text').textContent =
        count === 0 ? 'Vault empty' : `${String(count)} placeholder${count === 1 ? '' : 's'} in memory`;
      query(this.root, '#vault-pill').classList.toggle('is-active', count > 0);
      query(this.root, '#vault-empty').hidden = count > 0;
      query(this.root, '#vault-table').hidden = count === 0;
      this.sampleButton.disabled = count === 0;
      this.sampleButton.title = count === 0 ? 'Mask some text first' : '';
    });
  }

  reset(): void {
    this.input.value = '';
    this.output.replaceChildren(...this.emptyOutput);
    this.notice.replaceChildren();
    this.notice.className = 'notice';
    this.restoredText = '';
    this.copyButton.disabled = true;
    this.mascot.setBaseMood('idle');
  }

  // ---- Private helpers ----

  private renderNotice(state: RestoreViewState): void {
    const { restoredCount, unknownPlaceholders } = state;
    const restored = `${String(restoredCount)} placeholder${restoredCount === 1 ? '' : 's'} restored.`;
    if (unknownPlaceholders.length === 0) {
      this.notice.className = 'notice notice--ok';
      this.notice.replaceChildren(icon('i-check'), h('span', { text: restoredCount > 0 ? restored : 'No placeholders found in this reply.' }));
      return;
    }
    this.notice.className = 'notice notice--warn';
    this.notice.replaceChildren(
      icon('i-alert'),
      h('span', {}, [
        document.createTextNode(`${restored} Not recognised, so left as is: `),
        ...unknownPlaceholders.map((p) => h('code', { className: 'ph ph--unknown', text: p })),
        document.createTextNode('. The AI may have invented them, or they come from a cleared session.'),
      ]),
    );
  }

  private async copy(): Promise<void> {
    if (!this.restoredText) return;
    const label = query(this.copyButton, '[data-label]');
    const copied = await copyText(this.restoredText, this.output);
    label.textContent = copied ? 'Copied' : 'Press Ctrl+C';
    this.copyButton.classList.toggle('is-copied', copied);
    if (copied) this.mascot.wink();
    window.setTimeout(() => {
      label.textContent = 'Copy';
      this.copyButton.classList.remove('is-copied');
    }, 1800);
  }
}
