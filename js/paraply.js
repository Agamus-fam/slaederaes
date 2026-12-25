// Paraplyen, man svæver under, når man letter fra bakketoppene på Engen.
import * as THREE from 'three';
export function makeParaply(farve) {
  const g = new THREE.Group(), top = new THREE.SphereGeometry(1.15, 16, 6, 0, Math.PI * 2, 0, 1.25), a = new THREE.Color(farve), b = new THREE.Color('#fffdf6');
  const flad = top.toNonIndexed(), q = flad.attributes.position, f = new Float32Array(q.count * 3); // hver bane sin farve
  for (let i = 0; i < q.count; i += 3) { const x = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, z = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3, k = Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI / 4)) % 2 ? a : b; for (let j = 0; j < 3; j++) k.toArray(f, (i + j) * 3); }
  flad.setAttribute('color', new THREE.BufferAttribute(f, 3)); top.dispose();
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.12 }), s = new THREE.MeshLambertMaterial({ color: '#7a4826' }), stang = new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6);
  const t = new THREE.Mesh(flad, m), r = new THREE.Mesh(stang, s); t.position.y = 1.55; t.scale.y = 0.8; r.position.y = 1.65; g.add(t, r); g.visible = false; let k = 0;
  return { group: g,
    /** aaben: 0..1, folder sig blødt ud og ind */
    update(dt, aaben, tid) { k += ((aaben ? 1 : 0) - k) * Math.min(1, dt * (aaben ? 9 : 14)); g.visible = k > 0.04; if (!g.visible) return; g.scale.set(k, 0.5 + 0.5 * k, k); g.rotation.z = Math.sin(tid * 3.1) * 0.09; },
    dispose() { flad.dispose(); stang.dispose(); m.dispose(); s.dispose(); } };
}
