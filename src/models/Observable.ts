export type Listener = () => void;

/**
 * Minimal observer so models can announce changes without knowing who listens.
 * Controllers subscribe; models never reference views or controllers.
 */
export class Observable {
  private readonly listeners = new Set<Listener>();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  protected notify(): void {
    for (const listener of this.listeners) listener();
  }
}
