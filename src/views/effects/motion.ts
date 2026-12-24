const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Checked at call time, so changing the OS setting takes effect without a reload. */
export function prefersReducedMotion(): boolean {
  return reducedMotionQuery.matches;
}

export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Restarts a CSS animation by removing the class, forcing a reflow, and adding it back. */
export function replayClass(element: Element, className: string): void {
  element.classList.remove(className);
  void element.getBoundingClientRect();
  element.classList.add(className);
}
