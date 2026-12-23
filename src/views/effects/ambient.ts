import { h, svg } from '../dom';
import { startParticles } from './particles';

/**
 * Decoration only: nothing here reads or changes app state, so it sits outside MVC
 * and main.ts simply switches it on.
 */
export function startAmbientEffects(root: ParentNode): void {
  const canvas = root.querySelector('[data-particles]');
  if (canvas instanceof HTMLCanvasElement) startParticles(canvas);

  const bars = root.querySelector('[data-bars]');
  if (bars instanceof HTMLElement) buildBars(bars);

  const ribbons = root.querySelector('[data-ribbons]');
  if (ribbons instanceof SVGSVGElement) buildRibbons(ribbons);

  for (const track of root.querySelectorAll<HTMLElement>('[data-marquee]')) buildMarquee(track);

  revealOnScroll(root.querySelectorAll('[data-reveal]'));
  for (const el of root.querySelectorAll<HTMLElement>('[data-spotlight]')) followPointer(el);
}

/** The glowing "sound wave" columns behind the prompt card, symmetric like the reference video. */
function buildBars(container: HTMLElement): void {
  const heights = [18, 30, 44, 34, 58, 48, 74, 64, 96, 64, 74, 48, 58, 34, 44, 30, 18];
  heights.forEach((height, i) => {
    const bar = h('span', { className: 'portal__bar' });
    bar.style.setProperty('--h', `${String(height)}%`);
    bar.style.setProperty('--d', `${String(-i * 0.37)}s`);
    container.append(bar);
  });
}

/** Two bundles of dotted waves that converge on the card from the left and right. */
function buildRibbons(root: SVGSVGElement): void {
  const defs = svg('defs');
  const gradient = svg('linearGradient', { id: 'ribbon-fade', x1: 0, x2: 1, y1: 0, y2: 0 });
  for (const [offset, opacity] of [[0, 0], [0.18, 0.9], [0.42, 0.25], [0.5, 0], [0.58, 0.25], [0.82, 0.9], [1, 0]]) {
    gradient.append(svg('stop', { offset: String(offset), 'stop-color': '#9df5c3', 'stop-opacity': String(opacity) }));
  }
  defs.append(gradient);
  root.append(defs);

  const lines = 14;
  for (let i = 0; i < lines; i++) {
    const phase = (i / lines) * Math.PI;
    const amplitude = 26 + i * 4.5;
    let d = '';
    for (let x = 0; x <= 1440; x += 24) {
      // Waves are tallest at the edges and flatten towards the centre line.
      const envelope = Math.pow(Math.abs(x - 720) / 720, 0.8);
      const y = 210 + Math.sin(x / 150 + phase) * amplitude * envelope + Math.sin(x / 61 + phase * 2) * 6 * envelope;
      d += `${x === 0 ? 'M' : 'L'}${String(x)} ${y.toFixed(1)}`;
    }
    const path = svg('path', { d, class: 'ribbons__line' });
    path.style.setProperty('--i', String(i));
    root.append(path);
  }
}

/** Repeats the words enough times to fill the band, twice, so the loop is seamless. */
function buildMarquee(track: HTMLElement): void {
  const words = (track.dataset.marquee ?? '').split(',');
  const group = (): HTMLElement => {
    const row = h('span', { className: 'ribbon__group' });
    for (let r = 0; r < 3; r++) {
      for (const word of words) row.append(h('span', { text: word }), h('span', { className: 'ribbon__star', text: '✶' }));
    }
    return row;
  };
  track.append(group(), group());
}

function revealOnScroll(elements: NodeListOf<Element>): void {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  for (const element of elements) observer.observe(element);
}

/** A soft light that follows the pointer across glass panels. */
function followPointer(element: HTMLElement): void {
  element.addEventListener('pointermove', (event) => {
    const rect = element.getBoundingClientRect();
    element.style.setProperty('--mx', `${String(event.clientX - rect.left)}px`);
    element.style.setProperty('--my', `${String(event.clientY - rect.top)}px`);
  });
}
