// The whole site. This is the file to edit when you have something new to say.
//
// A sentence is a list. A string is words. An object is one of:
//   { id, say, more, find }  words with more of the sentence folded up behind them.
//                            `id` is also its address, and `find` is extra words
//                            it answers to when someone types.
//                            With `project: true` it's highlighted while open.
//   { say, page }            a link to a write-up, projects/<page>.md
//   { say, href }            a link to anywhere else
//   { glass: true }          the little 3D glasses
//   { face: true }           the liquid metal face
//   { model: 'cards' }       a small model: cards, wave, postings or note
//   { stop: true }           the full stop
//
// Both the browser and the server read this, so `curl` and the page always agree.

export const sentence = [
  { id: 'i', say: 'I', find: 'me about who brian', more: [',',
    { id: 'name', say: 'Brian Nguyen', more: [',',
      { id: 'student', say: 'a student', find: 'school education uvic degree', more: ['of software engineering at the University of Victoria, graduating in 2028, with 2 co-ops done'] }] }, ','] },
  { id: 'make', say: 'make', more: [', break, test and remake'] },
  { id: 'software', say: 'stuff', find: 'projects work portfolio', more: [':',
    { id: 'glass', project: true, say: 'a new life for Google Glass', find: 'java android python wearable hermes agent security', more: [{ glass: true }, '(ask it out loud and', { say: 'it answers', page: 'glass' }, ')'] }, ',',
    { id: 'face', project: true, say: 'a face for Bishop', find: 'javascript three.js threejs webgl shader glsl robot', more: [{ face: true }, '- My Hermes agent. (a fluid interface that', { say: 'listens and speaks', page: 'face' }, ')'] }, ',',
    { id: 'blackjack', project: true, say: 'a blackjack player', find: 'c q-learning machine learning reinforcement ml game', more: [{ model: 'cards' }, '(it', { say: 'taught itself', page: 'blackjack' }, 'in plain C)'] }, ',',
    { id: 'synth', project: true, say: 'a synth with no keys', find: 'javascript ml5 p5 tone.js music sound vision', more: [{ model: 'wave' }, '(it', { say: 'watches your hand', page: 'synth' }, ')'] }, ', and',
    { id: 'quiet', project: true, say: 'a few quieter things', find: 'python selenium typescript mcp mission control other scraper', more: ['(a', { model: 'postings' }, { say: 'co-op job scraper', page: 'scraper' }, ', and', { model: 'note' }, { say: 'shared notes', page: 'mission-control' }, 'for me and my AI agents)'] }] },
  { stop: true }
];

// Said only once everything is open.
export const last = ['You have been here for', { live: true }, 'seconds. The full stop comes loose, by the way.'];

// Said when someone asks for a page that isn't there.
export const lost = ['There is nothing at that address, though.'];

// The order the line at the bottom unfolds things: widest first.
export const order = ['software', 'i', 'glass', 'face', 'blackjack', 'synth', 'quiet', 'name', 'make', 'student'];

// The bottom bar. Your name starts the sentence over; these open it at a fold.
export const name = 'Brian Nguyen';
export const menu = { Work: 'software', About: 'student' };

export const links = { Email: 'mailto:nguyen.brian1403@gmail.com', 'Résumé': '/resume.pdf', GitHub: 'https://github.com/briannguyen03' };

// ---------------------------------------------------------------- folding

const parents = {}, nodes = {};
(function walk(list, up) {
  for (const n of list) if (n.more) { parents[n.id] = up; nodes[n.id] = n; walk(n.more, n.id); }
})(sentence, null);

export const node = (id) => nodes[id];

// The write-ups, in the order the sentence mentions them: [{ page, id }]
export const pages = order.flatMap((id) => nodes[id].more.filter((n) => n.page).map((n) => ({ page: n.page, id })));
export const above = (id) => (parents[id] ? [...above(parents[id]), parents[id]] : []);
export const below = (id) => order.filter((x) => above(x).includes(id));
export const unfold = (open, id) => order.filter((x) => x === id || open.includes(x) || above(id).includes(x));
export const fold = (open, id) => open.filter((x) => x !== id && !below(id).includes(x));

// One step more (1) or less (-1), keeping whatever else is open.
export function step(open, way) {
  const id = way > 0 ? order.find((x) => !open.includes(x)) : order.findLast((x) => open.includes(x));
  if (!id) return open;
  return way > 0 ? unfold(open, id) : fold(open, id);
}

// ---------------------------------------------------------------- addresses
// /blackjack+synth means "open at those two". What's above them is implied.

