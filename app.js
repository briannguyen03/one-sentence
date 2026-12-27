// You pulled the full stop out, so here is what was holding the page up.

import { base, order, name, plain, node, unfold, fold, step, above, toPath, fromPath, words, count, find } from './sentence.js';
import { memory } from './memory.js';
import { fullStop, still } from './stop.js';

const $ = (id) => document.getElementById(id);
$('count').setAttribute('role', 'status');
const page = $('page'), stage = $('stage'), text = $('text'), line = $('line'), counter = $('count');
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const began = Date.now();

const before = memory.read();

// ---------------------------------------------------------------- state

const asked = fromPath(location.pathname);
const missing = asked === null;
// An address always wins. Coming back to the front page picks up where you left off.
const returning = location.pathname === base + '/' && Array.isArray(before.open) && before.open.length > 0;
let open = returning ? order.filter((id) => before.open.includes(id) && above(id).every((x) => before.open.includes(x))) : asked || [];
let pointer = null, view = null, query = '', kept = null, note = returning ? 'Welcome back' : '';

const seconds = () => Math.round((Date.now() - began) / 1000);
const now = () => words(open, { seconds: seconds(), missing });

// ---------------------------------------------------------------- the sentence

const made = new Map();
const pictures = { cards: 'A hand of playing cards', wave: 'A sound wave that follows your pointer', postings: 'A row of job postings, one pulled out', note: 'A note and a pencil' };
const stop = fullStop({
  page, lens: $('lens'),
  underneath: async () => { $('source').textContent = (await Promise.all(['/app.js', '/sentence.js'].map((u) => fetch(base + u).then((r) => r.text())))).join('\n'); }
});
const dot = stop.dot;

function build(w) {
  const el = document.createElement('span');
  el.className = 'w'; el.dataset.id = w.id;
  let inner;
  if (w.fold) {
    inner = document.createElement('button'); inner.type = 'button'; inner.className = 'fold';
    inner.addEventListener('click', () => { settleQuery(); go(open.includes(w.fold) ? fold(open, w.fold) : unfold(open, w.fold)); });
  } else if (w.href) {
    inner = document.createElement('a'); inner.className = 'go'; inner.href = w.href.startsWith('/') ? base + w.href : w.href;
    // The project's name becomes the title of its page.
    if (w.group) inner.addEventListener('click', () => { made.get(w.group).inner.style.viewTransitionName = 'title'; });
  } else if (w.glass) {
    inner = document.createElement('canvas'); inner.className = 'glasses';
    inner.setAttribute('role', 'img'); inner.setAttribute('aria-label', 'Smart glasses, looking at your pointer');
  } else if (w.face) {
    inner = document.createElement('span'); inner.className = 'metal';
    inner.setAttribute('role', 'img'); inner.setAttribute('aria-label', 'A liquid metal face');
    inner.append(document.createElement('canvas'));
    inner.addEventListener('click', (e) => { e.stopPropagation(); act([['speaking', 2600]]); });
  } else if (w.model) {
    inner = document.createElement('span'); inner.className = 'model'; inner.dataset.model = w.model;
    inner.setAttribute('role', 'img'); inner.setAttribute('aria-label', pictures[w.model]);
    inner.append(document.createElement('canvas'));
    inner.addEventListener('click', (e) => { e.stopPropagation(); models.get(w.model)?.act(); });
    inner.addEventListener('pointerdown', (e) => { if (!e.button) { holding = models.get(w.model); holding?.hold(...share(e)); } });
  } else inner = document.createElement('span');
  el.append(inner, document.createTextNode(''));
  return { el, inner, after: el.lastChild };
}

// An open project is one highlighted run of words. Click anywhere on it, or
// its cross, to fold it away again.
const groups = new Map();
const gap = () => { const s = document.createElement('span'); s.className = 'gap'; s.textContent = ' '; return s; };
function group(id) {
  let g = groups.get(id);
  if (g) return g;
  const el = document.createElement('span'), shut = document.createElement('button');
  const close = () => { settleQuery(); go(fold(open, id)); };
  el.className = 'project'; el.dataset.project = id;
  el.addEventListener('click', (e) => { if (!e.target.closest('a, button') && !String(getSelection())) close(); });
  shut.type = 'button'; shut.className = 'shut'; shut.setAttribute('aria-label', `Close ${node(id).say}`);
  shut.addEventListener('click', close);
  // The comma after a project belongs to the sentence, not the highlight.
  const tail = document.createElement('span'); tail.className = 'tail'; tail.append('');
  groups.set(id, g = { el, shut, tail });
  return g;
}

