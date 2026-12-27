// The small solid models: a hand of cards, a pile of job postings and a note,
// and one line: a sound wave. The solid ones share a WebGL canvas and copy their picture out of it, and
// nothing is drawn while nothing moves.
//
// One unit is half an em. x is right, y is up, z is toward you.

import { makeAgent, rank, suit, total, HANDS } from './blackjack.js';

const ORANGE = [1, 0.353, 0.122], WHITE = [1, 1, 1], INK = [0.086, 0.086, 0.086];
const FAR = 9;   // how far away the eye is

// ---------------------------------------------------------------- shapes
// Every corner is 11 numbers: position, normal, place in the picture, colour.

// A rounded slab lying in the page. Its front shows a picture.
function slab(w, h, r, thick, sides = 5) {
  const rim = [], out = [];
  for (let q = 0; q < 4; q++) for (let i = 0; i <= sides; i++) {
    const a = (q + i / sides) * Math.PI / 2, sx = q === 0 || q === 3 ? 1 : -1, sy = q < 2 ? 1 : -1;
    rim.push([sx * (w / 2 - r) + r * Math.cos(a), sy * (h / 2 - r) + r * Math.sin(a), Math.cos(a), Math.sin(a)]);
  }
  const z = thick / 2;
  const put = (x, y, zz, n, shade = 1) => out.push(x, y, zz, ...n, x / w + 0.5, 0.5 - y / h, shade, shade, shade);
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % rim.length];
    for (const s of [1, -1]) { put(0, 0, s * z, [0, 0, s]); put(a[0], a[1], s * z, [0, 0, s]); put(b[0], b[1], s * z, [0, 0, s]); }
    for (const [p, zz] of [[a, z], [a, -z], [b, z], [b, z], [a, -z], [b, -z]]) put(p[0], p[1], zz, [p[2], p[3], 0], 0.72);
  });
  return out;
}

// A six-sided pencil standing on its point
function pencil() {
  const out = [], wood = [0.96, 0.8, 0.62], profile = [[0, 0, INK], [0.045, 0.14, INK], [0.045, 0.14, wood], [0.13, 0.42, wood], [0.13, 0.42, ORANGE], [0.13, 1.95, ORANGE], [0.13, 1.95, INK], [0.13, 2.1, INK], [0, 2.1, INK]];
  for (let k = 0; k < profile.length - 1; k++) {
    const [r0, y0, c] = profile[k], [r1, y1] = profile[k + 1];
    if (profile[k + 1][2] !== c) continue;
    const len = Math.hypot(r1 - r0, y1 - y0) || 1;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, b = a + Math.PI / 3, m = a + Math.PI / 6, n = [Math.cos(m) * (y1 - y0) / len, (r0 - r1) / len, Math.sin(m) * (y1 - y0) / len];
      for (const [r, y, t] of [[r0, y0, a], [r1, y1, a], [r1, y1, b], [r0, y0, a], [r1, y1, b], [r0, y0, b]]) out.push(r * Math.cos(t), y, r * Math.sin(t), ...n, 0, 0, ...c);
    }
  }
  return out;
}

const CARD = [1.24, 1.74], SHEET = [1.2, 1.56], NOTE = [1.6, 1.72];
const shapes = { card: slab(...CARD, 0.14, 0.05), sheet: slab(...SHEET, 0.06, 0.05), note: slab(...NOTE, 0.08, 0.09), line: slab(1, 0.09, 0.04, 0.02), pencil: pencil() };

// ---------------------------------------------------------------- pictures
// All 52 faces, a card back and a job posting, on one sheet

const CELL = [128, 180], SHEETS = [2048, 1024];
const cell = (col, row) => [(col * CELL[0]) / SHEETS[0], (row * CELL[1]) / SHEETS[1], CELL[0] / SHEETS[0], CELL[1] / SHEETS[1]];
const face = (card) => cell(card % 13, suit(card));
const BACK = cell(13, 0), POSTING = cell(13, 1), CHOSEN = cell(13, 2), BLANK = cell(13, 3), LEAF = cell(13, 4);

