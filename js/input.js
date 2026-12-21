// Styring: berøring (flere fingre, flere spillere), tastatur og gamepad.
const DRAG = 60, FLICK = 26, FLICK_MS = 130, DUCK_MS = 700, DUCK_MAX = 1700;
const MULTI = [
  { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], i: ['Enter', 'ShiftRight'] },
  { l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'], i: ['KeyQ', 'KeyE'] },
  { l: ['KeyJ'], r: ['KeyL'], u: ['KeyI'], d: ['KeyK'], i: ['KeyU', 'KeyO'] },
  { l: ['Numpad4'], r: ['Numpad6'], u: ['Numpad8'], d: ['Numpad5', 'Numpad2'], i: ['Numpad0', 'NumpadEnter', 'Numpad7', 'Numpad9'] },
];
const SOLO = [{ l: ['ArrowLeft', 'KeyA'], r: ['ArrowRight', 'KeyD'], u: ['ArrowUp', 'KeyW'], d: ['ArrowDown', 'KeyS'], i: ['Space', 'Enter', 'ShiftRight', 'KeyE'] }];
const UI_HIT = 'button:not([data-item]),input,a,.scr,.ov';

export function createInput(element) {
  let views = [], map = {}, padSeen = false, padT = -1, pads = [];
  const P = [], fingers = new Map();
  const now = () => performance.now();
  const blank = () => ({ jump: false, item: false, duckUntil: 0, duckStart: 0, duckFinger: null,
    l: false, r: false, d: false, key: 0, last: 0, pj: false, pi: false, out: { steer: 0, jump: false, duck: false, item: false } });

  function setViews(v) {
    views = v || []; P.length = 0; fingers.clear(); map = {};
    views.forEach(() => P.push(blank()));
    (views.length > 1 ? MULTI : SOLO).slice(0, views.length).forEach((m, i) => {
      for (const k of 'lrudi') for (const c of m[k]) map[c] = [i, k];
    });
  }
  function box() {
    const b = element && element.getBoundingClientRect ? element.getBoundingClientRect() : null;
    return b && b.width > 0 && b.height > 0 ? b : { left: 0, top: 0, width: innerWidth, height: innerHeight };
  }
  function viewAt(x, y) {
    if (views.length < 2) return views.length - 1;
    const b = box(), fx = (x - b.left) / b.width, fy = (y - b.top) / b.height;
    let best = 0, bd = 1e9;
    for (let i = 0; i < views.length; i++) {
      const r = views[i].rect;
      const dx = Math.max(r.x - fx, 0, fx - r.x - r.w), dy = Math.max(r.y - fy, 0, fy - r.y - r.h);
      if (dx + dy < bd) { bd = dx + dy; best = i; }
    }
    return best;
  }
  function down(e) {
    if (!views.length || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const t = e.target, hit = t && t.closest ? t.closest('[data-item]') : null;
    if (hit) { const i = +hit.dataset.item; if (P[i]) P[i].item = true; e.preventDefault(); return; }
    if (t && t.closest && t.closest(UI_HIT)) return;
    const i = viewAt(e.clientX, e.clientY); if (i < 0) return;
    const s = views[i].rotated ? -1 : 1, x = e.clientX * s, y = e.clientY * s;
    // refX/refY er et nyligt punkt; et hurtigt udsving væk fra det er et svirp
    fingers.set(e.pointerId, { i, s, ax: x, x, y, px: x, py: y, refX: x, refY: y, refT: now(), lock: 0, lockT: 0, dx0: x, dyMax: y });
    e.preventDefault();
  }
  function step(f, id, x, y) {
    const t = now(), p = P[f.i]; if (!p) return;
    f.x = x; f.y = y;
    const over = x - f.ax; // ankeret følger med, så modsat retning virker med det samme
    if (over > DRAG) f.ax = x - DRAG; else if (over < -DRAG) f.ax = x + DRAG;
    if (t - f.refT > FLICK_MS) { f.refX = f.px; f.refY = f.py; f.refT = t; }
    f.px = x; f.py = y;
    const dy = y - f.refY, dx = Math.abs(x - f.refX);
    if (Math.abs(dy) > FLICK && Math.abs(dy) > dx * 1.15) {
      const dir = dy < 0 ? -1 : 1;
      if (t >= f.lockT) {
        if (dir < 0) { p.jump = true; p.duckUntil = 0; p.duckFinger = null; }
        else { p.duckStart = t; p.duckUntil = t + DUCK_MS; p.duckFinger = id; f.dx0 = x; f.dyMax = y; }
        f.lock = dir; f.lockT = t + 170; // tilbagesvinget tæller ikke som nyt svirp
      } else if (f.lock === dir) f.lockT = t + 90;
      f.refX = x; f.refY = y; f.refT = t;
    }
    if (p.duckFinger === id) {
      f.dyMax = Math.max(f.dyMax, y);
      if (y < f.dyMax - 18 || Math.abs(x - f.dx0) > 34) p.duckFinger = null; // styrer igen: stop hold
    }
  }
  function move(e) { const f = fingers.get(e.pointerId); if (f) step(f, e.pointerId, e.clientX * f.s, e.clientY * f.s); }
  function up(e) {
    const f = fingers.get(e.pointerId); if (!f) return;
    if (e.type === 'pointerup') step(f, e.pointerId, e.clientX * f.s, e.clientY * f.s);
    if (P[f.i] && P[f.i].duckFinger === e.pointerId) P[f.i].duckFinger = null;
    fingers.delete(e.pointerId);
  }
  function key(e) {
    const m = map[e.code]; if (!m) return;
    const on = e.type === 'keydown', p = P[m[0]], k = m[1];
    if (on && ((e.target && e.target.closest && e.target.closest('input,.scr,.ov')) || e.metaKey || e.ctrlKey)) return;
    if (on) e.preventDefault();
    if (k === 'u') { if (on && !e.repeat) p.jump = true; }
    else if (k === 'i') { if (on && !e.repeat) p.item = true; }
    else p[k] = on;
    if (on && k === 'l') p.lastDir = -1; if (on && k === 'r') p.lastDir = 1;
  }
  function pollPads(t) {
    if (!padSeen || t - padT < 6) return; padT = t;
    let n = 0; const g = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < g.length; i++) if (g[i] && g[i].connected) pads[n++] = g[i];
    pads.length = n;
  }
  const btn = (g, i) => !!(g.buttons[i] && g.buttons[i].pressed);

  const NONE = { steer: 0, jump: false, duck: false, item: false };
  function read(i) {
    const p = P[i]; if (!p) return NONE;
    const t = now(), dt = Math.min(0.05, (t - p.last) / 1000), o = p.out; p.last = t;
    const want = p.l && p.r ? p.lastDir || 0 : p.l ? -1 : p.r ? 1 : 0;
    const rate = dt * (want === 0 ? 11 : 8); // blød tast-styring
    p.key += Math.max(-rate, Math.min(rate, want - p.key));
    let steer = p.key, duck = p.d;
    for (const f of fingers.values()) if (f.i === i) {
      let v = (f.x - f.ax) / DRAG; v = Math.abs(v) < 0.07 ? 0 : Math.max(-1, Math.min(1, v));
      if (Math.abs(v) > Math.abs(steer)) steer = v;
    }
    if (t < p.duckUntil || (p.duckFinger !== null && t - p.duckStart < DUCK_MAX)) duck = true;
    pollPads(t);
    const g = pads[i];
    if (g) {
      let a = g.axes[0] || 0; a = Math.abs(a) < 0.16 ? 0 : a;
      if (btn(g, 14)) a = -1; if (btn(g, 15)) a = 1;
      if (Math.abs(a) > Math.abs(steer)) steer = a;
      const j = btn(g, 0) || btn(g, 12), it = btn(g, 2) || btn(g, 3) || btn(g, 5) || btn(g, 7);
      if (j && !p.pj) p.jump = true; if (it && !p.pi) p.item = true; p.pj = j; p.pi = it;
      if (btn(g, 1) || btn(g, 13) || (g.axes[1] || 0) > 0.65) duck = true;
    }
    o.steer = Math.max(-1, Math.min(1, steer)); o.jump = p.jump; o.item = p.item; o.duck = duck;
    p.jump = p.item = false;
    return o;
  }
  function clear() {
    fingers.clear();
    for (const p of P) { p.jump = p.item = p.l = p.r = p.d = false; p.key = 0; p.duckUntil = 0; p.duckFinger = null; }
  }
  const padOn = () => { padSeen = true; }, hid = () => { if (document.hidden) clear(); };
  const L = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['keydown', key], ['keyup', key], ['blur', clear], ['gamepadconnected', padOn]];
  for (const [n, f] of L) window.addEventListener(n, f, { passive: false });
  document.addEventListener('visibilitychange', hid);
  try { padSeen = [...navigator.getGamepads()].some(Boolean); } catch (e) { /* ikke tilladt her */ }
  return { setViews, read, clear, dispose() {
    for (const [n, f] of L) window.removeEventListener(n, f); document.removeEventListener('visibilitychange', hid); views = []; fingers.clear();
  } };
}