// Only touch what moved, so the glasses keep looking and focus stays put.
function place(parent, want) {
  let at = parent.firstChild;
  for (const n of want) { if (n === at) at = at.nextSibling; else parent.insertBefore(n, at); }
  while (at) { const next = at.nextSibling; at.remove(); at = next; }
}

function draw() {
  const list = now(), had = document.activeElement, top = [], inside = new Map(), alive = new Set();
  list.forEach((w, i) => {
    let m = made.get(w.id);
    if (!m) { m = build(w); made.set(w.id, m); }
    alive.add(w.id);
    if (!w.glass && !w.face && !w.model && m.inner.textContent !== w.text) m.inner.textContent = w.text;
    if (w.fold) m.inner.setAttribute('aria-expanded', w.open);
    if (m.after.data !== w.after) m.after.data = w.after;
    const space = m.space ||= gap(), ends = w.group !== list[i + 1]?.group;
    space.className = w.model && list[i + 1]?.href ? '' : 'gap';   // a picture stays with its link
    if (w.group) {
      const g = group(w.group);
      if (!inside.has(w.group)) { inside.set(w.group, []); top.push(g.el); }
      inside.get(w.group).push(m.el);
      if (!ends) inside.get(w.group).push(space);
      else {
        if (g.shut.parentNode !== m.el) m.el.append(g.shut);
        g.tail.firstChild.data = '\u2060' + w.tail;
        top.push(g.tail);
      }
    } else top.push(m.el);
    if (w.stop) { const home = w.group ? group(w.group).tail : m.el; if (dot.parentNode !== home) home.append(dot); }
    if ((!w.group || ends) && i < list.length - 1) top.push(space);
  });
  for (const id of [...made.keys()]) if (!alive.has(id)) made.delete(id);
  for (const id of [...groups.keys()]) if (!inside.has(id)) { groups.get(id).shut.remove(); groups.delete(id); }
  for (const [id, kids] of inside) place(group(id).el, kids);
  place(text, top);
  if (had && had !== document.activeElement && text.contains(had)) had.focus({ preventScroll: true });

  line.max = order.length; line.value = open.length;
  tally(list);
  for (const a of menu) { if (open.includes(a.dataset.fold)) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
  wear(); wake(); stand();
}

function tally(list = now()) {
  mood();
  const all = count(words(order, { seconds: 0, missing })), said = `${count(list)} of ${all} words`;
  line.setAttribute('aria-valuetext', said);
  counter.textContent = aside && !query ? aside : query ? (find(query) ? `${query}: ${node(find(query)).say}` : `${query}: nothing by that name`) : note ? `${note}. ${said}` : said;
}

function go(next, { remember = true, playing = false } = {}) {
  if (!playing) pause();
  const from = new Map([...text.querySelectorAll('.w')].map((n) => [n.dataset.id, n.getBoundingClientRect()]));
  open = next; note = '';
  draw(); fit(); ink(); settle(from);
  if (remember) {
    try { history.replaceState(null, '', toPath(open)); } catch { /* Safari limits how often */ }
    memory.write({ open });
  }
}

// The type is as large as the words allow.
function fit() {
  const h = Math.max(300, stage.clientHeight) - 24, w = stage.clientWidth;
  const set = (s) => {
    const t = clamp((90 - s) / 62, 0, 1);
    Object.assign(text.style, { fontSize: s + 'px', lineHeight: 1.1 + 0.34 * t, maxWidth: 23 + 13 * t + 'em', letterSpacing: -0.03 * Math.min(1, s / 90) + 'em' });
  };
  text.classList.add('fitting');
  let lo = 19, hi = Math.max(19, Math.min(132, w / 5.2));
  for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; set(m); if (text.scrollHeight <= h && text.scrollWidth <= w + 1) lo = m; else hi = m; }
  set(lo); text.classList.remove('fitting');
}