function pip(g, which, x, y, s) {   // centred, s tall
  g.save(); g.translate(x, y); g.scale(s / 2, s / 2); g.beginPath();
  if (which === 0 || which === 3) {   // a spade is a heart upside down, on a stem
    if (which === 3) g.scale(1, -1);
    const up = which === 3 ? -0.18 : 0;
    g.moveTo(0, 1 + up); g.bezierCurveTo(-0.5, 0.45 + up, -1, 0.1 + up, -1, -0.38 + up);
    g.bezierCurveTo(-1, -1.02 + up, -0.2, -1.05 + up, 0, -0.45 + up); g.bezierCurveTo(0.2, -1.05 + up, 1, -1.02 + up, 1, -0.38 + up);
    g.bezierCurveTo(1, 0.1 + up, 0.5, 0.45 + up, 0, 1 + up);
    if (which === 3) { g.moveTo(-0.32, -1); g.lineTo(0.32, -1); g.lineTo(0, -0.2); }
  } else if (which === 1) { g.moveTo(0, -1); g.lineTo(0.76, 0); g.lineTo(0, 1); g.lineTo(-0.76, 0); }
  else {
    for (const [cx, cy] of [[0, -0.5], [-0.48, 0.2], [0.48, 0.2]]) { g.moveTo(cx + 0.46, cy); g.arc(cx, cy, 0.46, 0, 7); }
    g.moveTo(-0.32, 1); g.lineTo(0, -0.1); g.lineTo(0.32, 1);
  }
  g.fill(); g.restore();
}

function pictures() {
  const c = document.createElement('canvas'); [c.width, c.height] = SHEETS;
  const g = c.getContext('2d'), [w, h] = CELL;
  const paper = (col, row, fill = '#fff', edge = '#9a9ea2') => {
    g.setTransform(1, 0, 0, 1, col * w, row * h);
    g.fillStyle = fill; g.fillRect(0, 0, w, h);
    g.strokeStyle = edge; g.lineWidth = 5; g.beginPath(); g.roundRect(0, 0, w, h, 14); g.stroke();
  };
  for (let card = 0; card < 52; card++) {
    paper(card % 13, suit(card));
    g.fillStyle = suit(card) < 2 ? '#e0301e' : '#161616';
    g.font = '640 66px "Roboto Flex", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillText(rank(card) === 'T' ? '10' : rank(card), 37, 63, 54);
    pip(g, suit(card), 36, 94, 38);
    pip(g, suit(card), 86, 134, 62);
  }
  paper(13, 0, '#ff5a1f', '#ff5a1f'); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(14, 14, w - 28, h - 28);
  const lines = (dark, pale) => { g.fillStyle = dark; g.fillRect(18, 24, 66, 13); g.fillStyle = pale; for (const [y, len] of [[56, 92], [76, 92], [96, 70], [126, 92], [146, 48]]) g.fillRect(18, y, len, 7); };
  paper(13, 1); lines('#161616', '#a9adb0');
  paper(13, 2, '#ff5a1f', '#ff5a1f'); lines('#fff', '#ffd9c9');
  paper(13, 3, '#fff', '#fff'); paper(13, 4);
  return c;
}

// ---------------------------------------------------------------- the shared canvas

const VERTEX = `
attribute vec3 pos, normal, tint; attribute vec2 uv;
uniform mat3 turn, spin; uniform vec3 at, size; uniform vec2 view; uniform vec4 cell;
varying vec3 n, c; varying vec2 t;
void main() {
  vec3 p = turn*(spin*(pos*size) + at);
  n = turn*spin*normal; c = tint; t = cell.xy + uv*cell.zw;
  gl_Position = vec4(p.xy*${FAR}./view, -p.z*.1*(${FAR}. - p.z), ${FAR}. - p.z);
}`;
const FRAGMENT = `
precision mediump float;
uniform sampler2D sheet; uniform vec3 colour; varying vec3 n, c; varying vec2 t;
void main() {
  float light = .8 + .23*max(dot(normalize(n), vec3(-.36, .52, .775)), 0.);
  gl_FragColor = vec4(min(texture2D(sheet, t).rgb*c*colour*light, 1.), 1.);
}`;

