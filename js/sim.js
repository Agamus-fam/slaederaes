// Spillets regler: fart, hop, dukke, sammenstød, genstande, computermodstandere. Ingen grafik her.
import { OB, ITEMS, entityX, clamp, lerp, rng } from './defs.js';
import { bue } from './forloeb.js';

export const DT = 1 / 60;
const G = 24, JUMP = 8.9, BASE = 22;
const NITRO = 2.2, TRICK = 0.62, FROZEN = 1.4;
/** Så længe ligger man ned efter et styrt */
export const STUN = 1.3;

const wid = (e, o, tr) => (e.type === 'snor' ? tr.halfWidth(e.s) * 2 : e.w || o.w); // tøjsnoren går altid helt over vejen
export function makeRacer(o) {
  return { id: '', name: '', char: 'nisse', sled: 'klassisk', color: '#fff', kind: 'bot', helper: false, skill: 0.5,
    s: 5, x: 0, y: 0, speed: 0, vx: 0, vy: 0, steer: 0, grounded: true, duck: false, duckT: 0, jumpBuf: 0, coyote: 0, air: 0,
    stunT: 0, frozenT: 0, boostT: 0, nitroT: 0, nitroBuf: 0, itemBuf: 0, tank: 0.4, shieldT: 0, starT: 0, gooseT: 0, groedT: 0, ryst: 0, slipT: 0, invulnT: 0, trickT: 0, tricks: 0, flying: false, opT: 0,
    item: null, rollT: 0, cookies: 0, finished: false, time: 0, place: 1, ptr: 0, hit: null, fare: -9, gribS: -9, gribT: 0, skubT: 0, retur: null, baalT: 1.5, done: new Map(), hintKind: null,
    ai: { x: 0, next: 0, jump: false, duck: 0, itemAt: 0 }, ...o };
}

const PACE = [0.97, 0.99, 1.005]; // computernes egen fart ved rolig, frisk og vild
export class Sim {
  /** emit(kind, racer, data): hændelser til lyd, effekter og netværk */
  constructor(track, entities, seed, emit, level = 1) {
    this.level = level; this.pace = [0.9, 1.01, 1.13][level] ?? 1;
    this.track = track; track.pace = this.pace; this.ents = entities.slice().sort((a, b) => a.s - b.s); this.emit = emit || (() => {});
    this.t = 0; this.racers = []; this.items = []; this.nextItem = 1; this.rand = rng(seed ^ 0x51ed); this.seed0 = Math.abs(seed | 0) % 5; this.order = [];
    this.leadS = 0; this.humanS = 0; this.idTag = Math.floor(Math.random() * 1e6);
  }
  add(o) { const r = makeRacer(o); this.racers.push(r); this.order.push(r); return r; }

  /** inputs: Map(racer.id -> {steer,jump,duck,item}) for dem vi selv styrer */
  step(inputs, own) {
    const dt = DT; this.t += dt; const t = this.t;
    let lead = 0, human = 0;
    for (const r of this.racers) { if (r.s > lead) lead = r.s; if (r.kind !== 'bot' && r.s > human) human = r.s; }
    this.leadS = lead; this.humanS = human; for (const r of this.racers) { r.ps = r.s; r.px = r.x; r.py = r.y; }
    for (const r of this.racers) if (own(r)) this.stepRacer(r, inputs.get(r.id), dt, t);
    this.bump(own); this.stepItems(own, dt, t); this.rank();
  }

