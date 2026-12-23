import { summarize, type MaskingEngine } from '../models/MaskingEngine';
import type { PlaceholderVault } from '../models/PlaceholderVault';
import { SAMPLE_PROMPT } from '../models/samples';
import type { SettingsModel } from '../models/SettingsModel';
import { ENTITY_TYPES, type MaskResult } from '../models/types';
import type { MaskView, MaskViewState } from '../views/MaskView';

/**
 * Mask flow: view reports an action, the engine does the work, the view shows the result.
 * It also re-masks the same text whenever the settings change, so toggles feel instant.
 */
export class MaskController {
  /** The text that was last masked. Settings changes re-run the engine on this text. */
  private source: string | null = null;

  constructor(
    private readonly view: MaskView,
    private readonly engine: MaskingEngine,
    private readonly settings: SettingsModel,
    private readonly vault: PlaceholderVault,
  ) {}

  init(): void {
    this.view.onMask((text) => {
      this.mask(text);
    });
    this.view.onExample(() => {
      this.view.setInputText(SAMPLE_PROMPT);
    });
    this.view.onToggleItem((value, masked) => {
      if (masked) this.settings.keepVisible(value);
      else this.settings.maskAgain(value);
    });
    this.view.onClear(() => {
      this.clear();
    });
    this.settings.subscribe(() => {
      if (this.source !== null) this.view.render(this.toViewState(this.engine.mask(this.source)), { animate: false });
    });
  }

  private mask(text: string): void {
    if (text.trim() === '') {
      this.view.showNeedText();
      return;
    }
    this.source = text;
    this.view.render(this.toViewState(this.engine.mask(text)), { animate: true });
  }

  private clear(): void {
    // Forget the source first so the settings change below does not re-mask it.
    this.source = null;
    this.vault.clear();
    this.settings.clearUserData();
    this.view.reset();
  }

  private toViewState(result: MaskResult): MaskViewState {
    return {
      segments: result.segments,
      maskedText: result.maskedText,
      instruction: result.instruction,
      summary: summarize(result.counts),
      chips: ENTITY_TYPES.flatMap((type) => {
        const count = result.counts[type] ?? 0;
        return count > 0 ? [{ type, count }] : [];
      }),
    };
  }
}
