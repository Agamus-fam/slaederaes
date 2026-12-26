// Racerne: figur + slæde i ét skinnet mesh, plus skygge/ring, navneskilt og skjold.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth, SLEDS } from './defs.js';
import { Builder, racerMaterial, mix } from './racers-build.js';
import { buildChar, buildExtras, HEAD_Y } from './racers-chars.js';
import { buildSled, buildFlames, SEATS, saede } from './racers-sleds.js';
export { racerIcon } from './racers-icons.js';

const TAU = Math.PI * 2;
const texCache = new Map();
function canvasTex(key, w, h, draw) {
  let t = texCache.get(key); if (t) return t;
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(key, t); return t;
}
const ringTex = (color) => canvasTex('r' + color, 128, 128, (g) => {
  const s = g.createRadialGradient(64, 64, 4, 64, 64, 47);
  s.addColorStop(0, 'rgba(24,34,72,.62)'); s.addColorStop(.62, 'rgba(24,34,72,.42)'); s.addColorStop(1, 'rgba(24,34,72,0)');
  g.fillStyle = s; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = color; g.globalAlpha = .22; g.lineWidth = 15; g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.stroke();
  g.globalAlpha = .95; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.stroke();
  g.strokeStyle = '#fff'; g.globalAlpha = .55; g.lineWidth = 1.6; g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.stroke();
});
const knitTex = () => canvasTex('knit', 128, 128, (g) => {
  g.fillStyle = 'rgba(47,191,91,.30)'; g.fillRect(0, 0, 128, 128); g.lineCap = 'round';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    g.strokeStyle = (y === 2 || y === 6) ? 'rgba(255,255,255,.95)' : (y === 4 && x % 2) ? 'rgba(255,214,90,.95)' : 'rgba(150,235,170,.65)'; g.lineWidth = 4.2;
    const X = x * 16 + 8, Y = y * 16 + 13; g.beginPath(); g.moveTo(X - 5.5, Y - 9); g.lineTo(X, Y); g.lineTo(X + 5.5, Y - 9); g.stroke();
  }
});
function makeLabel(name, color) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), font = '800 44px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, sans-serif';
  g.font = font; const w = Math.min(420, Math.ceil(g.measureText(name).width) + 52); c.width = w; c.height = 72;
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.roundRect(2, 4, w - 4, 62, 31); g.fill();
  g.fillStyle = color; g.beginPath(); g.roundRect(7, 9, w - 14, 52, 26); g.fill();
  g.lineWidth = 7; g.strokeStyle = 'rgba(30,24,60,.55)'; g.strokeText(name, w / 2, 37, w - 40); g.fillStyle = '#fff'; g.fillText(name, w / 2, 37, w - 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  s.scale.set(.42 * w / 72, .42, 1); return s;
}
const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shieldGeo = new THREE.SphereGeometry(1, 20, 14);

