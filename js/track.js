// Banen som en kurve. Alt i spillet bor i banekoordinater: s = meter fra start, x = til højre, y = over vejen.
import * as THREE from 'three';
import { clamp, smooth } from './defs.js';
import { stromX, stille } from './courses.js';
import { bumpH } from './forloeb.js';

const LOOPA = .42; // hvor dråbeformet et loop er: blødt ind og ud, rundest i toppen
/** Halv vejbredde i et loop med n slæder */
export const LOOPW = (n) => 5.7 + .16 * Math.min(8, n);
export const BRO = 32, KLOEFT = 21; // halv brolængde, og hvor langt der er over kløften

export class Track {
  /** segments: [{len, turn (grader, + = højre), slope (fald pr. meter), width (halv vejbredde)}] */
  constructor(course) {
    this.course = course; this.platforms = course.platforms || []; this.huse = course.huse || [];
    const curv = [], slope = [], width = [];
    for (const g of course.segments) for (let i = 0; i < g.len; i++) {
      curv.push(((g.turn || 0) * Math.PI / 180) / g.len); slope.push(g.slope ?? 0.12); width.push(g.width ?? 7);
    }
    const n = this.n = curv.length; this.length = n - 1;
    const blur = (a, r) => { const p = [0]; for (const v of a) p.push(p[p.length - 1] + v);
      return a.map((_, i) => { const b = Math.max(0, i - r), e = Math.min(n, i + r + 1); return (p[e] - p[b]) / (e - b); }); };
    // vejgafler: vejen bliver bredere og får en ø i midten, så hver rute er lige så bred som den almindelige vej
    this.forks = (course.forks || []).map((f) => ({ taper: 34, ...f }));
    for (const f of this.forks) for (let i = Math.max(0, f.s0 | 0); i < Math.min(n, f.s1); i++) width[i] += (f.half * 0.98 + (f.ekstra || 0)) * this.forkT(f, i);
    // loops: vejen går lige frem, hele vejen rundt og lander en vejbredde til siden. Knuder: vejen drejer 270 grader ned under sig selv
    this.loops = (course.loops || []).map((l) => ({ ...l, D: 0 })); this.knuder = (course.knuder || []).map((k) => ({ ...k, r: (k.s1 - k.s0) / 6.712 })); this.spring = this.knuder.filter((k) => k.spring).map((k) => ({ s: k.s0 - KLOEFT / 2, s1: k.s0 + KLOEFT / 2 }));
    for (const l of this.loops) { const w = LOOPW(course.n || 4); l.D = w * 2 + 3.8; for (let i = Math.max(0, l.s0 - 16); i < Math.min(n, l.s1 + 16); i++) curv[i] = 0; for (let i = l.s0 - 8; i < l.s1 + 8; i++) width[i] = w; for (let i = l.s0 - 4; i < l.s1 + 4; i++) slope[i] = 0.02; }
    for (const k of this.knuder) for (let i = Math.max(0, k.s0 - 40); i < Math.min(n, k.s1 + 40); i++) { const u = (i - k.s0) / k.r; curv[i] = u > 1 && u < 5.712 ? k.dir / k.r : 0; if (i > k.s0 - 20 && i < k.s1 + 10) slope[i] = 0.1; }
    const c = blur(blur(curv, 9), 9), sl = blur(blur(slope, 10), 10); this.width = blur(blur(width, 6), 6);
    this.curv = c; this.slope = sl;
    this.skaal = course.skaal || 0; this.toppe = course.toppe || []; this.pace = 1;
    this.start = 12; this.finish = this.length - 60; // startlinje og mållinje
    this.px = new Float32Array(n); this.py = new Float32Array(n); this.pz = new Float32Array(n); this.th = new Float32Array(n);
    this.phi = new Float32Array(n); this.gx = new Float32Array(n); this.gy = new Float32Array(n); this.gz = new Float32Array(n); // phi: næsen op i et loop, g: jorden under vejen
    // bump: korte bølger oven på faldet. glat er vejens højde uden dem, som kameraet følger
    this.bumps = course.bump || []; const bh = new Float32Array(n + 1); for (const b of this.bumps) for (let i = Math.max(0, Math.floor(b.s - b.L / 2)); i <= Math.min(n, b.s + b.L * .6); i++) bh[i] = Math.max(bh[i], bumpH(b, i)); this.bh = bh; this.fald = Float32Array.from(sl); for (let i = 0; i < n; i++) sl[i] -= bh[i + 1] - bh[i];
    let x = 0, y = 0, z = 0, th = 0;
    for (let i = 0; i < n; i++) {
      this.px[i] = x; this.py[i] = y; this.pz[i] = z; this.th[i] = th;
      const l = this.loops.find((q) => i >= q.s0 && i < q.s1); let f = 1, d = 0, h = 0;
      if (l) { const N = l.s1 - l.s0, u = (i + .5 - l.s0) / N, a = 6.28318 * u - LOOPA * Math.sin(6.28318 * u); this.phi[i] = 6.28318 * (i - l.s0) / N - LOOPA * Math.sin(6.28318 * (i - l.s0) / N); f = Math.cos(a); h = Math.sin(a); d = l.side * l.D * 6 * u * (1 - u) / N; }
      th += c[i]; x += Math.sin(th) * f + Math.cos(th) * d; z -= Math.cos(th) * f - Math.sin(th) * d; y += h - sl[i];
    }
    this.gx.set(this.px); this.gy.set(this.py); this.gz.set(this.pz);
    for (const l of this.loops) { this.phi[l.s1] = 6.28318; for (let i = l.s0; i < l.s1; i++) { const u = (i - l.s0) / (l.s1 - l.s0); for (const [g, p, q] of [[this.gx, this.px, u], [this.gy, this.py, smooth(Math.min(1, u * 2.5))], [this.gz, this.pz, u]]) g[i] = p[l.s0] + (p[l.s1] - p[l.s0]) * q; } }
    // hvor krydser knuderne helt præcist? a: øverst på broen, b: nede under den
    for (const k of this.knuder) { let m = 1e9; for (let i = k.s0 - 25; i < k.s0 + 25; i++) for (let j = k.s1 - 30; j < Math.min(n, k.s1 + 30); j++) { const q = (this.px[i] - this.px[j]) ** 2 + (this.pz[i] - this.pz[j]) ** 2; if (q < m) { m = q; k.a = i; k.b = j; } } k.fald = this.py[k.a] - this.py[k.b]; }
  }
  _i(s) { const v = clamp(s, 0, this.n - 1.001), i = Math.floor(v); return [i, v - i]; }
  /** Loopet ved s, eller null */
  loop(s) { for (const l of this.loops) if (s > l.s0 && s < l.s1) return l; return null; }
  /** Vinklen i et loop: 0 på flad vej, PI på hovedet */
  loopVinkel(s) { const l = this.loop(s); if (!l) return 0; const [i, f] = this._i(s); return this.phi[i] + (this.phi[i + 1] - this.phi[i]) * f; }
  /** Broen eller kløften i en knude ved s */
  bro(s) { for (const k of this.knuder) if (Math.abs(s - k.a) < BRO) return k; return null; }
  /** Vejens egen op-retning */
  normal(s, out = new THREE.Vector3()) { const a = this.pitch(s), h = this.heading(s), k = -Math.sin(a); return out.set(Math.sin(h) * k, Math.cos(a), -Math.cos(h) * k); }
  /** Køreretningen */
  retning(s, out = new THREE.Vector3()) { const a = this.loopVinkel(s), h = this.heading(s), k = Math.cos(a); return out.set(Math.sin(h) * k, Math.sin(a), -Math.cos(h) * k); }
  heading(s) { const [i, f] = this._i(s); return this.th[i] + (this.th[i + 1] - this.th[i]) * f; }
  halfWidth(s) { const [i, f] = this._i(s); return this.width[i] + (this.width[i + 1] - this.width[i]) * f; }
  slopeAt(s) { return this.slope[this._i(s)[0]]; }
  /** Bakkens fald uden de små bump */
  faldAt(s) { return this.fald[this._i(s)[0]]; }
  /** 0 på toppen af et bump og 1 nede i dalen imellem dem. Farver vejen, så man kan se bølgerne på afstand */
  bumpDal(s) { let d = 0; for (const b of this.bumps) { const u = Math.abs(s - b.s) / b.L; if (u < 1) { const q = b.i > 0 && s < b.s ? Math.min(1, u * 2) : b.i < b.n - 1 && s > b.s ? Math.min(1, u * 2) : u < .5 ? u * 2 : 2 - u * 2; d = Math.max(d, u <= .5 || q < 1 ? q : 0); } } return d * d; }
  /** Hvor meget et bump løfter vejen ved s */
  bumpAt(s) { const [i, f] = this._i(s); return this.bh[i] + (this.bh[i + 1] - this.bh[i]) * f; }
  forkT(f, s) { return s <= f.s0 || s >= f.s1 ? 0 : smooth(Math.min((s - f.s0) / f.taper, (f.s1 - s) / f.taper)); }
  /** Øens halve bredde ved s (øen ligger fra -v til +v), 0 hvor vejen er samlet */
  island(s) { for (const f of this.forks) if (s > f.s0 && s < f.s1) return f.half * this.forkT(f, s); return 0; }
  /** Genvejshuse på vejen: huset fylder den yderste del af vejen i den ene side (side -1/1) */
  hus(s) { for (const h of this.huse) if (s > h.s0 && s < h.s1) return h; return null; }
  /** Hvor langt fra midten står husets inderste væg? */
  husVaeg(h, s) { return this.halfWidth(s) - 4.8; }
  curvature(s) { return this.curv[this._i(s)[0]]; }
  baseY(s) { const [i, f] = this._i(s); return this.py[i] + (this.py[i + 1] - this.py[i]) * f; }
  /** Vandrutsjen er en skål: siderne buer op, og ydersiden af et sving hæver sig. 0 på alle andre baner */
  rejs(s, x) { if (!this.skaal) return 0; const W = this.halfWidth(s), u = clamp(x / W, -1, 1), k = clamp(-this.curvature(s) * 52, -1, 1), e = smooth(Math.min((s - 20) / 40, (this.finish - 6 - s) / 40, ...this.loops.map((l) => (s < l.s0 ? l.s0 - s : s - l.s1) / 26 - .2), ...this.knuder.map((q) => (Math.abs(s - q.a) - BRO - 2) / 22))); return e * (this.skaal * Math.abs(u * u * u) + k * u * 1.15 + Math.abs(k) * .5 * u * u); }
  /** Hvor meget fladen hælder til siden ved x (radianer) */
  krumning(s, x) { return this.skaal ? Math.atan((this.rejs(s, x + .4) - this.rejs(s, x - .4)) / .8) : 0; }
  /** Åens hurtige bånd: midten ved s, eller null */
  strom(s) { return this.course.strom && s > 60 && s < this.finish - 30 && !stille(this.course, s) ? stromX(s, this.halfWidth(s)) : null; }
  /** Strandens bølger ruller ned ad banen i venstre side. Afstand fra s frem til nærmeste bølgetop (negativ = toppen er bagved), eller null */
  get boelgeFart() { return 34 * this.pace; }
  boelge(s, t) { if (!this.course.boelger || s < 60 || s > this.finish - 30 || stille(this.course, s)) return null; const G = 128, d = (((this.boelgeFart * t - s) % G) + G) % G; return d > G / 2 ? d - G : d; }
  /** Banekoordinater til verden. Fortsætter lige ud før start og efter mål. */
  toWorld(s, x = 0, y = 0, out = new THREE.Vector3()) {
    const [i, f] = this._i(s), h = this.th[i] + (this.th[i + 1] - this.th[i]) * f;
    out.set(this.px[i] + (this.px[i + 1] - this.px[i]) * f + Math.cos(h) * x,
      this.py[i] + (this.py[i + 1] - this.py[i]) * f + y + (this.skaal ? this.rejs(s, x) : 0),
      this.pz[i] + (this.pz[i + 1] - this.pz[i]) * f + Math.sin(h) * x);
    if (y && this.loops.length) { const a = this.loopVinkel(s); if (a) { const k = -Math.sin(a) * y; out.x += Math.sin(h) * k; out.z -= Math.cos(h) * k; out.y += (Math.cos(a) - 1) * y; } } // i et loop peger op ind mod midten
    const over = s < 0 ? s : s > this.length ? s - this.length : 0;
    if (over) { out.x += Math.sin(h) * over; out.z -= Math.cos(h) * over; }
    return out;
  }
  /** Som toWorld, men på jorden under et loop. Til huse, træer og landskab */
  toGround(s, x = 0, y = 0, out = new THREE.Vector3()) {
    if (!this.loop(s)) return this.toWorld(s, x, y, out); const [i, f] = this._i(s), h = this.heading(s), m = (a) => a[i] + (a[i + 1] - a[i]) * f;
    return out.set(m(this.gx) + Math.cos(h) * x, m(this.gy) + y, m(this.gz) + Math.sin(h) * x);
  }
  /** rotation.y så et objekts -Z peger ned ad banen */
  yaw(s) { return -this.heading(s); }
  /** rotation.x (orden 'YXZ') så objektet følger faldet */
  pitch(s) { return this.loopVinkel(s) - Math.atan(this.slopeAt(s)); }
  /** Sæt et Object3D på banen: -Z fremad, +X højre */
  place(obj, s, x = 0, y = 0, followSlope = true) {
    this.toWorld(s, x, y, obj.position); obj.rotation.order = 'YXZ';
    obj.rotation.set(followSlope ? this.pitch(s) : 0, this.yaw(s), followSlope ? this.krumning(s, x) : 0); const l = followSlope && this.loop(s); if (l) { const N = l.s1 - l.s0, u = (s - l.s0) / N; obj.rotateY(-Math.atan(l.side * l.D * 6 * u * (1 - u) / N)); } return obj;
  }
  /** Platformens overflade (over vejen) ved s, eller null. {s0,s1,x0,x1,y,rampIn,solid,kind} */
  platformY(p, s, x) {
    if (x < p.x0 || x > p.x1) return null;
    if (s >= p.s0 && s <= p.s1) return p.y;
    const r = p.rampIn || 0; if (r && s >= p.s0 - r && s < p.s0) return p.y * smooth((s - p.s0 + r) / r);
    return null;
  }
  /** Højeste overflade man kan stå på når man er i højden y (0 = vejen) */
  groundY(s, x, y) {
    let g = 0; for (const p of this.platforms) { const h = this.platformY(p, s, x); if (h !== null && h <= y + 0.7 && h > g) g = h; }
    return g;
  }
}
