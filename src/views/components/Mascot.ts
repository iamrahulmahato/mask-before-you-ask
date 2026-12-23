import { svg } from '../dom';
import { prefersReducedMotion, replayClass } from '../effects/motion';

export type Mood = 'idle' | 'typing' | 'scanning' | 'masked' | 'happy' | 'alert' | 'sleep';

// Shapes share the 120×120 grid used by the logo in index.html and public/favicon.svg.
const BODY = 'M20 60a40 40 0 0 1 80 0v34a13.3 10 0 0 1-26.7 0 13.3 10 0 0 1-26.6 0A13.3 10 0 0 1 20 94Z';
const MASK =
  'M27 55c0-9 9-11 19-9 6 1 10 3 14 3s8-2 14-3c10-2 19 0 19 9 0 9-7 13-16 12-7-1-11-5-17-5s-10 4-17 5c-9 1-16-3-16-12Z' +
  'm13 1a6.5 8.5 0 1 0 13 0 6.5 8.5 0 1 0-13 0Zm27 0a6.5 8.5 0 1 0 13 0 6.5 8.5 0 1 0-13 0Z';
const SPARKLE = 'M0-1C.1-.1.1-.1 1 0 .1.1.1.1 0 1-.1.1-.1.1-1 0-.1-.1-.1-.1 0-1Z';
const EYES = [
  { x: 46.5, side: 'left' },
  { x: 73.5, side: 'right' },
] as const;

let instances = 0;

/**
 * The ghost mascot. It only knows moods; the view that owns it decides which mood
 * fits the moment. All motion lives in CSS, keyed on data-mood.
 */
export class Mascot {
  readonly element: SVGSVGElement;
  private baseMood: Mood = 'idle';
  private revertTimer = 0;
  private winkTimer = 0;

  constructor(host: HTMLElement, label: string) {
    const id = `mascot-${String(++instances)}`;
    this.element = svg('svg', { class: 'mascot', viewBox: '-16 -16 152 152', role: 'img', 'aria-label': label });
    this.element.dataset.mood = 'idle';
    this.element.append(defs(id), ...parts(id));
    host.append(this.element);
    if (!prefersReducedMotion()) this.followPointer();
  }

  /** The mood to return to after a temporary one. */
  setBaseMood(mood: Mood): void {
    this.baseMood = mood;
    this.setMood(mood);
  }

  /** Shows a mood, optionally only for `holdMs` before going back to the base mood. */
  setMood(mood: Mood, holdMs?: number): void {
    window.clearTimeout(this.revertTimer);
    if (this.element.dataset.mood !== mood) replayClass(this.element, 'is-changing');
    this.element.dataset.mood = mood;
    if (holdMs !== undefined) {
      this.revertTimer = window.setTimeout(() => {
        this.setMood(this.baseMood);
      }, holdMs);
    }
  }

  wink(): void {
    window.clearTimeout(this.winkTimer);
    this.element.classList.add('is-winking');
    this.winkTimer = window.setTimeout(() => { this.element.classList.remove('is-winking'); }, 1100);
  }

  /** Eyes drift towards the pointer, a few pixels at most. */
  private followPointer(): void {
    let frame = 0;
    window.addEventListener('pointermove', (event) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = this.element.getBoundingClientRect();
        const dx = event.clientX - (box.left + box.width / 2);
        const dy = event.clientY - (box.top + box.height / 2);
        const distance = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, distance / 400) * 4;
        this.element.style.setProperty('--look-x', `${((dx / distance) * reach).toFixed(2)}px`);
        this.element.style.setProperty('--look-y', `${((dy / distance) * reach).toFixed(2)}px`);
      });
    });
  }
}

function defs(id: string): SVGDefsElement {
  const element = svg('defs');
  const body = svg('linearGradient', { id: `${id}-body`, x1: 0, y1: 0, x2: 0.35, y2: 1 });
  body.append(svg('stop', { offset: 0, 'stop-color': '#f6fffa' }), svg('stop', { offset: 1, 'stop-color': '#b4f0cf' }));
  element.append(body);
  return element;
}

function parts(id: string): SVGElement[] {
  const shadow = svg('ellipse', { class: 'mascot__shadow', cx: 60, cy: 124, rx: 28, ry: 4.5 });

  const orbits = svg('g', { class: 'mascot__orbits' });
  [-18, 32, 80].forEach((angle, i) => {
    orbits.append(
      svg('ellipse', { class: `mascot__orbit mascot__orbit--${String(i + 1)}`, cx: 60, cy: 64, rx: 70, ry: 22, transform: `rotate(${String(angle)} 60 64)` }),
    );
  });

  const float = svg('g', { class: 'mascot__float' });
  const figure = svg('g', { class: 'mascot__figure' });
  const eyes = svg('g', { class: 'mascot__eyes' });
  for (const eye of EYES) {
    const group = svg('g', { class: `mascot__eye mascot__eye--${eye.side}` });
    group.append(
      svg('rect', { class: 'eye-open', x: eye.x - 3.5, y: 49, width: 7, height: 14, rx: 3.5, transform: `rotate(-10 ${String(eye.x)} 56)` }),
      svg('path', { class: 'eye-closed', d: `M${String(eye.x - 5)} 57h10` }),
      svg('path', { class: 'eye-happy', d: `M${String(eye.x - 5.5)} 59q5.5-7 11 0` }),
    );
    eyes.append(group);
  }
  const mask = svg('g', { class: 'mascot__mask' });
  mask.append(
    svg('path', { class: 'mascot__mask-tie', d: 'M28 52c-6-3-12-1-16 3M28 57c-5 1-9 5-11 10M92 52c6-3 12-1 16 3M92 57c5 1 9 5 11 10' }),
    svg('path', { class: 'mascot__mask-band', d: MASK, 'fill-rule': 'evenodd' }),
  );
  figure.append(
    svg('path', { class: 'mascot__body', d: BODY, fill: `url(#${id}-body)` }),
    svg('path', { class: 'mascot__shine', d: 'M33 40a30 30 0 0 1 15-14' }),
    svg('circle', { class: 'mascot__cheek', cx: 36, cy: 71, r: 4.5 }),
    svg('circle', { class: 'mascot__cheek', cx: 84, cy: 71, r: 4.5 }),
    eyes,
    mask,
  );
  float.append(figure);

  const sparkles = svg('g', { class: 'mascot__sparkles' });
  for (const [x, y, size] of [[10, 30, 7], [110, 22, 9], [114, 88, 6], [6, 94, 8]] as const) {
    const at = svg('g', { transform: `translate(${String(x)} ${String(y)}) scale(${String(size)})` });
    at.append(svg('path', { class: 'mascot__sparkle', d: SPARKLE }));
    sparkles.append(at);
  }

  const badge = svg('g', { class: 'mascot__badge' });
  badge.append(svg('circle', { cx: 101, cy: 26, r: 11 }), svg('path', { d: 'M101 20v7M101 31.5v.5' }));

  const sleep = svg('g', { class: 'mascot__zzz' });
  for (const [x, y, size] of [[96, 30, 13], [106, 16, 10], [115, 5, 8]] as const) {
    const z = svg('text', { x, y, 'font-size': size });
    z.textContent = 'z';
    sleep.append(z);
  }

  return [shadow, orbits, float, sparkles, badge, sleep];
}