let shared;
function studio() {
  if (shared !== undefined) return shared;
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { alpha: true, antialias: true });
  if (!gl) return (shared = null);
  const make = (vs, fs) => {
    const p = gl.createProgram(), u = {};
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    ['pos', 'normal', 'uv', 'tint'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const { name } = gl.getActiveUniform(p, i); u[name.replace('[0]', '')] = gl.getUniformLocation(p, name); }
    return { p, u };
  };
  const solid = make(VERTEX, FRAGMENT), all = [], where = {};
  for (const [k, v] of Object.entries(shapes)) { where[k] = [all.length / 11, v.length / 11]; for (const n of v) all.push(n); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(all), gl.STATIC_DRAW);
  [[3, 0], [3, 3], [2, 6], [3, 8]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, o * 4); });
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pictures());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  return (shared = {
    // Draws one model, then copies it to the canvas in the sentence.
    picture(target, view, paint) {
      const { width: w, height: h } = target;
      if (canvas.width < w || canvas.height < h) { canvas.width = Math.max(canvas.width, w); canvas.height = Math.max(canvas.height, h); }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      paint({
        parts(list, turn) {
          gl.useProgram(solid.p); gl.enable(gl.DEPTH_TEST);
          gl.uniform2fv(solid.u.view, view); gl.uniformMatrix3fv(solid.u.turn, false, turn);
          for (const o of list) {
            if (o.now[6] < 0.02 || o.wide < 0.02) continue;
            const [x, y, z, a, b, c, s] = o.now;
            gl.uniformMatrix3fv(solid.u.spin, false, rotate(a, b, c));
            gl.uniform3f(solid.u.at, x, y, z);
            gl.uniform3f(solid.u.size, s * (o.wide ?? 1), s, s);
            gl.uniform3fv(solid.u.colour, o.colour || WHITE);
            const shape = where[o.shape];
            // The back of a card is its own picture, so draw the side that faces us.
            gl.uniform4fv(solid.u.cell, o.back && facing(turn, a, b, c) < 0 ? o.back : o.cell || BLANK);
            gl.drawArrays(gl.TRIANGLES, ...shape);
          }
        }
      });
      const g = target.getContext('2d');
      g.clearRect(0, 0, w, h); g.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
    }
  });
}

// Turns about x, then y, then z, as WebGL wants it: column by column
function rotate(x, y, z) {
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  return [c * e, c * f, -d, b * d * e - a * f, b * d * f + a * e, b * c, a * d * e + b * f, a * d * f - b * e, a * c];
}
const apply = (m, [x, y, z]) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];
const facing = (turn, a, b, c) => apply(turn, apply(rotate(a, b, c), [0, 0, 1]))[2];

// ---------------------------------------------------------------- movement
// A part is where it is (`now`) on its way to where it's going (`to`):
// [x, y, z, turn x, turn y, turn z, scale]

const part = (shape, now, more = {}) => ({ shape, now: [...now], to: [...now], ...more });
function glide(from, to, k) {
  let left = 0;
  for (let i = 0; i < to.length; i++) { from[i] += (to[i] - from[i]) * k; left = Math.max(left, Math.abs(to[i] - from[i])); }
  if (left < 0.002) for (let i = 0; i < to.length; i++) from[i] = to[i];
  return left >= 0.002;
}

// ---------------------------------------------------------------- the models
// Each has a size in em (the same as in style.css), `parts` or its own `draw`, and what it does:
//   arrive()       once, when it opens
//   act()          when you press it, or reach its link
//   over(on)       when you're on its project
//   step(dt)       every frame. Return true to be drawn again.

