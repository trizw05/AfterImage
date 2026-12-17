// Ruins & litter scatter: crumpled paper, cans, bottles, broken tiles, fallen ceiling tiles,
// leaves. Instanced, so whole rooms of mess cost a handful of draw calls.
import * as THREE from 'three';
import { rng } from '../data/rooms.js';

const KINDS = {
  paper: { geo: () => new THREE.TetrahedronGeometry(0.09, 0), mat: 'paperMound', y: 0.04, s: [0.6, 1.6] },
  can: { geo: () => new THREE.CylinderGeometry(0.035, 0.035, 0.12, 7).rotateZ(Math.PI / 2), mat: 'chrome', y: 0.035, s: [0.9, 1.1] },
  bottle: { geo: () => new THREE.CylinderGeometry(0.03, 0.04, 0.26, 6).rotateZ(Math.PI / 2), mat: 'glass', y: 0.04, s: [0.9, 1.1] },
  chunk: { geo: () => new THREE.DodecahedronGeometry(0.12, 0), mat: 'rubble', y: 0.05, s: [0.4, 1.8] },
  tile: { geo: () => new THREE.BoxGeometry(0.6, 0.02, 0.6), mat: 'ceiling', y: 0.02, s: [0.6, 1.1] },
  leaf: { geo: () => new THREE.CircleGeometry(0.05, 5).rotateX(-Math.PI / 2), mat: 'darkWood', y: 0.006, s: [0.6, 1.4] },
};

// spec: { rect:[x0,z0,x1,z1], y, seed, mix: {paper: n, can: n, ...} }
export function scatterLitter(ctx, spec) {
  const r = rng(spec.seed ?? 1);
  const y0 = spec.y ?? 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  for (const [kind, n] of Object.entries(spec.mix)) {
    const K = KINDS[kind]; if (!K || !n) continue;
    const inst = new THREE.InstancedMesh(K.geo(), ctx.mats[K.mat], n);
    for (let i = 0; i < n; i++) {
      const [x0, z0, x1, z1] = spec.rect;
      // cluster towards walls/corners a little: litter collects at edges
      let u = r(), v = r();
      if (r() < 0.5) u = u < 0.5 ? u * u : 1 - (1 - u) * (1 - u);
      p.set(x0 + u * (x1 - x0), y0 + K.y, z0 + v * (z1 - z0));
      const flat = kind === 'tile' || kind === 'leaf';
      e.set(flat ? (r() - 0.5) * 0.3 : r() * 6, r() * 6, flat ? (r() - 0.5) * 0.3 : r() * 6); q.setFromEuler(e);
      const s = K.s[0] + r() * (K.s[1] - K.s[0]);
      sc.set(s, kind === 'paper' ? s * 0.5 : s, s);
      m4.compose(p, q, sc); inst.setMatrixAt(i, m4);
    }
    ctx.scene.add(inst);
  }
}

// Ceiling tiles hanging down by a corner (moodboard: decayed cinema ceilings).
export function hangingTile(ctx, x, y, z, tilt) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.02, 0.6), ctx.mats.ceiling);
  m.geometry.translate(0.3, 0, 0.3);
  m.position.set(x, y, z); m.rotation.set(tilt, tilt * 0.7, 0.9 + tilt * 0.3);
  ctx.scene.add(m);
  // hole left behind in the ceiling
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), ctx.mats.blackMatte);
  hole.rotation.x = Math.PI / 2; hole.position.set(x + 0.3, y - 0.005, z + 0.3);
  ctx.scene.add(hole);
}

// Red/white caution tape between two points (sags a little).
export function tape(ctx, a, b, sag = 0.12) {
  const pa = new THREE.Vector3(...a), pb = new THREE.Vector3(...b);
  const len = pa.distanceTo(pb);
  const g = new THREE.PlaneGeometry(len, 0.07, 12, 1);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getX(i) / len + 0.5;
    pos.setY(i, pos.getY(i) - Math.sin(t * Math.PI) * sag);
    uv.setX(i, uv.getX(i) * len / 0.6);
  }
  const m = new THREE.Mesh(g, ctx.mats.tape);
  m.position.copy(pa).add(pb).multiplyScalar(0.5);
  m.rotation.y = -Math.atan2(pb.z - pa.z, pb.x - pa.x);
  ctx.scene.add(m);
  return m;
}

// A rubble pile (mound of chunks) — for collapsed things.
export function rubblePile(ctx, cx, cz, radius, height, seed, y = 0) {
  const r = rng(seed);
  const n = Math.floor(radius * radius * 22);
  const inst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.2, 0), ctx.mats.rubble, n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * radius;
    const h = height * (1 - d / radius) * (0.6 + r() * 0.5);
    p.set(cx + Math.cos(a) * d, y + h * r(), cz + Math.sin(a) * d);
    e.set(r() * 6, r() * 6, r() * 6); q.setFromEuler(e);
    const s = 0.5 + r() * 1.6; sc.set(s, s * (0.5 + r() * 0.6), s);
    m4.compose(p, q, sc); inst.setMatrixAt(i, m4);
  }
  ctx.scene.add(inst);
}
