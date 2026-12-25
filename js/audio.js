// Lyd: al musik og alle effekter syntetiseres her. Originale melodier.
// Klangene regnes ud én gang til AudioBuffere (genbruges), så hver tone kun koster to lydknuder.
const SR = 32000, TAU = Math.PI * 2;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const noteNum = (n) => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };

/* ---------- Lille softwaresynth: tegner lyd ned i et Float32Array ---------- */
let seed = 7;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2147483648 - 1; };
class Pad {
  constructor(dur) { this.d = new Float32Array(Math.ceil(dur * SR)); }
  // glidende tone. shape: 0 sinus, 1 trekant, 2 blød sav, 3 hul firkant
  tone({ t = 0, dur = 0.3, f = 440, f2 = f, amp = 0.5, att = 0.005, dec = 0, shape = 0, vib = 0, vr = 6, curve = 1 }) {
    const d = this.d, i0 = (t * SR) | 0, n = Math.min((dur * SR) | 0, d.length - i0); let ph = 0;
    const lr = Math.log(f2 / f), k = dec || dur / 4;
    for (let i = 0; i < n; i++) {
      const x = i / SR, u = i / n;
      ph += f * Math.exp(lr * Math.pow(u, curve)) * (1 + vib * Math.sin(TAU * vr * x)) / SR;
      const p = ph * TAU; let v = Math.sin(p);
      if (shape === 1) v = v - Math.sin(3 * p) / 9 + Math.sin(5 * p) / 25;
      else if (shape === 2) v = 0.6 * (v + Math.sin(2 * p) / 2 + Math.sin(3 * p) / 3 + Math.sin(4 * p) / 4.5 + Math.sin(5 * p) / 7);
      else if (shape === 3) v = 0.8 * (v + Math.sin(3 * p) / 3.4 + Math.sin(5 * p) / 7);
      d[i0 + i] += v * amp * Math.min(1, x / att) * Math.exp(-x / k) * Math.min(1, (n - i) / (0.012 * SR));
    }
    return this;
  }
  // filtreret støj (state variable filter). mode: 'lp' | 'bp' | 'hp'
  noise({ t = 0, dur = 0.3, f = 1000, f2 = f, q = 1, amp = 0.5, att = 0.005, dec = 0, mode = 'bp', grain = 0 }) {
    const d = this.d, i0 = (t * SR) | 0, n = Math.min((dur * SR) | 0, d.length - i0); let lo = 0, ba = 0, g = 1;
    const lr = Math.log(f2 / f), k = dec || dur / 4, damp = 1 / q;
    for (let i = 0; i < n; i++) {
      const x = i / SR, u = i / n, c = 2 * Math.sin(Math.PI * Math.min(0.22, f * Math.exp(lr * u) / SR));
      if (grain && i % 90 === 0) g = Math.abs(rnd()) < grain ? 0.15 : 1.2; // knasende sne
      lo += c * ba; const hi = rnd() * g - lo - damp * ba; ba += c * hi;
      const v = mode === 'lp' ? lo : mode === 'hp' ? hi : ba;
      d[i0 + i] += v * amp * Math.min(1, x / att) * Math.exp(-x / k) * Math.min(1, (n - i) / (0.012 * SR));
    }
    return this;
  }
  // klokkespil: grundtone + uharmoniske overtoner
  bell(t, m, amp = 0.4, dec = 0.35) {
    const f = mtof(m), dur = dec * 4;
    this.tone({ t, dur, f, amp, dec, att: 0.002 });
    this.tone({ t, dur: dur * 0.5, f: f * 2.76, amp: amp * 0.28, dec: dec * 0.35, att: 0.001 });
    if (f * 5.4 < SR * 0.45) this.tone({ t, dur: dur * 0.2, f: f * 5.4, amp: amp * 0.12, dec: dec * 0.12, att: 0.001 });
    return this;
  }
  brass(t, m, dur, amp = 0.3) {
    const f = mtof(m);
    this.tone({ t, dur, f, amp, att: 0.03, dec: dur * 1.2, shape: 2, vib: 0.004 });
    return this.tone({ t, dur, f: f * 1.004, amp: amp * 0.6, att: 0.04, dec: dur * 1.2, shape: 2 });
  }
  done(peak = 0.7) { // blød mætning og fast spidsniveau
    const d = this.d; let m = 1e-6; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > m) m = a; }
    const k = 1.25 / m, s = peak / Math.tanh(1.25); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * k) * s;
    return d;
  }
}

/* ---------- Instrumenter ---------- base = tonen bufferen er stemt i; loop = holdt klang */
const organLoop = (parts, trem = 0) => () => { // hele svingninger på ét sekund => sømløs løkke
  const d = new Float32Array(SR);
  for (let i = 0; i < SR; i++) { const x = i / SR; let v = 0; for (const [f, a, p] of parts) v += a * Math.sin(TAU * (f * x + (p || 0))); d[i] = v * (1 + trem * Math.sin(TAU * 6 * x)); }
  let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < SR; i++) d[i] *= 0.7 / m; return d;
};
const harm = (f, amps, det = 0) => amps.flatMap((a, i) => [[f * (i + 1), a, i * 0.13], ...(det ? [[f * (i + 1) + det * (i + 1), a * 0.7, i * 0.31]] : [])]);
const pluck = (m, dur, bright, dec) => () => {
  const p = new Pad(dur), f = mtof(m);
  for (let h = 1; h <= 7; h++) p.tone({ dur, f: f * h * (1 + 0.0006 * h * h), amp: Math.pow(bright, h - 1) / h, att: 0.003, dec: dec / (1 + (h - 1) * 0.7) });
  return p.noise({ dur: 0.02, f: 2200, amp: 0.12, dec: 0.006 }).done(0.8);
};
const INST = {
  glock: { base: 84, make: () => new Pad(1.5).bell(0, 84, 0.7, 0.36).done(0.8) },
  boks: { base: 84, make: () => { const p = new Pad(1.8).bell(0, 84, 0.6, 0.5); return p.tone({ dur: 1.4, f: mtof(96), amp: 0.16, dec: 0.2, att: 0.002 }).done(0.7); } },
  marimba: { base: 72, make: () => new Pad(0.7).tone({ dur: 0.7, f: mtof(72), amp: 0.8, dec: 0.16, att: 0.002 }).tone({ dur: 0.12, f: mtof(72) * 3.95, amp: 0.25, dec: 0.03, att: 0.001 }).done(0.8) },
  pluk: { base: 60, make: pluck(60, 0.7, 0.62, 0.17) },
  bas: { base: 40, make: pluck(40, 0.9, 0.55, 0.28) },
  orgel: { base: 69, loop: 1, rel: 0.05, make: organLoop([...harm(440, [1, 0.5, 0.22, 0.28, 0.05, 0.08]), [441, 0.5], [1323, 0.15]], 0.09) },
  harmonika: { base: 69, loop: 1, rel: 0.07, make: organLoop(harm(440, [0.8, 0.55, 0.5, 0.3, 0.24, 0.14, 0.1], 2), 0.05) },
  klarinet: { base: 69, loop: 1, rel: 0.06, make: organLoop([[440, 1], [1320, 0.36], [2200, 0.16], [880, 0.08], [3080, 0.06], [441, 0.25]], 0.04) },
  horn: { base: 69, loop: 1, rel: 0.07, make: organLoop(harm(440, [1, 0.75, 0.55, 0.34, 0.2, 0.1], 1), 0.02) },
  pad: { base: 57, loop: 1, rel: 0.3, att: 0.18, make: organLoop(harm(220, [1, 0.3, 0.16, 0.06], 1), 0.05) },
  // løbets orkester: bred synth, bidende bas, korte strygere og store trommer
  sav: { base: 69, loop: 1, rel: 0.06, att: 0.008, make: organLoop([...harm(438, [0.7, 0.42, 0.3, 0.22, 0.16, 0.11, 0.08]), ...harm(440, [1, 0.6, 0.42, 0.3, 0.22, 0.16, 0.12, 0.08]), ...harm(443, [0.7, 0.42, 0.3, 0.22, 0.16, 0.11, 0.08])]) },
  knurr: { base: 40, make: () => new Pad(0.42).tone({ dur: 0.4, f: mtof(40), amp: 0.8, dec: 0.17, att: 0.003, shape: 2 }).tone({ dur: 0.4, f: mtof(40) * 1.006, amp: 0.6, dec: 0.15, att: 0.003, shape: 2 }).tone({ dur: 0.16, f: mtof(52), amp: 0.5, dec: 0.045, att: 0.002, shape: 3 }).done(0.85) },
  stryg: { base: 69, make: () => { const p = new Pad(0.26), f = mtof(69); for (const k of [0.996, 1, 1.005]) { p.tone({ dur: 0.24, f: f * k, amp: 0.4, dec: 0.075, att: 0.007, shape: 2 }); p.tone({ dur: 0.12, f: f * k * 3, amp: 0.12, dec: 0.03, att: 0.005, shape: 2 }); } return p.noise({ dur: 0.03, f: 3000, amp: 0.15, dec: 0.01 }).done(0.7); } },
  spark: { make: () => new Pad(0.34).tone({ dur: 0.32, f: 210, f2: 47, amp: 1, dec: 0.1, curve: 0.32, att: 0.001 }).noise({ dur: 0.015, f: 3200, amp: 0.5, dec: 0.004 }).done(0.95) },
  smaek: { make: () => new Pad(0.34).noise({ dur: 0.32, f: 1900, q: 0.6, amp: 0.8, dec: 0.075, att: 0.001 }).noise({ dur: 0.2, f: 5200, mode: 'hp', amp: 0.3, dec: 0.05 }).tone({ dur: 0.12, f: 260, f2: 180, amp: 0.7, dec: 0.035, att: 0.001 }).done(0.8) },
  aaben: { make: () => new Pad(0.2).noise({ dur: 0.19, f: 6200, mode: 'hp', amp: 0.5, dec: 0.055 }).done(0.4) },
  tam: { base: 48, make: () => new Pad(0.4).tone({ dur: 0.38, f: mtof(48) * 1.5, f2: mtof(48), amp: 1, dec: 0.11, curve: 0.4, att: 0.002 }).noise({ dur: 0.03, f: 1800, amp: 0.3, dec: 0.008 }).done(0.85) },
  baekken: { make: () => { const p = new Pad(2); p.noise({ dur: 1.9, f: 5200, mode: 'hp', amp: 0.5, dec: 0.45, att: 0.002 }); return p.noise({ dur: 1.2, f: 3400, q: 1.2, amp: 0.4, dec: 0.25, att: 0.002 }).done(0.6); } },
  sug: { make: () => new Pad(2.6).noise({ dur: 2.6, f: 400, f2: 6500, q: 1.6, amp: 0.7, att: 2.4, dec: 99 }).tone({ dur: 2.6, f: 165, f2: 660, amp: 0.22, att: 2.4, dec: 99, shape: 2, vib: 0.01, vr: 9 }).done(0.6) },
  tromme: { make: () => new Pad(0.3).tone({ dur: 0.28, f: 120, f2: 46, amp: 1, dec: 0.08, curve: 0.5, att: 0.002 }).noise({ dur: 0.02, f: 1500, amp: 0.2, dec: 0.005 }).done(0.85) },
  lille: { make: () => new Pad(0.2).noise({ dur: 0.18, f: 2400, q: 0.7, amp: 0.6, dec: 0.045 }).tone({ dur: 0.08, f: 210, f2: 170, amp: 0.35, dec: 0.025 }).done(0.6) },
  hat: { make: () => new Pad(0.07).noise({ dur: 0.06, f: 6500, mode: 'hp', amp: 0.5, dec: 0.014 }).done(0.4) },
  blok: { make: () => new Pad(0.12).tone({ dur: 0.1, f: 880, f2: 800, amp: 0.8, dec: 0.018, att: 0.001 }).tone({ dur: 0.05, f: 2300, amp: 0.2, dec: 0.008, att: 0.001 }).done(0.6) },
  bjaelde: { make: () => { // slædeklokker: mange små klokker næsten samtidig
    const p = new Pad(0.4), fs = [4180, 4730, 5290, 5870, 6630, 7420];
    for (let k = 0; k < 3; k++) for (const f of fs) p.tone({ t: k * 0.017 + Math.abs(rnd()) * 0.01, dur: 0.3, f: f * (1 + rnd() * 0.01), amp: 0.2 / (k + 1), dec: 0.06, att: 0.002 });
    return p.noise({ dur: 0.08, f: 6800, amp: 0.2, dec: 0.02 }).done(0.5); } },
  hej: { make: () => { // stampen og "hej!"-agtigt korpust
    const p = new Pad(0.3); for (const f of [220, 277, 330]) p.tone({ dur: 0.24, f: f * 0.92, f2: f, amp: 0.3, att: 0.03, dec: 0.1, shape: 2, vib: 0.01 });
    return p.noise({ dur: 0.2, f: 1100, q: 3, amp: 0.4, att: 0.02, dec: 0.06 }).done(0.5); } },
};

