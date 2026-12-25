// Banen som en kurve. Alt i spillet bor i banekoordinater: s = meter fra start, x = til højre, y = over vejen.
import * as THREE from 'three';
import { clamp, smooth } from './defs.js';
import { stromX, stille } from './courses.js';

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
    const c = blur(blur(curv, 9), 9), sl = blur(blur(slope, 10), 10); this.width = blur(blur(width, 6), 6);
    this.curv = c; this.slope = sl;
    this.skaal = course.skaal || 0; this.toppe = course.toppe || []; this.pace = 1;
    this.start = 12; this.finish = this.length - 60; // startlinje og mållinje
    this.px = new Float32Array(n); this.py = new Float32Array(n); this.pz = new Float32Array(n); this.th = new Float32Array(n);
    let x = 0, y = 0, z = 0, th = 0;
    for (let i = 0; i < n; i++) {
      this.px[i] = x; this.py[i] = y; this.pz[i] = z; this.th[i] = th;
      th += c[i]; x += Math.sin(th); z -= Math.cos(th); y -= sl[i];
    }
  }
  _i(s) { const v = clamp(s, 0, this.n - 1.001), i = Math.floor(v); return [i, v - i]; }
  heading(s) { const [i, f] = this._i(s); return this.th[i] + (this.th[i + 1] - this.th[i]) * f; }
  halfWidth(s) { const [i, f] = this._i(s); return this.width[i] + (this.width[i + 1] - this.width[i]) * f; }
  slopeAt(s) { return this.slope[this._i(s)[0]]; }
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
  rejs(s, x) { if (!this.skaal) return 0; const W = this.halfWidth(s), u = clamp(x / W, -1, 1), k = clamp(-this.curvature(s) * 52, -1, 1), e = smooth(Math.min((s - 20) / 40, (this.finish - 6 - s) / 40)); return e * (this.skaal * Math.abs(u * u * u) + k * u * 1.15 + Math.abs(k) * .5 * u * u); }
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
    const over = s < 0 ? s : s > this.length ? s - this.length : 0;
    if (over) { out.x += Math.sin(h) * over; out.z -= Math.cos(h) * over; }
    return out;
  }
  /** rotation.y så et objekts -Z peger ned ad banen */
  yaw(s) { return -this.heading(s); }
  /** rotation.x (orden 'YXZ') så objektet følger faldet */
  pitch(s) { return -Math.atan(this.slopeAt(s)); }
  /** Sæt et Object3D på banen: -Z fremad, +X højre */
  place(obj, s, x = 0, y = 0, followSlope = true) {
    this.toWorld(s, x, y, obj.position); obj.rotation.order = 'YXZ';
    obj.rotation.set(followSlope ? this.pitch(s) : 0, this.yaw(s), followSlope ? this.krumning(s, x) : 0); return obj;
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
