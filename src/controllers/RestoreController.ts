import type { PlaceholderVault } from '../models/PlaceholderVault';
import type { Restorer } from '../models/Restorer';
import { buildSampleReply } from '../models/samples';
import type { RestoreView } from '../views/RestoreView';

/** Restore flow: reply in, original details back, unknown placeholders flagged. */
export class RestoreController {
  constructor(
    private readonly view: RestoreView,
    private readonly restorer: Restorer,
    private readonly vault: PlaceholderVault,
  ) {}

  init(): void {
    this.view.onRestore((reply) => {
      if (reply.trim() === '') {
        this.view.showNeedReply();
        return;
      }
      this.view.render(this.restorer.restore(reply));
    });
    this.view.onSampleReply(() => {
      this.view.setReplyText(buildSampleReply(this.vault.entries()));
    });
    // Losing the tab loses the mapping, and with it any chance to restore a reply.
    this.view.guardPageLeave(() => this.vault.size > 0);

    this.vault.subscribe(() => {
      if (this.vault.size === 0) this.view.reset();
      this.view.renderVault(this.vault.entries());
    });
    this.view.renderVault(this.vault.entries());
  }
}