/* ---------- Melodier (egne) ---------- "tone:længde i ottendedele" */
export const SONGS = {
  menu: { bpm: 138, div: 2, bar: 8, groove: 'jagt', key: 'G', acc: ['D#'], af: 'by', form: [ // samme tema som løbet, bare lettere: så sidder det fast
      ['A', 'marimba', 1], ['A', 'glock', 1], ['B', 'klarinet', 1], ['A', 'boks', 1], ['B', 'glock', 1]] },
  // finale: [afsnit, stemme, energi, halvtoner op] - musikken springer hertil, når den forreste spiller nærmer sig mål
  by: { bpm: 164, div: 2, bar: 8, groove: 'jagt', key: 'G', acc: ['D#'], form: [
      ['A', 'sav', 2], ['A', 'sav', 3], ['B', 'horn', 3], ['C', 'glock', 0], ['B', 'sav', 3], ['A', 'horn', 2], ['C', 'marimba', 0]],
    finale: [['B', 'sav', 4, 2], ['A', 'sav', 4, 2]],
    sec: {
      A: ['Em|C|G|D|Em|C|B|Em', 'B4:1.5 E5:1.5 G5:1 F#5:1 E5:1 F#5:1 G5:1|E5:3 C5:1 E5:2 G5:2|B4:1.5 D5:1.5 G5:1 A5:1 G5:1 A5:1 B5:1|A5:3 F#5:1 D5:4|B5:1.5 B5:1.5 A5:1 G5:1 F#5:1 G5:1 E5:1|G5:1.5 G5:1.5 F#5:1 E5:2 C5:2|F#5:1.5 B5:1.5 A5:1 F#5:1 A5:1 F#5:1 D#5:1|E5:4 r:2 E5:.5 F#5:.5 G5:.5 A5:.5'],
      B: ['C|D|Bm|Em|C|D|G|B', 'G5:3 E5:1 G5:2 C6:2|A5:3 F#5:1 A5:2 D6:2|B5:1.5 A5:1.5 F#5:1 D5:2 F#5:2|G5:1.5 F#5:1.5 E5:1 B4:2 r:1 B4:1|E5:1 G5:1 C6:2 B5:1 G5:1 E5:2|F#5:1 A5:1 D6:2 C6:1 A5:1 F#5:2|B5:1.5 D6:1.5 B5:1 G5:2 B5:2|A5:1 B5:1 F#5:1 A5:1 D#5:2 B4:2'],
      C: ['Am|Em|C|B', 'E5:2 C5:2 A4:2 C5:2|G4:2 B4:2 E5:4|G5:2 E5:2 C5:2 E5:2|F#5:1 A5:1 F#5:1 A5:1 B5:.5 B5:.5 B5:.5 B5:.5 B5:.5 B5:.5 B5:.5 B5:.5'] } },
  havn: { bpm: 152, div: 3, bar: 6, groove: 'storm', key: 'C', acc: ['G#'], form: [
      ['A', 'harmonika', 2], ['A', 'sav', 3], ['B', 'horn', 3], ['B', 'harmonika', 3], ['C', 'marimba', 0], ['A', 'harmonika', 2], ['A', 'sav', 3], ['B', 'sav', 3], ['C', 'glock', 0], ['B', 'horn', 3], ['A', 'sav', 3]],
    finale: [['B', 'sav', 4, 2], ['B', 'sav', 4, 2], ['A', 'sav', 4, 2]],
    sec: {
      A: ['Am|Am|G|G|F|C|E|Am', 'A4:2 C5:1 E5:2 D5:1|C5:1 D5:1 C5:1 A4:3|B4:2 D5:1 G5:2 F5:1|D5:1 E5:1 D5:1 B4:3|A5:2 A5:1 G5:2 F5:1|E5:2 G5:1 C5:3|B4:2 E5:1 G#5:2 B5:1|A5:4 r:2'],
      B: ['F|G|Am|C|F|G|E|Am', 'A5:3 C6:2 A5:1|B5:3 D6:2 B5:1|C6:2 B5:1 A5:2 E5:1|G5:4 r:1 G5:1|A5:1 A5:1 A5:1 C6:2 A5:1|B5:1 B5:1 B5:1 D6:2 B5:1|E5:1 G#5:1 B5:1 E6:2 B5:1|A5:5 r:1'],
      C: ['Dm|Am|F|G|Dm|Am|E|E', 'F5:3 A5:3|E5:3 C5:3|A5:3 F5:3|G5:3 D5:3|F5:2 A5:1 D6:3|C6:3 A5:3|G#5:3 B5:3|E5:1 E5:1 E5:1 G#5:1 G#5:1 B5:1'] } },
  tivoli: { bpm: 170, div: 2, bar: 8, groove: 'jagt', key: 'C', acc: ['G#'], form: [
      ['A', 'orgel', 2], ['A', 'sav', 3], ['B', 'horn', 3], ['C', 'glock', 0], ['A', 'orgel', 3], ['B', 'sav', 3], ['C', 'marimba', 0]],
    finale: [['B', 'sav', 4, 2], ['A', 'sav', 4, 2]],
    sec: {
      A: ['Am|Am|E|E|Dm|Am|E|Am', 'A5:1 G#5:.5 A5:.5 E5:1 A5:1 C6:1 B5:1 A5:2|A5:1 G#5:.5 A5:.5 E5:1 C5:1 D5:1 E5:1 A4:2|B5:1 A5:.5 B5:.5 G#5:1 B5:1 D6:1 C6:1 B5:2|B5:1 A5:.5 B5:.5 G#5:1 E5:1 F5:1 G#5:1 E5:2|D6:1.5 C6:.5 A5:1 F5:1 A5:1 D6:1 A5:2|C6:1.5 B5:.5 A5:1 E5:1 A5:1 C6:1 A5:2|B5:1 D6:1 C6:1 B5:1 A5:1 G#5:1 F5:1 G#5:1|A5:2 E5:1 C5:1 A5:2 r:2'],
      B: ['F|G|C|Am|F|G|E|E', 'A5:1.5 C6:1.5 A5:1 F5:2 A5:2|B5:1.5 D6:1.5 B5:1 G5:2 B5:2|C6:1.5 G5:1.5 E5:1 G5:2 C6:2|C6:1 B5:1 A5:1 E5:1 A5:4|A5:1 C6:1 A5:1 C6:1 F5:2 A5:2|B5:1 D6:1 B5:1 D6:1 G5:2 B5:2|E5:1 G#5:1 B5:1 G#5:1 E5:1 G#5:1 B5:1 D6:1|B5:2 G#5:2 E5:2 r:2'],
      C: ['Dm|Am|F|E', 'F5:2 A5:2 D6:2 A5:2|E5:2 A5:2 C6:4|A5:2 F5:2 C5:2 F5:2|G#5:1 B5:1 G#5:1 B5:1 E5:.5 E5:.5 E5:.5 E5:.5 G#5:.5 G#5:.5 B5:.5 B5:.5'] } },
  skov: { bpm: 160, div: 2, bar: 8, groove: 'jagt', key: 'F', acc: ['C#'], form: [
      ['A', 'klarinet', 2], ['A', 'sav', 3], ['B', 'horn', 3], ['C', 'glock', 0], ['B', 'sav', 3], ['A', 'horn', 2], ['C', 'boks', 0]],
    finale: [['B', 'sav', 4, 2], ['A', 'sav', 4, 2]],
    sec: {
      A: ['Dm|Bb|F|C|Dm|Bb|A|Dm', 'D5:1.5 F5:1.5 A5:1 G5:1 F5:1 E5:1 F5:1|D5:3 F5:1 Bb5:2 A5:2|A5:1.5 F5:1.5 C5:1 F5:1 G5:1 A5:1 F5:1|G5:3 E5:1 C5:4|D5:1.5 F5:1.5 A5:1 D6:2 C6:1 A5:1|Bb5:1.5 A5:1.5 G5:1 F5:2 D5:2|E5:1.5 A5:1.5 G5:1 E5:1 G5:1 E5:1 C#5:1|D5:4 r:2 D5:.5 E5:.5 F5:.5 G5:.5'],
      B: ['Bb|C|Am|Dm|Bb|C|A|A', 'F5:1 F5:1 Bb5:2 A5:1 F5:1 D5:2|G5:1 G5:1 C6:2 Bb5:1 G5:1 E5:2|A5:1.5 C6:1.5 A5:1 E5:2 A5:2|D6:1.5 C6:1.5 A5:1 F5:2 r:1 D5:1|F5:1 Bb5:1 D6:2 C6:1 Bb5:1 F5:2|G5:1 C6:1 E6:2 D6:1 C6:1 G5:2|C#6:1.5 A5:1.5 E5:1 A5:2 C#6:2|E5:1 A5:1 C#6:1 A5:1 G5:2 E5:2'],
      C: ['Gm|Dm|Bb|A', 'Bb5:2 G5:2 D5:2 G5:2|A5:2 F5:2 D5:4|F5:2 D5:2 Bb4:2 D5:2|E5:1 A5:1 E5:1 A5:1 C#6:.5 C#6:.5 C#6:.5 C#6:.5 C#6:.5 C#6:.5 C#6:.5 C#6:.5'] } },
  // foråret: lys og hoppende
  eng: { bpm: 162, div: 2, bar: 8, groove: 'jagt', pynt: 'blok', form: [
      ['A', 'marimba', 2], ['A', 'klarinet', 3], ['B', 'horn', 3], ['C', 'glock', 0], ['B', 'sav', 3], ['A', 'klarinet', 2], ['C', 'marimba', 0]],
    finale: [['B', 'sav', 4, 2], ['A', 'sav', 4, 2]],
    sec: {
      A: ['D|G|D|A|Bm|G|A|D', 'F#5:1.5 A5:1.5 D6:1 C#6:1 D6:1 A5:2|B5:1.5 G5:1.5 B5:1 A5:1 G5:1 D5:2|F#5:1 G5:1 A5:2 D5:1 F#5:1 A5:2|E5:3 C#5:1 A4:4|D5:1.5 F#5:1.5 B5:1 A5:1 F#5:1 D5:2|G5:1.5 B5:1.5 D6:1 B5:2 G5:2|A5:1 C#6:1 E6:1 C#6:1 A5:1 G5:1 E5:1 C#5:1|D5:4 r:2 D5:.5 E5:.5 F#5:.5 G5:.5'],
      B: ['G|A|F#m|Bm|G|A|D|A', 'B5:3 G5:1 B5:2 D6:2|C#6:3 A5:1 C#6:2 E6:2|A5:1.5 C#6:1.5 A5:1 F#5:2 A5:2|B5:1.5 A5:1.5 F#5:1 D5:4|G5:1 B5:1 D6:2 B5:1 G5:1 B5:2|A5:1 C#6:1 E6:2 C#6:1 A5:1 C#6:2|D6:1.5 A5:1.5 F#5:1 A5:2 D6:2|E5:1 A5:1 C#6:1 A5:1 E5:2 C#5:2'],
      C: ['Em|Bm|G|A', 'E5:2 G5:2 B5:2 G5:2|D5:2 F#5:2 B5:4|B5:2 G5:2 D5:2 G5:2|A5:1 C#6:1 A5:1 C#6:1 E6:.5 E6:.5 E6:.5 E6:.5 E6:.5 E6:.5 E6:.5 E6:.5'] } },
  aa: { bpm: 154, div: 3, bar: 6, groove: 'storm', pynt: 'blok', form: [
      ['A', 'klarinet', 2], ['A', 'sav', 3], ['B', 'horn', 3], ['C', 'marimba', 0], ['A', 'harmonika', 2], ['B', 'sav', 3], ['A', 'horn', 3], ['C', 'glock', 0], ['B', 'klarinet', 3]],
    finale: [['B', 'sav', 4, 2], ['A', 'sav', 4, 2], ['B', 'sav', 4, 2]],
    sec: {
      A: ['F|Bb|C|F|Dm|Bb|C|F', 'A5:2 C6:1 A5:2 F5:1|Bb5:2 D6:1 Bb5:2 F5:1|G5:1 A5:1 Bb5:1 C6:2 G5:1|A5:4 r:1 C5:1|D5:2 F5:1 A5:2 F5:1|G5:2 Bb5:1 D6:3|C6:1 Bb5:1 A5:1 G5:1 E5:1 G5:1|F5:4 r:2'],
      B: ['Bb|C|Am|Dm|Bb|C|F|C', 'D6:3 Bb5:2 D6:1|E6:3 C6:2 G5:1|C6:2 A5:1 E5:2 A5:1|F5:1 A5:1 D6:1 A5:3|Bb5:1 Bb5:1 Bb5:1 D6:2 Bb5:1|C6:1 C6:1 C6:1 E6:2 C6:1|F6:2 C6:1 A5:2 C6:1|G5:1 C6:1 E6:1 C6:3'],
      C: ['Gm|Dm|Bb|C', 'D5:3 G5:3|F5:3 A5:3|Bb5:3 D6:3|C6:1 C6:1 C6:1 E6:1 E6:1 E6:1'] } },
  // sommeren: calypso på stranden og surf i vandrutsjen
  strand: { bpm: 170, div: 2, bar: 8, groove: 'sol', pynt: 'blok', form: [
      ['A', 'marimba', 2], ['A', 'horn', 3], ['B', 'marimba', 3], ['C', 'glock', 0], ['B', 'sav', 3], ['A', 'harmonika', 2], ['C', 'marimba', 0]],
    finale: [['B', 'sav', 4, 2], ['A', 'horn', 4, 2]],
    sec: {
      A: ['C|F|G|C|Am|F|G|C', 'E5:1.5 G5:1.5 C6:1 r:1 C6:1 B5:1 G5:1|A5:1.5 C6:1.5 A5:1 r:1 A5:1 G5:1 F5:1|D5:1.5 G5:1.5 B5:1 r:1 B5:1 A5:1 G5:1|E5:1.5 G5:1.5 E5:1 C5:4|A5:1.5 C6:1.5 E6:1 r:1 E6:1 D6:1 C6:1|A5:1.5 F5:1.5 A5:1 C6:2 A5:2|G5:1 A5:1 B5:1 D6:1 r:1 B5:1 A5:1 G5:1|C6:3 G5:1 C6:2 r:2'],
      B: ['F|G|Em|Am|F|G|C|G', 'C6:3 A5:1 F5:2 A5:2|D6:3 B5:1 G5:2 B5:2|B5:1.5 G5:1.5 E5:1 G5:2 B5:2|C6:1.5 B5:1.5 A5:1 E5:4|F5:1 A5:1 C6:2 r:1 A5:1 C6:2|G5:1 B5:1 D6:2 r:1 B5:1 D6:2|E6:1.5 C6:1.5 G5:1 C6:2 E6:2|D6:1 B5:1 G5:1 B5:1 D5:2 G5:2'],
      C: ['Dm|Am|F|G', 'D5:2 F5:2 A5:2 F5:2|C5:2 E5:2 A5:4|A5:2 C6:2 F5:2 A5:2|B5:1 D6:1 B5:1 D6:1 G5:.5 G5:.5 G5:.5 G5:.5 G5:.5 G5:.5 G5:.5 G5:.5'] } },
  rutsj: { bpm: 176, div: 2, bar: 8, groove: 'jagt', pynt: 'hat', form: [
      ['A', 'orgel', 2], ['A', 'sav', 3], ['B', 'horn', 3], ['C', 'marimba', 0], ['B', 'orgel', 3], ['A', 'sav', 3], ['C', 'glock', 0]],
    finale: [['B', 'sav', 4, 2], ['A', 'sav', 4, 2]],
    sec: {
      A: ['Am|G|F|E|Am|C|G|Am', 'A5:.5 A5:.5 A5:.5 A5:.5 C6:1 A5:1 E5:1 G5:1 A5:2|G5:.5 G5:.5 G5:.5 G5:.5 B5:1 G5:1 D5:1 F5:1 G5:2|F5:.5 F5:.5 F5:.5 F5:.5 A5:1 F5:1 C5:1 E5:1 F5:2|E5:1 G#5:1 B5:2 G#5:2 E5:2|A5:1.5 C6:1.5 E6:1 D6:1 C6:1 A5:2|G5:1.5 C6:1.5 E6:1 C6:2 G5:2|B5:1 D6:1 B5:1 G5:1 D5:1 G5:1 B5:2|A5:4 r:4'],
      B: ['C|G|Am|F|C|G|F|E', 'E6:3 C6:1 G5:2 C6:2|D6:3 B5:1 G5:2 B5:2|C6:1.5 E6:1.5 C6:1 A5:2 C6:2|A5:1.5 C6:1.5 A5:1 F5:4|G5:1 C6:1 E6:2 C6:1 G5:1 E5:2|G5:1 B5:1 D6:2 B5:1 G5:1 D5:2|F5:1 A5:1 C6:1 A5:1 F5:2 C6:2|B5:2 G#5:2 E5:2 B5:2'],
      C: ['Dm|Am|F|E', 'A5:2 F5:2 D5:2 F5:2|C6:2 A5:2 E5:4|F5:2 A5:2 C6:2 A5:2|E5:1 G#5:1 B5:1 G#5:1 B5:.5 B5:.5 B5:.5 B5:.5 B5:.5 B5:.5 B5:.5 B5:.5'] } },
  // efteråret: spillemand på marken og blæst i skoven
  majs: { bpm: 166, div: 2, bar: 8, groove: 'jagt', pynt: 'blok', form: [
      ['A', 'harmonika', 2], ['A', 'sav', 3], ['B', 'horn', 3], ['C', 'marimba', 0], ['A', 'harmonika', 3], ['B', 'sav', 3], ['C', 'boks', 0]],
    finale: [['B', 'sav', 4, 2], ['A', 'sav', 4, 2]],
    sec: {
      A: ['Dm|Dm|C|C|Dm|F|A|Dm', 'D5:1 F5:1 A5:1 F5:1 D6:1 A5:1 F5:1 A5:1|D5:1 F5:1 A5:1 D6:1 C6:1 A5:1 F5:2|C5:1 E5:1 G5:1 E5:1 C6:1 G5:1 E5:1 G5:1|C6:1 B5:1 G5:1 E5:1 G5:2 E5:2|D5:1 F5:1 A5:1 F5:1 D6:1 A5:1 D6:1 E6:1|F6:1.5 E6:1.5 C6:1 A5:2 C6:2|C#6:1 A5:1 E5:1 A5:1 C#6:1 E6:1 C#6:1 A5:1|D6:3 A5:1 D5:2 r:2'],
      B: ['Bb|F|C|Dm|Bb|F|A|A', 'D6:2 D6:1 Bb5:1 F5:2 Bb5:2|C6:2 C6:1 A5:1 F5:2 A5:2|E6:2 E6:1 C6:1 G5:2 C6:2|F6:1.5 E6:1.5 D6:1 A5:4|Bb5:1 D6:1 F6:2 D6:1 Bb5:1 F5:2|A5:1 C6:1 F6:2 C6:1 A5:1 F5:2|E6:1.5 C#6:1.5 A5:1 C#6:2 E6:2|E5:1 A5:1 C#6:1 A5:1 G5:2 E5:2'],
      C: ['Gm|Dm|Bb|A', 'G5:2 Bb5:2 D6:2 Bb5:2|F5:2 A5:2 D6:4|D6:2 Bb5:2 F5:2 Bb5:2|A5:1 C#6:1 A5:1 C#6:1 E6:.5 E6:.5 E6:.5 E6:.5 E6:.5 E6:.5 E6:.5 E6:.5'] } },
  blad: { bpm: 160, div: 2, bar: 8, groove: 'jagt', pynt: 'hat', form: [
      ['A', 'klarinet', 2], ['A', 'horn', 3], ['B', 'sav', 3], ['C', 'glock', 0], ['B', 'horn', 3], ['A', 'harmonika', 2], ['C', 'marimba', 0]],
    finale: [['B', 'sav', 4, 2], ['A', 'sav', 4, 2]],
    sec: {
      A: ['Bm|G|D|A|Bm|G|F#|Bm', 'F#5:1.5 B5:1.5 D6:1 C#6:2 B5:2|D6:1.5 B5:1.5 G5:1 B5:2 D6:2|A5:1.5 D6:1.5 F#6:1 E6:1 D6:1 A5:2|C#6:3 A5:1 E5:4|B5:1 C#6:1 D6:1 B5:1 F#5:2 B5:2|G5:1 A5:1 B5:1 G5:1 D5:2 G5:2|A#5:1.5 C#6:1.5 F#6:1 E6:1 C#6:1 A#5:2|B5:4 r:2 F#5:1 A5:1'],
      B: ['G|A|F#m|Bm|G|A|F#|F#', 'B5:3 D6:1 B5:2 G5:2|C#6:3 E6:1 C#6:2 A5:2|C#6:1.5 A5:1.5 F#5:1 A5:2 C#6:2|D6:1.5 C#6:1.5 B5:1 F#5:4|G5:1 B5:1 D6:1 B5:1 G5:2 D6:2|A5:1 C#6:1 E6:1 C#6:1 A5:2 E6:2|F#6:1.5 C#6:1.5 A#5:1 C#6:2 F#6:2|E6:1 C#6:1 A#5:1 C#6:1 F#5:2 A#5:2'],
      C: ['Em|Bm|G|F#', 'G5:2 B5:2 E6:2 B5:2|F#5:2 B5:2 D6:4|B5:2 D6:2 G5:2 B5:2|A#5:1 C#6:1 A#5:1 C#6:1 F#5:.5 F#5:.5 F#5:.5 F#5:.5 A#5:.5 A#5:.5 C#6:.5 C#6:.5'] } },
  'menu-foraar': { bpm: 136, div: 2, bar: 8, groove: 'jagt', pynt: 'blok', af: 'eng', form: [['A', 'marimba', 1], ['A', 'klarinet', 1], ['B', 'glock', 1], ['A', 'boks', 1], ['B', 'klarinet', 1]] },
  'menu-sommer': { bpm: 142, div: 2, bar: 8, groove: 'sol', pynt: 'blok', af: 'strand', form: [['A', 'marimba', 1], ['A', 'glock', 1], ['B', 'marimba', 1], ['A', 'harmonika', 1], ['B', 'glock', 1]] },
  'menu-efteraar': { bpm: 134, div: 2, bar: 8, groove: 'jagt', pynt: 'blok', af: 'blad', form: [['A', 'klarinet', 1], ['A', 'marimba', 1], ['B', 'harmonika', 1], ['A', 'glock', 1], ['B', 'klarinet', 1]] },
  sejr: { bpm: 132, div: 2, bar: 8, groove: 'pop', key: 'D', acc: ['G#'], loopFrom: 1, form: [
      ['I', 'horn', 3], ['A', 'glock', 1], ['A', 'marimba', 2], ['B', 'horn', 2], ['A', 'glock', 3], ['B', 'klarinet', 2], ['A', 'horn', 3]],
    sec: {
      I: ['D|G|A|D', 'D5:1 D5:.5 D5:.5 A5:2 F#5:1 A5:1 D6:2|B5:1 G5:.5 G5:.5 D6:2 B5:2 G5:2|A5:1 C#6:1 E6:2 C#6:1 A5:1 B5:1 C#6:1|D6:6 r:2'],
      A: ['D|Bm|G|A|D|Bm|G A|D', 'F#5:1.5 A5:1.5 F#5:1 D5:2 A4:2|B4:1 D5:1 F#5:1 D5:1 B5:2 F#5:2|G5:1.5 B5:1.5 G5:1 D5:2 G5:2|E5:1 A5:1 C#6:1 A5:1 E5:2 r:2|F#5:1.5 A5:1.5 D6:1 A5:2 F#5:2|B5:1 A5:1 F#5:1 D5:1 F#5:2 B4:2|G5:1 B5:1 D6:1 B5:1 A5:1 E5:1 C#5:1 E5:1|D5:4 r:4'],
      B: ['G|D|Em|A|G|D|E|A', 'B5:4 G5:2 B5:2|A5:4 F#5:2 D5:2|G5:3 E5:1 B4:2 G5:2|A5:6 r:2|D6:4 B5:2 G5:2|A5:3 D5:1 F#5:2 A5:2|G#5:2 B5:2 E5:2 G#5:2|A5:2 C#6:2 E5:2 A5:2'] } },
};
const chordTones = (name) => { const r = noteNum(name.replace('m', '') + '3'), m = name.endsWith('m'); return [r, r + (m ? 3 : 4), r + 7]; };
const GROOVE = { // [ottendedel, styrke]; lag: 0 altid, 1.. = sektionens energi, 'i' = kun ved høj intensitet
  // løbsrytmer. n: mindste skridt, bas: galoperende grundtone, o: hop en oktav op, stoed: hele orkestret slår til
  jagt: { ny: 1, n: 0.5, bas: [0, 1, 1.5, 2, 3, 3.5, 4, 5, 5.5, 6, 7, 7.5], o: [3, 7], stoed: [0, 3, 6], kick: [0, 2, 4, 6], ekstra: [3.5], smaek: [2, 6], aaben: [1, 3, 5, 7] },
  sol: { ny: 1, n: 0.5, bas: [0, 1.5, 3, 4, 5.5, 6, 7], o: [3, 7], stoed: [0, 1.5, 3, 5, 6], kick: [0, 4], ekstra: [2.5, 6.5], smaek: [2, 6], aaben: [1, 3, 5, 7] },
  storm: { ny: 1, n: 1, bas: [0, 2, 3, 5], o: [5], stoed: [0, 3], kick: [0, 3], ekstra: [2], smaek: [3], aaben: [2, 5] },
  pop: { bas: [[0, 0], [3, 0], [4, 2], [6, 1]], ak: [2, 3, 6, 7], bj: [0, 2, 4, 6], dr: [['tromme', 0, 1, 1], ['tromme', 4, 1, 1], ['tromme', 3, 0.5, 2], ['lille', 2, 0.7, 1], ['lille', 6, 0.7, 1], ['hat', 1, 0.5, 2], ['hat', 3, 0.5, 2], ['hat', 5, 0.5, 2], ['hat', 7, 0.5, 2]] },
};
const VOL = { glock: 0.36, boks: 0.4, marimba: 0.62, klarinet: 0.27, harmonika: 0.32, orgel: 0.33, horn: 0.29, bas: 0.62, pluk: 0.2, pad: 0.1, tromme: 0.55, lille: 0.3, hat: 0.2, blok: 0.2, bjaelde: 0.2, hej: 0.3, sav: 0.33, knurr: 0.42, stryg: 0.5, spark: 0.56, smaek: 0.5, aaben: 0.24, tam: 0.6, baekken: 0.4, sug: 0.42 };
const PAN = { stryg: 1, marimba: 1, hat: 2, aaben: 2, glock: 2, pluk: 1 }; // 1 venstre, 2 højre
const compiled = {};
/* Løbsmusik. Energi 0 = pusterum der bygger op, 1 = menu, 2 = vers, 3 = omkvæd, 4 = finale (alt på, og en hel tone op). */
function compileNy(S) {
  const G = GROOVE[S.groove], secs = S.sec || SONGS[S.af].sec, ev = [], B = S.bar, form = [...S.form, ...(S.finale || [])]; let t0 = 0, finT = 0;
  form.forEach(([sec, lead, e, up = 0], fi) => {
    if (fi === S.form.length) finT = t0;
    const [ch, mel] = secs[sec], chords = ch.split('|'), bars = mel.split('|'), N = chords.length;
    const add = (t, inst, m, dur, v) => ev.push({ t: t0 + t, inst, m: m && m + up, dur, v: v * VOL[inst], lag: 0, up });
    chords.forEach((c, b) => {
      const cs = chordTones(c), b0 = b * B, last = b === N - 1; let t = 0;
      for (const tok of bars[b].trim().split(/\s+/)) { // melodien, altid tydelig øverst
        const [n, l] = tok.split(':'), len = +l;
        if (n !== 'r') {
          const m = noteNum(n), v = t === 0 || len > 1 ? 1 : 0.86, loop = INST[lead].loop, up8 = m < 80 ? 12 : 0;
          add(b0 + t, lead, m, loop ? len * 0.86 : len, v);
          if (e >= 3) { // omkvæd: understemme, oktav over og klokker
            let h = -99; for (const x of cs) for (let o = 0; o < 4; o++) { const y = x + 12 * o; if (y <= m - 3 && y > h) h = y; }
            add(b0 + t, loop ? lead : 'horn', h, len * 0.82, 0.5); add(b0 + t, 'glock', m + up8, len, 0.55);
            if (e === 4) add(b0 + t, 'horn', m - 12, len * 0.86, 0.6);
          } else if (len >= 1 && lead !== 'glock') add(b0 + t, 'glock', m + up8, len, 0.35);
        }
        t += len;
      }
      let r = cs[0] - 12; if (r > 47) r -= 12; if (r < 33) r += 12;
      if (e === 0) { add(b0, 'knurr', r, 4, 0.9); add(b0 + B / 2, 'knurr', r, 4, 0.6); }
      else if (e === 1) for (const q of G.kick) { add(b0 + q, 'bas', r, 1.6, q ? 0.75 : 1); for (const x of cs) add(b0 + q + 1, 'pluk', x + (x < 55 ? 12 : 0), 1, 0.9); }
      else for (const q of G.bas) add(b0 + q, 'knurr', r + (G.o.includes(q) ? 12 : 0), 1, q % (B / 4) === 0 ? 0.9 : 0.75);
      if (e !== 1) { // strygernes løb: driver hele tiden frem, stiger i pusterummet
        const seq = [cs[0], cs[1], cs[2], cs[0] + 12, cs[2], cs[1]]; let i = 0;
        for (let q = 0; q < B; q += G.n, i++) { const on = Number.isInteger(q) && q % 2 === 0; add(b0 + q, 'stryg', seq[i % 6] + 12, 0.5, (e === 0 ? 0.4 + 0.6 * (b * B + q) / (N * B) : 0.85) * (on ? 0.7 : 1)); }
      }
      if (e >= 3) for (const q of G.stoed) for (const x of cs) add(b0 + q, 'sav', x, 0.7, 0.34);
      if (e === 0 || e >= 3) for (const x of cs) add(b0, 'pad', x + (x < 55 ? 12 : 0), B * 0.96, 1.2);
      // trommer
      if (e === 0) { add(b0, 'spark', 0, 1, 0.8); if (b >= N / 2) add(b0 + B / 2, 'spark', 0, 1, 0.8); }
      else for (const q of G.kick) add(b0 + q, 'spark', 0, 1, e === 1 ? (q % 4 ? 0 : 0.6) : 1);
      if (e >= 2) { for (const q of G.smaek) add(b0 + q, 'smaek', 0, 1, 1); if (e > 2 || b % 2) for (const q of G.ekstra) add(b0 + q, 'spark', 0, 1, 0.65); }
      if (e >= 1) for (const q of G.aaben) add(b0 + q, e === 1 ? 'hat' : 'aaben', 0, 1, 0.9);
      if (e >= 2) for (let q = 0; q < B; q += G.n) if (!G.aaben.includes(q)) add(b0 + q, 'hat', 0, 1, Number.isInteger(q) ? 0.7 : 0.45);
      if (e !== 2) for (const q of G.kick) add(b0 + q, S.pynt || 'bjaelde', 0, 1, q ? 0.6 : 1); // slædens klokker, og uden for vinteren træklodser
      if (e >= 2 && b === 0) add(b0, 'baekken', 0, 1, 1); else if (e >= 3 && b === N / 2) add(b0, 'baekken', 0, 1, 0.7);
      if (e >= 3 && b % 2) add(b0 + B * 0.75, 'hej', 0, 1, 1);
      if (last && e === 0) { for (let q = 0; q < B; q += G.n) add(b0 + q, 'smaek', 0, 1, 0.2 + 0.7 * q / B); }
      else if (last && e >= 2) [55, 52, 48, 43].forEach((m, i) => { const w = B / 16; add(b0 + B * 0.75 + i * w, 'tam', m - up, 1, 0.8 + i * 0.07); });
      if (last && e === 0) add(b0 + B - Math.min(B * 2, 2.55 * S.bpm * S.div / 60), 'sug', 0, 1, 1);
    });
    t0 += N * B;
  });
  ev.sort((a, b) => a.t - b.t);
  return { ev, len: t0, loopT: 0, finT, bar: B, sec8: 60 / (S.bpm * S.div) };
}
export function compile(name) { // sang -> sorteret liste af {t,inst,m,dur,v,lag}
  if (compiled[name]) return compiled[name];
  const S = SONGS[name]; if (GROOVE[S.groove].ny) return (compiled[name] = compileNy(S));
  const G = GROOVE[S.groove], ev = []; let t0 = 0, loopT = 0;
  S.form.forEach(([sec, lead, energy], fi) => {
    if (fi === (S.loopFrom || 0)) loopT = t0;
    const [ch, mel] = S.sec[sec]; const chords = ch.split('|'), bars = mel.split('|');
    const add = (t, inst, m, dur, v, lag = 0) => ev.push({ t: t0 + t, inst, m, dur, v: v * VOL[inst], lag });
    chords.forEach((c, b) => {
      const cs = c.split(' ').map(chordTones), half = S.bar / cs.length, at = (t) => cs[Math.min(cs.length - 1, Math.floor(t / half))], b0 = b * S.bar;
      let t = 0;
      for (const tok of bars[b].trim().split(/\s+/)) {
        const [n, l] = tok.split(':'), len = +l;
        if (n !== 'r') {
          const m = noteNum(n), acc = t === 0 ? 1 : 0.85, loop = INST[lead].loop;
          add(b0 + t, lead, m, loop ? len * 0.9 : len, acc);
          if (energy >= 2) { // andenstemme: nærmeste akkordtone mindst en terts under
            let h = -99; for (const x of at(t)) for (let o = 0; o < 4; o++) { const y = x + 12 * o; if (y <= m - 3 && y > h) h = y; }
            if (len >= 1) add(b0 + t, loop ? lead : 'marimba', h, loop ? len * 0.85 : len, loop ? 0.5 : 0.42);
          }
          if (energy >= 3 && lead !== 'glock' && len >= 1) add(b0 + t, 'glock', m + (m < 78 ? 12 : 0), len, 0.4);
          else if (len >= 1) add(b0 + t, 'glock', m + (m < 78 ? 12 : 0), len, 0.42, 0.5);
        }
        t += len;
      }
      for (const [bt, tone] of G.bas) { const c3 = at(bt); let m = c3[tone] - 12; if (m > 50) m -= 12; if (m < 34) m += 12; add(b0 + bt, 'bas', m, 1.6, bt ? 0.8 : 1); }
      for (const at2 of G.ak) for (const x of at(at2)) add(b0 + at2, S.groove === 'polka' && energy > 1 ? 'pluk' : 'pluk', x + (x < 55 ? 12 : 0), 1, 0.9);
      if (energy === 2 || sec === 'C') for (const x of cs[0]) add(b0, 'pad', x + (x < 55 ? 12 : 0), S.bar * 0.95, 1);
      for (const bt of G.bj) add(b0 + bt, 'bjaelde', 0, 1, bt === 0 ? 1 : 0.6);
      for (const [d, dt, v, e] of G.dr) if (energy >= e) add(b0 + dt, d, 0, 1, v); else add(b0 + dt, d, 0, 1, v, 0.6);
      for (let q = 0.5; q < S.bar; q += 1) add(b0 + q, 'hat', 0, 1, 0.45, 0.7); // ekstra fart på opløbet
      if (b === chords.length - 1 && energy >= 2) for (const q of [2, 1.5, 1, 0.5]) add(b0 + S.bar - q, 'lille', 0, 1, 0.7 - q * 0.2); // lille fill
      if (S.groove === 'skanty' && sec === 'C' && b % 4 === 3) { add(b0 + 3, 'hej', 0, 1, 0.8); }
    });
    t0 += chords.length * S.bar;
  });
  ev.sort((a, b) => a.t - b.t);
  return (compiled[name] = { ev, len: t0, loopT, sec8: 60 / (S.bpm * S.div) });
}