  stepRacer(r, inp, dt, t) {
    const tr = this.track;
    if ((r.stunT > 0 && r.stunT <= dt) || (r.frozenT > 0 && r.frozenT <= dt)) if (!r.finished) { r.opT = r.helper ? 1.1 : 3.4; this.emit('op', r); } // på benene igen: slæden skal først have fart på
    for (const k of ['stunT', 'frozenT', 'boostT', 'nitroT', 'shieldT', 'starT', 'gooseT', 'groedT', 'slipT', 'invulnT', 'skubT', 'gribT', 'baalT', 'opT', 'jumpBuf', 'coyote', 'duckT']) if (r[k] > 0) r[k] = Math.max(0, r[k] - dt);
    if (r.rollT > 0) { r.rollT -= dt; if (r.rollT <= 0) { r.rollT = 0; r.item = r.next || this.pickItem(r); r.next = null; } }
    const ctl = this.control(r, inp, t);
    const out = r.stunT > 0 || r.frozenT > 0;
    let steer = out ? 0 : ctl.steer;
    if (r.finished) steer = clamp(-r.x * 0.2 + (r.place - 4) * 0.25, -1, 1);
    r.steer += (steer - r.steer) * Math.min(1, dt * 14);
    const star = r.starT > 0;

    // fart
    let target = BASE + clamp((tr.faldAt(r.s) - 0.13) * 25, -2.5, 13) + Math.min(r.cookies, 10) * 0.13;
    if (r.duck && r.grounded) target += 1.1;
    const behind = clamp((this.leadS - r.s - 12) / 150, 0, 1);
    if (r.kind === 'bot') {
      target *= 0.93 + r.skill * 0.05; target *= this.pack(r, t);
    } else target *= 1 + behind * (r.helper ? 0.12 : 0.03);
    if (this.slip(r)) target += 1.2; if (r.husInd) target += 0.8; // glat trægulv: huset er en genvej
    if (r.gooseT > 0) target *= r.helper ? 0.86 : 0.78;
    if (r.groedT > 0) { target *= r.helper ? 0.84 : 0.74; const v = Math.abs(r.vx) > 2.4 ? Math.sign(r.vx) : 0; if (v && v !== r.ryst) { if (r.ryst) r.groedT = Math.max(0.01, r.groedT - 0.9); r.ryst = v; } } // sving fra side til side, så ryger grøden af
    r.medvind = 0; if (r.grounded || r.y < 0.3) { // banens egen måde at give fart på. Aldrig et træk til siden
      const st = tr.strom(r.s); if (st !== null && Math.abs(r.x - st) < 2.3) { target += 5; r.medvind = 1; }
      if (tr.skaal) { const c = tr.curvature(r.s), u = Math.abs(c) > 0.004 ? clamp(-Math.sign(c) * r.x / Math.max(1, tr.halfWidth(r.s) - 1), 0, 1) : 0; if (u > 0.25) { target += 6.5 * u * Math.min(1, Math.abs(c) / 0.011); r.medvind = u > 0.55 ? 2 : 0; } }
      const b = r.x < 0 ? tr.boelge(r.s, t) : null; if (b !== null && b > -6.5 && b < 2.5) { r.medvind = 3; target = Math.max(target, 30.5); } }
    if (r.medvind !== (r.medvindF || 0)) { if (r.medvind && t - (r.medvindT ?? -9) > 1.2) this.emit('medvind', r, { slags: r.medvind }); if (r.medvindF) r.medvindT = t; r.medvindF = r.medvind; }
    target *= this.pace; let k = r.medvind ? 2.6 : r.opT > 0 ? (r.helper ? 0.6 : 0.34) : tr.faldAt(r.s) > 0.35 ? 1.9 : 1.1;
    if (r.nitroT > 0) { target += 14 * this.pace; k = 6.5; } else if (r.boostT > 0) { target += 9 * this.pace; k = 4.5; }
    if (star) { target = 36 * this.pace; k = 5; }
    if (r.stunT > 0) { target = r.helper ? 7 : 4; k = 3; }
    if (r.frozenT > 0) { target = r.helper ? 6 : 4; k = 4; }
    const lp = tr.loop(r.s); if (lp) { target = Math.max(target, 24 * this.pace); k = Math.max(k, 2.4); } if (lp !== (r.loop || null)) { r.loop = lp; if (lp) { r.loopT = t; this.emit('loop', r); } else if (!r.finished && t - (r.loopT ?? t) > 1) { r.boostT = Math.max(r.boostT, 0.8); this.emit('loopud', r); } } // farten holder en oppe hele vejen rundt, også efter et styrt
    if (r.finished) { target = Math.max(0, (tr.length - 22 - r.place * 2.2 - r.s) * 0.9); k = 2.2; }
    r.speed += (target - r.speed) * (1 - Math.exp(-k * dt));

    // sidelæns
    const grip = r.slipT > 0 && !star ? 1.3 : r.grounded ? 10 : 5.5;
    if (r.skubT > 0) r.vx *= Math.exp(-2.2 * dt); else // skubbet af en anden: et øjeblik uden styring
    // ingen usynlige kræfter: slæden bliver i sit spor, også i sving
    // med en finger følger slæden den tæt; med taster bygges svinget op
    if (inp && inp.goal !== null && inp.goal !== undefined && !out && !r.finished) { const g = r.slipT > 0 && !star ? 1.6 : r.grounded ? 24 : 12; r.vx += (Math.tanh((inp.goal - r.x) * 11 / 12.5) * 12.5 - r.vx) * (1 - Math.exp(-g * dt)); }
    else if (inp && !out && !r.finished) { const g = r.slipT > 0 && !star ? 1.6 : !r.grounded ? 9 : Math.abs(ctl.steer * 13) < Math.abs(r.vx) ? 15 : 14; r.vx += (ctl.steer * 13 - r.vx) * (1 - Math.exp(-g * dt)); } // taster og joystick: svinget slutter, når man slipper
    else r.vx += (r.steer * 13 - r.vx) * (1 - Math.exp(-grip * dt));
    const ps = r.s; r.s += r.speed * dt; r.x += r.vx * dt;
    const W = tr.halfWidth(r.s) - 0.95;
    if (Math.abs(r.x) > W) { r.x = clamp(r.x, -W, W); if (r.vx * r.x > 0) { r.vx *= -0.15; } if (r.grounded && !r.finished) r.speed -= r.speed * 0.18 * dt; }

    // ramt noget stort: slæden bliver stående foran og skubbes blødt til den nærmeste frie side, aldrig igennem
    if (r.hit) { const e = r.hit, o = OB[e.type], half = wid(e, o, tr) / 2 + 0.8, ex = entityX(e, t), front = e.s - o.d / 2 - 0.7;
      if (r.starT > 0 || r.finished || Math.abs(r.x - ex) >= half || r.s > e.s + o.d / 2 + 0.6) r.hit = null; else {
        const L = ex - half, Rr = ex + half, is = tr.island(e.s), ok = (x) => Math.abs(x) <= W && (is <= 0 || Math.abs(x) > is + 0.95), l = ok(L), h = ok(Rr), to = l && (!h || r.x < ex) ? L - 0.05 : h ? Rr + 0.05 : r.x < ex ? L : Rr;
        if (ps <= front + 1.2) { r.s = Math.min(r.s, Math.max(front, ps - 6 * dt)); r.speed = Math.min(r.speed, 5); } r.opT = Math.max(r.opT, r.helper ? 0.8 : 2.2); const sk = r.helper ? 7 : r.stunT > 0 ? 0 : 3.6; r.x += clamp(to - r.x, -sk * dt, sk * dt); r.vx = 0; } }

    // øen i en vejgaffel: man glider blødt ned langs siden, aldrig et styrt
    const isl = tr.island(r.s);
    if (isl > 0) { const v = isl + 0.95; if (Math.abs(r.x) < v) { const d = r.x > 0.05 || (r.x > -0.05 && r.steer >= 0) ? 1 : -1; r.x += d * Math.min(v - Math.abs(r.x), 16 * dt + 0.02); if (r.vx * d < 0) r.vx = 0; } }

    // genvejshuse: væggen er fast, og man glider blødt ind ad porten eller udenom
    { const h = tr.hus(r.s); if (h !== (r.husH || null)) { if (!h && r.husInd) this.emit('husud', r); r.husH = h; r.husInd = !!h && r.x * h.side > tr.husVaeg(h, r.s); if (r.husInd) this.emit('husind', r); }
      if (h) { const v = tr.husVaeg(h, r.s), a = r.x * h.side, til = r.husInd ? Math.max(a, v + 1) : Math.min(a, v - 1); if (til !== a) { r.x += h.side * clamp(til - a, -14 * dt, 14 * dt); if (r.vx * h.side * (til - a) < 0) r.vx = 0; } } }

    // faste platforme må man ikke køre igennem
    for (const p of tr.platforms) {
      if (r.s < p.s0 - (p.rampIn || 0) || r.s > p.s1) continue;
      if (p.solid === false) continue;
      const h = tr.platformY(p, r.s, clamp(r.x, p.x0, p.x1));
      if (h === null || r.y > h - 0.7 || r.x < p.x0 - 0.7 || r.x > p.x1 + 0.7) continue;
      const left = p.x0 - 0.75, right = p.x1 + 0.75, canL = left > -W, canR = right < W;
      const goL = canL && (!canR || r.x < (p.x0 + p.x1) / 2);
      if (ps < p.s0 && !p.rampIn && r.x > p.x0 && r.x < p.x1) this.crash(r, 'crash');
      const to = goL ? left : canR ? right : r.x; r.x += clamp(to - r.x, -9 * dt, 9 * dt); if (r.vx * (to - r.x) < 0) r.vx = 0; // glider langs kanten, bliver aldrig kastet
    }

    // op og ned
    for (const p of tr.toppe) if (ps < p.s && r.s >= p.s && r.grounded && !out && !r.finished) { r.svaev = !!tr.course.svaev; const q = bue(p, r.speed, r.svaev); this.launch(r, q.v, 'bakketop', q.g); }
    for (const p of tr.bumps) if (ps < p.s && r.s >= p.s && r.grounded && !out && !r.finished) { const q = bue(p, r.speed); this.launch(r, q.v, 'bump', q.g); break; } // rampen kaster slæden op, og vejen falder væk under den
    // kløften i broen: man bliver altid sendt over, og farten slipper ikke op undervejs
    for (const p of tr.spring) { if (ps < p.s && r.s >= p.s && r.s < p.s + 6 && !r.finished) { r.speed = Math.max(r.speed, 23); r.grounded = true; r.y = Math.max(0, r.y); this.launch(r, Math.max(9.6, G * (p.s1 - p.s + 7) / r.speed / 2), 'kloeft'); } else if (r.s >= p.s && r.s < p.s1 + 1 && !r.finished) { r.speed = Math.max(r.speed, 23); if (r.y < 0.3) { r.y = 0.3; r.vy = Math.max(r.vy, 0); r.grounded = false; } } }
    // en snebold lige ved en: et tryk griber den i stedet for at hoppe, medmindre der også er noget at hoppe over
    if (ctl.jump && !out && !r.finished) { if (t - r.gribS < 0.1 && r.hintKind !== 'jump' && !this.hopNu(r, t)) r.gribT = 0.9; else r.jumpBuf = 0.16; }
    if (r.retur && t > r.retur.t) this.kastRetur(r);
    const g = tr.groundY(r.s, r.x, r.y);
    if (r.grounded) { if (g >= r.y - 0.4) { r.y = g; r.coyote = 0.1; } else { r.grounded = false; r.vy = 0; } }
    if (r.jumpBuf > 0 && (r.grounded || r.coyote > 0) && r.vy <= 0.01) {
      r.vy = JUMP; r.grounded = false; r.jumpBuf = 0; r.coyote = 0; r.duckT = 0; this.emit('hop', r);
    } else if (r.jumpBuf > 0 && !r.grounded && r.flying && r.trickT <= 0 && r.vy > -9) {
      r.trickT = TRICK; r.tricks++; r.jumpBuf = 0; this.fyld(r, 0.2); this.emit('trick', r);
    }
    if (!r.grounded) {
      const dal = r.flying ? tr.bumpAt(ps) - tr.bumpAt(r.s) : 0; r.vy -= (r.flying ? r.tyngde || G : G) * dt; r.y += r.vy * dt + dal; // i luften tegner man en ren bue hen over ramperne, uanset hvad vejen gør nedenunder
      const g2 = tr.groundY(r.s, r.x, r.y - r.vy * dt);
      if (r.y <= g2 && r.vy <= 0) {
        r.y = g2; r.grounded = true; const hard = r.vy + dal / dt < -11; r.vy = 0; this.emit('land', r, { hard });
        if (r.tricks > 0) { r.boostT = Math.max(r.boostT, 0.55 + 0.35 * r.tricks); this.emit('boost', r); }
        r.tricks = 0; r.flying = r.svaev = false; r.trickT = 0;
      }
    }
    if (r.trickT > 0) r.trickT = Math.max(0, r.trickT - dt);
    r.air = Math.max(0, r.y - tr.groundY(r.s, r.x, r.y));
    const wasDuck = r.duck; if (ctl.duck && !out) { if (!r.grounded && !r.flying) r.vy = Math.min(r.vy, -7); r.duckT = 0.18; }
    r.duck = r.duckT > 0; if (r.duck && !wasDuck) this.emit('duk', r);

    this.collide(r, t);
    if (r.finished) { if ((ctl.item || ctl.jump) && r.kind !== 'bot') this.kastBaal(r); return; }
    if (ctl.item && r.item) r.itemBuf = 1.6; if (r.itemBuf > 0) { r.itemBuf -= dt; if (r.item && !out && !r.finished) { r.itemBuf = 0; this.useItem(r); } } // et tryk, mens man ligger ned, bliver husket
    this.fyld(r, dt / 60); if (ctl.nitro && r.tank >= 1) r.nitroBuf = 1.6; if (r.nitroBuf > 0) { r.nitroBuf -= dt; if (this.nitro(r)) r.nitroBuf = 0; } // trykker man, mens man ligger ned, kommer nitroen, så snart man er oppe
    if (!r.finished && r.s >= tr.finish) { r.finished = true; r.time = t - (r.s - tr.finish) / Math.max(5, r.speed); r.starT = r.boostT = r.nitroT = 0; this.rank(); this.emit('maal', r); }
  }