// Knogler: navn, forælder, omdrejningspunkt (hofte-relativt når r=1)
function skeleton(info, S) {
  const T = info.top, g = S.gad || [0, .4, 0], ey = info.eyeY, ez = info.eyeZ;
  return [
    ['root', null, 0, 0, 0, 0], ['sled', 'root', 0, 0, 0, 0], ['gadget', 'sled', ...g, 0], ['flame', 'sled', 0, S.flame[1], S.flame[2], 0],
    ['rider', 'root', 0, .1, 0, 1], ['legs', 'rider', 0, .05, 0, 1], ['body', 'rider', 0, 0, .05, 1],
    ['head', 'body', 0, .64, 0, 1], ['eyes', 'head', 0, ey, ez, 1], ['pupils', 'eyes', 0, ey, ez, 1], ['dizzy', 'head', 0, ey, ez, 1], ['brows', 'head', 0, ey + .16, ez, 1],
    ['smile', 'head', 0, info.mouthY, info.mouthZ, 1], ['yell', 'head', 0, info.mouthY + .03, info.mouthZ, 1],
    ['earL', 'head', -.34, HEAD_Y + .22, .02, 1], ['earR', 'head', .34, HEAD_Y + .22, .02, 1],
    ['hat', 'head', 0, HEAD_Y + .28, .02, 1], ['hatTip', 'hat', .02, HEAD_Y + .62, .12, 1],
    ['armL', 'body', -.33, .43, 0, 1], ['armR', 'body', .33, .43, 0, 1], ['handL', 'armL', -.33, .16, 0, 1], ['handR', 'armR', .33, .16, 0, 1],
    ['hair', 'head', 0, HEAD_Y + (info.hairY || 0), info.hairZ || .36, 1],
    ['scarf1', 'body', .08, .6, .32, 1], ['scarf2', 'scarf1', .08, .58, .58, 1], ['scarf3', 'scarf2', .08, .57, .82, 1],
    ['tail1', 'body', 0, .05, .3, 1], ['tail2', 'tail1', .02, .35, .76, 1], ['key', 'body', 0, .32, .4, 1],
    ['snowHead', 'head', 0, .72, 0, 1], ['snowBody', 'rider', 0, 0, 0, 1], ['stars', 'body', 0, HEAD_Y + .38, 0, 1],
    ['goose', 'head', 0, T, 0, 1], ['gneck', 'goose', 0, T + .22, -.12, 1], ['gwL', 'goose', -.15, T + .22, .08, 1], ['gwR', 'goose', .15, T + .22, .08, 1],
  ];
}

