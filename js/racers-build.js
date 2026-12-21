// Byggesæt til figurerne: alt samles i én geometri med stive knogler (ét draw call pr. figur).
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _c = new THREE.Color();

export class Builder {
  constructor(detail = 1) {
    this.detail = detail; this.pos = []; this.nor = []; this.col = []; this.fx = []; this.si = []; this.sw = []; this.idx = [];
    this.boneIdx = {}; this.oy = 0; this.oz = 0; this.info = {};
  }
  // bone: navn eller (x,y,z)=>[a,b,vægtB]. color: hex eller (x,y,z)=>hex
  add(geo, bone, color, x = 0, y = 0, z = 0, o = {}) {
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'YXZ'); _q.setFromEuler(_e);
    const k = o.s || 1; _s.set((o.sx || 1) * k, (o.sy || 1) * k, (o.sz || 1) * k); _p.set(x, y, z);
    if (o.q) _q.copy(o.q);
    _m.compose(_p, _q, _s); _n.getNormalMatrix(_m);
    const P = geo.attributes.position, N = geo.attributes.normal, base = this.pos.length / 3;
    const fnC = typeof color === 'function', fnB = typeof bone === 'function';
    if (!fnC) _c.set(color);
    const g = o.gloss || 0, gl = o.glow || 0, dark = o.ao || 0;
    let y0 = 1e9, y1 = -1e9;
    if (dark) for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i).applyMatrix4(_m); y0 = Math.min(y0, _v.y); y1 = Math.max(y1, _v.y); }
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i);
      if (fnC) _c.set(color(_v.x, _v.y, _v.z));
      _v.applyMatrix4(_m);
      const a = dark ? 1 - dark * (1 - (_v.y - y0) / (y1 - y0)) : 1;
      this.pos.push(_v.x, _v.y + this.oy, _v.z + this.oz); this.col.push(_c.r * a, _c.g * a, _c.b * a); this.fx.push(g, gl);
      if (fnB) { const w = bone(_v.x, _v.y, _v.z); this.si.push(this.boneIdx[w[0]], this.boneIdx[w[1]], 0, 0); this.sw.push(1 - w[2], w[2], 0, 0); }
      else { this.si.push(this.boneIdx[bone], 0, 0, 0); this.sw.push(1, 0, 0, 0); }
      _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); this.nor.push(_v.x, _v.y, _v.z);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.idx.push(base + geo.index.getX(i));
    else for (let i = 0; i < P.count; i++) this.idx.push(base + i);
    geo.dispose();
    return this;
  }
  both(geo, bones, color, x, y, z, o = {}) { // spejlet par, venstre (-x) og højre (+x)
    const b = Array.isArray(bones) ? bones : [bones, bones];
    this.add(geo.clone(), b[0], color, -x, y, z, { ...o, ry: -(o.ry || 0), rz: -(o.rz || 0) });
    return this.add(geo, b[1], color, x, y, z, o);
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    f('position', this.pos, 3); f('normal', this.nor, 3); f('color', this.col, 3); f('aFx', this.fx, 2); f('skinWeight', this.sw, 4);
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setIndex(this.idx);
    return g;
  }
  seg(n) { return Math.max(4, Math.round(n >= 18 ? n * (.5 + this.detail * .5) : n * this.detail)); }
  ball(r, w = 14, h = 10) { return new THREE.SphereGeometry(r, this.seg(w), this.seg(h)); }
  dome(w = 14, h = 7) { return new THREE.SphereGeometry(1, this.seg(w), this.seg(h), 0, Math.PI * 2, 0, Math.PI / 2); }
  cap(r, l, c = 3, w = 9) { return new THREE.CapsuleGeometry(r, l, c, this.seg(w), 1); }
  cone(r, h, w = 10) { return new THREE.ConeGeometry(r, h, this.seg(w), 2); }
  cyl(a, b, h, w = 14) { return new THREE.CylinderGeometry(a, b, h, this.seg(w), 1); }
  torus(R, r, a = 7, b = 18, arc = Math.PI * 2) { return new THREE.TorusGeometry(R, r, this.seg(a), this.seg(b), arc); }
  tube(pts, r, n = 16, a = 6) { return this.taper(pts, () => r, n, a); }
  // rør med skiftende tykkelse: rf(t)
  taper(pts, rf, n = 14, a = 8) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), N = this.seg(n), A = this.seg(a);
    const g = new THREE.TubeGeometry(c, N, 1, A, false), P = g.attributes.position, C = new THREE.Vector3();
    for (let i = 0; i <= N; i++) {
      c.getPointAt(i / N, C); const r = Math.max(.002, rf(i / N));
      for (let j = 0; j <= A; j++) { const k = i * (A + 1) + j; _v.fromBufferAttribute(P, k).sub(C).multiplyScalar(r).add(C); P.setXYZ(k, _v.x, _v.y, _v.z); }
    }
    g.computeVertexNormals();
    const M = g.attributes.normal;
    for (let i = 0; i <= N; i++) { const a0 = i * (A + 1), b0 = a0 + A; _v.fromBufferAttribute(M, a0); _p.fromBufferAttribute(M, b0); _v.add(_p).normalize(); M.setXYZ(a0, _v.x, _v.y, _v.z); M.setXYZ(b0, _v.x, _v.y, _v.z); }
    return g;
  }
  lathe(pts, n = 22) { return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), this.seg(n)); }
  box(w, h, d, r = 0.05) { // afrundet kasse, 108 trekanter
    if (r <= .025) return new THREE.BoxGeometry(w, h, d);
    const g = new THREE.BoxGeometry(3, 3, 3, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2];
    r = Math.min(r, H[0], H[1], H[2]);
    for (let i = 0; i < P.count; i++) {
      const a = [P.getX(i), P.getY(i), P.getZ(i)], q = [], dir = [];
      for (let k = 0; k < 3; k++) { const s = Math.sign(a[k]); q[k] = s * (H[k] - r); dir[k] = Math.abs(a[k]) > 1 ? s : 0; }
      const l = Math.hypot(...dir) || 1;
      P.setXYZ(i, q[0] + dir[0] / l * r, q[1] + dir[1] / l * r, q[2] + dir[2] / l * r); N.setXYZ(i, dir[0] / l, dir[1] / l, dir[2] / l);
    }
    return g;
  }
  star(r, d = 0.05) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, R = i % 2 ? r * 0.5 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); }
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g;
  }
}
const _t = new THREE.Color(), _t2 = new THREE.Color();
export const mix = (a, b, k) => '#' + _t.set(a).lerp(_t2.set(b), k).getHexString();

