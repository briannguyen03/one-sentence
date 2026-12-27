// The full stop, on every page. Press it for the next colours. Pull it to see
// what's underneath.

import { memory } from './memory.js';

export const still = matchMedia('(prefers-reduced-motion: reduce)');

// Every press moves to the next of these. The first page load is theme.js's job.
export const themes = ['light', 'dark', 'blue', 'red'];
const root = document.documentElement;
const wear = (name) => { root.dataset.theme = themes.includes(name) ? name : 'light'; };

export function fullStop({ page, lens, underneath }) {
  const dot = document.createElement('button');
  dot.type = 'button'; dot.className = 'dot';
  dot.setAttribute('aria-label', 'Full stop. Press to change the colours, drag to look underneath.');

  let held = null, pulled = false, loaded = false;
  const spot = () => { const a = dot.getBoundingClientRect(), r = page.getBoundingClientRect(); return [a.left + a.width / 2 - r.left, a.top + a.height / 2 - r.top]; };

  // The next colours open out of it until they are the whole page. The browser
  // holds a picture of the old page underneath while the new one grows on top.
  function turn() {
    const next = themes[(themes.indexOf(root.dataset.theme) + 1) % themes.length];
    memory.write({ theme: next, dark: undefined });
    if (still.matches || !document.startViewTransition) return wear(next);
    const a = dot.getBoundingClientRect(), x = a.left + a.width / 2, y = a.top + a.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('turning');
    const change = document.startViewTransition(() => wear(next));
    change.ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 700, easing: 'cubic-bezier(.6,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => { /* pressed again before it began */ });
    turning = change;
    change.finished.finally(() => { if (turning === change) root.classList.remove('turning'); });
  }
  let turning = null;
  dot.addEventListener('click', () => { if (pulled) { pulled = false; return; } turn(); });
  // Coming back to a page the browser kept: it may be wearing old colours.
  addEventListener('pageshow', (e) => { if (e.persisted) wear(memory.read().theme); });

  // There is a hole in the page.
  dot.addEventListener('pointerdown', (e) => {
    held = [e.clientX, e.clientY]; pulled = false;
    if (!loaded) { loaded = true; underneath().catch(() => { loaded = false; }); }
    try { dot.setPointerCapture(e.pointerId); } catch { /* fine */ }
  });
  dot.addEventListener('pointermove', (e) => {
    if (!held) return;
    const dx = e.clientX - held[0], dy = e.clientY - held[1], d = Math.hypot(dx, dy);
    if (!pulled && d < 5) return;
    pulled = true; dot.classList.add('held'); dot.style.transform = `translate(${dx}px,${dy}px)`;
    const [x, y] = spot();
    lens.style.transition = 'none'; lens.style.clipPath = `circle(${Math.min(130, d * 0.9)}px at ${x}px ${y}px)`;
  });
  const drop = () => {
    if (!held) return;
    held = null;
    if (!pulled) return;
    const from = dot.style.transform, [x, y] = spot();
    dot.style.transform = ''; dot.classList.remove('held');
    const [hx, hy] = spot();
    if (!still.matches) { lens.style.transition = 'clip-path .3s ease-in'; dot.animate([{ transform: from }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.3,1.5,.5,1)' }); }
    lens.style.clipPath = `circle(0px at ${(x + hx) / 2}px ${(y + hy) / 2}px)`;
    setTimeout(() => { pulled = false; }, 0);
  };
  dot.addEventListener('pointerup', drop);
  dot.addEventListener('pointercancel', drop);

  return { dot, get held() { return !!held; } };
}