/* ---------- Effekter ---------- [spidsniveau, varighed, tegnefunktion] */
const arp = (p, ms, t0, gap, amp, dec) => { ms.forEach((m, i) => p.bell(t0 + i * gap, m, amp, dec)); return p; };
export const SFX = {
  klik: [0.35, 0.15, (p) => p.tone({ dur: 0.09, f: 620, f2: 760, amp: 0.8, dec: 0.02, att: 0.002 }).bell(0.005, 91, 0.15, 0.03)],
  vaelg: [0.45, 0.7, (p) => arp(p, [79, 84], 0, 0.075, 0.5, 0.14)],
  hop: [0.5, 0.35, (p) => p.tone({ dur: 0.24, f: 250, f2: 720, amp: 0.7, dec: 0.12, curve: 0.7, shape: 1 }).noise({ dur: 0.18, f: 900, f2: 2600, amp: 0.25, dec: 0.05 })],
  skub: [0.85, 0.5, (p) => p.tone({ dur: 0.2, f: 190, f2: 60, amp: 1, dec: 0.07, curve: 0.5, att: 0.001 }).noise({ dur: 0.3, f: 1400, f2: 300, q: 0.8, amp: 0.9, dec: 0.08 }).tone({ t: 0.05, dur: 0.14, f: 420, f2: 210, amp: 0.5, dec: 0.04, att: 0.001, shape: 1 })],
  hus: [0.5, 0.9, (p) => { p.noise({ dur: 0.3, f: 900, f2: 2400, q: 0.8, amp: 0.7, dec: 0.12 }); return p.bell(0.05, 88, 0.6, 0.4).bell(0.2, 84, 0.5, 0.5); }],
  stoed: [0.5, 0.3, (p) => p.tone({ dur: 0.12, f: 310, f2: 180, amp: 0.9, dec: 0.035, curve: 0.5, att: 0.001, shape: 1 }).tone({ t: 0.05, dur: 0.1, f: 430, f2: 300, amp: 0.45, dec: 0.025, att: 0.001, shape: 1 }).noise({ dur: 0.24, f: 2600, f2: 1100, q: 0.7, amp: 0.55, dec: 0.06 })], // træ mod træ og et drys sne
  land: [0.55, 0.35, (p) => p.tone({ dur: 0.2, f: 130, f2: 55, amp: 0.9, dec: 0.05, curve: 0.5 }).noise({ dur: 0.32, f: 1500, f2: 700, q: 0.7, amp: 0.7, dec: 0.07, grain: 0.35 })],
  duk: [0.4, 0.3, (p) => p.tone({ dur: 0.2, f: 520, f2: 210, amp: 0.45, dec: 0.09, shape: 1 }).noise({ dur: 0.26, f: 2200, f2: 600, amp: 0.5, att: 0.04, dec: 0.08 })],
  crash: [0.72, 0.95, (p) => { p.tone({ dur: 0.3, f: 170, f2: 48, amp: 1, dec: 0.07, curve: 0.5 }).noise({ dur: 0.35, f: 1100, f2: 400, q: 0.7, amp: 0.8, dec: 0.07 });
    [[0.02, 520], [0.09, 410], [0.17, 610], [0.27, 350]].forEach(([t, f]) => p.tone({ t, dur: 0.1, f, f2: f * 0.9, amp: 0.45, dec: 0.022, att: 0.001, shape: 1 })); // klodser der trimler
    return p.tone({ t: 0.18, dur: 0.7, f: 330, f2: 150, amp: 0.35, dec: 0.2, vib: 0.22, vr: 13, shape: 1 }); }], // boing-oing
  smash: [0.65, 0.8, (p) => { p.noise({ dur: 0.5, f: 2600, f2: 500, q: 0.6, amp: 0.9, dec: 0.1, grain: 0.3 }).tone({ dur: 0.2, f: 190, f2: 70, amp: 0.8, dec: 0.05, curve: 0.5 }); return arp(p, [96, 91, 98, 93], 0.05, 0.055, 0.13, 0.09); }],
  gave: [0.55, 1.2, (p) => { p.noise({ dur: 0.12, f: 3500, f2: 1500, amp: 0.3, dec: 0.03, grain: 0.4 }); return arp(p, [79, 83, 86, 91, 95], 0.03, 0.06, 0.4, 0.17); }],
  kage: [0.42, 0.55, (p) => p.bell(0, 88, 0.5, 0.06).bell(0.06, 93, 0.55, 0.12)],
  kakao: [0.55, 1.1, (p) => { [0, 0.11, 0.22].forEach((t, i) => p.tone({ t, dur: 0.1, f: 230 + i * 50, f2: 480 + i * 80, amp: 0.7, dec: 0.045, att: 0.012 })); [72, 76, 79, 84].forEach((m, i) => p.tone({ t: 0.32 + i * 0.03, dur: 0.65, f: mtof(m), amp: 0.24, att: 0.05, dec: 0.25, shape: 1 })); return p.noise({ t: 0.3, dur: 0.6, f: 500, f2: 2600, amp: 0.25, att: 0.2, dec: 0.3 }); }],
  snebold: [0.5, 0.4, (p) => p.noise({ dur: 0.34, f: 700, f2: 3200, q: 1.8, amp: 0.9, att: 0.05, dec: 0.12 }).tone({ dur: 0.2, f: 300, f2: 900, amp: 0.25, dec: 0.08 })],
  groed: [0.55, 0.45, (p) => p.noise({ dur: 0.3, f: 420, f2: 1500, q: 1.6, amp: 0.8, att: 0.04, dec: 0.1 }).tone({ dur: 0.25, f: 220, f2: 520, amp: 0.4, dec: 0.1 })],
  greb: [0.7, 0.5, (p) => { p.noise({ dur: 0.08, f: 1500, f2: 700, q: 1, amp: 0.9, dec: 0.03 }); return arp(p, [76, 83, 88], 0.04, 0.05, 0.4, 0.1); }],
  klask: [0.8, 0.6, (p) => p.tone({ dur: 0.22, f: 340, f2: 90, amp: 1, dec: 0.06, curve: 0.5, att: 0.002 }).noise({ dur: 0.35, f: 900, f2: 260, q: 1.2, amp: 1, dec: 0.09 }).tone({ t: 0.14, dur: 0.2, f: 180, f2: 420, amp: 0.4, dec: 0.06, att: 0.02 })],
  bytte: [0.5, 0.5, (p) => arp(p, [72, 79, 84, 91], 0, 0.05, 0.4, 0.12)],
  byt: [0.6, 1.0, (p) => { p.tone({ dur: 0.35, f: 300, f2: 1500, amp: 0.6, att: 0.01, dec: 0.3, shape: 1 }).tone({ t: 0.3, dur: 0.35, f: 1500, f2: 300, amp: 0.5, att: 0.01, dec: 0.3, shape: 1 }); return p.bell(0.62, 91, 0.4, 0.15); }],
  kugle: [0.75, 1.6, (p) => p.noise({ dur: 1.5, f: 140, f2: 420, q: 0.8, amp: 1, att: 0.1, dec: 0.7, mode: 'lp', grain: 0.4 }).tone({ dur: 1.2, f: 62, f2: 48, amp: 0.8, att: 0.08, dec: 0.5, vib: 0.1, vr: 9 })],
  fryse: [0.52, 1.2, (p) => { arp(p, [103, 98, 95, 91, 86, 83], 0, 0.06, 0.35, 0.16); return p.noise({ dur: 0.6, f: 5200, f2: 2600, q: 2, amp: 0.4, dec: 0.18, grain: 0.7 }); }],
  traf: [0.8, 0.7, (p) => p.tone({ dur: 0.16, f: 520, f2: 130, amp: 1, dec: 0.05, curve: 0.5, att: 0.001 }).noise({ dur: 0.3, f: 2400, f2: 500, q: 0.7, amp: 0.9, dec: 0.06 }).bell(0.09, 88, 0.5, 0.12).bell(0.16, 93, 0.5, 0.16)], // dask og et lille ding: du ramte
  skjold: [0.48, 1.0, (p) => { [67, 74, 79, 83].forEach((m, i) => p.tone({ t: i * 0.05, dur: 0.75, f: mtof(m), amp: 0.3, att: 0.08, dec: 0.3, shape: 1, vib: 0.005 })); return p.bell(0.2, 95, 0.2, 0.15); }],
  is: [0.45, 0.65, (p) => p.tone({ dur: 0.55, f: 1250, f2: 420, amp: 0.55, att: 0.02, dec: 0.3, vib: 0.05, vr: 9 }).noise({ dur: 0.5, f: 4200, f2: 2500, q: 3, amp: 0.3, att: 0.03, dec: 0.2 })],
  nordlys: [0.55, 2.0, (p) => { [62, 69, 74, 78, 81, 86].forEach((m, i) => p.tone({ t: i * 0.07, dur: 1.5, f: mtof(m), amp: 0.22, att: 0.15, dec: 0.6, shape: 1, vib: 0.006, vr: 5 + i * 0.4 })); arp(p, [86, 90, 93, 98, 102], 0.1, 0.09, 0.2, 0.22); return p.noise({ dur: 1.2, f: 600, f2: 5000, q: 1.5, amp: 0.25, att: 0.4, dec: 0.5 }); }],
  gaas: [0.55, 0.62, (p) => { [[0, 0.2, 330], [0.26, 0.3, 300]].forEach(([t, dur, f]) => { p.tone({ t, dur, f: f * 1.25, f2: f, amp: 0.6, att: 0.015, dec: 0.2, shape: 2, vib: 0.03, vr: 28 }); p.tone({ t, dur, f: f * 3.75, f2: f * 3, amp: 0.4, att: 0.02, dec: 0.12, shape: 1, vib: 0.03, vr: 28 }); p.noise({ t, dur: dur * 0.7, f: 1300, q: 4, amp: 0.3, att: 0.02, dec: 0.08 }); }); return p; }],
  boost: [0.62, 1.0, (p) => { p.noise({ dur: 0.9, f: 500, f2: 3600, q: 1, amp: 0.8, att: 0.09, dec: 0.3 }); [55, 62, 67].forEach((m) => p.tone({ dur: 0.7, f: mtof(m) * 0.75, f2: mtof(m) * 1.5, amp: 0.3, att: 0.03, dec: 0.25, shape: 2, curve: 0.6 })); return p; }],
  nitro: [0.8, 1.9, (p) => { p.tone({ dur: 0.35, f: 150, f2: 42, amp: 1, dec: 0.12, curve: 0.4 }).noise({ dur: 1.8, f: 700, f2: 5200, q: 0.9, amp: 0.8, att: 0.05, dec: 0.6 }); [45, 52, 57, 64].forEach((m) => p.tone({ dur: 1.4, f: mtof(m), f2: mtof(m + 19), amp: 0.26, att: 0.02, dec: 0.5, shape: 2, curve: 0.5, vib: 0.01, vr: 24 })); return p; }],
  nitroklar: [0.5, 0.9, (p) => arp(p, [76, 81, 88, 93], 0, 0.06, 0.45, 0.16)],
  rampe: [0.52, 0.6, (p) => p.tone({ dur: 0.45, f: 280, f2: 1150, amp: 0.55, att: 0.02, dec: 0.3, curve: 0.8, shape: 1 }).noise({ dur: 0.5, f: 700, f2: 3500, amp: 0.45, att: 0.12, dec: 0.18 })],
  trampolin: [0.6, 0.85, (p) => p.tone({ dur: 0.8, f: 130, f2: 390, amp: 0.8, dec: 0.25, vib: 0.25, vr: 15, curve: 0.5, shape: 1 }).tone({ dur: 0.12, f: 160, f2: 70, amp: 0.7, dec: 0.03 })],
  trick: [0.48, 0.8, (p) => { [0, 0.1, 0.2].forEach((t, i) => p.tone({ t, dur: 0.11, f: 600 + i * 190, f2: 950 + i * 260, amp: 0.4, dec: 0.08, att: 0.01 })); return p.bell(0.3, 91, 0.5, 0.13).bell(0.34, 95, 0.35, 0.12); }],
  taelle: [0.55, 0.5, (p) => p.tone({ dur: 0.42, f: mtof(72), amp: 0.7, dec: 0.12, att: 0.003, shape: 1 }).bell(0, 84, 0.3, 0.1)],
  start: [0.65, 1.2, (p) => { [72, 76, 79, 84].forEach((m) => p.brass(0, m, 0.6, 0.22)); p.bell(0, 96, 0.35, 0.25); return p.noise({ dur: 0.8, f: 800, f2: 3500, amp: 0.3, att: 0.1, dec: 0.2 }); }],
  maal: [0.62, 1.7, (p) => { [[0, 74], [0.11, 74], [0.22, 78], [0.36, 81]].forEach(([t, m], i) => { p.brass(t, m, i === 3 ? 0.8 : 0.12, 0.3); p.brass(t, m - 5 + (i > 1 ? 1 : 0), i === 3 ? 0.8 : 0.12, 0.12); }); arp(p, [86, 90, 93, 98], 0.4, 0.07, 0.25, 0.2); return p.noise({ t: 0.3, dur: 1.2, f: 1400, q: 0.8, amp: 0.2, att: 0.3, dec: 0.5, grain: 0.3 }); }],
  sejr: [0.66, 2.5, (p) => { [[0, 74, 0.14], [0.15, 78, 0.14], [0.3, 81, 0.14], [0.45, 86, 0.32], [0.82, 81, 0.14], [0.98, 86, 1.2]].forEach(([t, m, d]) => { p.brass(t, m, d, 0.32); p.brass(t, m - 12, d, 0.16); }); [74, 78, 81].forEach((m) => p.brass(0.98, m, 1.2, 0.14)); return arp(p, [86, 90, 93, 98, 102, 105], 1.05, 0.08, 0.2, 0.25); }],
  overhal: [0.42, 0.5, (p) => p.noise({ dur: 0.32, f: 900, f2: 3400, q: 1.6, amp: 0.5, att: 0.08, dec: 0.1 }).bell(0.05, 84, 0.4, 0.09).bell(0.12, 91, 0.4, 0.1)],
};

