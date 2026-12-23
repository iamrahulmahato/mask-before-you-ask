import type { EntityType } from '../models/types';
import { h, icon, query } from './dom';

export interface SettingsViewState {
  types: readonly { type: EntityType; label: string; enabled: boolean }[];
  customTerms: readonly string[];
  keptValues: readonly string[];
  addInstruction: boolean;
}

/** The detection panel: type switches, custom terms, kept-visible values, instruction line. */
export class SettingsView {
  private readonly toggles: HTMLElement;
  private readonly termForm: HTMLFormElement;
  private readonly termInput: HTMLInputElement;
  private readonly termError: HTMLElement;
  private readonly termList: HTMLElement;
  private readonly keptList: HTMLElement;
  private readonly instruction: HTMLInputElement;
  private readonly switches = new Map<EntityType, HTMLInputElement>();

  constructor(private readonly root: HTMLElement) {
    this.toggles = query(root, '#type-toggles');
    this.termForm = query(root, '#term-form', HTMLFormElement);
    this.termInput = query(root, '#term-input', HTMLInputElement);
    this.termError = query(root, '#term-error');
    this.termList = query(root, '#term-list');
    this.keptList = query(root, '#kept-list');
    this.instruction = query(root, '#instruction-toggle', HTMLInputElement);
    this.termInput.addEventListener('input', () => {
      this.showTermError(null);
    });
  }

  // ---- User actions ----

  onToggleType(handler: (type: EntityType, enabled: boolean) => void): void {
    this.toggles.addEventListener('change', (event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement)) return;
      const type = [...this.switches].find(([, el]) => el === input)?.[0];
      if (type) handler(type, input.checked);
    });
  }

  onAddTerm(handler: (term: string) => void): void {
    this.termForm.addEventListener('submit', (event) => {
      event.preventDefault();
      handler(this.termInput.value);
    });
  }

  onRemoveTerm(handler: (term: string) => void): void {
    this.termList.addEventListener('click', (event) => {
      const button = event.target instanceof Element ? event.target.closest('button') : null;
      const term = button?.closest('li')?.querySelector('.term__text')?.textContent;
      if (term == null) return;
      handler(term);
      this.termInput.focus();
    });
  }

  onMaskAgain(handler: (value: string) => void): void {
    this.keptList.addEventListener('click', (event) => {
      const button = event.target instanceof Element ? event.target.closest('button') : null;
      const value = button?.closest('li')?.querySelector('.kept__value')?.textContent;
      if (value == null) return;
      handler(value);
      query(this.root, '#kept-list').closest('details')?.querySelector('summary')?.focus();
    });
  }

  onInstructionChange(handler: (on: boolean) => void): void {
    this.instruction.addEventListener('change', () => {
      handler(this.instruction.checked);
    });
  }

  // ---- Rendering ----

  render(state: SettingsViewState): void {
    if (this.switches.size === 0) this.buildToggles(state.types);
    for (const { type, enabled } of state.types) {
      const input = this.switches.get(type);
      if (input) input.checked = enabled;
    }
    const on = state.types.filter((t) => t.enabled).length;
    query(this.root, '#enabled-count').textContent = `${String(on)} of ${String(state.types.length)}`;

    this.termList.replaceChildren(
      ...state.customTerms.map((term) =>
        h('li', { className: 'term' }, [
          h('span', { className: 'term__text', text: term }),
          h('button', { className: 'term__remove', attrs: { type: 'button', 'aria-label': `Remove ${term}` } }, [icon('i-x')]),
        ]),
      ),
    );
    query(this.root, '#term-count').textContent = state.customTerms.length > 0 ? String(state.customTerms.length) : '';

    this.keptList.replaceChildren(
      ...state.keptValues.map((value) =>
        h('li', { className: 'kept' }, [
          h('span', { className: 'kept__value', text: value }),
          h('button', { className: 'btn btn--ghost btn--small', text: 'Mask again', attrs: { type: 'button', 'aria-label': `Mask ${value} again` } }),
        ]),
      ),
    );
    query(this.root, '#kept-count').textContent = state.keptValues.length > 0 ? String(state.keptValues.length) : '';
    query(this.root, '#kept-empty').hidden = state.keptValues.length > 0;

    this.instruction.checked = state.addInstruction;
  }

  showTermError(message: string | null): void {
    this.termError.textContent = message ?? '';
    this.termInput.setAttribute('aria-invalid', String(message !== null));
  }

  clearTermInput(): void {
    this.termInput.value = '';
  }

  private buildToggles(types: SettingsViewState['types']): void {
    for (const { type, label } of types) {
      const input = h('input', { className: 'switch', attrs: { type: 'checkbox', role: 'switch', id: `toggle-${type}` } });
      this.switches.set(type, input);
      this.toggles.append(
        h('li', { className: 'toggle', attrs: { 'data-type': type } }, [
          input,
          h('label', { attrs: { for: `toggle-${type}` } }, [h('span', { className: 'toggle__dot', attrs: { 'aria-hidden': 'true' } }), document.createTextNode(label)]),
          h('code', { className: 'toggle__ph', text: `[${type}_n]`, attrs: { 'aria-hidden': 'true' } }),
        ]),
      );
    }
  }
}
