// Kæmpesnebolden
import * as THREE from 'three';
export function createExtras(scene, track, sim) {
  const R = 4.2, ball = sim.ball, group = new THREE.Group(); scene.add(group); const junk = [];
  let mesh = null, shade = null, puff = 0; const spin = new THREE.Group();
  if (ball) {
    const g = new THREE.IcosahedronGeometry(R, 4), p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(), k = 1 + 0.035 * Math.sin(n.x * 7 + n.y * 5) + 0.03 * Math.sin(n.z * 9 - n.y * 6); p.setXYZ(i, v.x * k, v.y * k, v.z * k); const c = 0.8 + (k - 1) * 3.2; col[i * 3] = c * 0.93; col[i * 3 + 1] = c * 0.98; col[i * 3 + 2] = Math.min(1, c * 1.1); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    mesh = new THREE.Mesh(g, m); spin.add(mesh); junk.push(g, m);
    // ting den har rullet op på vejen: gren, støvle, kagle, flag
    const bits = [[0x8a5a35, 0.28, 2.4], [0xd8342b, 0.5, 1.2], [0x2f7d4f, 0.7, 1.6], [0xffc21a, 0.42, 1.1], [0x2f8cff, 0.5, 1.3], [0xd8342b, 0.35, 1.5], [0x6b4226, 0.24, 2.6]];
    bits.forEach(([c, r, l], i) => { const bg = new THREE.CapsuleGeometry(r, l, 3, 7), bm = new THREE.MeshLambertMaterial({ color: c }), b = new THREE.Mesh(bg, bm), a = i * 2.4, y = 1 - (i + 0.5) * 2 / bits.length, q = Math.sqrt(1 - y * y); b.position.set(Math.cos(a) * q, y, Math.sin(a) * q).multiplyScalar(R + 0.15); b.lookAt(0, 0, 0); b.rotateX(0.5); spin.add(b); junk.push(bg, bm); });
    group.add(spin); const sg = new THREE.CircleGeometry(R * 1.05, 24), sm = new THREE.MeshBasicMaterial({ color: 0x23407a, transparent: true, opacity: 0.32, depthWrite: false }); shade = new THREE.Mesh(sg, sm); group.add(shade); junk.push(sg, sm); group.visible = false;
  }
  return {
    R, ballOn: () => !!ball && ball.on && ball.s > 0,
    update(t, views) {
      if (ball) { group.visible = ball.on && ball.s > ball.s0; if (group.visible) { track.toWorld(ball.s, ball.x, R * 0.93, spin.position); spin.rotation.order = 'YXZ'; spin.rotation.set(-(ball.s - ball.s0) / R, track.yaw(ball.s), 0); track.toWorld(ball.s, ball.x, 0.12, shade.position); shade.rotation.order = 'YXZ'; shade.rotation.set(-Math.PI / 2 + track.pitch(ball.s), track.yaw(ball.s), 0); } }
    },
    dispose() { scene.remove(group); for (const j of junk) j.dispose(); },
  };
}