/* ---------- Motor ---------- */
const raw = {}; // navn -> Float32Array, overlever at lydkonteksten genskabes
function rawOf(kind, name) {
  const k = kind + name; if (raw[k]) return raw[k];
  if (kind === 'i') return (raw[k] = INST[name].make());
  const [peak, dur, fn] = SFX[name]; return (raw[k] = fn(new Pad(dur)).done(peak));
}
const MUS = 0.34; // musikkens styrke
export class Engine { // bruges også med OfflineAudioContext i testen
  constructor(ctx) {
    this.ctx = ctx; this.bufs = {}; this.voices = []; this.last = {}; this.song = null; this.int = 0; this.slideAt = 0;
    const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 5; lim.ratio.value = 14; lim.attack.value = 0.003; lim.release.value = 0.16;
    this.trim = G(0.8, ctx.destination); lim.connect(this.trim);
    this.master = G(1, lim); this.sfxBus = G(0.95, this.master); this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000; this.lp.connect(this.master); this.musBus = G(MUS, this.lp); this.slBus = G(1, this.master);
    // let rumklang: to filtrerede ekkoer (meget billigere end en convolver)
    this.send = G(0.22); this.hp = ctx.createBiquadFilter(); this.hp.type = 'highpass'; this.hp.frequency.value = 600; this.hp.connect(this.send); // bas og stortromme holdes tørre
    for (const [dt, fb] of [[0.113, 0.42], [0.171, 0.36]]) {
      const d = ctx.createDelay(0.5), lp = ctx.createBiquadFilter(), g = G(fb); d.delayTime.value = dt; lp.type = 'lowpass'; lp.frequency.value = 3200;
      this.send.connect(d); d.connect(lp); lp.connect(g); g.connect(d); lp.connect(this.musBus);
    }
  }
  buf(kind, name) {
    const k = kind + name; if (this.bufs[k]) return this.bufs[k];
    const d = rawOf(kind, name), b = this.ctx.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); return (this.bufs[k] = b);
  }
  note(e, t, s8) {
    const I = INST[e.inst], c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf('i', e.inst);
    if (I.base) s.playbackRate.value = Math.pow(2, (e.m - I.base) / 12);
    // dybe toner lidt kraftigere og høje lidt svagere giver jævn melodi
    let stop = 0;
    const v = e.v * (I.base ? cl(1 - (e.m - I.base) * 0.012, 0.6, 1.3) : 1);
    if (I.loop) {
      const at = I.att || 0.018, end = t + Math.max(at + 0.02, e.dur * s8), rel = I.rel; s.loop = true;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.setValueAtTime(v, end); g.gain.linearRampToValueAtTime(0, end + rel); stop = end + rel + 0.02;
    } else g.gain.value = v;
    s.connect(g); g.connect(this.pans[PAN[e.inst] || 0]); s.start(t); if (stop) s.stop(stop); s.onended = () => { try { g.disconnect(); } catch { /**/ } };
  }
  play(name) {
    const c = this.ctx, now = c.currentTime;
    if (this.songBus) { const o = this.songBus; o.gain.cancelScheduledValues(now); o.gain.setTargetAtTime(0, now, 0.12); setTimeout(() => { try { o.disconnect(); } catch { /**/ } }, 1200); }
    this.song = null; this.songBus = null; if (!name || !SONGS[name]) return;
    this.songBus = c.createGain(); this.pans = [this.songBus, this.songBus, this.songBus];
    if (c.createStereoPanner) for (const [i, v] of [[1, -0.4], [2, 0.35]]) { const p = c.createStereoPanner(); p.pan.value = v; p.connect(this.songBus); this.pans[i] = p; }
    this.songBus.connect(this.musBus); this.songBus.connect(this.hp);
    this.song = { ...compile(name), name, i: 0, pos: 0, time: now + 0.12 };
  }
  tick(ahead = 0.4) {
    const S = this.song; if (!S) return; const now = this.ctx.currentTime;
    if (S.time < now - 0.05) S.time = now + 0.06; // vi var væk (hakkede eller i baggrunden): fortsæt uden at spole
    const s8 = S.sec8 / (1 + (S.finT ? 0.07 : 0.16) * this.int), jump = (to) => { S.pos = to; S.i = S.ev.findIndex((e) => e.t >= to); };
    for (let guard = 0; guard < 900; guard++) {
      const fin = S.finT && this.int > 0 && S.pos < S.finT; // opløbet: spring til finalen ved næste taktstreg
      const end = fin ? Math.min(S.finT, (Math.floor(S.pos / S.bar + 1e-6) + 1) * S.bar) : S.finT && S.pos < S.finT ? S.finT : S.len, e = S.ev[S.i];
      if (!e || e.t >= end - 1e-6) {
        const rest = (end - S.pos) * s8; if (S.time + rest > now + ahead) return;
        S.time += rest; jump(fin ? S.finT : S.finT && end === S.len ? S.finT : S.loopT); continue;
      }
      const t = S.time + (e.t - S.pos) * s8; if (t > now + ahead) return;
      S.time = t; S.pos = e.t; S.i++;
      if (e.v > 0 && (e.lag === 0 || this.int >= e.lag)) this.note(e, t, s8);
    }
  }
  sfx(name, { pan = 0, vol = 1, rate = 1 } = {}, when = 0) {
    if (!SFX[name]) return; const c = this.ctx, now = when || c.currentTime;
    if (now - (this.last[name] ?? -9) < 0.05) return; this.last[name] = now;
    if (this.voices.length >= 14) { const o = this.voices.shift(); o.g.gain.setTargetAtTime(0, now, 0.015); try { o.s.stop(now + 0.08); } catch { /**/ } }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf('s', name); s.playbackRate.value = cl(rate, 0.4, 2.5); g.gain.value = cl(vol, 0, 1.3);
    s.connect(g); let out = g;
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = cl(pan, -1, 1) * 0.7; g.connect(p); out = p; }
    out.connect(this.sfxBus); const v = { s, g }; this.voices.push(v); s.start(now);
    s.onended = () => { const i = this.voices.indexOf(v); if (i >= 0) this.voices.splice(i, 1); try { out.disconnect(); g.disconnect(); } catch { /**/ } };
    if (name === 'sejr' || name === 'maal' || name === 'start') { const m = this.musBus.gain; m.cancelScheduledValues(now); m.setTargetAtTime(MUS * 0.5, now, 0.05); m.setTargetAtTime(MUS, now + 1.3, 0.4); }
  }
  dyk() { const f = this.lp.frequency, now = this.ctx.currentTime; f.cancelScheduledValues(now); f.setTargetAtTime(420, now, 0.02); f.setTargetAtTime(18000, now + 0.4, 0.35); } // styrt: musikken dykker under sneen og kommer op igen
  slide(level, speed, ice) {
    const c = this.ctx, t = c.currentTime;
    if (!this.sl) {
      if (level < 0.01 && speed < 0.05) return;
      const n = 3 * SR, b = c.createBuffer(1, n, SR), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = rnd() * 0.5;
      for (let i = 0; i < 1600; i++) { const u = i / 1600; d[i] = d[i] * Math.sqrt(u) + d[n - 1600 + i] * Math.sqrt(1 - u); } // skjul løkkens søm
      const mk = (type, f, q) => { const fl = c.createBiquadFilter(), g = c.createGain(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; fl.connect(g); g.connect(this.slBus); return { fl, g }; };
      const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = (n - 1600) / SR;
      this.sl = { s, sne: mk('bandpass', 900, 0.8), vind: mk('bandpass', 380, 1.1) }; s.connect(this.sl.sne.fl); s.connect(this.sl.vind.fl); s.start();
    } else if (t - this.slideAt < 0.06) return;
    this.slideAt = t; const { sne, vind } = this.sl, L = cl(level, 0, 1), V = cl(speed, 0, 1), k = 0.07;
    sne.fl.frequency.setTargetAtTime(ice ? 3400 + V * 1200 : 620 + V * 900, t, k); sne.fl.Q.setTargetAtTime(ice ? 3.5 : 0.8, t, k);
    sne.g.gain.setTargetAtTime(L * (ice ? 0.15 : 0.2) * (0.3 + 0.7 * V), t, k);
    vind.fl.frequency.setTargetAtTime(260 + V * V * 620, t, 0.2); vind.g.gain.setTargetAtTime(V * V * 0.16, t, 0.2);
  }
}