  slip(r) { for (const o of this.racers) if (o !== r) { const d = o.s - r.s; if (d > 2.5 && d < 9 && Math.abs(o.x - r.x) < 1.2) return true; } return false; }

  /** Hver computer kører sit eget løb med sin egen fart. Kører man godt, kører man fra dem. Kun hvis nogen er ved at forsvinde, giver feltet lidt efter. */
  pack(r, t) {
    const H = this.racers.filter((o) => o.kind !== 'bot'); if (!H.length) return 1; const q = r.seed || 1, h = H[q % H.length]; if (h.finished || r.finished) return 1;
    const B = this.racers.filter((o) => o.kind === 'bot'), i = B.indexOf(r), d = r.s - h.s; // d: hvor langt computeren er foran mennesket
    const form = Math.sin(t * (0.16 + (q % 5) * 0.025) + i * 2.1 + (q % 7)) * 0.03; // gode og dårlige stræk, så der byttes plads
    const fart = PACE[this.level] + [0, -0.018, -0.008, -0.03, -0.014, -0.036, -0.024][i % 7] + (r.skill - 0.5) * 0.02 - (h.helper ? 0.055 : 0) + form;
    const vent = clamp((d - (h.helper ? 2 : 38) - (i % 3) * 8) / 160, 0, h.helper ? 0.25 : 0.1); // for langt foran: vent lidt på den bagved
    const hent = clamp((-d - (B.length > 1 ? 42 : 34) - (i % 4) * 9) / 200, 0, 0.09); // en føring er til at mærke, men de slipper ikke helt
    // på skift sætter én af dem et angreb ind på den, der fører: føringen skal forsvares, men aldrig mod alle på én gang
    const angreb = t > 14 && t % 21 < 9 && Math.floor(t / 21) % B.length === i && d < 2 ? clamp((4 - d) / 260, 0, 0.075) : 0;
    return fart - vent + Math.max(hent, angreb);
  }
  first(s) { let a = 0, b = this.ents.length; while (a < b) { const m = (a + b) >> 1; if (this.ents[m].s < s) a = m + 1; else b = m; } return a; }

