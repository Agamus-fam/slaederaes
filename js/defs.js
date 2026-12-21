// Fælles definitioner: figurer, slæder, forhindringer, genstande. INGEN three.js her.
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export function rng(seed) { // mulberry32: samme seed giver samme bane på alle telefoner
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const CHARACTERS = [
  { id: 'nisse',   name: 'Nisse Nor',   color: '#d8342b' },
  { id: 'bjorn',   name: 'Bamse Bjørn', color: '#8a5a35' },
  { id: 'pingvin', name: 'Pip Pingvin', color: '#27405f' },
  { id: 'raev',    name: 'Rikke Ræv',   color: '#ee7a23' },
  { id: 'snemand', name: 'Frost',       color: '#9fd8ee' },
  { id: 'kat',     name: 'Mis Mons',    color: '#6d6a78' },
  { id: 'elg',     name: 'Elgar Elg',   color: '#6b4226' },
  { id: 'robot',   name: 'Bip-Bo',      color: '#2fb5a4' },
];
export const SLEDS = [
  { id: 'klassisk', name: 'Træslæden' },
  { id: 'badekar',  name: 'Badekarret' },
  { id: 'sofa',     name: 'Sofaen' },
  { id: 'ring',     name: 'Baderingen' },
  { id: 'gryde',    name: 'Suppegryden' },
  { id: 'brod',     name: 'Wienerbrødet' },
];
export const PLAYER_COLORS = ['#ff4b3e', '#2f8cff', '#ffc21a', '#2fbf5b', '#b45cff', '#ff7ac0', '#19c8c8', '#ff8a1f'];

// Genstande fra gaver
export const ITEMS = {
  snebold: { name: 'Snebold' },        // flyver frem og laver næste racer til snemand
  kakao:   { name: 'Varm kakao' },     // fart
  troje:   { name: 'Striktrøje' },     // skjold
  is:      { name: 'Glat is' },        // lægges bag slæden
  nordlys: { name: 'Nordlys' },        // autopilot, uovervindelig, meget hurtig
  gaas:    { name: 'Gåsen' },          // flyver hen og sætter sig på den der fører
};

/* Forhindringer. w = bredde (x), d = dybde (s), y0..y1 = højde over vejen den fylder.
   En stående racer fylder 0..1.6 over sin egen y, en dukkende 0..0.8.
   effect: crash | smash | slip | boost | ramp | bounce | gift | cookie
   How to avoid: 'side' (styr udenom), 'jump', 'duck' */
export const OB = {
  snemand:  { w: 1.8, d: 1.6, y0: 0,   y1: 2.6, effect: 'smash', avoid: 'side' },
  snebunke: { w: 2.6, d: 2.0, y0: 0,   y1: 0.9, effect: 'smash', avoid: 'jump' },
  tonde:    { w: 1.3, d: 1.3, y0: 0,   y1: 1.5, effect: 'crash', avoid: 'side' },
  kasser:   { w: 2.4, d: 1.8, y0: 0,   y1: 2.4, effect: 'crash', avoid: 'side' },
  bil:      { w: 2.4, d: 4.6, y0: 0,   y1: 2.0, effect: 'crash', avoid: 'side' },   // tilsneet bil
  bod:      { w: 4.0, d: 3.0, y0: 0,   y1: 4.0, effect: 'crash', avoid: 'side' },   // julebod
  stamme:   { w: 6.0, d: 0.9, y0: 0,   y1: 0.9, effect: 'crash', avoid: 'jump' },   // væltet træstamme
  hegn:     { w: 5.0, d: 0.5, y0: 0,   y1: 1.0, effect: 'crash', avoid: 'jump' },
  snor:     { w: 14., d: 0.6, y0: 1.15,y1: 3.0, effect: 'crash', avoid: 'duck' },   // tøjsnor med julesokker, hele vejens bredde
  port:     { w: 6.0, d: 0.8, y0: 1.15,y1: 4.5, effect: 'crash', avoid: 'duck' },   // lavt skilt/bjælke
  plov:     { w: 3.2, d: 5.0, y0: 0,   y1: 2.8, effect: 'crash', avoid: 'side' },   // sneplov, kører på tværs
  kaempebold:{ w: 3.6, d: 3.6, y0: 0,  y1: 3.6, effect: 'crash', avoid: 'side' },   // kæmpe snebold der ruller på tværs
  gaes:     { w: 3.4, d: 1.4, y0: 0,   y1: 1.0, effect: 'crash', avoid: 'jump' },   // gåseflok på gåtur
  is:       { w: 5.0, d: 9.0, y0: 0,   y1: 0.2, effect: 'slip',  avoid: 'side' },
  fartpil:  { w: 3.4, d: 5.0, y0: 0,   y1: 0.5, effect: 'boost' },                  // fartfelt
  rampe:    { w: 4.6, d: 5.0, y0: 0,   y1: 1.4, effect: 'ramp' },                   // hop
  trampolin:{ w: 4.0, d: 3.0, y0: 0,   y1: 0.8, effect: 'bounce' },                 // markise/trampolin, meget højt hop
  gave:     { w: 1.8, d: 1.8, y0: 0.2, y1: 2.0, effect: 'gift' },                   // giver genstand
  kage:     { w: 1.4, d: 1.4, y0: 0.2, y1: 1.6, effect: 'cookie' },                 // pebernød, samles
};

// Entitet: { id, type, s, x, y=0, motion? }  motion: {kind:'sway',amp,period,phase} | {kind:'cross',from,to,period,phase}
// Position afhænger kun af løbstiden t, så alle spillere ser det samme.
export function entityX(e, t) {
  const m = e.motion; if (!m) return e.x;
  const p = t / m.period + (m.phase || 0);
  if (m.kind === 'sway') return e.x + m.amp * Math.sin(p * Math.PI * 2);
  const f = p - Math.floor(p); return lerp(m.from, m.to, f);
}
