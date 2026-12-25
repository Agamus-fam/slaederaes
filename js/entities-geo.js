// Små legetøjsklodser: farvede, afrundede former der smeltes sammen til én geometri pr. ting.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

const col = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
export const C = {
  snow: '#f6fbff', snowBlue: '#cfe4f8', red: '#e8352b', deep: '#b51f22', orange: '#ff7a1a', yellow: '#ffc533', wood: '#b9793f', woodDark: '#8a5229', woodLight: '#dda263',
  white: '#fff8ec', green: '#2f9a55', teal: '#1fa39a', blue: '#2f7fe0', navy: '#26324f', black: '#2a2a35', carrot: '#ff8420', pink: '#ff7fb0', glass: '#ffdf8a', metal: '#8f9db0', cyan: '#4fe3ff',
};
/** Uden for vinteren udelades al sne (C.snow) fra modellerne */
export const sne = { med: true };
/** farve + glød (0..1) + svaj på hele stykket, og flyt/drej/skalér det */
export function paint(g, color, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], glow = 0, sway = 0, top = null } = {}) {
  if (!sne.med) { if (color === C.snow) return null; if (top === C.snow) top = null; }
  g = g.index ? g.toNonIndexed() : g;
  if (typeof s === 'number') s = [s, s, s];
  M.compose(P.set(...p), Q.setFromEuler(E.set(r[0], r[1], r[2], 'YXZ')), S.set(...s)); g.applyMatrix4(M);
  const n = g.attributes.position.count, c = new Float32Array(n * 3), a = new Float32Array(n * 2), nor = g.attributes.normal;
  col.set(color); const cr = col.r, cg = col.g, cb = col.b; if (top) col.set(top);
  for (let i = 0; i < n; i++) {
    const t = top && nor.getY(i) > 0.55; c[i * 3] = t ? col.r : cr; c[i * 3 + 1] = t ? col.g : cg; c[i * 3 + 2] = t ? col.b : cb;
    a[i * 2] = glow; a[i * 2 + 1] = sway;
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setAttribute('normal', nor);
  o.setAttribute('color', new THREE.BufferAttribute(c, 3)); o.setAttribute('aFx', new THREE.BufferAttribute(a, 2)); return o;
}
export const merge = (list) => mergeGeometries(list.filter(Boolean), false);

/** afrundet kasse, 108 trekanter */
export function rboxGeo(w, h, d, r = 0.12) {
  r = Math.min(r, w / 2, h / 2, d / 2); const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2], v = [0, 0, 0], k = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i); let l = 0;
    for (let j = 0; j < 3; j++) { const q = Math.round((v[j] + .5) * 3); v[j] = q === 0 ? -H[j] : q === 3 ? H[j] : q === 1 ? -(H[j] - r) : H[j] - r; const c = Math.max(-(H[j] - r), Math.min(H[j] - r, v[j])); k[j] = v[j] - c; v[j] = c; l += k[j] * k[j]; }
    l = Math.sqrt(l) || 1; for (let j = 0; j < 3; j++) k[j] /= l;
    p.setXYZ(i, v[0] + k[0] * r, v[1] + k[1] * r, v[2] + k[2] * r); n.setXYZ(i, k[0], k[1], k[2]);
  }
  return g;
}
export const rbox = (w, h, d, color, o = {}) => paint(rboxGeo(w, h, d, o.rad), color, o);
export const box = (w, h, d, color, o) => paint(new THREE.BoxGeometry(w, h, d), color, o);
export const ball = (r, color, o = {}) => paint(new THREE.SphereGeometry(r, o.seg || 12, o.rows || 8), color, o);
export const cyl = (r0, r1, h, color, o = {}) => paint(new THREE.CylinderGeometry(r0, r1, h, o.seg || 12, 1, o.open || false), color, o);
export const cone = (r, h, color, o = {}) => paint(new THREE.ConeGeometry(r, h, o.seg || 10), color, o);
export const torus = (R, r, color, o = {}) => paint(new THREE.TorusGeometry(R, r, o.rows || 6, o.seg || 16, o.arc || Math.PI * 2), color, o);
/** tværsnit [[x,y]..] trukket ud langs z */
export function prism(pts, d, color, o = {}) {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.deleteAttribute('uv'); return paint(g, color, o);
}

export const uTime = { value: 0 };
/** Ét fælles materiale til alt legetøj: hjørnefarver, glød, kantlys og svajende tøj */
export function toyMaterial(night = 0) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = uTime; s.uniforms.uRim = { value: night ? 0.34 : 0.22 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aFx; varying float vGlow; uniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vGlow = aFx.x; if (aFx.y > 0.) { float ph = uTime * 2.6 + position.x * 1.3; transformed.z += sin(ph) * aFx.y * .22; transformed.x += cos(ph * .8) * aFx.y * .06; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; uniform float uRim;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vGlow;
        float rim = 1. - max(dot(normalize(vNormal), normalize(vViewPosition)), 0.);
        totalEmissiveRadiance += (diffuseColor.rgb * .7 + vec3(.12, .16, .24)) * pow(rim, 3.) * uRim;`);
  };
  m.customProgramCacheKey = () => 'toy' + (night ? 1 : 0);
  return m;
}