const kinds = {
  // A hand of blackjack, played by the agent. It starts out knowing nothing.
  cards({ later, say }) {
    const agent = makeAgent(), parts = [];
    let gone = [], round = 0;
    const lay = () => {
      const n = parts.length - gone.length, live = parts.filter((p) => !gone.includes(p)), gapX = Math.min(0.62, 1.3 / Math.max(1, n - 1));
      live.forEach((p, i) => { const k = i - (n - 1) / 2; p.to = [k * gapX, -0.03 * k * k, i * 0.12, 0, 0, -0.11 * k, 1]; });
    };
    const give = (card) => { parts.push(part('card', [1.5, 0.9, 1, 0, Math.PI, -0.5, 0.35], { cell: face(card), back: BACK })); lay(); };
    const name = (n) => (n === 1 ? 'an ace' : n === 8 ? 'an 8' : `a ${n}`);
    function act() {
      const mine = ++round, hand = agent.play(), told = [];
      gone = [...parts]; for (const p of gone) p.to = [-1.5, 0.5, -0.6, 0, -1.2, 0.6, 0];
      let t = 120;
      const then = (ms, f) => { later(t, () => mine === round && f()); t += ms; };
      then(170, () => { parts.splice(0, parts.length, ...parts.filter((p) => !gone.includes(p))); gone = []; give(hand.mine[0]); });
      then(750, () => give(hand.mine[1]));
      hand.moves.forEach((m, i) => then(m.hit ? 950 : 1100, () => {
        told.push(m.hit); say(`${m.sum} against ${name(m.up)}: it ${m.hit ? 'hits' : 'stands'}`);
        if (m.hit) give(hand.mine[2 + i]);
        else for (const p of parts) p.now[1] -= 0.12;   // a tap on the table
      }));
      then(0, () => {
        const a = total(hand.mine).sum, b = total(hand.dealer).sum;
        say(a > 21 ? `${a}, bust` : `${a} to the dealer's ${b}${b > 21 ? ', bust' : ''}: ${hand.result > 0 ? 'it wins' : hand.result ? 'it loses' : 'a tie'}`);
      });
    }
    return {
      size: [1.3, 1], parts, act, arrive: act,
      link: () => say(agent.hands < HANDS ? `Still learning: ${agent.hands.toLocaleString('en')} hands` : `It just played ${HANDS.toLocaleString('en')} hands here, and won ${(agent.rate * 100).toFixed(1)}%`),
      // The learning happens here, a few thousand hands a frame.
      step() { const until = performance.now() + 5; let more = agent.hands < HANDS; while (more && performance.now() < until) more = agent.train(500); return more; },
      settle() { agent.train(HANDS); }
    };
  },

  // The synth's note, drawn as you'd play it: across is pitch, up is volume.
  wave({ later, say, colour }) {
    const REST = [0.3, 0.6], now = [...REST, 0];   // pitch, volume, and how fast it travels
    let at = REST, on = false, held = false, hint = false, phase = 0, sound = null;
    const hertz = (x) => x * 900 + 100;   // as in Synth-Visn: left to right is 100 to 1000 Hz
    return {
      size: [1.7, 0.8],
      arrive() { hint = true; later(1800, () => { hint = false; }); },
      act() { hint = true; later(900, () => { hint = false; }); },
      over(yes) { on = yes; },
      // Hold it down and it's really playing.
      hold(x, y) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        if (!sound) { const ctx = new Audio(), tone = ctx.createOscillator(), gain = ctx.createGain(); gain.gain.value = 0; tone.frequency.value = hertz(x); tone.connect(gain).connect(ctx.destination); tone.start(); sound = { ctx, tone, gain }; }
        sound.ctx.resume(); held = true; this.move(x, y);
      },
      move(x, y) {
        at = [x, 1 - y];
        if (!held) return;
        const t = sound.ctx.currentTime;
        sound.tone.frequency.setTargetAtTime(hertz(x), t, 0.05); sound.gain.gain.setTargetAtTime(0.16 * (1 - y), t, 0.05);
        say(`${Math.round(hertz(x))} Hz`);
      },
      away() { if (!held) at = REST; },
      release() { if (!held) return; held = false; sound.gain.gain.setTargetAtTime(0, sound.ctx.currentTime, 0.04); },
      end() { sound?.ctx.close(); sound = null; held = false; },
      step(dt) {
        const moving = glide(now, [...at, on || held || hint ? 1 : 0], 1 - Math.exp(-dt * 8));
        phase += dt * 9 * now[2];
        return moving || now[2] > 0;
      },
      draw(film, turn, canvas) {
        const { width: w, height: h } = canvas, g = canvas.getContext('2d'), em = w / (this.size[0] + PAD * 2), left = PAD * em, long = this.size[0] * em;
        const turns = (1.5 + now[0] * 5.5) * 2 * Math.PI, tall = (0.07 + now[1] * 0.36) * em;
        g.clearRect(0, 0, w, h);
        g.lineWidth = Math.max(2, 0.085 * em); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = colour();
        g.beginPath();
        for (let x = 0; x <= long; x++) {   // it fades to a flat line at both ends
          const k = x / long;
          g.lineTo(left + x, h / 2 - Math.sin((k - 0.5) * turns - phase) * tall * Math.sin(k * Math.PI) ** 0.8);
        }
        g.stroke();
      }
    };
  },

  // Job postings: a mess, then a sorted row with the one that fits pulled out
  postings({ later }) {
    const mess = [[-0.3, 0.1, 0.3], [0.32, -0.12, -0.34], [-0.12, -0.16, 0.12], [0.2, 0.16, -0.16], [0, 0, 0.05]], fits = 2;
    const parts = mess.map(([x, y, a], i) => part('sheet', [x, y, i * 0.09 - 0.2, 0, 0, a, 0.92], { cell: i === fits ? CHOSEN : POSTING }));
    const tidy = () => parts.forEach((p, i) => { p.to = [(i - 2) * 0.3, i === fits ? 0.34 : -0.08, i * 0.14 - 0.28, 0, 0.5, 0, 0.92]; });
    const act = () => { parts.forEach((p, i) => { const [x, y, a] = mess[(i * 3 + 1) % 5]; p.to = [x, y, i * 0.09 - 0.2, 0, 0, a * 1.2, 0.92]; }); later(480, tidy); };
    return { size: [1.14, 1], parts, act, arrive: () => later(650, tidy), settle: tidy };
  },

  // A note left for whoever comes next. The pencil writes it, then parks.
  note({ later }) {
    const rows = [[0.42, 1.1], [0.1, 0.86], [-0.22, 1.0]], left = -0.56, up = 0.075;
    const page = part('note', [-0.12, 0, 0, 0, 0, 0, 1], { cell: LEAF });
    const lines = rows.map(([y], i) => part('line', [left, y, up, 0, 0, 0, 1], { colour: i ? [0.6, 0.62, 0.64] : ORANGE, wide: 0 }));
    const PARKED = [0.98, -0.86, 0.1, 0, 0, 0, 0.8], pen = part('pencil', PARKED);
    let row = rows.length, along = 0, wait = 0;
    const parts = [page, ...lines, pen];
    const rule = (i, len) => { lines[i].wide = Math.max(0.001, len); const x = left - 0.12 + len / 2; lines[i].now[0] = lines[i].to[0] = x; };
    rows.forEach((_, i) => rule(i, 0));
    const act = () => { rows.forEach((_, i) => rule(i, 0)); page.now = [-0.12, 0, 0, -0.5, 0, 0, 1]; row = 0; along = 0; wait = 0.35; };
    return {
      size: [1.24, 1], parts, act, arrive: act,
      step(dt) {
        if (row >= rows.length) return false;
        const [y, len] = rows[row];
        if (wait > 0) wait -= dt; else { along = Math.min(len, along + dt * 2.7); rule(row, along); }
        pen.to = [left - 0.12 + along, y + 0.03 * Math.sin(along * 34), 0.1, 0.6, 0, -0.85, 0.8];
        if (along >= len) { row++; along = 0; wait = 0.2; if (row === rows.length) pen.to = PARKED; }
        return true;
      },
      settle() { rows.forEach(([, len], i) => rule(i, len)); row = rows.length; pen.to = PARKED; }
    };
  }
};

