import type { SettingsModel } from '../models/SettingsModel';
import { ENTITY_INFO, ENTITY_TYPES } from '../models/types';
import type { SettingsView, SettingsViewState } from '../views/SettingsView';

/** Settings flow: every change goes into the model, and the model's change event redraws the view. */
export class SettingsController {
  constructor(
    private readonly view: SettingsView,
    private readonly settings: SettingsModel,
  ) {}

  init(): void {
    this.view.onToggleType((type, enabled) => {
      this.settings.setEnabled(type, enabled);
    });
    this.view.onAddTerm((term) => {
      const result = this.settings.addCustomTerm(term);
      if (result.ok) this.view.clearTermInput();
      this.view.showTermError(result.ok ? null : result.error);
    });
    this.view.onRemoveTerm((term) => {
      this.settings.removeCustomTerm(term);
    });
    this.view.onMaskAgain((value) => {
      this.settings.maskAgain(value);
    });
    this.view.onInstructionChange((on) => {
      this.settings.setAddInstruction(on);
    });

    this.settings.subscribe(() => {
      this.view.render(this.toViewState());
    });
    this.view.render(this.toViewState());
  }

  private toViewState(): SettingsViewState {
    return {
      types: ENTITY_TYPES.map((type) => ({ type, label: ENTITY_INFO[type].label, enabled: this.settings.isEnabled(type) })),
      customTerms: this.settings.customTerms,
      keptValues: this.settings.keptValues,
      addInstruction: this.settings.addInstruction,
    };
  }
}
