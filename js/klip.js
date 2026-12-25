// Løbets sjoveste øjeblik: husk de sidste sekunder af alles kørsel, vælg det bedste, og vis det igen i slowmotion fra siden.
// Kun figurernes stillinger bliver gemt (ikke video), så løbet mærker det ikke. Billedet bliver på telefonen, til man selv sender det.
import * as THREE from 'three';
import { clamp, lerp } from './defs.js';
import { logo } from './icons.js';
import { aar } from './aarstid.js';

const N = 140, HZ = 1 / 30, F = 20, IT = 5, FOER = 1.35, EFTER = 1.3;
const TINGNAVN = (x) => aar.N.ting[x] || TING[x] || '';
const TING = { tonde: 'en tønde', stamme: 'en træstamme', snor: 'tørresnoren', snemand: 'en snemand', kasser: 'kasserne', gaes: 'gæssene', port: 'porten', kaempebold: 'en kæmpe snebold', plov: 'sneploven', bil: 'en bil', bod: 'en bod', hegn: 'hegnet' };
const POINT = { skubcrash: 9, duel: 7.5, kuglet: 7, groed: 6.2, gaasland: 6.2, drys: 6, bump: 6, fryse: 5.6, glid: 5, skub: 5, crash: 4, trick: 2 };
const TEKST = {
  skubcrash: (a, b, x) => (x ? `${a} skubbede ${b} ind i ${x}!` : `${a} skubbede ${b}, så det bragede!`), duel: (a, b, x) => `Kun ${x} sekunder mellem ${a} og ${b}!`, kuglet: (a, b) => `${b} blev kørt over af ${aar.N.kugle}!`,
  groed: (a, b) => `${b} fik ${aar.N.groedK} i hovedet!`, gaasland: (a, b) => `${aar.N.gaver.gaas} landede på ${b}!`, drys: (a, b) => `${a} drillede ${b} fra bålet!`, bump: (a, b) => `${a} væltede ${b}!`, fryse: (a, b) => `Fuldtræffer! ${a} ramte ${b}`,
  glid: (a, b) => (a === b ? `${b} gled i sin egen fælde!` : `${b} gled i ${a}s fælde!`), skub: (a, b) => `Sikke et skub! ${a} flyttede ${b}`, crash: (a, b, x) => (x ? `${b} sagde hej til ${x}!` : `${b} tog en tur i ${aar.N.jord}!`), trick: (a, b) => `${b} kan jo flyve!` };
const LYD = { skubcrash: 'crash', crash: 'crash', skub: 'skub', duel: 'maal', trick: 'trick', glid: 'is' }, SNE = { skubcrash: 'crash', crash: 'crash', skub: 'stoed', duel: 'konfetti', trick: 'stjerner', gaasland: 'fjerbold', groed: 'klask', glid: 'sne' };