export const names = Object.keys(kinds);
const PAD = 0.46;   // em of room around a model, for things that fly in. style.css has it too

// ---------------------------------------------------------------- one model in the sentence

export function makeModel(kind, canvas, { still = false, say = () => {} } = {}) {
  let film;
  try { film = studio(); } catch (e) { console.warn('models:', e.message); film = shared = null; }
  if (!film) return null;
  const timers = new Set();
  let frame = 0, last = 0, dead = false, seen = true;
  const later = (ms, f) => { const id = setTimeout(() => { timers.delete(id); f(); wake(); }, ms); timers.add(id); };
  const m = kinds[kind]({ later, say, colour: () => getComputedStyle(canvas).color });
  const [w, h] = m.size, view = [w + PAD * 2, h + PAD * 2], lean = [0, 0], aim = [0, 0];

  function draw() {
    const sharp = Math.min(devicePixelRatio || 1, 2), cw = Math.max(1, Math.round(canvas.clientWidth * sharp)), ch = Math.max(1, Math.round(canvas.clientHeight * sharp));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const turn = rotate(lean[1] + 0.06, lean[0] - 0.12, 0);
    if (m.draw) m.draw(film, turn, canvas, view); else film.picture(canvas, view, (d) => d.parts(m.parts, turn));
  }
  function tick(time) {
    const dt = Math.min((time - last) / 1000, 0.05); last = time;
    let moving = glide(lean, aim, 1 - Math.exp(-dt * 9));
    for (const p of m.parts || []) moving = glide(p.now, p.to, 1 - Math.exp(-dt * 10)) || moving;
    if (m.step?.(dt)) moving = true;
    draw();
    frame = moving && seen ? requestAnimationFrame(tick) : 0;
  }
  function wake() {
    if (dead) return;
    if (still) { for (const p of m.parts || []) p.now = [...p.to]; draw(); }
    else if (seen && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  const sight = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); });
  const resize = new ResizeObserver(() => wake());
  if (still) { m.settle?.(); if (kind === 'cards') { m.act(); } }
  sight.observe(canvas); resize.observe(canvas);

  return {
    canvas,
    arrive() { if (!still) { m.arrive(); wake(); } },
    act() { m.act(); wake(); },
    link() { m.link?.(); if (!still) m.act(); wake(); },
    over(on) { m.over?.(on); wake(); },
    hold(x, y) { m.hold?.(x, y); wake(); },
    move(x, y) { if (m.move) { m.move(x, y); wake(); } },
    away() { if (m.away) { m.away(); wake(); } },
    release() { m.release?.(); wake(); },
    look(x, y) { if (still) return; aim[0] = x * 0.55; aim[1] = -y * 0.4; wake(); },
    destroy() { dead = true; cancelAnimationFrame(frame); for (const t of timers) clearTimeout(t); sight.disconnect(); resize.disconnect(); m.end?.(); }
  };
}
