import { prefersReducedMotion } from './motion';

const GLYPHS = '█▓▒░<>/\\#*+=';

/**
 * Types and deletes phrases in a loop, like someone typing a prompt. Purely visual:
 * the element is aria-hidden and the real placeholder stays on the textarea.
 */
export function startTypewriter(element: HTMLElement, phrases: readonly string[]): void {
  if (phrases.length === 0) return;
  if (prefersReducedMotion()) {
    element.textContent = phrases[0] ?? '';
    return;
  }
  let phrase = 0;
  let length = 0;
  let deleting = false;

  const tick = (): void => {
    const current = phrases[phrase] ?? '';
    length += deleting ? -1 : 1;
    element.textContent = current.slice(0, length);

    let delay = deleting ? 22 : 38 + Math.random() * 50;
    if (!deleting && length === current.length) {
      deleting = true;
      delay = 2200;
    } else if (deleting && length === 0) {
      deleting = false;
      phrase = (phrase + 1) % phrases.length;
      delay = 450;
    }
    setTimeout(tick, delay);
  };
  setTimeout(tick, 900);
}

/** Random glyphs that settle into `finalText` from left to right, like decoding. */
export function scrambleIn(element: HTMLElement, finalText: string, delayMs = 0, durationMs = 520): void {
  element.textContent = finalText;
  if (prefersReducedMotion()) return;
  const start = performance.now() + delayMs;

  const frame = (now: number): void => {
    const progress = Math.min(1, Math.max(0, (now - start) / durationMs));
    const settled = Math.floor(progress * finalText.length);
    let out = finalText.slice(0, settled);
    for (let i = settled; i < finalText.length; i++) {
      out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? '';
    }
    element.textContent = out;
    if (progress < 1) requestAnimationFrame(frame);
    else element.textContent = finalText;
  };
  requestAnimationFrame(frame);
}

/** Counts a number up from zero. */
export function countUp(element: HTMLElement, target: number, durationMs = 600): void {
  element.textContent = String(target);
  if (prefersReducedMotion() || target === 0) return;
  const start = performance.now();
  const frame = (now: number): void => {
    const t = Math.min(1, (now - start) / durationMs);
    const eased = 1 - Math.pow(1 - t, 3);
    element.textContent = String(Math.round(eased * target));
    if (t < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
