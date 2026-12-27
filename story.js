// A write-up. The words are in projects/*.md; this only looks after the full
// stop, the line, and how long ago the code was touched.

import { ago } from './sentence.js';
import { fullStop } from './stop.js';

const $ = (id) => document.getElementById(id);
const page = $('page'), line = $('line'), title = document.querySelector('article h1');

const stop = fullStop({
  page, lens: $('lens'),
  underneath: async () => { $('source').textContent = await (await fetch(document.body.dataset.markdown)).text(); }
});
title.querySelector('.stop').replaceWith(stop.dot);

// On the front page the line says how much. Here it says how far.
const room = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
const follow = () => { line.value = Math.round(scrollY / room() * 1000); const read = `${Math.round(line.value / 10)}% read`; line.setAttribute('aria-valuetext', read); $('count').textContent = read; };
addEventListener('scroll', follow, { passive: true });
line.addEventListener('input', () => scrollTo(0, line.value / 1000 * room()));
follow();

addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.metaKey && !e.ctrlKey) location.href = document.querySelector('.who [aria-current]').href; });
document.addEventListener('visibilitychange', () => { document.title = document.hidden ? 'I make…' : document.body.dataset.title; });

// "Last touched 1 week ago", from GitHub. Left out if nobody answers.
const touched = $('touched');
if (touched) {
  const say = (iso) => { if (iso) { touched.textContent = `, last touched ${ago(iso)}`; } };
  say(touched.dataset.pushed);
  // With the server there's nothing more to ask. As plain files, ask GitHub directly.
  if (document.body.dataset.files) fetch(`https://api.github.com/repos/briannguyen03/${touched.dataset.repo}`).then((r) => (r.ok ? r.json() : {})).then((r) => say(r.pushed_at)).catch(() => {});
}