  collide(r, t) {
    if (r.finished) return; const E = this.ents;
    for (let i = this.first(r.s - 7); i < E.length && E[i].s < r.s + 7; i++) {
      const e = E[i], o = OB[e.type]; const hard = o.effect === 'crash' || o.effect === 'smash';
      if (Math.abs(e.s - r.s) > o.d / 2 + (hard ? 0.65 : 0.9)) continue;
      if (Math.abs(entityX(e, t) - r.x) > wid(e, o, this.track) / 2 + (hard ? 0.35 : 0.75)) continue;
      const ey = e.y || 0, top = r.y + (r.duck ? 0.8 : 1.6); if (top < ey + o.y0 || r.y > ey + o.y1 - (hard ? 0.15 : 0)) continue;
      const last = r.done.get(e.id); if (last !== undefined && t - last < 6) continue;
      if (hard && r.invulnT > 0 && r.starT <= 0) continue;
      const need = o.effect === 'boost' || o.effect === 'ramp' || o.effect === 'bounce' || o.effect === 'slip';
      if (need && !r.grounded && !(o.effect === 'bounce' && r.vy < 0)) continue;
      r.done.set(e.id, t);
      switch (o.effect) {
        case 'cookie': r.cookies++; this.fyld(r, 1 / 28); this.emit('kage', r, { e }); break;
        case 'gift': if (!r.item && r.rollT <= 0) r.rollT = 0.9; else this.fyld(r, 0.2); this.emit('gave', r, { e }); break;
        case 'boost': r.boostT = Math.max(r.boostT, 1.15); this.emit('fart', r); break;
        case 'ramp': this.launch(r, 12.6, 'rampe'); r.boostT = Math.max(r.boostT, 0.35); break;
        case 'bounce': this.launch(r, e.type === 'hvirvel' ? 15 : 17.5, 'trampolin'); break;
        case 'blade': this.fyld(r, 0.05); this.emit('blade', r, { e }); if (e.skjul === 'gave') { if (!r.item && r.rollT <= 0) r.rollT = 0.9; else this.fyld(r, 0.2); this.emit('gave', r, { e }); } else if (e.skjul === 'fart') { r.boostT = Math.max(r.boostT, 1.15); this.emit('fart', r); } else { r.cookies += 2; this.fyld(r, 0.07); this.emit('kage', r, { e }); } break;
        case 'slip': if (r.starT <= 0) { r.slipT = 1; this.emit('glid', r); } break;
        case 'smash': this.emit('smash', r, { e }); if (r.starT <= 0 && r.shieldT <= 0) { r.speed *= 0.5; r.opT = Math.max(r.opT, r.helper ? 0.3 : 0.9); r.invulnT = 0.7; } break;
        case 'crash':
          if (r.starT > 0) { this.emit('smash', r, { e }); break; }
          if (r.invulnT <= 0 && r.shieldT <= 0) { if (o.avoid === 'side') r.hit = e; else if (o.avoid === 'jump' && r.grounded) { r.vy = 5.5; r.grounded = false; } } this.crash(r, 'crash', e); break;
      }
    }
  }
  launch(r, v, kind, g = 0) { r.vy = v; r.tyngde = g; r.grounded = false; r.flying = true; r.tricks = 0; r.duckT = 0; this.emit(kind, r); }
  crash(r, kind, e) {
    if (r.invulnT > 0 || r.starT > 0) return;
    if (r.shieldT > 0) { r.shieldT = 0; r.invulnT = 1; this.emit('skjoldvaek', r, { e }); return; }
    const f = r.helper ? 0.6 : 1;
    this.tab(r, 4); r.stunT = STUN * f; r.invulnT = 1.6 + STUN * f; r.speed *= r.helper ? 0.55 : 0.35; r.boostT = r.nitroT = 0; r.trickT = 0; r.tricks = 0; this.emit(kind, r, { e });
  }
  /** Nogle af kagerne ryger af slæden, når man bliver ramt */
  tab(r, n) { n = Math.min(r.cookies, r.helper ? 1 : n); if (n > 0) { r.cookies -= n; this.emit('tabt', r, { n }); } }
  freeze(r) {
    if (r.starT > 0 || r.invulnT > 0 || r.finished) return; if (r.shieldT > 0) { r.shieldT = 0; r.invulnT = 1; this.emit('skjoldvaek', r); return; }
    r.frozenT = r.helper ? FROZEN * 0.6 : FROZEN; r.invulnT = 3.2; r.boostT = r.nitroT = 0; this.tab(r, 3); this.emit('fryse', r);
  }