/* ---------- Offentligt API ---------- Fejler altid lydløst. */
let eng = null, timer = 0, want = null, bound = false, warm = 0, stuck = 0, dead = false;
const safe = (fn) => (...a) => { try { return fn(...a); } catch (e) { if (globalThis.DEBUG_AUDIO) console.warn(e); } };
const AC = () => globalThis.AudioContext || globalThis.webkitAudioContext;
const live = () => eng && eng.ctx.state === 'running' && !audio.muted;
const beat = safe(() => { if (live()) eng.tick(); });
function make() {
  const C = AC(); if (!C) return; let ctx; try { ctx = new C({ latencyHint: 'interactive' }); } catch { ctx = new C(); }
  eng = new Engine(ctx); if (want) eng.play(want); eng.int = audio._int;
}
const wake = safe(() => { // kaldes ved hvert tryk; iOS kræver at det sker inde i en berøring
  if (dead || audio.muted || document.hidden) return;
  if (!eng || eng.ctx.state === 'closed') make();
  if (!eng || eng.ctx.state === 'running') { stuck = 0; return; }
  if (++stuck > 3) { try { eng.ctx.close(); } catch { /**/ } stuck = 0; make(); } // Safari kan hænge i 'interrupted' efter et opkald
  const p = eng.ctx.resume(); if (p && p.then) p.then(() => { stuck = 0; beat(); }, () => {});
});
const vis = safe(() => { if (!eng) return; if (document.hidden) { const p = eng.ctx.suspend(); if (p) p.catch(() => {}); } else if (!audio.muted) { const p = eng.ctx.resume(); if (p) p.catch(() => {}); } });
const EVS = ['pointerup', 'touchend', 'click', 'keydown'];
function warmup() { // tegn klangene lidt ad gangen, så intet billede hakker
  const list = [...Object.keys(SFX).map((n) => ['s', n]), ...Object.keys(INST).map((n) => ['i', n])]; let i = 0;
  const step = () => { warm = 0; if (dead || i >= list.length) return; safe(() => rawOf(...list[i]))(); i++; warm = setTimeout(step, 12); };
  step();
}
export const audio = {
  muted: false, _int: 0,
  unlock: safe(() => {
    dead = false;
    if (!bound) { bound = true; for (const e of EVS) addEventListener(e, wake, { capture: true, passive: true }); document.addEventListener('visibilitychange', vis); addEventListener('pageshow', vis); timer = setInterval(beat, 90); warmup(); }
    const fresh = !eng; wake();
    if (fresh && eng) { const s = eng.ctx.createBufferSource(); s.buffer = eng.ctx.createBuffer(1, 1, 22050); s.connect(eng.ctx.destination); s.start(0); } // tænder højttaleren på iOS
  }),
  setMuted(b) { this.muted = !!b; safe(() => { if (!eng) return; if (b) { const e = eng; e.master.gain.setTargetAtTime(0, e.ctx.currentTime, 0.02); setTimeout(() => { if (audio.muted) safe(() => e.ctx.suspend())(); }, 150); } else { eng.master.gain.cancelScheduledValues(0); eng.master.gain.value = 1; wake(); } })(); },
  music: safe((name) => { name = name || null; if (name === want) return; want = name; if (eng) { eng.play(name); beat(); } }),
  intensity: safe((v) => { audio._int = cl(+v || 0, 0, 1); if (eng) eng.int = audio._int; }),
  sfx: safe((name, o) => { if (live()) eng.sfx(name, o); }),
  dyk: safe(() => { if (live()) eng.dyk(); }),
  slide: safe((l, s, ice) => { if (live()) eng.slide(+l || 0, +s || 0, !!ice); }),
  dispose: safe(() => { dead = true; want = null; bound = false; clearInterval(timer); clearTimeout(warm); for (const e of EVS) removeEventListener(e, wake, { capture: true }); document.removeEventListener('visibilitychange', vis); removeEventListener('pageshow', vis); if (eng) eng.ctx.close(); eng = null; }),
};