// Where the site lives: '' at the root of a domain, '/one-sentence' in a folder.
// This file is always at the top, so its own address says.
export const base = import.meta.url.startsWith('http') ? new URL('.', import.meta.url).pathname.slice(0, -1) : '';

export function toPath(open) {
  if (!open.length) return base + '/';
  if (open.length === order.length) return base + '/everything';
  return base + '/' + open.filter((id) => !below(id).some((x) => open.includes(x))).join('+');
}

// Returns the open list, or null when the address means nothing.
export function fromPath(path) {
  if (base && path.startsWith(base)) path = path.slice(base.length);
  let clean;
  try { clean = decodeURIComponent(path).replace(/^\/+|\/+$/g, '').toLowerCase(); } catch { return null; }
  if (!clean) return [];
  if (clean === 'everything') return [...order];
  const ids = clean.split(/[+, ]+/).filter(Boolean);
  if (!ids.length || !ids.every((id) => Object.hasOwn(nodes, id))) return null;
  return ids.reduce(unfold, []);
}

// ---------------------------------------------------------------- words

export function ago(iso, now = Date.now()) {
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  for (const [unit, size] of [['year', 31557600], ['month', 2629800], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]) {
    const n = Math.floor(s / size);
    if (n >= 1) return `${n} ${unit}${n > 1 ? 's' : ''} ago`;
  }
  return 'just now';
}

// Flattens the sentence into words. Each knows the open project it belongs to
// (`group`), and punctuation that follows a project stays outside it (`tail`).
export function words(open, { seconds = null, missing = false } = {}) {
  const out = [];
  const add = (list, at, group) => list.forEach((n, i) => {
    const id = n.id || at + i, put = (w) => out.push({ after: '', tail: '', group, ...w });
    const mark = (t) => { const w = out.at(-1); w[w.group === group ? 'after' : 'tail'] += t; };
    if (typeof n === 'string') n.split(/\s+/).filter(Boolean).forEach((t, k) => {
      if (/^[,.:;)]+$/.test(t) && out.length) mark(t); else put({ id: `${id}-${k}`, text: t });
    });
    else if (n.stop) out.at(-1).stop = true;
    else if (n.live) put({ id: 'live', text: String(seconds ?? 0) });
    else if (n.glass) put({ id: 'glasses', text: '', glass: true });
    else if (n.face) put({ id: 'metal', text: '', face: true });
    else if (n.model) put({ id: 'model-' + n.model, text: '', model: n.model });
    else if (n.page) put({ id, text: n.say, href: '/projects/' + n.page });
    else if (n.href) put({ id, text: n.say, href: n.href });
    else {
      const on = open.includes(n.id), inside = on && n.project ? n.id : group;
      put({ id, text: n.say, fold: n.id, open: on, group: inside });
      if (on) add(n.more, id + '.', inside);
    }
  });
  add(sentence, 's', null);
  if (missing) add(lost, 'm', null);
  if (seconds !== null && open.length === order.length) add(last, 'z', null);
  return out;
}

export const count = (list) => list.reduce((n, w) => n + (w.text ? w.text.split(' ').length : 0), 0);

// ---------------------------------------------------------------- plain text

export function plain(open, facts = {}, { notes = false } = {}) {
  const urls = [];
  const text = words(open, facts).filter((w) => w.text).map((w) => {
    const mark = notes && w.href ? ` [${urls.push(w.href)}]` : '';
    return w.text + mark + w.after + w.tail + (w.stop ? '.' : '');
  }).join(' ');
  return notes ? { text, urls } : text;
}

export function wrap(text, width = 72) {
  const lines = [''];
  for (const w of text.split(' ')) {
    if (lines.at(-1) && lines.at(-1).length + w.length + 1 > width) lines.push('');
    lines[lines.length - 1] += (lines.at(-1) ? ' ' : '') + w;
  }
  return lines.join('\n');
}

// ---------------------------------------------------------------- finding

const flatText = (list) => list.map((n) => (typeof n === 'string' ? n : n.say || '')).join(' ');

// The best fold for what someone typed: its name first, then what it answers
// to, then the words hidden just behind it.
export function find(query) {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const starts = (text) => (' ' + text.toLowerCase().replace(/[^\w.#+-]+/g, ' ')).includes(' ' + q);
  const tests = [(n) => n.id.startsWith(q), (n) => starts(n.say), (n) => starts(n.find || ''), (n) => starts(flatText(n.more))];
  for (const test of tests) { const id = order.find((x) => test(nodes[x])); if (id) return id; }
  return null;
}