export function makeKlip(R, { sidst, audio, renderer, tegnIgen }) {
  const racers = R.sim.racers, n = racers.length, T = R.track, buf = new Float32Array(N * n * F), tid = new Float32Array(N).fill(-99), ib = new Float32Array(N * IT * 3), ir = Array.from({ length: N * IT }, () => null), ix = new Map(racers.map((r, i) => [r.id, i]));
  let w = 0, naeste = 0, kand = null, bedst = null, lastT = 0; const skubbet = new Map(), maal = [];
  const cam = new THREE.PerspectiveCamera(50, 1, 0.3, 900), P = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3(), Q = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), fokus = [new THREE.Vector3()], fs = [0], st = racers.map(() => ({ idle: false, lookAt: null, wave: 0, cheer: 0, worry: 0 }));
  const K = { on: false, min: 25, blob: null, tekst: '', klar: null };

  /** Kaldes for hvert billede i løbet, når slæderne står på plads */
  K.optag = (t) => {
    if (K.on || t < naeste) return; naeste = t + HZ - 0.004; lastT = t; tid[w] = t;
    for (let i = 0; i < n; i++) {
      const r = racers[i], o = R.views.get(r.id), g = o.v.group, s = o.st, k = (w * n + i) * F, p = g.position, q = g.quaternion;
      buf[k] = p.x; buf[k + 1] = p.y; buf[k + 2] = p.z; buf[k + 3] = q.x; buf[k + 4] = q.y; buf[k + 5] = q.z; buf[k + 6] = q.w; buf[k + 7] = r.finished ? o.hs ?? r.ds : r.ds; buf[k + 8] = r.finished ? o.hx ?? r.dx : r.dx; buf[k + 9] = s.speed; buf[k + 10] = s.steer; buf[k + 11] = s.air; buf[k + 12] = s.vy; buf[k + 13] = s.trick; buf[k + 14] = s.stun; buf[k + 15] = s.kast; buf[k + 16] = s.skub; buf[k + 17] = r.dy; buf[k + 18] = s.y;
      buf[k + 19] = (s.grounded ? 1 : 0) | (s.duck ? 2 : 0) | (s.frozen ? 4 : 0) | (s.nitro ? 8 : 0) | (s.boost ? 16 : 0) | (s.shield ? 32 : 0) | (s.star ? 64 : 0) | (s.goose ? 128 : 0) | (s.happy ? 256 : 0);
    }
    const items = R.sim.items; for (let j = 0; j < IT; j++) { const it = items[items.length - 1 - j], k = w * IT + j; ir[k] = it || null; if (it) { ib[k * 3] = it.s; ib[k * 3 + 1] = it.x; ib[k * 3 + 2] = it.y || 0; } }
    w = (w + 1) % N; if (kand && t > kand.t + EFTER) gem();
  };
  /** Kopiér de billeder, øjeblikket består af, ud af ringen */
  function gem() {
    const k = kand; kand = null; if (!k) return; const idx = []; for (let j = 0; j < N; j++) { const m = (w + j) % N; if (tid[m] >= k.t - FOER && tid[m] <= k.t + EFTER) idx.push(m); } if (idx.length < K.min || tid[idx[idx.length - 1]] < k.t + 0.3) return;
    const L = idx.length, b = new Float32Array(L * n * F), items = []; idx.forEach((m, j) => { b.set(buf.subarray(m * n * F, (m + 1) * n * F), j * n * F); const l = []; for (let i = 0; i < IT; i++) { const q = ir[m * IT + i], o = (m * IT + i) * 3; if (q) l.push({ ...q, id: 'klip' + q.id, s: ib[o], x: ib[o + 1], y: ib[o + 2] }); } items.push(l); });
    bedst = { ...k, data: b, items, tid: idx.map((m) => tid[m]) };
  }
  /** Noget skete. a gjorde det, b blev ramt */
  K.sket = (art, a, b, x) => {
    if (K.on || !(art in POINT) || !b || T.loop(b.s) || T.loop(b.s + 9)) return; // kameraet i klippet kan ikke stå på hovedet
    const t = R.sim.t; a = a || b;
    if (art === 'skub') skubbet.set(b.id, { t, a }); if (art === 'crash') { const s = skubbet.get(b.id); if (s && t - s.t < 1.8) { art = 'skubcrash'; a = s.a; } x = TINGNAVN(x); }
    const folk = [a, b].filter((r, i, l) => r.kind !== 'bot' && l.indexOf(r) === i), mig = folk.filter((r) => r.kind === 'local').length; if (!folk.length) return; // kun øjeblikke med en, der spiller
    const p = POINT[art] + mig * 2 + (folk.length > 1 ? 2.5 : 0) + Math.random() * 2 - (sidst.art === art ? 4 : 0) + (b.s > T.finish * 0.7 ? 0.6 : 0);
    if (p > (kand?.p ?? -1) && p > (bedst?.p ?? -1)) kand = { art, a: ix.get(a.id), b: ix.get(b.id), x, t, p };
  };
  /** To over stregen lige efter hinanden */
  K.maal = (r) => { const o = maal[maal.length - 1]; maal.push(r); if (o && r.time - o.time < 0.35) K.sket('duel', o, r, Math.max(0.1, r.time - o.time).toFixed(1).replace('.', ',')); };

  // ---- afspilning
  let c = 0, ramt = false, foto = false, C = null, i0 = 0;
  K.start = () => {
    if (kand) gem(); if (!bedst) return false; const B = bedst; sidst.art = B.art; c = B.tid[0]; ramt = false; foto = !!K.blob; i0 = 0; K.on = true; K.tekst = TEKST[B.art](racers[B.a].name || 'Du', racers[B.b].name || 'Du', B.x); C = vinkel(B); return true;
  };
  const hent = (B, j, i, f) => B.data[(j * n + i) * F + f], find = (B, t) => { let j = 0; while (j < B.tid.length - 2 && B.tid[j + 1] < t) j++; return j; };
  /** Hvor kan kameraet stå, så intet er i vejen? */
  function vinkel(B) {
    const j = find(B, B.t + 0.1), s = hent(B, j, B.b, 7), x = hent(B, j, B.b, 8), sa = hent(B, j, B.a, 7), xa = hent(B, j, B.a, 8), par = B.a !== B.b && Math.abs(sa - s) < (B.art === 'duel' ? 13 : 6), hus = T.hus(s), inde = hus && x * hus.side > T.husVaeg(hus, s), fast = R.ents.filter((e) => Math.abs(e.s - s) < 14 && !['kage', 'gave', 'fartpil', 'rampe', 'trampolin', 'is'].includes(e.type));
    let best = null; for (const [ds, dx] of [[6.4, 1.6], [6.4, -1.6], [5.4, 3.4], [5.4, -3.4], [7.5, 0], [2.6, 5], [2.6, -5], [-5.6, 2.6], [-5.6, -2.6]]) {
      const cs = s + ds, cx = x + dx, W = T.halfWidth(cs) - 0.6; let fejl = Math.max(0, Math.abs(cx) - W) * 2 + (ds < 0 ? 1.6 : 0) + (Math.abs(ds) < 3 ? 0.8 : 0) + (B.art === 'kuglet' && ds > 3 ? 4 : 0); if (T.island(cs) > Math.abs(cx) - 0.6 || (T.island(s) > 0 && cx * x < 0)) fejl += 9; if (inde && cx * hus.side < T.husVaeg(hus, s) + 0.5) fejl += 6; else if (!inde && T.hus(cs) && cx * T.hus(cs).side > T.husVaeg(T.hus(cs), cs) - 0.6) fejl += 6;
      for (const e of fast) { const u = clamp(((e.s - s) * ds + ((e.x || 0) - x) * dx) / (ds * ds + dx * dx), 0, 1), d = Math.hypot(e.s - s - ds * u, (e.x || 0) - x - dx * u) - (e.w || 0) * 0.4; if (u > 0.12 && d < 1.7) fejl += (1.7 - d) * 5; }
      if (!best || fejl < best.fejl) best = { fejl, ds, dx }; }
    return { ...best, par, midt: par ? (xa - x) * 0.5 : 0, smidt: par ? (sa - s) * 0.5 : 0, bred: (par ? Math.hypot(sa - s, xa - x) : 0) + (B.art === 'kuglet' ? 7 : B.art === 'duel' ? 2 : 0) };
  }
  function kamera(B, aspect) {
    const j = i0, k = clamp((c - B.tid[j]) / Math.max(1e-3, B.tid[j + 1] - B.tid[j]), 0, 1), v = (f) => lerp(hent(B, j, B.b, f), hent(B, j + 1, B.b, f), k), s = v(7), x = v(8), smal = clamp(1.1 / aspect, 1, 1.9), u = clamp((c - B.tid[0]) / (B.tid[B.tid.length - 1] - B.tid[0]), 0, 1), z = (1.12 - 0.16 * u) * (0.72 + 0.28 * smal) + C.bred * 0.07 * smal;
    const dx = C.dx * z + (u - 0.5) * 0.9 * Math.sign(C.dx || 1); const cs = s + C.smidt + C.ds * z, W = T.halfWidth(cs) + 0.2; T.toWorld(cs, clamp(x + C.midt + dx, -W, W), v(17) * 0.5 + 2.1 + 0.5 * smal, cam.position);
    P.set(v(0), v(1) + 1, v(2)); if (C.par) { Q.set(lerp(hent(B, j, B.a, 0), hent(B, j + 1, B.a, 0), k), lerp(hent(B, j, B.a, 1), hent(B, j + 1, B.a, 1), k) + 1, lerp(hent(B, j, B.a, 2), hent(B, j + 1, B.a, 2), k)); P.lerp(Q, 0.5 * (B.art === 'duel' ? 1 : clamp((10 - Q.distanceTo(P)) / 3, 0, 1))); }
    cam.aspect = aspect; cam.fov = 44; cam.up.set(0, 1, 0); cam.lookAt(P); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); fokus[0].copy(P); fs[0] = s;
  }
  /** Står slæden lige foran linsen, eller midt mellem kameraet og den, det handler om? Så dækker den for det hele */
  function fri(p, r2) { V.subVectors(p, cam.position); const d2 = V.lengthSq(); if (d2 < r2) return false; if (r2 < 10) return true; U.subVectors(P, cam.position); const l = U.length(), u = V.dot(U) / l; return u < 0 || u > l - 2.2 || d2 - u * u > 2.6; }
  function stil(B, d) { // alle på den plads, de havde
    i0 = find(B, c); const k = clamp((c - B.tid[i0]) / Math.max(1e-3, B.tid[i0 + 1] - B.tid[i0]), 0, 1), A = i0 * n * F, Z = (i0 + 1) * n * F, b = B.data;
    for (let i = 0; i < n; i++) { const g = R.views.get(racers[i].id).v, a = A + i * F, z = Z + i * F, s = st[i], L = (f) => lerp(b[a + f], b[z + f], k), hop = Math.abs(b[a + 7] - b[z + 7]) > 4; const e = hop ? 0 : k;
      g.group.position.set(lerp(b[a], b[z], e), lerp(b[a + 1], b[z + 1], e), lerp(b[a + 2], b[z + 2], e)); q0.fromArray(b, a + 3); q1.fromArray(b, z + 3); g.group.quaternion.copy(q0.slerp(q1, e)); g.group.visible = i === B.b || fri(g.group.position, i === B.a ? 9 : 20); if (g.labelSprite) g.labelSprite.visible = racers[i].kind !== 'local' && (i === B.a || i === B.b) && g.group.position.distanceToSquared(cam.position) > 36;
      s.speed = L(9); s.steer = L(10); s.air = L(11); s.vy = L(12); s.trick = L(13); s.stun = L(14); s.kast = L(15); s.skub = L(16); s.y = L(18); const m = b[a + 19] | 0; s.grounded = !!(m & 1); s.duck = !!(m & 2); s.frozen = !!(m & 4); s.nitro = !!(m & 8); s.boost = !!(m & 16); s.shield = !!(m & 32); s.star = !!(m & 64); s.goose = !!(m & 128); s.happy = m & 256 ? 1 : 0; g.update(d, s); }
    R.iv.sync(B.items[i0], c, d, null);
  }
  function smaek(B, stille) { // selve øjeblikket
    ramt = true; const g = R.views.get(racers[B.b].id).v.group; Q.copy(g.position); Q.y += 0.8; R.fx.burst(SNE[B.art] || 'splat', Q); if (B.art in { fryse: 1, glid: 1, gaasland: 1, groed: 1, skub: 1, kuglet: 1, drys: 1, bump: 1 }) R.tm.vis(B.art, g); if (!stille) audio.sfx(LYD[B.art] || 'traf', { vol: 0.9 });
  }
  function verden(d) { for (const o of R.world.huse || []) o.tag.visible = false; R.world.update(d, c, [cam]); R.ev.update(c, d, fs); R.fx.update(d, fokus); R.tm.update(d); }
  /** Billedet: samme øjeblik i fast størrelse, med overskrift og ramme */
  function knips(B) {
    foto = true; const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); if (!g) return;
    try { renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); kamera(B, W / H); R.tm.kamera(-1, cam); renderer.render(R.scene, cam); g.drawImage(renderer.domElement, 0, 0, W, H); } catch { return; } finally { tegnIgen(); }
    const tekst = K.tekst, gr = g.createLinearGradient(0, H - 420, 0, H); gr.addColorStop(0, '#0a254500'); gr.addColorStop(0.55, '#0a2545cc'); gr.addColorStop(1, '#0a2545f2'); g.fillStyle = gr; g.fillRect(0, H - 420, W, 420);
    let px = 84, l; for (; px > 44; px -= 6) { g.font = `400 ${px}px "Lilita One", ui-rounded, system-ui, sans-serif`; l = ['']; for (const o of tekst.split(' ')) { const p = l[l.length - 1]; if (p && g.measureText(p + ' ' + o).width > W - 130) l.push(o); else l[l.length - 1] = p ? p + ' ' + o : o; } if (l.length < 3) break; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; l.forEach((s, i) => { const y = H - 80 - (l.length - 1 - i) * px * 1.12; g.lineWidth = 16; g.strokeStyle = '#0a2545'; g.strokeText(s, W / 2, y); g.fillStyle = '#fff'; g.fillText(s, W / 2, y); });
    const slut = () => { g.lineWidth = 28; g.strokeStyle = '#fff'; g.strokeRect(14, 14, W - 28, H - 28); cv.toBlob((b) => { K.blob = b; if (b) K.klar?.(b); }, 'image/jpeg', 0.88); }, im = new Image();
    im.onload = () => { const w = 420, h = w * (im.height / im.width || 0.3); g.drawImage(im, 50, 46, w, h); slut(); }; im.onerror = slut; im.src = 'data:image/svg+xml,' + encodeURIComponent(logo(false).replace(/^<svg /, '<svg xmlns="http://www.w3.org/2000/svg" width="840" '));
  }
  /** Ét billede af klippet. Svarer false, når det er slut */
  K.frame = (dt) => {
    const B = bedst, fart = c < B.t - 0.3 ? 0.95 : c < B.t + 0.45 ? 0.28 : 0.75, d = Math.min(dt, 0.05) * fart; c += d; if (c >= B.tid[B.tid.length - 1]) return false;
    kamera2(B, d); if (!ramt && c >= B.t) smaek(B); if (!foto && c >= B.t + 0.16) knips(B);
    const W = innerWidth, H = innerHeight; kamera(B, W / H); renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); R.tm.kamera(-1, cam); renderer.render(R.scene, cam); return true;
  };
  const kamera2 = (B, d) => { i0 = find(B, c); kamera(B, innerWidth / innerHeight); stil(B, d); verden(d); };
  /** Slut eller sprunget over: tag billedet, hvis det mangler, og stil alt tilbage */
  K.slut = () => { if (!K.on) return; const B = bedst; if (!foto) { c = B.t + 0.1; kamera2(B, 0.001); if (!ramt) smaek(B, true); R.fx.update(0.12, fokus); R.tm.update(0.15); knips(B); } K.on = false; R.iv.sync([], c, 0, null); };
  Object.defineProperty(K, 'har', { get: () => !!(bedst || kand) });
  return K;
}
