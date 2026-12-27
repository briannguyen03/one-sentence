// The face from my face-engine, small enough to sit in a sentence. Same liquid
// metal and same four states, drawn with plain WebGL instead of Three.js.

// amp: how much the body churns, freq: size of the bumps, speed: how fast,
// spike: height of the spikes, ring: 0 = blob, 1 = donut, spin: turning
export const STATES = {
  idle:      { amp: 0.09, freq: 1.4, speed: 0.6, spike: 0,   ring: 0, spin: 0 },
  listening: { amp: 0,    freq: 2.4, speed: 1.0, spike: 0,   ring: 1, spin: 0 },
  thinking:  { amp: 0.2,  freq: 2.4, speed: 2.2, spike: 0,   ring: 0, spin: 0.8 },
  speaking:  { amp: 0,    freq: 2.4, speed: 1.0, spike: 0.6, ring: 1, spin: 0 }
};

const ACROSS = 192, AROUND = 72;   // the grid the shader bends into a face
const DISTANCE = 5.9, LENS = 1 / Math.tan((35 / 2) * Math.PI / 180);

const VERTEX = `
precision highp float;
attribute vec2 uv;
uniform float t, clock, amp, freq, spike, ring, beat, distance, lens, lift;
uniform vec3 pull;   // where the pointer is, and how strongly it attracts
uniform mat3 turn;
varying vec3 n, v;

float wave(vec3 p) {
  return sin(p.x*freq+t) * sin(p.y*freq*1.3+t*.8) * sin(p.z*freq*.9+t*1.2)
       + .5*sin((p.x+p.y)*freq*1.7-t*1.4);
}
float hash(float x) { return fract(sin(x*91.17)*4375.85); }
float wrap(float x) { return mod(x+3.14159265, 6.2831853) - 3.14159265; }

// A few uneven spikes around the ring, each swelling and sinking on its own timing
float spikes(vec2 a) {
  float h = 0.;
  for (int i = 0; i < 13; i++) {
    float k = float(i);
    float around = k*.4833 + (hash(k)-.5)*.45 + .22*sin(clock*(.3+.3*hash(k+1.))+k);
    float tube = (hash(k+2.)-.5)*2.6 + (hash(k+6.) > .75 ? 3.14159 : 0.);
    float d = length(vec2(wrap(a.x-around)*1.08, wrap(a.y-tube)*.14));
    float width = .17 + .13*hash(k+3.);
    float swell = pow(.5 + .5*sin(clock*(2.2+3.*hash(k+4.)) + 6.28*hash(k+5.)), 2.);
    float x = max(1. - d/width, 0.);
    h += swell * (.55+.45*hash(k+7.)) * (pow(x, 2.4) + .16*exp(-5.*d*d/(width*width)));
  }
  return h;
}

vec3 dir(vec2 a) { return vec3(cos(a.y)*cos(a.x), cos(a.y)*sin(a.x), sin(a.y)); }

// ring = 0 is a sphere, ring = 1 is a thin donut
vec3 surface(vec2 a) {
  float big = ring*1.08*(1. + .025*beat);
  float thin = mix(1., .16*(1. + .12*beat), ring);
  vec3 d = dir(a);
  vec3 p = vec3(cos(a.x), sin(a.x), 0.)*big + d*thin;
  float w = amp*wave(p)*(1.-ring);
  if (spike > .001) w += spike*ring*spikes(a);
  // As a sphere, the grid covers the surface twice. Tuck the second copy inside.
  float tuck = 1. - .12*(1.-ring)*smoothstep(0., .2, -cos(a.y));
  p = (p + d*w) * tuck;
  // The metal is drawn toward the pointer, like ferrofluid to a magnet
  float near = max(dot(normalize(p), normalize(vec3(pull.xy, .25))), 0.);
  p += vec3(pull.xy, 0.) * pull.z * (.42*pow(near, 5.) + .06) * (1. - .7*ring);
  return p;
}

vec3 normalAt(vec2 s, vec2 a) {
  vec3 P = surface(s);
  vec3 N = cross(surface(s+vec2(.003,0.))-P, surface(s+vec2(0.,.006))-P);
  N = length(N) > 1e-8 ? normalize(N) : dir(a);
  return dot(N, dir(a)) < 0. ? -N : N;
}

void main() {
  vec2 a = uv*6.2831853;
  vec3 N = normalAt(a, a);
  if (abs(cos(a.y)) < .02 && ring < .2) {
    // Every point of this row is the pole of the sphere, where a normal can't be
    // measured. Measure either side of it instead.
    vec2 s = vec2(a.x, a.y - .03*sign(sin(a.y)));
    vec3 pole = normalize(normalAt(s, a) + normalAt(s + vec2(3.14159265, 0.), a));
    N = normalize(mix(pole, N, smoothstep(0., .2, ring)));
  }
  vec3 m = turn*surface(a) + vec3(0., lift, -distance);
  n = turn*N;
  v = -m;
  gl_Position = vec4(m.xy*lens, (-m.z - distance)*.3*-m.z/distance, -m.z);
}`;