  // ---- genstande
  pickItem(r) {
    const n = Math.max(2, this.racers.length), p = (r.place - 1) / (n - 1), q = Math.random();
    // et menneske, der ligger bagefter, får noget at hive den forreste ned med: gåsen, når der er langt, ellers snebolden
    if (r.kind !== 'bot' && r.place > 1 && !this.order[0].finished) { const langt = this.order[0].s - r.s > 30; const naer = this.foran(r, 70);
      return langt ? (q < 0.32 ? 'gaas' : q < 0.5 && naer ? 'bytte' : q < 0.62 && naer ? 'kugle' : q < 0.82 ? 'nordlys' : 'kakao') : q < 0.24 ? 'snebold' : q < 0.44 ? 'groed' : q < 0.6 ? 'kugle' : q < 0.74 ? 'bytte' : q < 0.82 ? 'gaas' : q < 0.91 ? 'nordlys' : 'kakao'; }
    if (this.level === 0) return q < 0.34 ? 'kakao' : q < 0.58 ? 'troje' : q < 0.72 || r.kind === 'bot' ? (p > 0.4 ? 'nordlys' : 'kakao') : 'snebold'; // rolig: næsten kun gaver der hjælper
    if (p < 0.15) return q < 0.4 ? 'is' : q < 0.75 ? 'troje' : 'kakao';
    if (p < 0.6) return q < 0.2 ? 'snebold' : q < 0.34 ? 'groed' : q < 0.62 ? 'kakao' : q < 0.78 ? 'troje' : q < 0.92 ? 'is' : 'gaas';
    return q < 0.3 ? 'nordlys' : q < 0.55 ? 'kakao' : q < 0.66 ? 'snebold' : q < 0.75 ? 'groed' : q < 0.85 ? 'kugle' : 'gaas';
  }
  /** Den nærmeste foran, højst m meter væk */
  foran(r, m) { let b = null; for (const o of this.racers) if (o !== r && !o.finished && o.s > r.s + 1 && o.s - r.s < m && (!b || o.s < b.s)) b = o; return b; }
  /** Nitrotanken fyldes af pebernødder og tricks, og ganske langsomt af sig selv, så alle når at bruge den */
  fyld(r, v) { if (r.finished || r.nitroT > 0 || r.tank >= 1) return; r.tank = Math.min(1, r.tank + v); if (r.tank >= 1) this.emit('nitroklar', r); }
  nitro(r) { if (r.tank < 1 || r.finished || r.stunT > 0 || r.frozenT > 0 || r.starT > 0) return false; r.tank = 0; r.nitroT = NITRO; this.emit('nitro', r); return true; }
  /** Hvem rammer min gave lige nu? Snebolden flyver frem, og er der ingen foran, kastes den bagud */
  target(r) {
    if (r.item === 'gaas') return this.order.find((o) => !o.finished && o !== r && o.s > r.s) || null; if (r.item === 'bytte') return this.foran(r, 90); if (r.item !== 'snebold' && r.item !== 'groed') return null;
    let f = null, fd = 50, b = null, bd = 40; for (const o of this.racers) if (o !== r && !o.finished) { const d = o.s - r.s; if (d > 1 && d < fd) { fd = d; f = o; } else if (d < -2 && -d < bd) { bd = -d; b = o; } } return f || b;
  }
  /** Noget ramte: ejeren af den ramte slæde afgør det, de andre skærme ser kun sneen */
  hit(r, it, own, f) { const pos = { s: it.s, x: it.x, y: it.y }; if (!own(r)) { this.emit('traf', r, { it: it.kind, ...pos }); return; } const hv = r.starT > 0 ? 'blok' : r.shieldT > 0 ? 'skjoldvaek' : r.invulnT > 0 && it.kind !== 'gaas' ? 'blok' : f(r); if (hv === 'skjoldvaek') { r.shieldT = 0; r.invulnT = Math.max(r.invulnT, 1); this.emit('skjoldvaek', r); } this.emit('ramt', r, { by: it.by, hv, it: it.kind, id: it.id, ...pos }); }
  /** Byttegaven: slæden står med ét på en andens plads */
  flyt(r, p) { if (r.finished) return; r.s = r.ps = clamp(p.s, 0, this.track.finish - 5); r.x = r.px = p.x; r.y = r.py = Math.max(p.y, this.track.groundY(r.s, p.x, p.y)); r.vx = 0; r.speed = Math.max(r.speed, p.speed || 0); r.hit = null; r.invulnT = Math.max(r.invulnT, 1.4); r.ai.next = 0; r.skubT = 0; r.byttet = this.t; r.husH = undefined; r.husInd = false; }
  remove(id) { const i = this.items.findIndex((q) => q.id === id && q.kind !== 'kugle'); if (i >= 0) this.items.splice(i, 1); }
  useItem(r) {
    let k = r.item; const maal = this.target(r); r.item = null; let ev = null; const id = `${this.idTag}-${this.nextItem++}`;
    if (k === 'bytte') { if (!maal) k = 'troje'; else ev = { k, id, by: r.id, to: maal.id, s: r.s, x: r.x, y: r.y }; }
    if (k === 'gaas') { const l = this.order.find((o) => !o.finished && o !== r && o.s > r.s); if (!l) k = 'troje'; else ev = { k, id, by: r.id, to: l.id, s: r.s, x: r.x, y: r.y }; }
    if (k === 'kakao') { r.boostT = 2.1; this.emit('kakao', r); }
    else if (k === 'troje') { r.shieldT = 8; this.emit('skjold', r); }
    else if (k === 'nordlys') { r.starT = 3.6; r.frozenT = r.stunT = 0; this.emit('nordlys', r); }
    else if (k === 'is') ev = { k, id, by: r.id, s: r.s - 3, x: r.x, y: this.track.groundY(r.s - 3, r.x, r.y) };
    else if (k === 'kugle') ev = { k, id, by: r.id, s: r.s + 3, x: r.x, y: r.y, v: Math.max(r.speed, 18) + 11 };
    else if (k === 'snebold' || k === 'groed') { const bag = maal && maal.s < r.s; ev = { k, id, by: r.id, s: r.s + (bag ? -1.5 : 1.5), x: r.x, y: r.y + 0.8, v: bag ? -4 : Math.max(r.speed + 17, 40) }; }
    if (ev) { this.spawn(ev); this.emit('brug', r, ev); }
  }
  /** Er der noget at hoppe over i sporet inden for et halvt sekund? */
  hopNu(r, t) { const E = this.ents; for (let i = this.first(r.s + 1); i < E.length && E[i].s < r.s + Math.max(10, r.speed) * 0.55; i++) { const e = E[i], o = OB[e.type]; if (o.avoid === 'jump' && Math.abs((e.y || 0) - r.y) < 2 && Math.abs(entityX(e, t) - r.x) < wid(e, o, this.track) / 2 + 0.6) return true; } return false; }
  /** Den grebne bold ryger tilbage til den, der kastede. Er kasteren væk, beholder man den */
  kastRetur(r) {
    const q = r.retur, c = this.racers.find((o) => o.id === q.to); r.retur = null; if (r.finished) return;
    if (!c || c.finished || c.away || Math.abs(c.s - r.s) > 70) { if (!r.item && !r.rollT) r.item = q.kind; return; }
    const bag = c.s < r.s, ev = { k: q.kind, id: `${this.idTag}-${this.nextItem++}`, by: r.id, to: c.id, s: r.s + (bag ? -1.5 : 1.5), x: r.x, y: r.y + 0.8, v: bag ? -12 : Math.max(r.speed + 17, 40) };
    this.spawn(ev); this.emit('brug', r, ev);
  }
  /** Den nærmeste, der stadig kører, set fra bålet */
  baalMaal(r) { let b = null; if (r.finished) for (const o of this.racers) if (o !== r && !o.finished && !o.away && this.track.finish - o.s < 260 && this.track.finish - o.s > 12 && (!b || o.s > b.s)) b = o; return b; }
  /** Drilleri fra bålet: en blød sneklat, der kun bremser lidt */
  kastBaal(r) {
    const m = this.baalMaal(r); if (!m || r.baalT > 0) return; r.baalT = 1.7;
    const ev = { k: 'snebold', id: `${this.idTag}-${this.nextItem++}`, by: r.id, to: m.id, s: r.s, x: r.x, y: r.y + 1, v: -Math.max(20, (r.s - m.s) / 1.4 - m.speed), b: 1 }; this.spawn(ev); this.emit('brug', r, ev);
  }
  /** Kaldes også når en anden telefon fortæller at nogen har brugt noget */
  spawn(ev) {
    if (this.items.length > 40) this.items.shift();
    this.items.push({ id: ev.id, kind: ev.k, by: ev.by, to: ev.to, s: ev.s, x: ev.x, y: ev.y, v: ev.v || 0, b: ev.b ? 1 : 0, t0: this.t, life: ev.k === 'is' ? 22 : ev.k === 'gaas' || ev.k === 'bytte' ? 12 : ev.k === 'kugle' ? 6.5 : 3.2 });
  }
  stepItems(own, dt, t) {
    const L = this.items;
    for (let i = L.length - 1; i >= 0; i--) {
      const it = L[i]; let dead = t - it.t0 > it.life;
      if (it.kind === 'snebold' || it.kind === 'groed') {
        let best = null, bd = 60; const vej = it.v < 0 ? -1 : 1;
        for (const r of this.racers) { const d = (r.s - it.s) * vej; if (r.id !== it.by && (!it.b || r.id === it.to) && d > -1 && d < (it.b ? 400 : bd) && !r.finished) { bd = d; best = r; } }
        it.s += it.v * dt; if (best && bd < 24) best.fare = t; // 'duk!'
        if (best && it.v) { const luk = it.v < 0 ? best.speed - it.v : it.v - best.speed, eta = bd / Math.max(4, luk); if (eta < 0.75) best.gribS = t; }
        if (best) { it.x += clamp(best.x - it.x, -9 * dt, 9 * dt); it.y += clamp(best.y + 0.8 - it.y, -9 * dt, 9 * dt); } else it.y += (this.track.groundY(it.s, it.x, it.y) + 0.6 - it.y) * dt * 4;
        for (const r of this.racers) if (!dead && !r.finished && r.id !== it.by && (!it.b || r.id === it.to) && Math.abs(r.s - it.s) < (it.b ? 3.5 : 1.5) && Math.abs(r.x - it.x) < 1.35 && Math.abs(r.y + 0.8 - it.y) < 1.7) { if (r.duck) { if (it.und !== r.id) { it.und = r.id; if (own(r)) this.emit('undveg', r); } continue; } dead = true; this.hit(r, it, own, (q) => { if (q.gribT > 0 || (q.kind === 'bot' && this.level > 0 && !it.b && this.rand() < 0.12)) { q.gribT = 0; q.invulnT = Math.max(q.invulnT, 0.8); if (!it.b) q.retur = { t: t + 0.32, kind: it.kind, to: it.by }; this.emit('greb', q); return 'grebet'; }
          if (it.b) { q.speed *= 0.72; q.boostT = q.nitroT = 0; q.invulnT = Math.max(q.invulnT, 1.2); this.emit('drys', q); return 'drys'; }
          if (it.kind === 'groed') { q.groedT = 4.6; q.ryst = 0; q.boostT = q.nitroT = 0; this.emit('groed', q); return 'groed'; } this.freeze(q); return 'fryse'; }); }
        if (it.s > this.track.length) dead = true;
      } else if (it.kind === 'is') {
        for (const r of this.racers) if (!dead && !r.finished && (r.id !== it.by || t - it.t0 > 1.5) && r.grounded && Math.abs(r.s - it.s) < 1.7 && Math.abs(r.x - it.x) < 1.9 && Math.abs(r.y - it.y) < 0.8) {
          dead = true; this.hit(r, it, own, (q) => { q.stunT = q.helper ? 0.7 : 1.1; q.slipT = 1.5; q.invulnT = 2.6; q.speed *= 0.5; this.tab(q, 2); q.boostT = q.nitroT = 0; this.emit('glid', q); return 'glid'; }); }
      } else if (it.kind === 'kugle') { // ruller ligeud i sporet, vokser og vælter alle, den når. Styr udenom, eller hop, mens den er lille
        const tr = this.track, R = it.R = Math.min(2.3, 0.8 + 0.45 * (t - it.t0)); it.s += it.v * dt; const W = tr.halfWidth(it.s) - R, is = tr.island(it.s); it.x = clamp(it.x, -W, W); if (is > 0 && Math.abs(it.x) < is + R) it.x = (it.x < 0 ? -1 : 1) * (is + R);
        it.y = Math.max(tr.groundY(it.s, it.x, it.y), it.y - 9 * dt); const ramte = it.ramte ||= new Set();
        for (const r of this.racers) if (!r.finished && r.id !== it.by && !ramte.has(r.id)) { const d = r.s - it.s, dx = Math.abs(r.x - it.x); if (d > 0 && d < 26 && dx < R + 0.9) { r.fare = t; r.vaek = r.x >= it.x ? 'right' : 'left'; if (r.x > tr.halfWidth(r.s) - 2) r.vaek = 'left'; else if (r.x < 2 - tr.halfWidth(r.s)) r.vaek = 'right'; }
          if (Math.abs(d) < R + 0.5 && dx < R + 0.45 && r.y - it.y < R * 1.6) { ramte.add(r.id); this.hit(r, it, own, (q) => { this.crash(q, 'crash'); return 'kuglet'; }); } }
        { const h = tr.hus(it.s); if (h && it.x * h.side > tr.husVaeg(h, it.s) - R) it.x = h.side * (tr.husVaeg(h, it.s) - R); } if (it.s > tr.finish - 6) dead = true;
      } else if (it.kind === 'bytte') {
        const r = this.racers.find((q) => q.id === it.to), c = this.racers.find((q) => q.id === it.by); if (!r || !c || r.finished || c.finished) dead = true; else {
          const k = Math.min(1, dt * 4), d = r.s - it.s; it.s += Math.max(d * k, Math.min(d, 60 * dt)); it.x += (r.x - it.x) * k; it.y += (r.y + 1 - it.y) * k;
          if (Math.abs(d) < 1.2) { dead = true; if (r.s > this.track.finish - 45) this.emit('puf', r, { s: it.s, x: it.x, y: it.y }); else { const her = { s: r.s, x: r.x, y: r.y, speed: r.speed }, der = { s: c.s, x: c.x, y: c.y, speed: c.speed }; let ja = false;
            const p = { ...it, ...(own(r) ? her : {}) }; this.hit(r, p, own, (q) => { ja = true; this.flyt(q, der); this.emit('byt', q); return 'byttet'; }); if (ja && own(c)) { this.flyt(c, her); this.emit('byt', c); } } }
        }
      } else if (it.kind === 'gaas') {
        const r = this.racers.find((q) => q.id === it.to); if (!r || r.finished) dead = true; else {
          const k = Math.min(1, dt * 3), d = r.s - it.s; it.s += Math.max(d * k, Math.min(d, 55 * dt)); it.x += (r.x - it.x) * k; it.y += (r.y + 2.3 - it.y) * k;
          if (Math.abs(d) < 1.2) { dead = true; this.hit(r, it, own, (q) => { q.gooseT = 4.5; this.emit('gaasland', q); return 'gaasland'; }); }
        }
      }
      if (dead) L.splice(i, 1);
    }
  }

