// 2D-portrætter til menuer og HUD. Tegnes én gang i 256 px og skaleres.
import { okChar, famParts } from './defs.js';
import { paintFamily, FAM_BG } from './racers-family-icon.js';
const TAU = Math.PI * 2, cache = new Map();
const BG = { nisse: ['#ffe9b8', '#ffb469'], bjorn: ['#d8f3c4', '#7fcf86'], pingvin: ['#d6f2ff', '#79c4f5'], raev: ['#d5f4f0', '#6fcabd'], snemand: ['#c9d8ff', '#7d97ee'], kat: ['#ffdcea', '#f58fb6'], elg: ['#ffe2c6', '#f4a27a'], robot: ['#e8dcff', '#a78bf0'] };

function paint(g, id) {
  const E = (x, y, rx, ry, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry || rx, rot, 0, TAU); g.fill(); };
  const P = (c, f) => { g.fillStyle = c; g.beginPath(); f(g); g.closePath(); g.fill(); };
  const L = (c, w, f) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); f(g); g.stroke(); };
  const mir = (f) => { f(1); g.save(); g.translate(256, 0); g.scale(-1, 1); f(-1); g.restore(); };
  const grad = (x, y, r, a, b) => { const q = g.createRadialGradient(x - r * .35, y - r * .45, r * .1, x, y, r * 1.15); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  const eyes = (y, dx = 30, iris, s = 1) => mir(() => {
    const x = 128 - dx; E(x, y, 19 * s, 24 * s, '#fff'); if (iris) E(x + 2, y + 1, 14 * s, 18 * s, iris); E(x + 3, y + 1, (iris ? 9 : 13) * s, (iris ? 13 : 17) * s, '#211c2c');
  }) || [-1, 1].forEach(d => { E(128 + d * dx - 5, y - 8, 5 * s, 6 * s, '#fff'); E(128 + d * dx + 4, y + 8, 2.6 * s, 3 * s, 'rgba(255,255,255,.8)'); });
  const cheeks = (y, dx, c) => mir(() => E(128 - dx, y, 15, 10, c));
  const smile = (y, w = 20, c = '#5b2a26') => { P('#7a2433', q => { q.moveTo(128 - w, y); q.quadraticCurveTo(128, y + 5, 128 + w, y); q.quadraticCurveTo(128 + w * .8, y + w * 1.15, 128, y + w * 1.15); q.quadraticCurveTo(128 - w * .8, y + w * 1.15, 128 - w, y); }); E(128, y + w * .85, w * .5, w * .25, '#ff8793'); };
  const tri = (c, a, b, d) => { g.lineJoin = 'round'; L(c, 14, q => { q.moveTo(...a); q.lineTo(...b); q.lineTo(...d); q.closePath(); }); P(c, q => { q.moveTo(...a); q.lineTo(...b); q.lineTo(...d); }); };
  const scarf = (c, l) => { L(c, 34, q => { q.moveTo(70, 226); q.quadraticCurveTo(128, 254, 186, 226); }); for (let i = 0; i < 4; i++) L(l, 7, q => { const x = 86 + i * 28; q.moveTo(x - 3, 222 + (i % 3 ? 10 : 2)); q.lineTo(x + 3, 246 + (i % 3 ? 6 : -2)); }); };
  const F = {
    nisse() {
      E(128, 250, 70, 46, '#8d99ab'); scarf('#2fa96a', '#d5f7df');
      mir(() => P('#ffc09c', q => { q.moveTo(62, 136); q.quadraticCurveTo(36, 122, 20, 128); q.quadraticCurveTo(36, 160, 66, 164); }));
      E(128, 146, 74, 70, grad(128, 146, 74, '#ffe1c8', '#ffbd97'));
      for (const [x, y, r] of [[66, 178, 20], [190, 178, 20], [84, 200, 25], [172, 200, 25], [108, 214, 27], [148, 214, 27], [128, 222, 26]]) E(x, y, r, r, '#fffaf2');
      cheeks(162, 50, 'rgba(255,110,100,.5)'); eyes(138, 30, '#3f8fd8'); smile(190, 15);
      mir(() => E(108, 178, 25, 12, '#fff', -.25)); E(128, 164, 16, 15, grad(128, 164, 16, '#ffc0a6', '#f98267'));
      P(grad(120, 60, 90, '#ff5d4c', '#c9231f'), q => { q.moveTo(50, 106); q.quadraticCurveTo(64, 6, 150, 12); q.quadraticCurveTo(220, 18, 232, 84); q.quadraticCurveTo(200, 52, 182, 56); q.quadraticCurveTo(202, 84, 206, 106); });
      E(230, 92, 19, 19, grad(230, 92, 19, '#fff', '#dfe6f2'));
      L('#fff', 32, q => { q.moveTo(60, 108); q.quadraticCurveTo(128, 78, 196, 108); }); L('#e6ecf6', 4, q => { q.moveTo(58, 120); q.quadraticCurveTo(128, 92, 198, 120); });
    },
    bjorn() {
      E(128, 254, 76, 46, '#8a5530'); scarf('#ff4b3e', '#ffd0ca');
      mir(() => { E(62, 82, 32, 32, '#94602f'); E(63, 84, 18, 18, '#f0c999'); });
      E(128, 146, 84, 76, grad(128, 146, 84, '#bd8150', '#8a5530')); cheeks(170, 60, 'rgba(255,120,90,.4)');
      E(128, 182, 42, 33, '#f0cfa2'); eyes(134, 33); smile(188, 18); E(128, 166, 17, 12, '#33211a'); E(123, 162, 5, 3, '#9d8278');
      P(grad(128, 60, 70, '#ff7467', '#e23a2e'), q => { q.moveTo(76, 88); q.quadraticCurveTo(84, 28, 128, 28); q.quadraticCurveTo(172, 28, 180, 88); }); L('#ffe3df', 22, q => { q.moveTo(80, 88); q.quadraticCurveTo(128, 70, 176, 88); }); E(128, 26, 18, 18, '#ffe3df');
    },
    pingvin() {
      E(128, 254, 80, 50, '#2b4a78'); scarf('#ffc21a', '#fff1bf');
      E(128, 140, 84, 82, grad(128, 140, 84, '#46709f', '#223d66')); for (const a of [-.4, 0, .4]) L('#2b4a78', 9, q => { q.moveTo(128, 62); q.quadraticCurveTo(128 + a * 30, 46, 128 + a * 62, 40); });
      mir(() => E(98, 146, 42, 52, '#fff')); E(128, 180, 54, 40, '#fff'); cheeks(176, 48, 'rgba(255,120,140,.5)');
      mir(() => E(98, 140, 15, 19, '#1d1a26')); [-1, 1].forEach(d => { E(128 + d * 30 - 5, 132, 5.5, 6.5, '#fff'); E(128 + d * 30 + 4, 147, 3, 3, '#cfe0f0'); });
      P('#e87a17', q => { q.moveTo(110, 172); q.quadraticCurveTo(128, 204, 146, 172); }); P('#ffa838', q => { q.moveTo(102, 168); q.quadraticCurveTo(128, 146, 154, 168); q.quadraticCurveTo(128, 186, 102, 168); });
      L('#fff0b8', 13, q => q.arc(128, 142, 88, Math.PI * 1.02, Math.PI * 1.98)); mir(() => E(40, 146, 20, 32, grad(40, 146, 32, '#ffdc6a', '#f2a900')));
    },
    raev() {
      E(128, 254, 68, 46, '#f5822a'); scarf('#2f8cff', '#d3e6ff');
      mir(() => { tri('#f07b25', [58, 108], [54, 24], [110, 78]); tri('#4a2a20', [53, 40], [54, 24], [68, 40]); tri('#ffd9c4', [70, 92], [68, 58], [92, 80]); });
      E(128, 142, 84, 72, grad(128, 142, 84, '#ffa552', '#ec7420'));
      mir(() => P('#fff6ea', q => { q.moveTo(46, 150); q.quadraticCurveTo(90, 138, 122, 172); q.lineTo(128, 214); q.quadraticCurveTo(60, 216, 46, 150); })); E(128, 184, 36, 27, '#fff6ea');
      eyes(136, 34, '#3a9d57'); smile(188, 16); P('#2a1a1c', q => { q.moveTo(110, 166); q.quadraticCurveTo(128, 156, 146, 166); q.quadraticCurveTo(138, 184, 128, 184); q.quadraticCurveTo(118, 184, 110, 166); }); E(122, 167, 5, 3, '#8d7a7c');
      mir(() => L('#4a2a20', 7, q => { q.moveTo(82, 104); q.quadraticCurveTo(94, 96, 106, 102); }));
    },
    snemand() {
      E(128, 258, 80, 52, '#eaf5ff'); scarf('#19c8c8', '#d2fbfb');
      E(128, 148, 78, 74, grad(128, 148, 78, '#fff', '#c5def5')); cheeks(176, 52, 'rgba(255,130,155,.5)'); eyes(140, 32, '#4fb7e8');
      L('#2b2c3c', 6, q => { q.moveTo(96, 188); q.quadraticCurveTo(128, 216, 160, 188); });
      P('#ff8a25', q => { q.moveTo(120, 158); q.quadraticCurveTo(130, 150, 138, 160); q.quadraticCurveTo(166, 176, 186, 186); q.quadraticCurveTo(150, 186, 126, 178); q.quadraticCurveTo(114, 170, 120, 158); }); L('#e06b10', 3, q => { q.moveTo(142, 166); q.lineTo(139, 174); q.moveTo(156, 174); q.lineTo(154, 179); });
      P('#2b2c3c', q => { q.moveTo(76, 88); q.lineTo(70, 14); q.quadraticCurveTo(128, 2, 186, 14); q.lineTo(180, 88); }); P('#19c8c8', q => { q.moveTo(75, 60); q.quadraticCurveTo(128, 70, 181, 60); q.lineTo(180, 86); q.lineTo(76, 86); }); L('#2b2c3c', 17, q => { q.moveTo(46, 90); q.quadraticCurveTo(128, 104, 210, 90); }); L('rgba(255,255,255,.22)', 8, q => { q.moveTo(86, 24); q.lineTo(89, 54); });
      E(158, 66, 15, 7, '#3fae5c', -.5); E(182, 64, 15, 7, '#3fae5c', .5); E(170, 72, 7, 7, '#ff3b3b');
    },
    kat() {
      E(128, 254, 68, 46, '#8b8a9e'); scarf('#ff7ac0', '#ffe1f1');
      mir(() => { tri('#83829a', [52, 110], [52, 38], [106, 82]); tri('#ffa9b8', [64, 96], [62, 62], [88, 84]); });
      E(128, 144, 86, 72, grad(128, 144, 86, '#adacc0', '#7b798f'));
      L('#55536a', 11, q => { q.moveTo(128, 80); q.lineTo(128, 106); q.moveTo(104, 84); q.lineTo(108, 102); q.moveTo(152, 84); q.lineTo(148, 102); q.moveTo(48, 150); q.lineTo(64, 154); q.moveTo(208, 150); q.lineTo(192, 154); });
      eyes(140, 36, '#ffc928', 1.08); mir(() => E(110, 184, 24, 19, '#fdf6f2')); smile(192, 12); P('#ff93a8', q => { q.moveTo(116, 170); q.quadraticCurveTo(128, 164, 140, 170); q.quadraticCurveTo(134, 182, 128, 182); q.quadraticCurveTo(122, 182, 116, 170); });
      mir(() => L('#fff', 3.5, q => { q.moveTo(84, 182); q.lineTo(34, 172); q.moveTo(84, 190); q.lineTo(36, 196); })); E(128, 246, 13, 13, grad(128, 246, 13, '#fff0a0', '#f0b52a'));
    },
    elg() {
      E(128, 258, 74, 44, '#7d5030'); scarf('#2fbf5b', '#d5f7df');
      mir(() => { L('#d9ae72', 17, q => { q.moveTo(98, 82); q.quadraticCurveTo(78, 74, 56, 60); }); P('#e8c48d', q => { q.moveTo(76, 72); q.quadraticCurveTo(24, 80, 14, 34); q.quadraticCurveTo(26, 40, 32, 38); q.lineTo(34, 12); q.quadraticCurveTo(46, 22, 48, 34); q.quadraticCurveTo(52, 20, 62, 10); q.quadraticCurveTo(70, 26, 68, 40); q.quadraticCurveTo(78, 34, 86, 32); q.quadraticCurveTo(88, 56, 76, 72); }); E(48, 118, 28, 13, '#7d5030', .25); E(50, 119, 17, 7, '#d3a578', .25); });
      E(128, 134, 68, 66, grad(128, 134, 68, '#a26f48', '#6d4427')); E(128, 74, 24, 14, '#4a2d1b');
      E(128, 190, 58, 42, grad(128, 190, 58, '#e3ba8c', '#c09060')); mir(() => E(104, 176, 7, 9, '#4a2d1b')); smile(198, 24); eyes(126, 28);
      [[30, 72, '#ff5a4d'], [56, 82, '#ffd23f'], [82, 86, '#59d96b'], [226, 72, '#4db8ff'], [200, 82, '#ff5a4d'], [174, 86, '#ffd23f']].forEach(([x, y, c]) => { g.save(); g.shadowColor = c; g.shadowBlur = 14; E(x, y, 7, 9, c); g.restore(); E(x - 2, y - 3, 2, 3, '#fff'); });
    },
    robot() {
      P('#2aa899', q => q.roundRect(68, 222, 120, 60, 20)); scarf('#ff8a1f', '#ffe3c8');
      L('#dfe9ee', 8, q => { q.moveTo(128, 70); q.lineTo(128, 34); }); g.save(); g.shadowColor = '#ff8a1f'; g.shadowBlur = 20; E(128, 26, 17, 17, grad(128, 26, 17, '#ffe0b8', '#ff8a1f')); g.restore();
      mir(() => P('#ffd04a', q => q.roundRect(24, 118, 30, 54, 12))); P(grad(128, 140, 100, '#63e6d4', '#25a596'), q => q.roundRect(40, 64, 176, 152, 42)); P('rgba(255,255,255,.35)', q => q.roundRect(64, 72, 92, 9, 5));
      P('#13283a', q => q.roundRect(58, 92, 140, 104, 28)); g.save(); g.shadowColor = '#7dfff0'; g.shadowBlur = 14; mir(() => E(96, 134, 18, 23, '#7dfff0')); L('#7dfff0', 7, q => { q.moveTo(108, 168); q.quadraticCurveTo(128, 186, 148, 168); }); g.restore();
      [-1, 1].forEach(d => { E(128 + d * 31, 136, 9, 13, '#13283a'); E(128 + d * 31 - 4, 129, 4, 5, '#fff'); }); cheeks(166, 52, '#ff8fa8');
    },
  };
  (F[id] || F.nisse)();
}
function master(id) {
  let c = cache.get(id); if (c) { cache.delete(id); cache.set(id, c); return c; }
  const fam = famParts(id);
  c = document.createElement('canvas'); c.width = c.height = 320; const g = c.getContext('2d');
  const [a, b] = fam ? FAM_BG[fam[6]] : BG[id] || BG.nisse, q = g.createRadialGradient(130, 110, 20, 160, 160, 160); q.addColorStop(0, a); q.addColorStop(1, b);
  g.fillStyle = q; g.beginPath(); g.arc(160, 160, 152, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.arc(160, 160, 152, 0, TAU); g.clip(); g.translate(28, 24); g.scale(1.04, 1.04); g.translate(-1, 6); fam ? paintFamily(g, fam) : paint(g, id); g.restore();
  g.lineWidth = 10; g.strokeStyle = '#fff'; g.beginPath(); g.arc(160, 160, 152, 0, TAU); g.stroke();
  cache.set(id, c);
  if (cache.size > 48) cache.delete(cache.keys().next().value); // i figurbyggeren prøver man mange
  return c;
}
/** Nyt lærred hver gang (så det kan sættes ind flere steder). Kan også bruges som billed-URL: img.src = racerIcon(id, 64) */
export function racerIcon(charId, size = 96) {
  const id = okChar(charId) ? charId : 'nisse', px = Math.round(size * Math.min(3, globalThis.devicePixelRatio || 1));
  const c = document.createElement('canvas'); c.width = c.height = px; c.style.width = c.style.height = size + 'px';
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(master(id), 0, 0, px, px);
  let url; c.toString = () => url || (url = c.toDataURL());
  return c;
}