// Every word walks from where it was to where it belongs. New ones ink in.
function settle(from) {
  if (still.matches) return;
  const easing = 'cubic-bezier(.3,0,.1,1)';
  let fresh = 0;
  for (const n of text.querySelectorAll('.w')) {
    const was = from.get(n.dataset.id), is = n.getBoundingClientRect();
    if (was) n.animate([{ transformOrigin: '0 0', transform: `translate(${was.left - is.left}px,${was.top - is.top}px) scale(${was.height / is.height})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 520, easing });
    else n.animate([{ opacity: 0, transform: 'translateY(.14em)' }, { transform: 'none' }], { duration: 380, delay: 160 + Math.min(420, fresh++ * 26), easing, fill: 'backwards' });
  }
}

// Words near the pointer gain ink but never width, so nothing shifts.
function ink() {
  for (const n of text.querySelectorAll('.w')) {
    let g = 0;
    if (pointer) {
      const r = n.getBoundingClientRect(), [x, y] = pointer;
      g = Math.round(80 * Math.max(0, 1 - Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)) / 260) ** 2);
    }
    n.style.fontVariationSettings = `"GRAD" ${g}`;
  }
}

// ---------------------------------------------------------------- the glasses

async function wear() {
  const canvas = made.get('glasses')?.inner;
  if (view && view.c !== canvas) { view.destroy(); view = null; }
  if (!canvas || view) return;
  if (!window.SplatView) await import('./splat.js');
  if (view || made.get('glasses')?.inner !== canvas) return;
  view = new window.SplatView(canvas, { url: base + '/glass.json', groups: [1], yaw: -0.3, pitch: 0.06, target: [0, 7.34, 0.95], dist: 5.6, fov: 0.137, sway: 0 });
}

// ---------------------------------------------------------------- the face
// It listens while you're on its words, thinks while you type, and speaks when
// you reach "listens and speaks" or press it. On arrival it does all three.

let face = null, waking = null, acting = 0, scene = null;

async function wake() {
  const canvas = made.get('metal')?.inner.firstChild;
  if (face && face.canvas !== canvas) { face.destroy(); face = null; act([]); }
  if (!canvas || waking === canvas) return;
  waking = canvas;
  const { makeFace } = await import('./face.js');
  if (made.get('metal')?.inner.firstChild !== canvas) return;
  face = makeFace(canvas, { still: still.matches });
  if (!face) { canvas.parentNode.hidden = true; return; }
  if (!still.matches) act([['idle', 700], ['listening', 1300], ['thinking', 1300], ['speaking', 2000]]);
  mood();
}

// Plays a few states in a row, then goes back to reacting.
function act(list) {
  clearTimeout(acting);
  scene = list[0]?.[0] || null;
  if (scene) acting = setTimeout(act, list[0][1], list.slice(1));
  mood();
}

function mood() {
  if (!face) return;
  const on = face.canvas.closest('.project'), link = on?.querySelector('.go');
  face.state = link?.matches(':hover, :focus-visible') ? 'speaking'
    : query ? 'thinking' : scene || (on?.matches(':hover') ? 'listening' : 'idle');
}
for (const type of ['pointerover', 'pointerout', 'focusin', 'focusout']) text.addEventListener(type, () => requestAnimationFrame(mood));

function glance() {
  if (!face) return;
  if (!pointer) return face.look(0, 0, 0);
  const r = face.canvas.getBoundingClientRect(), x = pointer[0] - r.left - r.width / 2, y = r.top + r.height / 2 - pointer[1];
  const far = Math.hypot(x, y) || 1, reach = Math.min(1, far / (r.width / 2));
  face.look(x / far * reach, y / far * reach, clamp(1.25 - far / 420, 0, 1));
}

// ---------------------------------------------------------------- the models
// Press one and it does its thing. Reaching the link after it does the same.
// Hold the wave down to hear the synth: across is pitch, up is volume.

const models = new Map();
let holding = null, aside = '', hushed = 0;
const share = (e) => [clamp(e.clientX / innerWidth, 0, 1), clamp(e.clientY / innerHeight, 0, 1)];

// A model can say something in the corner for a few seconds.
function say(words) {
  aside = words; tally(); clearTimeout(hushed);
  hushed = setTimeout(() => { aside = ''; tally(); }, 3200);
}

let arriving = null;
async function stand() {
  const wanted = [...made.values()].map((m) => m.inner).filter((n) => n.dataset?.model);
  for (const [kind, m] of models) if (!wanted.some((n) => n.firstChild === m.canvas)) { m.destroy(); models.delete(kind); if (holding === m) holding = null; }
  if (wanted.every((n) => models.has(n.dataset.model))) return;
  const { makeModel } = await (arriving ||= Promise.all([import('./models.js'), document.fonts?.load('640 66px "Roboto Flex"')]).then(([x]) => x));
  let turn = 0;
  for (const n of wanted) {
    const kind = n.dataset.model, own = n.closest('.project');
    if (models.has(kind) || made.get('model-' + kind)?.inner !== n || n.hidden) continue;
    // The cards talk only while you're with them.
    const m = makeModel(kind, n.firstChild, { still: still.matches, say: (words) => { if (own?.matches(':hover') || holding) say(words); } });
    if (!m) { n.hidden = true; continue; }
    models.set(kind, m);
    setTimeout(() => { if (models.get(kind) === m) m.arrive(); }, 350 + 300 * turn++);
  }
}

text.addEventListener('pointerover', (e) => {
  const on = e.target.closest('.project'), was = e.relatedTarget?.closest?.('.project');
  for (const m of models.values()) { const own = m.canvas.closest('.project'); if (own === on && own !== was) m.over(true); }
  if (e.target.matches('.go')) beside(e.target)?.link();
});
text.addEventListener('pointerout', (e) => {
  const to = e.relatedTarget?.closest?.('.project');
  for (const m of models.values()) { const own = m.canvas.closest('.project'); if (own !== to) m.over(false); }
});
// The model that belongs to a link is the nearest one before it.
function beside(link) {
  let found = null;
  for (const n of link.closest('.project')?.querySelectorAll('.model, .go') || []) { if (n === link) return found; if (n.dataset.model) found = models.get(n.dataset.model); }
}
addEventListener('pointermove', (e) => { if (holding || e.pointerType !== 'touch') for (const m of models.values()) m.move(...share(e)); });
for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, () => { holding?.release(); holding = null; });

function regard() {
  for (const m of models.values()) {
    if (!pointer) { m.look(0, 0); m.away(); continue; }
    const r = m.canvas.getBoundingClientRect();
    m.look(clamp((pointer[0] - r.left - r.width / 2) / 380, -1, 1), clamp((r.top + r.height / 2 - pointer[1]) / 300, -1, 1));
  }
}

let frame = 0;
page.addEventListener('pointermove', (e) => {
  if (frame || stop.held || e.pointerType === 'touch') return;
  frame = requestAnimationFrame(() => {
    frame = 0; pointer = [e.clientX, e.clientY]; ink(); glance(); regard();
    if (!view?.p) return;
    const r = view.c.getBoundingClientRect();
    view.ty = clamp((e.clientX - r.left - r.width / 2) / 420, -0.9, 0.9);
    view.tp = clamp((e.clientY - r.top - r.height / 2) / 700, -0.3, 0.4);
    view.kick();
  });
});
document.documentElement.addEventListener('pointerleave', () => { pointer = null; ink(); glance(); regard(); });

// ---------------------------------------------------------------- playing
// The dot glides along the line and the sentence opens as it passes. Doing
// anything else to the sentence stops it.

const BEAT = 1100;   // ms for each fold
const play = $('play');
let beat = 0, head = 0, last = 0;

function pause() {
  if (!beat) return;
  cancelAnimationFrame(beat); beat = 0;
  play.classList.remove('playing'); play.setAttribute('aria-label', 'Play');
  line.step = 1; line.value = open.length;
}
function tick(t) {
  head += Math.min(100, t - last) / BEAT; last = t;
  if (head >= open.length + 1) go(step(open, 1), { playing: true });
  if (open.length === order.length) return pause();
  if (!still.matches) line.value = head;
  beat = requestAnimationFrame(tick);
}
play.addEventListener('click', () => {
  if (beat) return pause();
  settleQuery();
  if (open.length === order.length) go([]);
  head = open.length; last = performance.now(); line.step = 'any';
  play.classList.add('playing'); play.setAttribute('aria-label', 'Pause');
  beat = requestAnimationFrame(tick);
});
for (const type of ['pointerdown', 'keydown']) line.addEventListener(type, pause);
addEventListener('pagehide', pause);

// ---------------------------------------------------------------- typing
// Type anywhere and the sentence opens to it. Escape puts it back.

let quiet = 0;
function settleQuery() {
  clearTimeout(quiet);
  if (!query) return;
  query = ''; kept = null;
  text.classList.remove('finding');
  tally();
}
function look() {
  const id = find(query);
  const next = id ? unfold(kept, id) : kept;
  if (next.join() !== open.join()) go(next); else tally();
  text.classList.toggle('finding', !!id);
  for (const n of text.querySelectorAll('.w')) {
    const first = n.dataset.id.split('.')[0], owner = node(first) ? first : n.closest('.project')?.dataset.project || first;
    n.classList.toggle('found', !!id && (owner === id || above(owner).includes(id)));
  }
  clearTimeout(quiet);
  quiet = setTimeout(settleQuery, 3500);
}
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.defaultPrevented) return;
  if (e.key === 'Escape') {
    if (query) { const back = kept; settleQuery(); go(back); } else if (open.length) go([]);
  } else if (e.key === 'Enter' && query) { e.preventDefault(); settleQuery(); }
  else if (e.key === 'Backspace' && query) { e.preventDefault(); query = query.slice(0, -1); if (query) look(); else { const back = kept; query = ' '; settleQuery(); go(back); } }
  else if (e.key.length === 1 && (query ? true : /[\p{L}\p{N}]/u.test(e.key)) && query.length < 24) {
    e.preventDefault();
    pause();
    if (!query) kept = open;
    query += e.key; look();
  }
});

// ---------------------------------------------------------------- scrolling
// Down says more, up says less. If the words are taller than the window, the
// page scrolls as usual, and folding carries on from its top and bottom edges.

const PULL = 50, SWIPE = 56, REST = 300;   // pixels a step takes, and ms between steps
let pull = 0, stepped = 0, scrolled = 0;

// Returns true if this movement was for the sentence and not the page.
function scrollFold(dy, need) {
  const root = document.scrollingElement, way = Math.sign(dy), t = performance.now();
  if (!way || stop.held) return false;
  if (way > 0 ? scrollY + innerHeight < root.scrollHeight - 1 : scrollY > 0) { pull = 0; return false; }
  const next = step(open, way);
  if (next === open) { pull = 0; return false; }
  if (t - scrolled > 200 || Math.sign(pull) === -way) pull = 0;
  scrolled = t;
  // Trackpads coast after you let go. What arrives while resting is dropped.
  if (t - stepped < REST) { pull = 0; return true; }
  pull += dy;
  if (Math.abs(pull) >= need) { pull = 0; stepped = t; settleQuery(); go(next); }
  return true;
}
page.addEventListener('wheel', (e) => {
  if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1);
  if (scrollFold(dy, PULL)) e.preventDefault();
}, { passive: false });

let finger = null;
page.addEventListener('touchstart', (e) => { finger = e.touches.length === 1 && !e.target.closest('#line, .dot, .model') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
page.addEventListener('touchmove', (e) => {
  if (!finger || e.touches.length !== 1) return;
  const { clientX: x, clientY: y } = e.touches[0], dx = finger[0] - x, dy = finger[1] - y;
  if (Math.abs(dy) < 4 || Math.abs(dx) > Math.abs(dy)) return;
  finger = [x, y];
  if (scrollFold(dy, SWIPE) && e.cancelable) e.preventDefault();
}, { passive: false });

// ---------------------------------------------------------------- the rest

line.addEventListener('input', () => { settleQuery(); const n = Number(line.value); if (n !== open.length) go(order.slice(0, n)); });
addEventListener('popstate', () => go(fromPath(location.pathname) || [], { remember: false }));

// Your name and the menu move the sentence instead of loading a page. A link that's already
// where it leads folds everything away again, and so does the name.
const menu = [...document.querySelectorAll('.who [data-fold]')];
document.querySelector('.who').addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  e.preventDefault(); settleQuery();
  const next = a.dataset.fold ? unfold([], a.dataset.fold) : [];
  go(next.join() === open.join() ? [] : next);
});

setInterval(() => { const m = made.get('live'); if (m) m.inner.textContent = seconds(); }, 1000);
// Leave mid-sentence and the tab says so.
document.addEventListener('visibilitychange', () => { document.title = document.hidden ? 'I make…' : name; });

console.log('%c' + plain([]) + '%c\n\nYou look underneath things too. So:\n\n  unfold(\'blackjack\')   opens the sentence there\n  unfold()              opens all of it\n  curl ' + location.host + base + (document.body.dataset.files ? '/sentence.txt' : '') + '   says it in your terminal\n', 'font: 28px sans-serif', '');
window.unfold = (id) => {
  if (id !== undefined && !node(id)) return 'Try one of: ' + order.join(', ');
  go(id === undefined ? [...order] : unfold(open, id));
  return location.href;
};

draw();
new ResizeObserver(() => { fit(); }).observe(stage);
document.fonts?.ready.then(fit);
if (returning) setTimeout(() => { note = ''; tally(); }, 5000);

// Coming back through the browser's history restores the page as it was left.
addEventListener('pageshow', () => { for (const m of made.values()) m.inner.style.viewTransitionName = ''; });
