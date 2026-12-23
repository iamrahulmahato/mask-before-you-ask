/**
 * Small DOM helpers. Text always goes in through textContent, never through HTML
 * strings, so whatever the user pastes is displayed and never executed.
 */

type Constructor<T extends Element> = abstract new (...args: never[]) => T;

/** Finds an element that must exist. A missing one is a bug in index.html, so fail loudly. */
export function query<T extends Element = HTMLElement>(
  root: ParentNode,
  selector: string,
  type: Constructor<T> = HTMLElement as unknown as Constructor<T>,
): T {
  const element = root.querySelector(selector);
  if (!(element instanceof type)) throw new Error(`Expected ${selector} to be a ${type.name}`);
  return element;
}

interface ElementOptions {
  className?: string;
  text?: string;
  attrs?: Record<string, string>;
}

/** Creates an element with optional class, text and attributes. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: ElementOptions = {},
  children: Node[] = [],
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (options.className) element.className = options.className;
  if (options.text !== undefined) element.textContent = options.text;
  for (const [name, value] of Object.entries(options.attrs ?? {})) element.setAttribute(name, value);
  element.append(...children);
  return element;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Creates an SVG element; SVG needs its own namespace. */
export function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, String(value));
  return element;
}

/** An icon from the sprite in index.html. */
export function icon(id: string, className = 'icon'): SVGSVGElement {
  const root = svg('svg', { class: className, 'aria-hidden': 'true' });
  root.append(svg('use', { href: `#${id}` }));
  return root;
}

/** Ctrl+Enter on Windows/Linux, Cmd+Enter on macOS. */
export function isSubmitShortcut(event: KeyboardEvent): boolean {
  return event.key === 'Enter' && (event.ctrlKey || event.metaKey);
}

/** Copies text, falling back to selecting it so the user can press Ctrl+C. */
export async function copyText(text: string, fallbackTarget: HTMLElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(fallbackTarget);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    return false;
  }
}
