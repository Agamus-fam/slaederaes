// Styring: berøring (flere fingre, flere spillere), tastatur og gamepad.
const TAP_MS = 220, TAP_PX = 12, FLICK = 26, FLICK_MS = 130, DUCK_MS = 700, DUCK_MAX = 1700;
const MULTI = [
  { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], i: ['Enter', 'ShiftRight'], n: ['Period', 'Minus', 'Slash'] },
  { l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'], i: ['KeyQ', 'KeyE'], n: ['KeyF', 'ShiftLeft'] },
  { l: ['KeyJ'], r: ['KeyL'], u: ['KeyI'], d: ['KeyK'], i: ['KeyU', 'KeyO'], n: ['KeyH'] },
  { l: ['Numpad4'], r: ['Numpad6'], u: ['Numpad8'], d: ['Numpad5', 'Numpad2'], i: ['Numpad0', 'NumpadEnter', 'Numpad7', 'Numpad9'], n: ['NumpadAdd'] },
];
const SOLO = [{ l: ['ArrowLeft', 'KeyA'], r: ['ArrowRight', 'KeyD'], u: ['ArrowUp', 'KeyW'], d: ['ArrowDown', 'KeyS'], i: ['Space', 'Enter', 'KeyE'], n: ['KeyN', 'ShiftLeft', 'ShiftRight'] }];
const UI_HIT = 'button:not([data-item]):not([data-nitro]),input,a,.scr,.ov';

/** Et billedes tast-styring. holdt: sekunder tasten har været nede */
export function taste(key, want, holdt, dt) {
  const q = Math.min(1, holdt / 0.5), maal = want * (0.42 + 0.58 * q * q * (3 - 2 * q));
  return key + (maal - key) * (1 - Math.exp(-(want === 0 || key * want < 0 ? 20 : 16) * dt));
}

