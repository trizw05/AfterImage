// PAPER ROOM — where the map promises the Projection Room. Waste paper, one swinging bulb, one window.
import * as THREE from 'three';
import { worldLayout, H, rng } from '../../data/rooms.js';
import { scatterLitter } from '../litter.js';

export function buildPaperRoom(ctx) {
  const P = worldLayout.paperRoom;
  const { mats } = ctx;
  const fy = H.floor2;

  // Swinging bulb on a cord (the real light follows it — see build.js).
  const b = P.bulb;
  const pivot = new THREE.Group(); pivot.position.set(...b.pos); ctx.scene.add(pivot);
  ctx.cyl({ r: 0.008, h: b.cord, pos: [0, -b.cord, 0], mat: 'blackMatte', seg: 4, parent: pivot });
  ctx.cyl({ r: 0.05, h: 0.08, pos: [0, -b.cord - 0.02, 0], mat: 'metal', seg: 6, parent: pivot });
  const bulb = ctx.bulb([0, -b.cord - 0.1, 0], { size: 0.06, glow: 1.4, parent: pivot });
  ctx.update((dt, t) => { pivot.rotation.z = Math.sin(t * b.speed) * b.swingAmp; pivot.rotation.x = Math.sin(t * b.speed * 0.63 + 1) * b.swingAmp * 0.4; });

  // Window: frame + mullions + dirty glass. The street outside is real geometry.
  const w = P.window; const wzc = (w.a + w.b) / 2, wyc = (w.y0 + w.y1) / 2, ww = w.b - w.a, wh = w.y1 - w.y0;
  ctx.plane({ w: ww, h: wh, pos: [w.x + 0.02, wyc, wzc], rotY: Math.PI / 2, mat: 'glass' });
  // pale cool sheen on the dirty glass (the outside light)
  ctx.plane({ w: ww, h: wh, pos: [w.x + 0.03, wyc, wzc], rotY: Math.PI / 2, mat: new THREE.MeshBasicMaterial({ color: 0x8fb4d8, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }) });
  for (const z of [w.a, wzc, w.b]) ctx.box({ size: [0.1, wh, 0.06], pos: [w.x + 0.05, w.y0, z], mat: 'darkWood' });
  for (const y of [w.y0, wyc, w.y1]) ctx.box({ size: [0.1, 0.06, ww], pos: [w.x + 0.05, y - 0.03, wzc], mat: 'darkWood' });
  ctx.box({ size: [0.25, 0.05, ww + 0.2], pos: [w.x + 0.12, w.y0 - 0.05, wzc], mat: 'paperWall' });
  ctx.glow([w.x + 0.4, wyc, wzc], 0xbcd4ff, 2.2, 0.18);

  // Waste paper: mounds + ~1000 instanced sheets across 4 atlas quadrants.
  // Upper hemisphere only, so nothing pokes through the lobby ceiling below.
  const moundGeo = new THREE.SphereGeometry(1, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  { // lumpy: jitter by a hash of position so seam vertices move together
    const p = moundGeo.attributes.position;
    const hash = (x, z) => { const s = Math.sin(x * 12.99 + z * 78.23) * 43758.55; return s - Math.floor(s); };
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.05) { const k = 0.8 + hash(p.getX(i), p.getZ(i)) * 0.4; p.setXYZ(i, p.getX(i) * k, p.getY(i) * (1.6 - k), p.getZ(i) * k); }
    moundGeo.computeVertexNormals();
  }
  const moundAt = (x, z) => { // height of the paper surface at (x,z)
    let h = 0; for (const m of P.mounds) { const d = Math.hypot(x - m.pos[0], z - m.pos[1]) / m.r; if (d < 1) h = Math.max(h, m.h * Math.sqrt(1 - d * d)); } return h;
  };
  for (const m of P.mounds) {
    const mesh = new THREE.Mesh(moundGeo, mats.paperMound);
    mesh.position.set(m.pos[0], fy, m.pos[1]); mesh.scale.set(m.r, m.h, m.r); ctx.scene.add(mesh);
  }
  const sh = P.sheets; const r = rng(sh.seed);
  const per = Math.ceil(sh.count / 4);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  for (let k = 0; k < 4; k++) {
    const geo = new THREE.PlaneGeometry(0.21, 0.297);
    const uv = geo.attributes.uv; const ox = (k % 2) * 0.5, oy = 0.5 - Math.floor(k / 2) * 0.5;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ox + uv.getX(i) * 0.5, oy + uv.getY(i) * 0.5);
    const inst = new THREE.InstancedMesh(geo, mats.paper, per);
    for (let i = 0; i < per; i++) {
      const x = sh.rect[0] + r() * (sh.rect[2] - sh.rect[0]), z = sh.rect[1] + r() * (sh.rect[3] - sh.rect[1]);
      const y = fy + moundAt(x, z) + 0.01 + r() * 0.02;
      e.set(-Math.PI / 2 + (r() - 0.5) * 0.9, r() * Math.PI * 2, (r() - 0.5) * 0.9, 'YXZ'); q.setFromEuler(e);
      m4.compose(v.set(x, y, z), q, one); inst.setMatrixAt(i, m4);
    }
    ctx.scene.add(inst);
  }
  // A few sheets falling slowly through the bulb light, forever.
  const fall = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.297), mats.paper);
    m.userData = { dynamic: true, x: 0.8 + r() * 3, z: 6.4 + r() * 6, phase: r() * 10, speed: 0.12 + r() * 0.1 };
    ctx.scene.add(m); fall.push(m);
  }
  ctx.update((dt, t) => {
    for (const m of fall) {
      const u = m.userData; const span = H.upperCeil - fy - 0.2;
      const k = ((t * u.speed + u.phase) % span);
      m.position.set(u.x + Math.sin(t * 0.8 + u.phase) * 0.4, H.upperCeil - 0.1 - k, u.z + Math.cos(t * 0.6 + u.phase) * 0.3);
      m.rotation.set(Math.sin(t * 1.3 + u.phase) * 1.2, t * 0.5 + u.phase, Math.cos(t * 1.1 + u.phase) * 0.8);
    }
  });

  for (const bx of P.boxes) ctx.box({ size: bx.size, pos: [bx.pos[0], fy + bx.pos[1], bx.pos[2]], rotY: bx.rotY, mat: 'cardboard', tile: 1, collide: true });
  const cb = P.cabinet;
  ctx.box({ size: cb.size, pos: [cb.pos[0], fy, cb.pos[2]], mat: 'tealPaint', collide: true });
  for (let i = 0; i < 3; i++) ctx.box({ size: [0.02, 0.3, 0.4], pos: [cb.pos[0] - cb.size[0] / 2 - 0.01, fy + 0.15 + i * 0.42, cb.pos[2]], mat: 'mustardPaint' });

  // "Private property / to be cleared" notice.
  ctx.plane({ w: 0.6, h: 0.82, pos: P.notice.pos, rotY: P.notice.rotY, mat: mats.signs.notice });

  // Bricked-up projection ports on the wall facing the auditorium side.
  // What is left of the film vault: a rack of rusting film cans.
  for (const [x, z] of P.filmCans) {
    ctx.box({ size: [0.5, 1.6, 0.6], pos: [x, fy, z], mat: 'metal', collide: true });
    for (let k = 0; k < 6; k++) ctx.cyl({ r: 0.2, h: 0.05, pos: [x - 0.32, fy + 0.2 + k * 0.24, z], mat: k % 2 ? 'chrome' : 'metal', rot: [0, 0, Math.PI / 2], seg: 12, center: true });
  }
  scatterLitter(ctx, { rect: [0.4, 5.6, 4.3, 13.8], y: fy, seed: 34, mix: { can: 6, leaf: 10 } });

  return { bulbMesh: bulb.mesh };
}

export { H };