const FRAGMENT = `
precision highp float;
uniform vec3 room;   // the colour of the page around it
varying vec3 n, v;
const vec3 KEY = vec3(-.4851, .6791, .4851);

// A made-up studio: dark floor, grey sky, a big soft light and a bright strip.
// The page itself shows up along the horizon.
vec3 metal(vec3 r) {
  vec3 c = mix(vec3(.04,.045,.06), vec3(.55,.58,.64), smoothstep(-.6,.9,r.y));
  c = mix(c, room, .4*smoothstep(.75, .0, abs(r.y + .1)));
  c += vec3(1.) * smoothstep(.55,.95, dot(r, KEY));
  c += vec3(.75,.8,.9) * smoothstep(.8,.98, dot(r, normalize(vec3(.9,.1,.3))));
  c += room*.5 * (1. - smoothstep(0.,.1, abs(r.y+.15)));
  return c;
}

void main() {
  vec3 N = normalize(n), V = normalize(v);
  if (dot(N, V) < 0.) N = -N;
  vec3 c = metal(reflect(-V, N)) + vec3(.35,.4,.5)*pow(1. - max(dot(N,V), 0.), 3.);
  gl_FragColor = vec4(min(c, 1.), 1.);
}`;

const ease = (from, to, k) => from + (to - from) * Math.min(k, 1);

// Draws into `canvas` until destroy(). Returns null if the browser can't.
export function makeFace(canvas, { still = false } = {}) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn('face:', gl.getProgramInfoLog(program)); return null; }
  gl.useProgram(program);
  const u = Object.fromEntries(['t', 'clock', 'amp', 'freq', 'spike', 'ring', 'beat', 'distance', 'lens', 'lift', 'pull', 'turn', 'room'].map((k) => [k, gl.getUniformLocation(program, k)]));

  const points = new Float32Array((ACROSS + 1) * (AROUND + 1) * 2), corners = new Uint16Array(ACROSS * AROUND * 6);
  for (let y = 0, i = 0; y <= AROUND; y++) for (let x = 0; x <= ACROSS; x++) { points[i++] = x / ACROSS; points[i++] = y / AROUND; }
  for (let y = 0, i = 0; y < AROUND; y++) for (let x = 0; x < ACROSS; x++) {
    const a = y * (ACROSS + 1) + x, b = a + ACROSS + 1;
    for (const c of [a, a + 1, b, b, a + 1, b + 1]) corners[i++] = c;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, corners, gl.STATIC_DRAW);
  const uv = gl.getAttribLocation(program, 'uv');
  gl.enableVertexAttribArray(uv); gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.DEPTH_TEST);

  const now = { ...STATES.idle }, at = { x: 0, y: 0, pull: 0 }, aim = { x: 0, y: 0, pull: 0 };
  let state = 'idle', last = 0, clock = 0, flow = 0, spin = 0, frame = 0, seen = true, dead = false;

  function draw() {
    const size = Math.max(1, Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2)));
    if (canvas.width !== size) canvas.width = canvas.height = size;
    gl.viewport(0, 0, size, size);
    const voice = 0.55 + 0.45 * Math.abs(Math.sin(clock * 5.3) * Math.sin(clock * 2.1 + 1));
    gl.uniform1f(u.t, flow); gl.uniform1f(u.clock, clock);
    for (const k of ['amp', 'freq', 'ring']) gl.uniform1f(u[k], now[k]);
    gl.uniform1f(u.spike, now.spike * 1.05 * voice);
    gl.uniform1f(u.beat, Math.sin(clock * 2.2));
    gl.uniform1f(u.lift, now.ring * 0.05 * Math.sin(clock * 1.1));
    gl.uniform1f(u.distance, DISTANCE); gl.uniform1f(u.lens, LENS);
    // Turn to look at the pointer. The pull is given in the face's own frame.
    const yaw = spin + at.x * at.pull * 0.6, pitch = -at.y * at.pull * 0.5;
    const [a, b, c, d] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    gl.uniformMatrix3fv(u.turn, false, [a, d * b, -c * b, 0, c, d, b, -d * a, c * a]);
    gl.uniform3f(u.pull, at.x * Math.cos(spin), at.y, at.pull);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, corners.length, gl.UNSIGNED_SHORT, 0);
  }

  function tick(time) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min((time - last) / 1000, 0.05), to = STATES[state];
    last = time;
    for (const k in to) now[k] = ease(now[k], to[k], dt * 4);
    for (const k in aim) at[k] = ease(at[k], aim[k], dt * 7);
    clock += dt; flow += dt * now.speed;
    if (to.spin) spin += dt * now.spin;
    else spin = ease(spin, Math.round(spin / (2 * Math.PI)) * 2 * Math.PI, dt * 3);
    draw();
  }

  // With Reduce Motion it holds still, and only redraws when something changes.
  function wake() {
    if (dead) return;
    if (still) { Object.assign(now, STATES[state]); clock = 0.9; flow = 1; draw(); }
    else if (seen && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }
  function rest() { cancelAnimationFrame(frame); frame = 0; }

  function paint() {
    const hex = getComputedStyle(canvas).getPropertyValue('--mark').trim().slice(1);
    gl.uniform3fv(u.room, [0, 2, 4].map((i) => (parseInt(hex.slice(i, i + 2), 16) || 0) / 255));
    if (still) wake();
  }

  const sight = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); else rest(); });
  const size = new ResizeObserver(() => { if (still) wake(); });
  const theme = new MutationObserver(paint);
  function destroy() {
    if (dead) return;
    dead = true; rest(); sight.disconnect(); size.disconnect(); theme.disconnect();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  canvas.addEventListener('webglcontextlost', () => { if (!dead) { destroy(); canvas.hidden = true; } });

  paint(); wake();
  sight.observe(canvas); size.observe(canvas);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  return {
    canvas, destroy,
    get state() { return state; },
    set state(next) { if (next !== state) { state = next; if (still) wake(); } },
    // x and y point at the pointer (length 1 at most), pull is 0 to 1
    look(x, y, pull) { Object.assign(aim, pull ? { x, y, pull } : { pull: 0 }); }
  };
}