export function createInput(element) {
  let nextDrag = 1, views = [], map = {}, padSeen = false, padT = -1, pads = [];
  const P = [], fingers = new Map();
  const now = () => performance.now();
  const blank = () => ({ jump: false, item: false, nitro: false, duckUntil: 0, duckStart: 0, duckFinger: null,
    l: false, r: false, d: false, key: 0, holdt: 0, vej: 0, last: 0, pj: false, pi: false, own: null, out: { steer: 0, jump: false, duck: false, item: false, nitro: false, drag: null, dragId: 0 } });

  function setViews(v) {
    views = v || []; P.length = 0; fingers.clear(); map = {};
    views.forEach(() => P.push(blank()));
    (views.length > 1 ? MULTI : SOLO).slice(0, views.length).forEach((m, i) => {
      for (const k of 'lrudin') for (const c of m[k]) map[c] = [i, k];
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
  // Den finger der styrer: slæden følger dens vandrette flytning. Andre fingre kan trykke og svirpe imens
  function own(i, f) { P[i].own = f; if (f) { f.ox = f.x; f.did = nextDrag++; } }
  function down(e, resumed) {
    if (!views.length || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const t = e.target, hit = t && t.closest ? t.closest('[data-item]') : null;
    if (hit) { const i = +hit.dataset.item; if (P[i]) P[i].item = true; e.preventDefault(); return; }
    const ni = t && t.closest ? t.closest('[data-nitro]') : null; if (ni) { const i = +ni.dataset.nitro; if (P[i]) P[i].nitro = true; e.preventDefault(); return; }
    if (t && t.closest && t.closest(UI_HIT)) return;
    const i = viewAt(e.clientX, e.clientY); if (i < 0) return;
    const s = views[i].rotated ? -1 : 1, x = e.clientX * s, y = e.clientY * s;
    // refX/refY er et nyligt punkt; et hurtigt udsving væk fra det er et svirp
    const f = { i, s, ox: x, x0: x, y0: y, far: resumed === true, t0: now(), w: Math.max(40, box().width * views[i].rect.w), x, y, px: x, py: y, refX: x, refY: y, refT: now(), lock: 0, lockT: 0, dx0: x, dyMax: y, langX: x, langY: y, langT: now(), pLX: x, pLY: y, pLT: now() };
    fingers.set(e.pointerId, f); if (!P[i].own) own(i, f);
    e.preventDefault();
  }
  function step(f, id, x, y) {
    const t = now(), p = P[f.i]; if (!p) return;
    if (Math.abs(x - f.x0) >= TAP_PX || Math.abs(y - f.y0) >= TAP_PX) f.far = true;
    // et lodret svirp må ikke skubbe slæden til siden
    if (t - f.refT <= FLICK_MS && Math.abs(y - f.refY) > 8 && Math.abs(y - f.y) > Math.abs(x - f.x) * 1.4) f.ox += x - f.x;
    f.x = x; f.y = y;
    if (t - f.refT > FLICK_MS) { f.refX = f.px; f.refY = f.py; f.refT = t; }
    f.px = x; f.py = y;
    let dy = y - f.refY, dx = Math.abs(x - f.refX);
    // et langsommere, men længere stryg tæller også: små børn, og skærme der hakker et øjeblik
    if (t - f.langT > 340) { f.langX = f.pLX; f.langY = f.pLY; f.langT = f.pLT; f.pLX = x; f.pLY = y; f.pLT = t; }
    if (Math.abs(dy) <= FLICK && t >= f.lockT && Math.abs(y - f.langY) > 46 && Math.abs(y - f.langY) > Math.abs(x - f.langX) * 2) { dy = Math.sign(y - f.langY) * (FLICK + 1); dx = 0; }
    if (Math.abs(dy) > FLICK && Math.abs(dy) > dx * 1.15) {
      const dir = dy < 0 ? -1 : 1;
      if (t >= f.lockT) {
        if (dir < 0) { p.jump = true; p.duckUntil = 0; p.duckFinger = null; }
        else { p.duckStart = t; p.duckUntil = t + DUCK_MS; p.duckFinger = id; f.dx0 = x; f.dyMax = y; }
        f.lock = dir; f.lockT = t + 170; // tilbagesvinget tæller ikke som nyt svirp
      } else if (f.lock === dir) f.lockT = t + 90;
      f.refX = f.langX = f.pLX = x; f.refY = f.langY = f.pLY = y; f.refT = f.langT = f.pLT = t;
    }
    if (p.duckFinger === id) {
      f.dyMax = Math.max(f.dyMax, y);
      if (y < f.dyMax - 18 || Math.abs(x - f.dx0) > 34) p.duckFinger = null; // styrer igen: stop hold
    }
  }
  function move(e) {
    const f = fingers.get(e.pointerId); if (f) return step(f, e.pointerId, e.clientX * f.s, e.clientY * f.s);
    // fingeren lå der allerede, da løbet begyndte
    if (e.buttons && e.pointerType === 'touch' && views.length && !(e.target.closest && e.target.closest('[data-item],[data-nitro]'))) down(e, true);
  }
  function up(e) {
    const f = fingers.get(e.pointerId); if (!f) return;
    if (e.type === 'pointerup') step(f, e.pointerId, e.clientX * f.s, e.clientY * f.s);
    fingers.delete(e.pointerId); const p = P[f.i]; if (!p) return;
    if (e.type === 'pointerup' && !f.far && now() - f.t0 < TAP_MS) p.jump = true;
    if (p.duckFinger === e.pointerId) p.duckFinger = null;
    if (p.own === f) { let n = null; for (const g of fingers.values()) if (g.i === f.i) { n = g; break; } own(f.i, n); }
  }
  function key(e) {
    const m = map[e.code]; if (!m) return;
    const on = e.type === 'keydown', p = P[m[0]], k = m[1];
    if (on && ((e.target && e.target.closest && e.target.closest('input,.scr,.ov')) || e.metaKey || e.ctrlKey)) return;
    if (on) e.preventDefault();
    if (k === 'u') { if (on && !e.repeat) p.jump = true; }
    else if (k === 'i') { if (on && !e.repeat) p.item = true; }
    else if (k === 'n') { if (on && !e.repeat) p.nitro = true; }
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

  const NONE = { steer: 0, jump: false, duck: false, item: false, nitro: false, drag: null, dragId: 0 };
  function read(i) {
    const p = P[i]; if (!p) return NONE;
    const t = now(), dt = Math.min(0.05, (t - p.last) / 1000), o = p.out; p.last = t;
    const want = p.l && p.r ? p.lastDir || 0 : p.l ? -1 : p.r ? 1 : 0;
    // et kort tryk flytter slæden lidt, et langt bygger svinget jævnt op, og slip standser den blødt, hvor den er
    p.holdt = want && want === p.vej ? p.holdt + dt : 0; p.vej = want;
    p.key = taste(p.key, want, p.holdt, dt);
    let steer = p.key, duck = p.d;
    if (t < p.duckUntil || (p.duckFinger !== null && t - p.duckStart < DUCK_MAX)) duck = true;
    pollPads(t);
    const g = pads[i];
    if (g) {
      let a = g.axes[0] || 0; a = Math.abs(a) < 0.16 ? 0 : a;
      if (btn(g, 14)) a = -1; if (btn(g, 15)) a = 1;
      if (Math.abs(a) > Math.abs(steer)) steer = a;
      const j = btn(g, 0) || btn(g, 12), it = btn(g, 2) || btn(g, 3), ni = btn(g, 5) || btn(g, 7);
      if (j && !p.pj) p.jump = true; if (it && !p.pi) p.item = true; if (ni && !p.pn) p.nitro = true; p.pj = j; p.pi = it; p.pn = ni;
      if (btn(g, 1) || btn(g, 13) || (g.axes[1] || 0) > 0.65) duck = true;
    }
    const f = p.own; o.drag = f ? (f.x - f.ox) / f.w : null; o.dragId = f ? f.did : 0; { const v = views[i]?.rect, a = f && v && Math.abs(f.x - f.ox) > 20 ? (f.x * f.s - box().left) / box().width : 0.5; o.edge = !f || !v || Math.abs(f.x - f.ox) <= 20 ? 0 : a > v.x + v.w * 0.955 ? f.s : a < v.x + v.w * 0.045 ? -f.s : 0; if (o.edge && Math.sign(f.x - f.ox) !== o.edge) o.edge = 0; }
    o.steer = f ? 0 : Math.max(-1, Math.min(1, steer)); o.jump = p.jump; o.item = p.item; o.nitro = p.nitro; o.duck = duck;
    p.jump = p.item = p.nitro = false;
    return o;
  }
  function clear() {
    fingers.clear();
    for (const p of P) { p.own = null; p.jump = p.item = p.nitro = p.l = p.r = p.d = false; p.key = p.holdt = p.vej = 0; p.duckUntil = 0; p.duckFinger = null; }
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