export function createRacerView({ char = 'nisse', sled = 'klassisk', color = '#ff4b3e', name = '', quality = 'high', label = true } = {}) {
  if (!SEATS[sled]) sled = SLEDS[0].id;
  const S = saede(sled), B = new Builder(quality === 'low' ? .6 : .76), group = new THREE.Group();
  // boneIdx skal kendes før geometrien; navnene er faste
  B.info = { feet: S.feet, eyeY: HEAD_Y, eyeZ: -.4, mouthY: HEAD_Y - .2, mouthZ: -.4, top: HEAD_Y + .4, label: 2.3 };
  skeleton(B.info, S).forEach((b, i) => { B.boneIdx[b[0]] = i; });
  buildSled(B, sled, color);
  B.oy = S.seat; B.oz = S.z; buildChar(B, char, color);
  const nBase = B.idx.length; B.oy = B.oz = 0; buildFlames(B, S.flame); const nFlame = B.idx.length; B.oy = S.seat; B.oz = S.z; buildExtras(B, color);
  const geo = B.build(), info = B.info, defs = skeleton(info, S), bones = [], b = {}, abs = [];
  for (const [n, parent, x, y, z, rel] of defs) {
    const bone = new THREE.Bone(), a = [x, y + (rel ? S.seat : 0), z + (rel ? S.z : 0)]; abs.push(a); b[n] = bone; bones.push(bone);
    if (parent) { const p = abs[B.boneIdx[parent]]; b[parent].add(bone); bone.position.set(a[0] - p[0], a[1] - p[1], a[2] - p[2]); }
  }
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 2.6);
  const mat = racerMaterial(), mesh = new THREE.SkinnedMesh(geo, mat); mesh.add(b.root); mesh.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(bones); mesh.bind(skel); mesh.boundingSphere = geo.boundingSphere.clone(); group.add(mesh);

  const shMat = new THREE.MeshBasicMaterial({ map: ringTex(color), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const shadow = new THREE.Mesh(shadowGeo, shMat); shadow.scale.set(2.5, 1, 3.0); shadow.renderOrder = 2; group.add(shadow);
  const knit = knitTex(); knit.wrapS = knit.wrapT = THREE.RepeatWrapping; knit.repeat.set(5, 3);
  const siMat = new THREE.MeshBasicMaterial({ map: knit, transparent: true, depthWrite: false, opacity: .8 });
  const shield = new THREE.Mesh(shieldGeo, siMat); shield.position.set(0, 1.0, 0); shield.visible = false; shield.renderOrder = 5; group.add(shield);
  let tag = null; if (label && name) { tag = makeLabel(name, color); tag.position.y = info.label + S.seat - .38; tag.renderOrder = 6; group.add(tag); }

  b.root.rotation.order = b.head.rotation.order = b.body.rotation.order = 'YXZ';
  const base = {}; for (const n of ['root', 'rider', 'body', 'head', 'legs', 'sled', 'pupils', 'armL', 'armR']) base[n] = b[n].position.clone();
  let t = Math.random() * 20, steer = 0, air = 0, duck = 0, boost = 0, star = 0, froz = 0, shd = 0, goose = 0, happy = 0, sad = 0, stunV = 0;
  let sq = 0, sqv = 0, lag = 0, lagv = 0, lift = 0, liftv = 0, blink = 2, wasG = true, lastVy = 0, trickKind = 0, wasTrick = 0, look = 0, lookT = 0, nextLook = 1;
  let hopV = 0, boostAge = 0, lookAt = 0, wave = 0, cheer = 0, worry = 0, lean = 0, shoulder = 1, waveArm = 1; // samspil med de andre racere
  const num = (v) => (Number.isFinite(v) ? v : 0), k = info.k || 1, hk = info.hk || 1;
  const S1 = (n, v) => { const q = b[n].scale; q.set(v, v, v); };
  const stiff = info.stiffHat ? .25 : 1;
  // nitro: samme flammer, men blå
  const fc = geo.attributes.color, fi = [...new Set(Array.from(geo.index.array.slice(nBase, nFlame)))], ild = fi.map((i) => [fc.getX(i), fc.getY(i), fc.getZ(i)]); let blaa = false, nit = 0;
  function flamme(on) { blaa = on; fi.forEach((i, j) => { const [r, g, b] = ild[j]; on ? fc.setXYZ(i, g * g * .3, .06 + g * .7, 1) : fc.setXYZ(i, r, g, b); }); fc.needsUpdate = true; }

  function update(dt, r = {}) {
    dt = Math.min(dt || 0, .05); t += dt;
    const sp = clamp((r.speed || 0) / 22, 0, 1.6), grounded = r.grounded !== false; boostAge = r.boost || r.star ? boostAge + dt : 0; r.boostAge = boostAge; const stun = r.stun || 0, h = r.happy || 0;
    steer = damp(steer, r.frozen || stun > .3 ? 0 : clamp(r.steer || 0, -1, 1), 11, dt);
    air = damp(air, grounded ? 0 : 1, 10, dt); duck = damp(duck, r.duck && grounded ? 1 : 0, 22, dt); hopV = damp(hopV, r.hopper ? 1 : 0, r.hopper ? 26 : 12, dt); // hopV: man hopper selv, og det skal ses tydeligt
    boost = damp(boost, r.boost || r.star ? 1 : 0, 9, dt); star = damp(star, r.star ? 1 : 0, 7, dt);
    froz = damp(froz, r.frozen ? 1 : 0, 14, dt); shd = damp(shd, r.shield ? 1 : 0, 9, dt); goose = damp(goose, r.goose ? 1 : 0, 10, dt);
    happy = damp(happy, h > 0 ? 1 : 0, 6, dt); sad = damp(sad, h < 0 ? 1 : 0, 5, dt); stunV = damp(stunV, stun > 0 ? 1 : 0, 14, dt);
    const free = (1 - froz) * (1 - stunV), side = clamp(num(r.lookAt), -1, 1), aim = (v) => clamp(num(v), 0, 1) * free;
    if (worry < .05 && aim(r.worry) > .05) shoulder = Math.abs(side) > .15 ? Math.sign(side) : -shoulder;
    if (wave < .05 && aim(r.wave) > .05) waveArm = side < -.1 ? -1 : 1;
    lookAt = damp(lookAt, side * free, 9, dt); wave = damp(wave, aim(r.wave), 10, dt); cheer = damp(cheer, aim(r.cheer), 9, dt);
    worry = damp(worry, aim(r.worry), 7, dt); lean = damp(lean, aim(r.lean) * (1 - duck), 6, dt);
    const giggle = cheer * Math.abs(Math.sin(t * 11)), gaze = clamp(lookAt * (1 - worry) + worry * shoulder, -1, 1);
    // landing og afsæt: klem og stræk
    if (grounded && !wasG) sqv -= clamp(3 + Math.abs(lastVy) * .5, 3, 8.5);
    if (!grounded && wasG) sqv += r.hopper ? 9 : 5.2;
    wasG = grounded; lastVy = r.vy || 0;
    sqv += (-sq * 190 - sqv * 13) * dt; sq = clamp(sq + sqv * dt, -.45, .42);
    lagv += ((-steer - lag) * 60 - lagv * 8) * dt; lag += lagv * dt;           // hale og halstørklæde følger efter
    liftv += ((clamp(-(r.vy || 0) * .07, -.6, .9) - lift) * 70 - liftv * 9) * dt; lift += liftv * dt;

    const boing = happy * Math.abs(Math.sin(t * 7)), br = Math.sin(t * 2.3), live = 1 - froz;
    if (!!r.nitro !== blaa) flamme(!!r.nitro); nit = damp(nit, r.nitro ? 1 : 0, 8, dt);
    const root = b.root;
    // sneen under mederne: små bump med egen rytme, som rytteren fjedrer imod
    const bump = grounded ? (Math.sin(t * 12.5) * .5 + Math.sin(t * 19.3 + 1) * .5) * Math.min(1, sp) * live * (1 - stunV) : 0, kick = Math.max(0, boost * (1 - Math.min(1, (r.boostAge ?? 9) / .5)));
    root.position.set(0, bump * .035 + Math.abs(steer) * .05 + hopV * Math.max(0, r.air || 0) * .45 / group.scale.y, 0);
    root.rotation.set(boost * .1 + kick * .28 + bump * .02 + clamp((r.vy || 0) * .04 * (1 + hopV * .9), -.42 - hopV * .2, .42 + hopV * .25) * air, -steer * .42, -steer * .34 - num(r.skub) * .3);
    root.scale.set((1 - sq * .45) * (1 + duck * .22), (1 + sq) * (1 - duck * .4), (1 - sq * .45) * (1 + duck * .16));
    // tricks: skiftevis pirouet, baglæns salto og skruetrick
    const tr = r.trick || 0;
    if (tr > 0 && !wasTrick) trickKind = (trickKind + 1) % 3;
    wasTrick = tr > 0;
    if (tr > 0) {
      const a = smooth(tr) * TAU, P = .75; let y = root.position.y, x = 0, z = 0;
      if (trickKind === 0) root.rotation.y += a;
      else if (trickKind === 1) { root.rotation.x += a; y += P - Math.cos(a) * P; z = -Math.sin(a) * P; }
      else { root.rotation.z -= a; y += P - Math.cos(a) * P; x = -Math.sin(a) * P; }
      root.position.set(x, y, z);
    }
    // vælter: slæden snurrer, rytteren slår en kolbøtte
    const sp1 = 1 - stun, tum = stun > 0 ? smooth(sp1 / .6) : 1, hop = stun > 0 ? Math.sin(Math.min(1, sp1 / .6) * Math.PI) : 0, dunk = stun > 0 && sp1 > .6 ? Math.exp(-(sp1 - .6) * 14) : 0;
    b.sled.rotation.set(-air * .1, stun > 0 ? tum * TAU * 2 : 0, hop * .5);
    b.sled.position.y = hop * .3;
    const rd = b.rider;
    rd.position.set(base.rider.x, base.rider.y + hop * 1.75 + hopV * Math.min(.55, Math.max(0, r.air || 0) * .5) - bump * .03 + air * .2 - duck * S.duck + boing * .16 + giggle * .05, base.rider.z - lean * .06);
    rd.scale.set(k * (1 + dunk * .28 + duck * .12), k * (1 - dunk * .38) * (1 - duck * .2), k * (1 + dunk * .28));
    rd.rotation.set(stun > 0 ? -tum * TAU : 0, happy * Math.sin(t * 3.5) * .3, stun > 0 ? Math.sin(t * 9) * .16 * (1 - hop) : 0);
    // krop
    const by = b.body;
    by.rotation.set(-boost * .42 - duck * 1.32 - sp * .05 + air * .12 - sad * .3 + stunV * .1 - lean * (.4 + Math.sin(t * 9) * .035) + cheer * .1,
      -steer * .12 - lookAt * .24 * (1 - worry) - worry * shoulder * .62, -steer * .46 + bump * .035 + happy * Math.sin(t * 7) * .16 + cheer * Math.sin(t * 5.5) * .07 + wave * waveArm * .13);
    by.scale.set(1 + br * .012 + duck * .05, 1 - br * .012 - duck * .12 + giggle * .05, 1 + br * .012);
    b.legs.rotation.set(air * .35 + happy * Math.sin(t * 14) * .25 + boost * .12, 0, 0);
    // hoved
    if ((lookT += dt) > nextLook) { lookT = 0; nextLook = 1 + Math.random() * 2.6; look = r.idle || sp < .1 ? (Math.random() - .5) * 1.1 : 0; }
    const hd = b.head; const ly = clamp(-steer * .32 * (1 - Math.abs(gaze) * .6) + look * .6 * live * (1 - Math.min(1, Math.abs(gaze) * 3)) - lookAt * .98 * (1 - worry) - worry * shoulder * (1.0 + Math.sin(t * 2.1) * .1), -1.3, 1.3);
    hd.rotation.set(duck * 1.0 + boost * .3 - bump * .03 - sad * .34 + Math.sin(t * 34) * .008 * sp + lean * .34 + cheer * (.08 + Math.sin(t * 11) * .07), damp(hd.rotation.y, ly, 16, dt), steer * .34 + sad * Math.sin(t * 1.4) * .12 + happy * Math.sin(t * 7 + .6) * .2 + stunV * Math.sin(t * 7) * .22 + cheer * Math.sin(t * 5.5 + .8) * .13);
    const hs = 1 + sq * .25; hd.scale.set(hk, hs * hk, hk);
    // ansigt
    blink -= dt; if (blink < -.13) blink = 1.6 + Math.random() * 3.2;
    const eyeS = (blink < 0 ? .1 : 1) * (1 + air * .16 + boost * .1) * (1 - happy * .35 * (boing > .5 ? 1 : 0)) * (1 - sad * .25) * (1 + worry * .2) * (1 - cheer * .55);
    const dz = stun > .02 ? 1 : 0;
    b.eyes.scale.set(1 - dz * .999, eyeS * (1 - dz * .999), 1); S1('dizzy', dz ? 1 + Math.sin(t * 12) * .1 : 1e-4);
    b.pupils.position.set(base.pupils.x + clamp(steer * .035 * (1 - Math.abs(gaze)) + look * .03 * (1 - Math.abs(gaze)) + gaze * .036, -.036, .036), base.pupils.y - sad * .03 + air * .01, base.pupils.z);
    b.brows.position.y = info.eyeY + .16 - .64 + air * .05 - duck * .02 + happy * .03 + worry * .065 + cheer * .03 - lean * .02; b.brows.rotation.z = 0;
    const yell = clamp(Math.max(air, boost, happy, dz, cheer * (.85 + Math.sin(t * 11) * .2), worry * .45, wave * .75) - sad, 0, 1);
    S1('yell', yell > .05 ? yell * (1 + Math.sin(t * 18) * .07) : 1e-4); b.yell.scale.x *= 1 + cheer * .5; b.yell.scale.y *= 1 - cheer * .12; S1('smile', yell > .5 || worry > .4 ? 1e-4 : 1); b.smile.rotation.z = sad > .5 ? Math.PI : 0;
    // ører, hue, antenne
    const fl = Math.sin(t * 21) * .06 * sp, er = duck * .8 + sp * .22 + boost * .3 - air * lift * .3 + sad * .3;
    b.earL.rotation.set(er, 0, lag * .16 + fl + sad * .55); b.earR.rotation.set(er, 0, lag * .16 - fl - sad * .55);
    b.hat.rotation.set((duck * .95 + sp * .05 + lift * .15) * stiff, 0, lag * .1 * stiff); b.hat.scale.set(1, (1 - goose * .45) * (1 - duck * .22), 1);
    b.hatTip.rotation.set(-lift * .7 + Math.sin(t * 13) * .07 * sp + sad * -.4, 0, lag * .7 + Math.sin(t * 9) * .05 * sp + happy * Math.sin(t * 7) * .35);
    // arme
    const wv = Math.sin(t * 16) * .22, up = clamp(air * (1 - duck) + happy, 0, 1), hold = 1.02 - sad * .75 + duck * .7;
    const alt = happy * Math.sin(t * 7) * .4;
    b.armL.rotation.set(hold + (2.75 - hold) * up + alt, 0, -.16 - up * (.55 + wv) - Math.max(0, -steer) * 1.5 * (1 - up));
    b.armR.rotation.set(hold + (2.75 - hold) * up - alt, 0, .16 + up * (.55 + wv) + Math.max(0, steer) * 1.5 * (1 - up));
    // vinke: armen strækkes op ved siden af hovedet, vanten beholder sin form
    for (const d of [-1, 1]) {
      const n = d < 0 ? 'L' : 'R', a = b['arm' + n], w = waveArm === d ? wave * (1 - duck * .5) : 0, st = 1 + w * 1.35;
      a.rotation.x = lerp(a.rotation.x, 3.0, w) + lean * .2 * (1 - w); a.rotation.z = lerp(a.rotation.z, d * (.62 + Math.sin(t * 11) * .3), w);
      a.position.y = base['arm' + n].y + w * .1 + giggle * .05; a.scale.set(1, st, 1).multiplyScalar(Math.max(1e-4, live)); b['hand' + n].scale.set(1 + w * .18, (1 + w * .18) / st, 1 + w * .18);
    }
    // kast: armen helt tilbage over hovedet og hurtigt frem, og kroppen følger med
    const ka = clamp(num(r.kast), 0, 1); if (ka > 0) { const u = 1 - ka, sv = u < .25 ? lerp(1.0, 4.0, u / .25) : lerp(4.0, .7, smooth((u - .25) / .35)), w = Math.min(1, ka * 4); b.armR.rotation.x = lerp(b.armR.rotation.x, sv, w); b.armR.rotation.z = lerp(b.armR.rotation.z, .35, w); b.armR.scale.y *= 1 + w * .8; b.handR.scale.multiplyScalar(1 + w * .35); by.rotation.y += w * (u < .3 ? -.5 : .45); by.rotation.x -= w * (u < .3 ? -.3 : .4); }
    b.hair.rotation.set(duck * .5 - sp * .1 - lift * .5 + Math.sin(t * 12) * .07 * sp - hd.rotation.x * .4, 0, lag * .45 + Math.sin(t * 8) * .06 * sp + cheer * Math.sin(t * 11) * .1);
    // halstørklæde: hænger når man står stille, flagrer i fart
    const drop = .42 + .8 * (1 - Math.min(1, sp * 1.25)), fw = Math.min(1, sp) * .3 + .03;
    b.scarf1.rotation.set(drop - lift * .5 + Math.sin(t * 13) * fw * .6 + duck * 1.0, lag * .55, 0);
    b.scarf2.rotation.set(-drop * .28 - lift * .3 + Math.sin(t * 13 - 1.1) * fw, lag * .45 + Math.sin(t * 8) * fw * .4, 0);
    b.scarf3.rotation.set(-lift * .3 + Math.sin(t * 13 - 2.2) * fw * 1.3, lag * .45 + Math.sin(t * 8 - 1) * fw * .5, 0);
    // hale
    const wag = Math.sin(t * (happy > .3 ? 13 : 3.2)) * (.12 + happy * .35);
    b.tail1.rotation.set(sp * .22 - lift * .3 + duck * .9 + sad * .6, lag * .5 + wag, 0); b.tail2.rotation.set(sp * .16 - lift * .35 + sad * .5, lag * .3 + wag * .6, lag * .5 + wag * .5);
    b.key.rotation.z = -t * (2 + sp * 7);
    b.gadget.rotation.set(Math.sin(t * 5) * .04 + Math.sin(t * 23) * .02 * sp - lift * .15, lag * -.12, lag * .22 + Math.sin(t * 4) * .03);
    // ekstra: kun tegnet når nogen af dem er fremme
    const fz = froz > .02 ? froz * (1 + Math.max(0, Math.sin(t * 2)) * Math.sin(t * 45) * .018) : 1e-4;
    S1('snowHead', fz); S1('snowBody', fz);
    if (dz) { S1('stars', Math.min(1, stun * 5, .3 + sp1 * 4)); b.stars.rotation.y = t * 4.2; } else S1('stars', 1e-4);
    if (goose > .02) {
      S1('goose', goose * (1.75 + Math.sin(t * 9) * .05)); b.goose.rotation.set(0, Math.sin(t * 1.7) * .3, -steer * .2); b.gneck.rotation.set(Math.sin(t * 6) * .16, Math.sin(t * 2.3) * .4, 0);
      const f = Math.sin(t * 19) * .75; b.gwL.rotation.z = f; b.gwR.rotation.z = -f;
    } else S1('goose', 1e-4);
    if (boost > .03) b.flame.scale.set(boost * (1.5 + nit * .7), boost * (1.5 + nit * .7), boost * (1.9 + nit * 1.8 + kick * 1.4 + Math.sin(t * 47) * .4 + Math.sin(t * 31) * .25)); else S1('flame', 1e-4);
    geo.setDrawRange(0, froz > .02 || dz || goose > .02 ? Infinity : boost > .03 ? nFlame : nBase);
    mat.userData.u.uStar.value = star; mat.userData.u.uTime.value = t;
    // skygge og farvet ring bliver nede på sneen
    const ay = Math.max(0, r.air ?? (grounded ? 0 : r.y || 0)) / group.scale.y, sk = 1 / (1 + ay * .13);
    shadow.position.y = .045 - ay; shadow.rotation.x = r.hael || 0; const pu = 1 + Math.sin(t * 3) * .015; shadow.scale.set(2.5 * sk * pu, 1, 3 * sk * pu); shMat.opacity = .45 + .55 * sk;
    shield.visible = shd > .02; if (shield.visible) { const w = shd * (1.32 + Math.sin(t * 4) * .03); shield.scale.set(w, w * .98, w * 1.06); shield.rotation.y = t * .6; siMat.opacity = .8 * shd; }
  }
  update(0, { idle: true });
  return {
    group, update, mesh, labelSprite: tag,
    dispose() {
      group.removeFromParent(); geo.dispose(); mat.dispose(); skel.dispose(); shMat.dispose(); siMat.dispose();
      if (tag) { tag.material.map.dispose(); tag.material.dispose(); }
    },
  };
}
