import { prefersReducedMotion } from './motion';

interface Particle {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  phase: number;
}

/**
 * Glowing dust drifting through the hero. Drawn on a canvas because a few hundred DOM
 * nodes would cost far more. It pauses while off screen or in a background tab.
 */
export function startParticles(canvas: HTMLCanvasElement): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  const ctx = context;
  let width = 0;
  let height = 0;
  let particles: Particle[] = [];
  let visible = true;
  let pointerX = 0;
  let pointerY = 0;

  const resize = (): void => {
    const ratio = Math.min(window.devicePixelRatio, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.round(Math.min(140, (width * height) / 9000));
    particles = Array.from({ length: count }, () => spawn(width, height, true));
  };

  const draw = (time: number): void => {
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      p.y -= p.speed;
      p.x += Math.sin(time / 2400 + p.phase) * p.drift;
      if (p.y < -10) Object.assign(p, spawn(width, height, false));
      // Dust near the horizontal centre line glows brighter, as in a beam of light.
      const band = 1 - Math.min(1, Math.abs(p.y - height / 2) / (height / 2));
      const twinkle = 0.55 + 0.45 * Math.sin(time / 700 + p.phase * 3);
      ctx.globalAlpha = (0.15 + band * 0.6) * twinkle;
      ctx.beginPath();
      ctx.arc(p.x + pointerX * p.r * 4, p.y + pointerY * p.r * 4, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const loop = (time: number): void => {
    if (visible && !document.hidden) draw(time);
    requestAnimationFrame(loop);
  };

  resize();
  ctx.fillStyle = '#b9f6d4';
  window.addEventListener('resize', () => {
    resize();
    ctx.fillStyle = '#b9f6d4';
  });
  window.addEventListener('pointermove', (event) => {
    pointerX = event.clientX / window.innerWidth - 0.5;
    pointerY = event.clientY / window.innerHeight - 0.5;
  });
  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
  }).observe(canvas);

  if (prefersReducedMotion()) draw(0);
  else requestAnimationFrame(loop);
}

function spawn(width: number, height: number, anywhere: boolean): Particle {
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : height + 10,
    r: 0.4 + Math.random() * 1.6,
    speed: 0.08 + Math.random() * 0.3,
    drift: 0.1 + Math.random() * 0.3,
    phase: Math.random() * Math.PI * 2,
  };
}
