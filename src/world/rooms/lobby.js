// AREA 1 — Foyer: posters alcove, boarded box office (X), ruined snack bar (X), toilets.
import * as THREE from 'three';
import { worldLayout, H, rng } from '../../data/rooms.js';
import { curtainGeo } from './exterior.js';
import { scatterLitter, hangingTile, tape } from '../litter.js';

export function buildLobby(ctx) {
  const F = worldLayout.foyer;
  const { mats } = ctx;

  // ── Box office (abandoned / blocked): a dark booth, its window boarded over ──
  const b = F.booth; const [x0, z0, x1, z1] = b.rect; const bw = x1 - x0, bd = z1 - z0;
  const w = b.window;
  ctx.box({ size: [0.12, b.h, bd], pos: [x1 - 0.06, 0, (z0 + z1) / 2], mat: 'darkWood', tile: 1.5 });
  ctx.box({ size: [bw, b.h, 0.12], pos: [(x0 + x1) / 2, 0, z1 - 0.06], mat: 'darkWood', tile: 1.5 });
  // north face, with the ticket window cut out
  ctx.box({ size: [bw, w.y0, 0.12], pos: [(x0 + x1) / 2, 0, z0 + 0.06], mat: 'darkWood', tile: 1.5 });
  ctx.box({ size: [bw, b.h - w.y1, 0.12], pos: [(x0 + x1) / 2, w.y1, z0 + 0.06], mat: 'darkWood', tile: 1.5 });
  ctx.box({ size: [w.x0 - x0, w.y1 - w.y0, 0.12], pos: [(x0 + w.x0) / 2, w.y0, z0 + 0.06], mat: 'darkWood', tile: 1.5 });
  ctx.box({ size: [x1 - w.x1, w.y1 - w.y0, 0.12], pos: [(w.x1 + x1) / 2, w.y0, z0 + 0.06], mat: 'darkWood', tile: 1.5 });
  ctx.collider(x0, 0, z0, x1, b.h, z1);
  ctx.box({ size: [bw + 0.1, 0.12, bd + 0.1], pos: [(x0 + x1) / 2, b.h, (z0 + z1) / 2], mat: 'gold' });
  ctx.plane({ w: w.x1 - w.x0, h: w.y1 - w.y0, pos: [(w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, z0 + 0.13], mat: 'glass' }); // cracked glass behind
  ctx.box({ size: [w.x1 - w.x0, 0.05, 0.4], pos: [(w.x0 + w.x1) / 2, w.y0 - 0.05, z0 - 0.15], mat: 'gold' }); // counter ledge
  // planks nailed across the window
  const r = rng(52);
  for (let i = 0; i < 4; i++) {
    const p = ctx.box({ size: [w.x1 - w.x0 + 0.5, 0.17, 0.04], pos: [(w.x0 + w.x1) / 2, w.y0 + 0.12 + i * 0.27, z0 - 0.04], mat: 'plank', center: true, tile: 1.5 });
    p.rotation.z = (r() - 0.5) * 0.18;
  }
  ctx.plane({ w: 1.6, h: 0.42, pos: [(x0 + x1) / 2, b.h - 0.3, z0 - 0.01], rotY: Math.PI, mat: labelMat('票房 BOX OFFICE') });
  // EVIDENCE 1 — the torn booking chart pinned onto the boards.
  const ch = F.chart.pos;
  const chart = ctx.plane({ w: 1.25, h: 0.94, pos: ch, rotY: Math.PI, mat: mats.chart });
  chart.rotation.z = 0.05;
  for (const dx of [-0.55, 0.55]) ctx.cyl({ r: 0.02, h: 0.02, pos: [ch[0] + dx, ch[1] + 0.42, ch[2] - 0.01], mat: 'chrome', rot: [Math.PI / 2, 0, 0], seg: 6 });
  tape(ctx, [x1 + 0.05, 1.0, z0 - 0.2], [x1 + 0.05, 1.3, z1 + 0.1], 0.1);

  // ── Snack bar (abandoned): broken curved counter, toppled shelves, popcorn machine ──
  const S = F.snack;
  for (const [x, z, len, yaw] of S.counter) {
    ctx.box({ size: [len, 1.05, 0.7], pos: [x + len / 2, 0, z], rotY: yaw, mat: 'tealPaint', collide: true });
    ctx.box({ size: [len + 0.06, 0.05, 0.8], pos: [x + len / 2, 1.05, z], rotY: yaw, mat: 'pinkPaint' });
  }
  for (const [x, z, len, yaw] of S.toppled) { // a counter section lying on its side
    const m = ctx.box({ size: [len, 0.7, 1.05], pos: [x, 0, z], rotY: yaw, mat: 'tealPaint', collide: true });
    m.rotation.z = 0.12;
  }
  for (const [x, z] of S.shelves) { // shelving fallen against the wall
    const m = ctx.box({ size: [0.4, 2.2, 1.6], pos: [x + 0.6, 0, z], mat: 'darkWood', tile: 1.5 });
    m.rotation.z = -0.45; m.position.y = 0.95;
  }
  const pc = S.popcorn;
  ctx.box({ size: [0.8, 0.9, 0.6], pos: [pc[0], 0, pc[1]], mat: 'oxblood', collide: true });
  ctx.box({ size: [0.75, 0.7, 0.55], pos: [pc[0], 0.9, pc[1]], mat: 'glass' });
  ctx.box({ size: [0.82, 0.1, 0.62], pos: [pc[0], 1.6, pc[1]], mat: 'gold' });
  const jarGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.26, 8);
  for (let i = 0; i < 7; i++) { // knocked-over jars
    const j = new THREE.Mesh(jarGeo, mats.glass); j.position.set(1.2 + r() * 6, 0.11, 12.2 + r() * 6.5); j.rotation.set(Math.PI / 2, r() * 6, 0); ctx.scene.add(j);
  }
  ctx.plane({ w: 1.2, h: 0.45, pos: [4.6, 3.2, 13.0], rotY: Math.PI, rotZ: 0.22, mat: labelMat('暫停營業 CLOSED') });
  scatterLitter(ctx, { rect: [0.4, 11, 10, 19.8], seed: 61, mix: { paper: 90, can: 14, bottle: 8, chunk: 40, tile: 9 } });

  // ── Posters (the real HK posters, aged), each in a gold frame with a little bulb ──
  const ps = F.posterSize;
  F.posters.forEach((p, i) => {
    const g = new THREE.Group(); g.position.set(...p.pos); g.rotation.y = p.rotY; ctx.scene.add(g);
    ctx.box({ size: [ps.w + 0.16, ps.h + 0.16, 0.05], pos: [0, 0, 0], mat: 'gold', parent: g, center: true });
    ctx.plane({ w: ps.w, h: ps.h, pos: [0, 0, 0.035], mat: mats.posters[i % mats.posters.length], parent: g });
    ctx.bulb([0, ps.h / 2 + 0.2, 0.15], { glow: 0.7, dead: i % 3 === 2, parent: g });
  });
  scatterLitter(ctx, { rect: [0.4, -19.8, 6.8, -15], seed: 62, mix: { paper: 30, leaf: 30 } });

  // ── Red curtain at the stalls door, half pulled back ──
  const ac = F.audCurtain;
  const half = ((ac.z1 - ac.z0) - ac.gap) / 2;
  for (const side of [-1, 1]) {
    const zc = side < 0 ? ac.z0 + half / 2 : ac.z1 - half / 2;
    const m = new THREE.Mesh(curtainGeo(half, ac.y1, 6, 0.1), mats.curtain);
    m.position.set(ac.x, ac.y1 / 2, zc); m.rotation.y = Math.PI / 2; ctx.scene.add(m);
  }
  ctx.box({ size: [0.2, 0.5, ac.z1 - ac.z0 + 0.6], pos: [ac.x, ac.y1, (ac.z0 + ac.z1) / 2], mat: 'gold' });

  // Velvet rope stanchions.
  for (const [x, z] of F.stanchions) {
    ctx.cyl({ r: 0.16, h: 0.05, pos: [x, 0, z], mat: 'gold', seg: 8 });
    ctx.cyl({ r: 0.035, h: 0.95, pos: [x, 0, z], mat: 'gold', seg: 6 });
    ctx.collider(x - 0.18, 0, z - 0.18, x + 0.18, 1, z + 0.18);
  }
  const st = F.stanchions;
  for (const [a, c] of [[0, 1], [2, 3]]) {
    const pa = new THREE.Vector3(st[a][0], 0.9, st[a][1]), pb = new THREE.Vector3(st[c][0], 0.9, st[c][1]);
    const mid = pa.clone().add(pb).multiplyScalar(0.5); mid.y = 0.62;
    ctx.scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(pa, mid, pb), 12, 0.03, 5), mats.velvet));
  }

  // Chandeliers (emissive only — real light comes from the light pool).
  for (const ch2 of F.chandeliers) {
    ctx.cyl({ r: 0.02, h: H.groundCeil - ch2[1], pos: [ch2[0], ch2[1], ch2[2]], mat: 'metal', seg: 4 });
    ctx.cyl({ r: 0.6, r2: 0.2, h: 0.35, pos: [ch2[0], ch2[1] - 0.45, ch2[2]], mat: 'gold', seg: 8 });
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      ctx.bulb([ch2[0] + Math.cos(a) * 0.55, ch2[1] - 0.5, ch2[2] + Math.sin(a) * 0.55], { dead: (i + ch2[2]) % 2 === 0, glow: 0.5 });
    }
    ctx.glow([ch2[0], ch2[1] - 0.5, ch2[2]], 0xffb060, 2.2, 0.22);
  }
  F.sconces.forEach(sc => ctx.sconce(sc));
  for (const o of F.storage) ctx.box({ size: o.size, pos: o.pos, rotY: o.rotY, mat: o.mat, tile: 1, collide: true });
  for (const [x, z, t] of F.hangingTiles) hangingTile(ctx, x, H.groundCeil - 0.02, z, t);
  scatterLitter(ctx, { rect: [0.5, -14.5, 8.4, 4.5], seed: 63, mix: { paper: 40, leaf: 25, chunk: 10, tile: 4 } });

  // ── Toilets: tiled, cubicles with doors ajar, sinks, a cracked mirror ──
  const T = F.toilets;
  for (const x of T.cubicles) {
    ctx.box({ size: [0.05, 2.0, 1.6], pos: [x, 0.15, -19.2], mat: 'tealPaint' });
    const d = ctx.box({ size: [0.7, 1.8, 0.04], pos: [x + 0.05, 0.2, -18.4], mat: 'tealPaint' });
    d.geometry.translate(0.35, 0, 0); d.rotation.y = -0.6 - r() * 0.9; // doors hanging open
    ctx.box({ size: [0.4, 0.4, 0.5], pos: [x + 0.75, 0, -19.6], mat: 'porcelain' });
  }
  ctx.box({ size: [0.05, 2.0, 1.6], pos: [T.cubicles[T.cubicles.length - 1] + 1.5, 0.15, -19.2], mat: 'tealPaint' });
  ctx.collider(7.6, 0, -20, 14.4, 2.2, -18.3);
  for (const z of T.sinks) {
    ctx.box({ size: [0.5, 0.2, 0.6], pos: [14.0, 0.8, z], mat: 'porcelain' });
    ctx.cyl({ r: 0.06, h: 0.8, pos: [14.1, 0, z], mat: 'porcelain', seg: 6 });
    ctx.collider(13.7, 0, z - 0.35, 14.4, 1.0, z + 0.35);
  }
  const mirror = ctx.plane({ w: 2.4, h: 0.9, pos: [14.23, 1.75, -16.9], rotY: -Math.PI / 2, mat: new THREE.MeshStandardMaterial({ color: 0x2a3438, roughness: 0.05, metalness: 0.9 }) });
  void mirror;
  for (let i = 0; i < 5; i++) { const c = ctx.box({ size: [0.01, 0.9, 0.012], pos: [14.21, 1.3, -17.4 + i * 0.25], mat: 'chrome' }); c.rotation.x = (r() - 0.5) * 1.2; } // cracks
  ctx.plane({ w: 1.6, h: 1.1, pos: [10.5, 0.006, -16.6], rotY: 0, mat: new THREE.MeshStandardMaterial({ color: 0x0c1410, roughness: 0.02, metalness: 0.4, transparent: true, opacity: 0.7 }) }).rotation.x = -Math.PI / 2; // puddle
  scatterLitter(ctx, { rect: [7.5, -18.2, 14, -15.3], seed: 64, mix: { paper: 25, tile: 6, chunk: 8 } });
}

// Small painted label texture (box office / closed sign).
function labelMat(text) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 200; const g = c.getContext('2d');
  g.fillStyle = '#2a1a12'; g.fillRect(0, 0, 768, 200);
  g.strokeStyle = '#b8903a'; g.lineWidth = 10; g.strokeRect(8, 8, 752, 184);
  g.fillStyle = '#d9b860'; g.font = '700 74px "Noto Serif TC", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 384, 104);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.3})`; g.fillRect(Math.random() * 768, Math.random() * 200, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide });
}