  /** Et hårdt skub: den ramte ryger til siden og mister lidt fart, den der rammer bliver stoppet i sidebevægelsen */
  skubbet(q, d) { if (q.finished || q.starT > 0 || q.shieldT > 0) return false; q.vx = d * (q.helper ? 7 : 11); q.skubT = 0.32; q.speed *= 0.9; q.steer = 0; return true; }
  bump(own) {
    const R = this.racers;
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
      const a = R[i], b = R[j]; if (Math.abs(a.s - b.s) > 1.9 || Math.abs(a.y - b.y) > 1.1) continue;
      const dx = b.x - a.x, ov = Math.min(0.24, 1.55 - Math.abs(dx)); if (ov <= 0) continue; const d = dx >= 0 ? 1 : -1;
      const G = this.gnid ||= new Map(), gk = i * 16 + j; if (this.t > 1 && this.t - (G.get(gk) ?? -9) > 1.2 && (a.vx - b.vx) * d > 1 && a.stunT <= 0 && b.stunT <= 0) this.emit('stoed', a, { o: b, d }); G.set(gk, this.t); // kun når de rammer hinanden, ikke hele tiden mens de gnider
      const S = this.skubt ||= new Map(); if (this.t > 1 && this.t - (S.get(gk) ?? -9) > 1.1) for (const [p, q, e] of [[a, b, d], [b, a, -d]]) { // p kører hårdt ind i siden på q eller op bag i den
        if (!own(p) || p.stunT > 0 || p.frozenT > 0 || p.skubT > 0 || q.finished || p.finished || q.invulnT > 0) continue; const fart = p.vx * e, side = own(q) && fart < -q.vx * e ? 0 : fart - (own(q) ? q.vx * e : 0), bag = p.s < q.s - 0.8 && p.speed - q.speed > 7; if (side < (p.kind === 'bot' ? 7.5 : 5) && !bag) continue; if (this.t - (q.skubV ?? -9) < (p.kind === 'bot' ? 5 : 1.1)) continue;
        S.set(gk, this.t); q.skubV = this.t; const e2 = e || 1; p.vx = -e2 * 2.5; if (!own(q) || this.skubbet(q, e2)) this.emit('skub', p, { o: q, d: e2, fjern: !own(q) }); break; }
      if (own(a)) { a.x -= d * ov * 0.5; a.vx -= d * 1.2; } if (own(b)) { b.x += d * ov * 0.5; b.vx += d * 1.2; }
      for (const [p, q] of [[a, b], [b, a]]) if (p.starT > 0 && q.starT <= 0 && q.invulnT <= 0 && !q.finished && own(q)) { const hv = q.shieldT > 0 ? 'skjoldvaek' : 'bump'; this.crash(q, 'crash'); this.emit('ramt', q, { by: p.id, hv, it: 'nordlys', id: '', s: q.s, x: q.x, y: q.y }); }
    }
  }
  rank() {
    this.order.sort((a, b) => (a.finished && b.finished ? a.time - b.time : a.finished ? -1 : b.finished ? 1 : b.s - a.s));
    for (let i = 0; i < this.order.length; i++) { const r = this.order[i], p = i + 1; if (p < r.place && !r.finished && this.t > 4) this.emit('overhal', r); r.place = p; }
  }

  // ---- styring: spiller, hjælper eller computer
  control(r, inp, t) {
    const o = this._c || (this._c = { steer: 0, jump: false, duck: false, item: false });
    o.steer = inp ? inp.steer : 0; o.jump = inp ? inp.jump : false; o.duck = inp ? inp.duck : false; o.item = inp ? inp.item : false; o.nitro = !!(inp && inp.nitro);
    // fingeren peger på en plads på vejen, og slæden kører derhen og bliver der
    if (inp && inp.goal !== null && inp.goal !== undefined) o.steer = clamp(r.vx / 11 + (inp.goal - r.x) * 0.2, -1, 1); // slæden drejer og læner sig, som den faktisk bevæger sig
    const auto = r.kind === 'bot' || r.auto, holds = inp && inp.goal !== null && inp.goal !== undefined; // en finger på skærmen bestemmer altid selv sporet
    if (!auto && !r.helper) { if (r.hints) this.plan(r, t); return o; }
    this.plan(r, t); const a = r.ai, as = clamp((a.x - r.x) * 0.55 - r.vx * 0.045, -1, 1);
    if (auto) {
      o.steer = as;
      o.jump = o.jump || a.jump; o.duck = o.duck || a.duck > t;
      if (r.kind === 'bot' && r.tank >= 1) { if (!a.nitroAt) a.nitroAt = t + 1 + this.rand() * 6; if (t > a.nitroAt && r.grounded && (r.place > 1 || t > a.nitroAt + 9)) { o.nitro = true; a.nitroAt = 0; } }
      if ((r.kind === 'bot' || r.auto) && r.item) { if (!a.itemAt) a.itemAt = t + 1 + this.rand() * 4; if (t > a.itemAt) { o.item = true; a.itemAt = 0; } }
      if (r.kind === 'bot' && this.level > 0 && r.grounded && !r.hintKind) { // en gang imellem kører de drilsk ind i siden på en
        if (!a.ramNext) a.ramNext = t + 6 + this.rand() * 10; if (t > a.ramNext) { const m = this.racers.find((q) => q.kind !== 'bot' && !q.finished && q.invulnT <= 0 && Math.abs(q.s - r.s) < 1.7 && Math.abs(q.x - r.x) > 1.6 && Math.abs(q.x - r.x) < 5 && !this.track.hus(r.s) && !this.track.island(r.s)); if (m) { o.steer = Math.sign(m.x - r.x); if (t > a.ramNext + 60) a.ramNext = 0; a.ramS = (a.ramS || 0) + 1; if (a.ramS > 45) { a.ramS = 0; a.ramNext = t + 9 + this.rand() * 9; } } } }
      if ((r.kind === 'bot' || r.auto) && r.flying && r.trickT <= 0 && r.tricks < 1 && r.vy > 0 && r.vy < 5 && r.skill > 0.45) o.jump = true;
    } else {
      if (!holds && a.hot && Math.abs(o.steer) < 0.25) o.steer = as * 0.8;
      o.jump = o.jump || a.jump; o.duck = o.duck || a.duck > t;
    }
    a.jump = false; return o;
  }
  /** Kig frem og find den bedste linje. Sætter også hintKind (pil til nye spillere). */
  plan(r, t) {
    const a = r.ai, E = this.ents, sp = Math.max(10, r.speed);
    // hop eller duk lige foran?
    r.hintKind = null;
    for (let i = this.first(r.s + 1); i < E.length && E[i].s < r.s + sp * 1.0; i++) {
      const e = E[i], o = OB[e.type]; if (o.effect !== 'crash' && o.effect !== 'smash') continue;
      const d = e.s - r.s - o.d / 2, eta = d / sp, ex = entityX(e, t + Math.max(0, eta)); const ey = e.y || 0;
      if (Math.abs(ey - r.y) > 2.2 && r.grounded) continue;
      if (Math.abs(ex - (r.x + r.vx * eta * 0.3)) > wid(e, o, this.track) / 2 + 0.6) continue;
      if (o.avoid === 'jump') { if (!r.hintKind) r.hintKind = 'jump'; if (eta < 0.2 + (e.id % 5) * 0.012 && eta > 0 && r.grounded && !(r.kind === 'bot' && this.miss(r, e))) a.jump = true; }
      else if (o.avoid === 'duck') { if (!r.hintKind) r.hintKind = 'duck'; if (eta < 0.28 && !(r.kind === 'bot' && this.miss(r, e))) a.duck = t + 0.3 + (o.d + 1.5) / sp; }
      else if (!r.hintKind && eta < 1.1) r.hintKind = a.x > r.x ? 'right' : 'left';
    }
    if (!r.hintKind && this.track.island(r.s + sp * 1.6) > 0 && !this.track.island(r.s)) r.hintKind = 'fork';
    if (t < a.next) return; a.next = t + 0.16;
    const W = this.track.halfWidth(r.s + 12) - 1.2; let best = 1e9, bx = r.x, here = 0;
    // en computer, der jagter et menneske, kommer op ved siden af og ikke ude fra kanten, så man ser den i billedet, før den er forbi
    const hus = this.track.huse.find((h) => h.s1 > r.s && h.s0 < r.s + 34), hInd = hus && r.s > hus.s0 ? r.husInd : null, hVil = hus && r.kind === 'bot' && (this.racers.indexOf(r) * 3 + hus.s0 + (this.seed0 || 0)) % 5 < 2;
    let jag = null; if (r.kind === 'bot') for (const o of this.racers) if (o.kind !== 'bot' && !o.finished && o.s - r.s > 0 && o.s - r.s < 16 && (!jag || o.s < jag.s)) jag = o;
    const N = 21, i1 = this.track.island(r.s + 14), i2 = this.track.island(r.s + 30), i0 = this.track.island(r.s); for (let k = 0; k <= N; k++) {
      const x = k === N ? clamp(r.x, -W, W) : lerp(-W, W, k / (N - 1)); let c = Math.abs(x - r.x) * 0.35 + Math.abs(x) * (i2 ? 0 : 0.03);
      if (i0 + i1 > 0 && Math.abs(x) < Math.max(i0, i1) + 1.3) c += 50; else if (i2 > 0 && Math.abs(x) < i2 + 1.3) c += 14; if (i0 > 1 && x * r.x < 0) c += 80;
      if (hus) { const v = this.track.husVaeg(hus, Math.max(r.s, hus.s0)), a = x * hus.side; if (Math.abs(a - v) < 1.2) c += 40; if (hInd !== null && (a > v) !== hInd) c += 80; else if (hInd === null && r.kind === 'bot') c += (a > v) === hVil ? 0 : 14; }
      if (i2 && !i0 && r.kind === 'bot') c += x * ((r.seed || 1) % 2 ? 1.5 : -1.5);
      if (r.kind === 'bot' || r.auto) { const T = this.track, st = T.strom(r.s + 14), K = 0.5 + r.skill * 0.8; if (st !== null) c += Math.min(4, Math.abs(x - st)) * 1.1 * K; if (T.skaal) { const q = T.curvature(r.s + 12); if (Math.abs(q) > 0.004) c -= -Math.sign(q) * x * 0.55 * K; } if (T.course.boelger && !i2) c += (r.seed || 1) % 3 ? (x < 0 ? 0 : 2.2) : (x < 0 ? 2.2 : 0); }
      if (jag) { const g = Math.abs(x - jag.x); c += Math.max(0, g - 2.6) * 0.9 + (g < 1.8 ? (1.8 - g) * 1.6 : 0); }
      for (let i = this.first(r.s + 1); i < E.length && E[i].s < r.s + 40; i++) {
        const e = E[i], o = OB[e.type], d = e.s - r.s, eta = d / sp, ey = e.y || 0; if (Math.abs(ey - r.y) > 1.5) continue;
        const ew = wid(e, o, this.track), gap = Math.abs(entityX(e, t + eta) - x) - ew / 2, near = 1.4 - d / 45;
        if (o.effect === 'crash' || o.effect === 'smash') { if (ew >= 14) continue; const w = o.avoid === 'side' ? 60 : 7; if (gap < 1.1) c += w * near * (gap < 0.6 ? 1 : 0.35); }
        else if (o.effect === 'slip') { if (gap < 0.4) c += 4 * near; }
        else if (gap < 0.5) { if (r.done.has(e.id)) continue; c -= (o.effect === 'cookie' ? 1.2 : o.effect === 'gift' ? (r.item ? 0 : 5) : o.effect === 'boost' ? 5 : 3) * near * (r.kind === 'bot' ? 0.5 + r.skill * 0.6 : 0.4); }
      }
      for (const p of this.track.platforms) if (p.solid !== false && r.y < p.y - 0.7 && p.s1 > r.s && p.s0 - (p.rampIn || 0) < r.s + 38 && x > p.x0 - 1.2 && x < p.x1 + 1.2) { const inR = x > p.x0 + 0.5 && x < p.x1 - 0.5; if (!p.rampIn || !inR || r.s > p.s0 - p.rampIn) c += 45; }
      if (r.kind === 'bot') for (const o of this.racers) if (o !== r && Math.abs(o.s - r.s) < 7 && Math.abs(o.x - x) < 1.7) c += 3.5; // kør ved siden af, ikke ind i
      if (r.starT > 0) c = Math.abs(x) * 0.2 + Math.abs(x - r.x) * 0.1;
      if (k === N) here = c; if (c < best) { best = c; bx = x; }
    }
    a.x = bx; a.hot = here - best > 6;
  }
  miss(r, e) { const h = ((e.id * 2654435761) ^ (r.seed || 1) * 40503) >>> 0; return (h % 1000) / 1000 < 0.13 - r.skill * 0.1; }
}
