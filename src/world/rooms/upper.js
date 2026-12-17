// UPPER LEVEL — a long dark corridor behind the grand circle (X, taped off).
// The projection room door (X) is boarded; warm light leaks through the gaps, a reel turns
// behind them, newspaper clippings are pinned on the planks. The most compelling place you can't reach.
import * as THREE from 'three';
import { worldLayout, H, rng } from '../../data/rooms.js';
import { tape, rubblePile, scatterLitter } from '../litter.js';

export function buildUpper(ctx) {
  const U = worldLayout.upper;
  const { mats, tex } = ctx;
  const F2 = H.floor2;
  const r = rng(91);

  // Corridor: runner, mostly-dead sconces, litter.
  const cr = U.corridorRunner.rect;
  ctx.box({ size: [cr[2] - cr[0], 0.02, cr[3] - cr[1]], pos: [(cr[0] + cr[2]) / 2, F2 + 0.01, (cr[1] + cr[3]) / 2], mat: 'carpet', tile: 1 });
  for (const s of U.sconces) {
    if (s.dead) ctx.box({ size: [0.04, 0.3, 0.2], pos: [s.pos[0], s.pos[1] - 0.3, s.pos[2]], mat: 'gold' });
    else ctx.sconce(s);
  }
  scatterLitter(ctx, { rect: [4.8, -17.6, 6.9, 13.6], y: F2, seed: 92, mix: { paper: 40, leaf: 15, chunk: 10 } });

  // ── The boarded projection-room door, built in a local frame ─────────────
  // local x runs along the door (world +z), local -z points into the corridor (world +x).
  const B = U.boards;
  const grp = new THREE.Group(); grp.position.set(B.x, 0, B.zc); grp.rotation.y = B.rotY; ctx.scene.add(grp);
  const bw = B.width, totalH = B.y1 - B.y0;
  const ph = (totalH - B.gap * (B.planks + 1)) / B.planks;
  const gaps = [];
  for (let i = 0; i < B.planks; i++) {
    const y = B.y0 + B.gap + i * (ph + B.gap);
    const p = ctx.box({ size: [bw + 0.3 + r() * 0.3, ph, 0.05], pos: [(r() - 0.5) * 0.2, y + ph / 2, -0.05], mat: 'plank', center: true, tile: 1.5, parent: grp });
    p.rotation.z = (r() - 0.5) * 0.05;
    if (i > 0) {
      gaps.push(y - B.gap / 2);
      // bright slit behind every gap: the light leak reads from any angle
      ctx.plane({ w: bw, h: B.gap * 1.6, pos: [0, y - B.gap / 2, 0.04], rotY: Math.PI, mat: 'boothGlow', parent: grp });
    }
    for (const x of [-bw / 2 + 0.1, bw / 2 - 0.1]) ctx.box({ size: [0.025, 0.025, 0.02], pos: [x, y + ph / 2, -0.085], mat: 'chrome', center: true, parent: grp });
  }
  for (const s of [1, -1]) { const d = ctx.box({ size: [Math.hypot(bw, totalH) - 0.2, 0.16, 0.05], pos: [0, (B.y0 + B.y1) / 2, -0.11], mat: 'plank', center: true, tile: 1.5, parent: grp }); d.rotation.z = s * Math.atan2(totalH, bw); }
  ctx.collider(B.x - 0.15, B.y0, B.zc - bw / 2, B.x + 0.1, B.y1, B.zc + bw / 2);
  ctx.plane({ w: 1.7, h: 0.42, pos: [0, B.y1 + 0.3, -0.16], rotY: Math.PI, mat: mats.signs.projection, parent: grp });

  // Newspaper clippings pinned on the boards (EVIDENCE 3).
  for (const c of U.clippings) {
    ctx.plane({ w: c.w, h: c.h, pos: [c.lx, c.y, -0.15], rotY: Math.PI, rotZ: c.rot, mat: mats.news[c.kind], parent: grp });
    ctx.box({ size: [0.03, 0.03, 0.03], pos: [c.lx, c.y + c.h / 2 - 0.05, -0.17], mat: 'oxblood', center: true, parent: grp });
  }

  // Behind the boards: the sealed projection room, glowing, a reel turning for no one.
  const bo = U.booth;
  ctx.plane({ w: 4.5, h: totalH + 0.5, pos: [0, (B.y0 + B.y1) / 2 + 0.2, bo.glowZ], rotY: Math.PI, mat: 'boothGlow', parent: grp });
  const reel = new THREE.Group(); reel.position.set(bo.reel.lx, bo.reel.y, bo.reel.lz); grp.add(reel);
  const R = bo.reel.r;
  reel.add(new THREE.Mesh(new THREE.RingGeometry(R * 0.85, R, 28), mats.silhouette));
  reel.add(new THREE.Mesh(new THREE.CircleGeometry(R * 0.18, 12), mats.silhouette));
  for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.PlaneGeometry(R * 1.7, 0.05), mats.silhouette); sp.rotation.z = i * Math.PI / 6; reel.add(sp); }
  for (let i = 0; i < 3; i++) { const blade = new THREE.Mesh(new THREE.CircleGeometry(R * 0.32, 10, 0, Math.PI * 0.55), mats.silhouette); blade.rotation.z = i * Math.PI * 2 / 3; reel.add(blade); }
  reel.rotation.y = Math.PI;
  mats.silhouette.side = THREE.DoubleSide;
  ctx.box({ size: [0.6, 1.3, 0.9], pos: [bo.projector.lx, F2, bo.projector.lz], mat: mats.silhouette, parent: grp });
  const reel2 = reel.clone(); reel2.position.set(bo.projector.lx - 0.3, F2 + 1.95, bo.projector.lz + 0.1); reel2.scale.setScalar(0.7); grp.add(reel2);
  ctx.update((dt) => { reel.rotation.z -= dt * 0.9; reel2.rotation.z -= dt * 1.3; });

  // Little projection ports high on the corridor wall, leaking light (the "window aligned to screen").
  for (const [z, y] of U.ports) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.13, 12), mats.boothGlow); m.position.set(B.x + 0.16, y, z); m.rotation.y = Math.PI / 2; ctx.scene.add(m);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.19, 12), mats.gold); ring.position.set(B.x + 0.161, y, z); ring.rotation.y = Math.PI / 2; ctx.scene.add(ring);
    ctx.glow([B.x + 0.4, y, z], 0xffa040, 0.9, 0.5);
  }

  // ── Fake volumetric beams through the gaps, into the corridor and over the parapet ──
  const beamMat = new THREE.MeshBasicMaterial({ map: tex.beam, color: 0xffb066, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const bm = U.beams; const beams = [];
  gaps.forEach((gy, i) => {
    const L = bm.length * (0.8 + (i % 3) * 0.2), drop = bm.drop * (0.6 + (gy - B.y0) / totalH);
    const len = Math.hypot(L, drop), phi = Math.atan2(drop, L);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(bw * 0.95, len), beamMat.clone());
    m.rotation.x = Math.PI / 2 - phi;
    m.position.set(0, gy - drop / 2, -L / 2 - 0.1);
    grp.add(m); beams.push(m);
  });
  for (const [x, y] of [[-0.6, 6.4], [0.75, 5.2], [0.1, 6.8]]) { // knot holes
    const L = 3, geo = new THREE.CylinderGeometry(0.03, 0.3, L, 10, 1, true);
    geo.rotateX(Math.PI / 2 - 0.3);
    const m = new THREE.Mesh(geo, beamMat.clone()); m.position.set(x, y - 0.44, -L / 2 * 0.95); grp.add(m); beams.push(m);
  }
  ctx.update((dt, t, s) => {
    beams.forEach((b, i) => { b.material.opacity = (0.06 + (i % 2) * 0.05) * (s.reduced ? 1 : 0.85 + 0.15 * Math.sin(t * 1.7 + i * 1.3) * Math.sin(t * 0.37 + i)); });
  });

  // ── Dust motes drifting in the light ─────────────────────────────────────
  const Dd = U.dust; const [dx0, dy0, dz0, dx1, dy1, dz1] = Dd.box;
  const pos = new Float32Array(Dd.count * 3), seeds = new Float32Array(Dd.count);
  for (let i = 0; i < Dd.count; i++) { pos[i * 3] = dx0 + r() * (dx1 - dx0); pos[i * 3 + 1] = dy0 + r() * (dy1 - dy0); pos[i * 3 + 2] = dz0 + r() * (dz1 - dz0); seeds[i] = r() * 100; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  ctx.scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ map: tex.glow, color: 0xffd6a0, size: 0.018, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })));
  ctx.update((dt, t) => {
    const p = dg.attributes.position.array;
    for (let i = 0; i < Dd.count; i++) {
      const s = seeds[i];
      p[i * 3] += Math.sin(t * 0.3 + s) * 0.0015;
      p[i * 3 + 1] -= 0.0012 + Math.sin(t * 0.5 + s * 1.7) * 0.001;
      p[i * 3 + 2] += Math.cos(t * 0.23 + s) * 0.0015;
      if (p[i * 3 + 1] < dy0) p[i * 3 + 1] = dy1;
    }
    dg.attributes.position.needsUpdate = true;
  });

  // Film cans by the boards.
  for (let i = 0; i < 5; i++) ctx.cyl({ r: 0.19, h: 0.05, pos: [6.6, F2 + i * 0.052, 1.4], mat: i % 2 ? 'metal' : 'chrome', seg: 12 });
  ctx.cyl({ r: 0.19, h: 0.05, pos: [5.9, F2 + 0.19, -2.6], mat: 'metal', seg: 12, rot: [1.4, 0, 0.3], center: true });

  // ── North end: steel fire door ───────────────────────────────────────────
  const fd = U.fireDoor;
  ctx.box({ size: [1.2, 2.3, 0.08], pos: [fd.x, F2, fd.z + 0.04], mat: 'steelWall', tile: 1.5 });
  ctx.box({ size: [0.9, 0.05, 0.05], pos: [fd.x, F2 + 1.05, fd.z + 0.12], mat: 'chrome' });
  ctx.plane({ w: 0.7, h: 0.25, pos: [fd.x, F2 + 2.55, fd.z + 0.09], mat: fireSignMat() });

  // ── South end: the right stair landing, collapsed and boarded (X) ────────
  const sb = U.southBlock;
  for (let i = 0; i < 6; i++) { const p = ctx.box({ size: [2.6, 0.18, 0.05], pos: [5.8, F2 + 0.3 + i * 0.45, sb.z - 0.04], mat: 'plank', center: true, tile: 1.5 }); p.rotation.z = (r() - 0.5) * 0.4; }
  rubblePile(ctx, 5.8, sb.z - 0.7, 1.1, 0.7, 93, F2);
  tape(ctx, [4.75, F2 + 1.0, sb.z - 1.3], [6.9, F2 + 1.05, sb.z - 1.3], 0.08);
  ctx.collider(4.6, F2, sb.z - 1.4, 7, F2 + 3, sb.z);

  // ── Grand circle (ABANDONED): tiers of broken seats, a collapsed hole, tape on the parapet ──
  const G = U.grandCircle;
  const tw = (G.x1 - G.x0) / G.tiers;
  const seatGeo = new THREE.BoxGeometry(0.48, 0.5, 0.46).translate(0, 0.25, 0);
  const backGeo = new THREE.BoxGeometry(0.08, 0.6, 0.46).translate(-0.2, 0.75, 0);
  const seats = [], backs = [];
  for (let i = 0; i < G.tiers; i++) {
    const top = F2 - G.drop * i, xa = G.x0 + i * tw;
    const inHole = (z) => i >= 2 && z > G.holeZ[0] && z < G.holeZ[1];
    // tier slab split around the hole
    const pieces = i >= 2 ? [[G.z0, G.holeZ[0]], [G.holeZ[1], G.z1]] : [[G.z0, G.z1]];
    for (const [za, zb] of pieces) ctx.box({ size: [tw, top - G.bottom, zb - za], pos: [xa + tw / 2, G.bottom, (za + zb) / 2], mat: 'darkWood', tile: 2 });
    for (let z = G.z0 + 0.4; z < G.z1 - 0.3; z += 0.62) {
      if (inHole(z) || r() < 0.3) continue;
      const m4 = new THREE.Matrix4().compose(new THREE.Vector3(xa + tw * 0.55, top, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.3, (r() - 0.5) * 0.4, (r() - 0.5) * 0.3)), new THREE.Vector3(1, 1, 1));
      seats.push(m4); if (r() > 0.35) backs.push(m4);
    }
  }
  for (const [geo, list, mat] of [[seatGeo, seats, mats.velvet], [backGeo, backs, mats.velvet]]) {
    const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((m, k) => im.setMatrixAt(k, m)); ctx.scene.add(im);
  }
  // splintered boards hanging into the hole
  for (let k = 0; k < 6; k++) { const p = ctx.box({ size: [tw * 1.2, 0.05, 0.25], pos: [G.x0 + 2.4 * tw + r() * tw, F2 - 0.9 - r() * 0.8, G.holeZ[0] + 0.3 + k * 0.65], mat: 'wood', center: true }); p.rotation.set(r() - 0.5, 0, 0.8 + r() * 0.5); }
  // front parapet with gold trim
  const pTop = F2 - G.drop * (G.tiers - 1);
  ctx.box({ size: [0.25, 1.0, G.z1 - G.z0], pos: [G.x1, pTop - 1.2, (G.z0 + G.z1) / 2], mat: 'oxblood', tile: 2 });
  ctx.box({ size: [0.3, 0.08, G.z1 - G.z0], pos: [G.x1, pTop - 0.2, (G.z0 + G.z1) / 2], mat: 'gold' });
  // caution tape along the corridor parapet and the landing edge
  tape(ctx, [7.08, F2 + 1.15, G.z0], [7.08, F2 + 1.15, G.z1], 0.25);
  tape(ctx, [7.1, F2 + 0.85, G.z0 + 2], [7.1, F2 + 0.9, G.z1 - 3], 0.3);
  tape(ctx, [7, F2 + 1.0, G.z0], [10, F2 + 1.0, G.z0], 0.08);
  for (const x of [7.6, 8.8, 9.9]) ctx.box({ size: [0.05, 1.0, 0.05], pos: [x, F2, G.z0], mat: 'gold' });
  ctx.box({ size: [3, 0.06, 0.06], pos: [8.5, F2 + 1.0, G.z0], mat: 'gold' });
  ctx.collider(7, F2, G.z0 - 0.08, 10.05, F2 + 2.2, G.z0 + 0.08);

  // Sign above the waste-paper room (ex film vault) door.
  ctx.plane({ w: 0.9, h: 0.35, pos: U.paperDoorSign.pos, rotY: U.paperDoorSign.rotY, mat: mats.signs.doorSign });
  const leaf = ctx.box({ size: [1.15, 2.15, 0.05], pos: [4.45, F2, 8.5], mat: 'darkWood', tile: 1.5 });
  leaf.geometry.translate(0.575, 0, 0); leaf.rotation.y = -Math.PI / 2 - 0.9; // hanging open into the room
}

function fireSignMat() {
  const c = document.createElement('canvas'); c.width = 280; c.height = 100; const g = c.getContext('2d');
  g.fillStyle = '#7a1a12'; g.fillRect(0, 0, 280, 100); g.fillStyle = '#f0e6d0'; g.font = '700 36px "Noto Serif TC", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('防火門 FIRE DOOR', 140, 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
}

export { H };
