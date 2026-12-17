// Back rooms from the map:
//   north — dressing rooms (EMPTY), props storage
//   south — side passage + side door, motorbike bay (EMPTY), abandoned prop room (REPLANNING)
import * as THREE from 'three';
import { worldLayout, H, rng } from '../../data/rooms.js';
import { scatterLitter, hangingTile } from '../litter.js';

export function buildBackRooms(ctx, chairModel) {
  const B = worldLayout.backRooms;
  const { mats } = ctx;
  const r = rng(71);

  // ── Dressing rooms: empty. Mirror frames with dead bulbs, an empty rail, litter. ──
  for (const x of B.dressing.mirrors) {
    ctx.box({ size: [1.2, 0.9, 0.05], pos: [x, 1.2, -19.82], mat: 'darkWood' });
    ctx.plane({ w: 1.0, h: 0.7, pos: [x, 1.65, -19.79], mat: new THREE.MeshStandardMaterial({ color: 0x1e2224, roughness: 0.08, metalness: 0.85 }) });
    for (let i = 0; i < 5; i++) ctx.bulb([x - 0.5 + i * 0.25, 2.2, -19.75], { dead: r() < 0.9, size: 0.04, glow: 0.3 });
    ctx.box({ size: [1.2, 0.05, 0.45], pos: [x, 0.8, -19.6], mat: 'darkWood' }); // counter
  }
  ctx.collider(14.6, 0, -20, 21.8, 0.9, -19.35);
  const [rx, rz, rl] = B.dressing.rail;
  ctx.cyl({ r: 0.02, h: rl, pos: [rx, 1.7, rz], mat: 'chrome', rot: [0, 0, Math.PI / 2], seg: 5, center: true });
  for (const dx of [-rl / 2, rl / 2]) ctx.cyl({ r: 0.025, h: 1.7, pos: [rx + dx, 0, rz], mat: 'chrome', seg: 5 });
  for (let i = 0; i < 6; i++) { // empty hangers
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 3, 3, Math.PI), mats.chrome);
    h.position.set(rx - 1.2 + i * 0.45, 1.6, rz); h.rotation.set(0, Math.PI / 2, Math.PI); ctx.scene.add(h);
  }
  const fallen = ctx.box({ size: [0.45, 0.5, 0.45], pos: [17.4, 0.25, -16.4], mat: 'velvet', center: true }); fallen.rotation.set(1.4, 0.3, 0);
  scatterLitter(ctx, { rect: [14.6, -19.2, 21.8, -15.2], seed: 72, mix: { paper: 45, leaf: 20, chunk: 14, tile: 5, bottle: 4 } });
  hangingTile(ctx, 16.5, H.groundCeil - 0.02, -17.5, 0.7);
  hangingTile(ctx, 20.2, H.groundCeil - 0.02, -16.4, -0.5);

  // ── Props storage: shelves of things waiting for a scene ──
  for (const [x, z, yaw] of B.props.shelves) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; ctx.scene.add(g);
    for (const dx of [-1.4, 1.4]) ctx.box({ size: [0.06, 2.6, 0.6], pos: [dx, 0, 0.3], mat: 'metal', parent: g });
    for (let k = 0; k < 4; k++) {
      ctx.box({ size: [2.9, 0.04, 0.6], pos: [0, 0.3 + k * 0.7, 0.3], mat: 'darkWood', parent: g });
      for (let i = 0; i < 4; i++) {
        if (r() < 0.3) continue;
        const kind = r();
        const px = -1.1 + i * 0.72 + (r() - 0.5) * 0.2, py = 0.34 + k * 0.7;
        if (kind < 0.4) ctx.box({ size: [0.4 + r() * 0.2, 0.25 + r() * 0.2, 0.4], pos: [px, py, 0.3], mat: 'cardboard', tile: 1, parent: g });
        else if (kind < 0.7) for (let c = 0; c < 3; c++) ctx.cyl({ r: 0.17, h: 0.04, pos: [px, py + c * 0.045, 0.3], mat: c % 2 ? 'metal' : 'chrome', seg: 10, parent: g }); // film cans
        else ctx.cyl({ r: 0.06, r2: 0.15, h: 0.35, pos: [px, py, 0.3], mat: kind < 0.85 ? 'gold' : 'tealPaint', seg: 7, parent: g }); // lamps, vases
      }
    }
    const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw));
    ctx.collider(x - 1.5 * c - 0.6 * s, 0, z - 1.5 * s - 0.6 * c, x + 1.5 * c + 0.6 * s, 2.6, z + 1.5 * s + 0.6 * c);
  }
  const ladder = new THREE.Group(); ladder.position.set(33.8, 0, -16.2); ladder.rotation.set(0, 0.4, -0.25); ctx.scene.add(ladder);
  for (const dz of [-0.25, 0.25]) ctx.box({ size: [0.05, 3, 0.05], pos: [0, 0, dz], mat: 'wood', parent: ladder });
  for (let i = 0; i < 8; i++) ctx.box({ size: [0.04, 0.04, 0.5], pos: [0, 0.3 + i * 0.35, 0], mat: 'wood', parent: ladder });
  scatterLitter(ctx, { rect: [22.4, -19, 35.6, -15.3], seed: 73, mix: { paper: 30, chunk: 10, can: 6 } });

  // ── Side passage + side door (chained shut, daylight under it) ──
  const sd = B.sideDoor; const dw = sd.x1 - sd.x0;
  ctx.box({ size: [dw, 2.4, 0.06], pos: [(sd.x0 + sd.x1) / 2, 0, sd.z - 0.03], mat: 'steelWall', tile: 1.5 });
  ctx.box({ size: [dw + 0.2, 0.12, 0.1], pos: [(sd.x0 + sd.x1) / 2, 2.4, sd.z - 0.05], mat: 'metal' });
  ctx.box({ size: [0.5, 0.05, 0.05], pos: [sd.x0 + 0.25, 1.05, sd.z - 0.09], mat: 'chrome' }); // push bar
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.015, 4, 14), mats.chrome);
  chain.position.set((sd.x0 + sd.x1) / 2, 1.05, sd.z - 0.1); chain.scale.set(1.6, 0.6, 1); ctx.scene.add(chain);
  ctx.cyl({ r: 0.06, h: 0.1, pos: [(sd.x0 + sd.x1) / 2, 0.85, sd.z - 0.12], mat: 'gold', seg: 6 }); // padlock
  ctx.plane({ w: dw, h: 0.04, pos: [(sd.x0 + sd.x1) / 2, 0.02, sd.z - 0.08], rotY: Math.PI, mat: mats.panelOn }); // light under the door
  ctx.glow([(sd.x0 + sd.x1) / 2, 0.1, sd.z - 0.3], 0xdde8ff, 1.4, 0.35);
  ctx.box({ size: [0.6, 0.4, 0.15], pos: [(sd.x0 + sd.x1) / 2, 2.6, sd.z - 0.12], mat: new THREE.MeshBasicMaterial({ color: 0x1a5a2a }) }); // dead exit box
  scatterLitter(ctx, { rect: [10.5, 11.3, 17.4, 19.7], seed: 74, mix: { leaf: 50, paper: 30, can: 5 } });

  // ── Motorbike bay: EMPTY. Oil stains, a tyre, one helmet, leaves. ──
  const M = B.motorbike;
  for (const [x, z, s] of M.stains) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(s, 14), new THREE.MeshStandardMaterial({ color: 0x0a0806, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.75 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.008, z); m.scale.set(1, 0.6 + (s % 0.3), 1); ctx.scene.add(m);
  }
  const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.1, 6, 14), mats.blackMatte);
  tyre.position.set(M.tire[0], 0.1, M.tire[1]); tyre.rotation.x = Math.PI / 2; ctx.scene.add(tyre);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 5, 0, Math.PI * 2, 0, Math.PI / 1.7), mats.oxblood);
  helmet.position.set(M.helmet[0], 0.13, M.helmet[1]); helmet.rotation.set(0.5, 1, 0.4); ctx.scene.add(helmet);
  scatterLitter(ctx, { rect: [18, 11.3, 27.4, 19.7], seed: 75, mix: { leaf: 70, paper: 25, chunk: 12, bottle: 4 } });

  // ── Abandoned prop room (ex film runner passage): things nobody needs ──
  const P = B.propRoom;
  for (const [x, z, yaw] of P.mannequins) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; ctx.scene.add(g);
    ctx.cyl({ r: 0.2, h: 0.03, pos: [0, 0, 0], mat: 'metal', seg: 8, parent: g });
    ctx.cyl({ r: 0.02, h: 0.9, pos: [0, 0, 0], mat: 'chrome', seg: 4, parent: g });
    ctx.cyl({ r: 0.13, r2: 0.2, h: 0.65, pos: [0, 0.9, 0], mat: 'mannequin', seg: 8, parent: g });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mats.mannequin); head.position.set(0, 1.72, 0); g.add(head);
    ctx.collider(x - 0.25, 0, z - 0.25, x + 0.25, 1.8, z + 0.25);
  }
  for (const [x, z] of P.columns) { // fake classical columns, one toppled
    const tall = z < 12.1;
    const c = ctx.cyl({ r: 0.28, h: 3, pos: [x, tall ? 0 : 0.3, z], mat: 'porcelain', seg: 10 });
    if (!tall) { c.rotation.z = Math.PI / 2; c.position.y = 0.3; }
    ctx.collider(x - (tall ? 0.3 : 1.5), 0, z - 0.3, x + (tall ? 0.3 : 1.5), tall ? 3 : 0.6, z + 0.3);
  }
  for (const [x, z, yaw] of P.flats) { // painted backdrop flats leaning on the wall
    const m = ctx.plane({ w: 2.4, h: 2.8, pos: [x, 1.4, z], rotY: Math.PI + yaw, mat: flatMat(x) });
    m.rotation.x = -0.12;
  }
  for (const [x, z] of P.chairs) {
    if (chairModel) { const c = chairModel.clone(true); c.position.set(x, 0, z); c.rotation.set((r() - 0.5) * 0.4, r() * 6, (r() - 0.5) * 0.4); ctx.scene.add(c); }
    else ctx.box({ size: [0.5, 0.9, 0.5], pos: [x, 0, z], rotY: r() * 3, mat: 'velvet' });
  }
  ctx.collider(33.2, 0, 14.8, 34.9, 1.0, 17);
  for (const [x, z, s] of P.crates) ctx.box({ size: [s, s * 0.8, s], pos: [x, 0, z], rotY: r() * 0.5, mat: 'cardboard', tile: 1, collide: true });
  const [tx, tz] = P.tree; // a fake tree
  ctx.cyl({ r: 0.08, h: 1.4, pos: [tx, 0, tz], mat: 'darkWood', seg: 5 });
  ctx.cyl({ r: 0.7, r2: 0.05, h: 1.8, pos: [tx, 1.1, tz], mat: 'garageWall', seg: 7 });
  ctx.collider(tx - 0.5, 0, tz - 0.5, tx + 0.5, 2.8, tz + 0.5);
  for (const [x, y, z] of P.frames) {
    ctx.box({ size: [0.05, 0.9, 0.7], pos: [x, y, z], mat: 'gold', center: true });
    ctx.plane({ w: 0.56, h: 0.76, pos: [x - 0.03, y, z], rotY: -Math.PI / 2, mat: mats.posters[(z | 0) % mats.posters.length] });
  }
  const tv = ctx.box({ size: [0.6, 0.5, 0.5], pos: [29.2, 0, 15.6], rotY: 0.6, mat: 'darkWood', collide: true }); void tv;
  ctx.plane({ w: 0.42, h: 0.32, pos: [29.4, 0.27, 15.88], rotY: 0.6 + Math.PI / 2 - Math.PI / 2, mat: new THREE.MeshStandardMaterial({ color: 0x1a2a2a, roughness: 0.1, metalness: 0.6 }) });
  scatterLitter(ctx, { rect: [28, 11.3, 35.7, 19.7], seed: 76, mix: { paper: 40, chunk: 10, can: 6 } });
}

// A painted backdrop (sky + hills), faded.
function flatMat(seed) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 320); grd.addColorStop(0, '#7aa2b8'); grd.addColorStop(0.6, '#e3c88a'); grd.addColorStop(1, '#6a7a3a');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 320);
  g.fillStyle = '#5a6a3a'; g.beginPath(); g.moveTo(0, 240); for (let x = 0; x <= 256; x += 32) g.lineTo(x, 200 + Math.sin(x * 0.05 + seed) * 30); g.lineTo(256, 320); g.lineTo(0, 320); g.fill();
  for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(60,40,20,${Math.random() * 0.25})`; g.fillRect(Math.random() * 256, Math.random() * 320, 2, 2); }
  g.fillStyle = 'rgba(232,220,192,0.35)'; g.fillRect(0, 0, 256, 320);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 1, side: THREE.DoubleSide });
}

export { H };