// Delt shader: blødt kantlys, glans, glød og nordlys-regnbue
export function racerMaterial() {
  const u = { uStar: { value: 0 }, uTime: { value: 0 } };
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aFx; varying vec2 vFx; varying vec3 vLp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx=aFx; vLp=position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFx; varying vec3 vLp; uniform float uStar,uTime;')
      .replace('#include <opaque_fragment>', `
        vec3 vd=normalize(vViewPosition); float nv=clamp(dot(normal,vd),0.,1.);
        float rim=pow(1.-nv,3.);
        outgoingLight+=diffuseColor.rgb*0.10+rim*(diffuseColor.rgb*.45+vec3(.10,.14,.2));
        float sp=pow(max(dot(normal,normalize(vd+vec3(-.45,.8,.35))),0.),48.);
        outgoingLight+=vFx.x*(sp*.9+rim*.25);
        outgoingLight=mix(outgoingLight,diffuseColor.rgb,vFx.y);
        if(uStar>.001){ vec3 rb=.55+.45*cos(6.2831*(vLp.y*.55+vLp.z*.35-uTime*1.1+vec3(0.,.33,.67)));
          outgoingLight=mix(outgoingLight,rb*(.55+.6*dot(outgoingLight,vec3(.33)))+rim*rb*.9,uStar*.5); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'racer1';
  m.userData.u = u;
  return m;
}
