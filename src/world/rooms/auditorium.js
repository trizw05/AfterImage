// AREA 2 — Auditorium: seats removed, film equipment stored, a dusty screen, stairs up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { worldLayout, H, rng } from '../../data/rooms.js';
import { curtainGeo } from './exterior.js';
import { scatterLitter, tape, rubblePile } from '../litter.js';

const F2 = H.floor2;

export function buildAuditorium(ctx, chairModel) {
  const A = worldLayout.auditorium;
  const { mats } = ctx;

  // ── Stage (walkable via front steps), green screen, torn curtain ─────────
  const st = A.stage; const [sx0, sz0, sx1, sz1] = st.rect;
  ctx.box({ size: [sx1 - sx0, st.h, sz1 - sz0], pos: [(sx0 + sx1) / 2, 0, (sz0 + sz1) / 2], mat: 'darkWood', tile: 2 });
  ctx.box({ size: [0.12, 0.14, sz1 - sz0], pos: [sx0 - 0.04, st.h - 0.14, (sz0 + sz1) / 2], mat: 'gold' });
  const sp = A.steps;
  for (let i = 0; i < sp.n; i++) {
    const w = (sp.x1 - sp.x0) / sp.n, h = st.h * (i + 1) / (sp.n + 1);
    ctx.box({ size: [w, h, sp.z1 - sp.z0], pos: [sp.x0 + w * (i + 0.5), 0, (sp.z0 + sp.z1) / 2], mat: 'darkWood', tile: 1 });
  }
  // Green screen (REPLANNING: the screen keyed out) + cyc floor + frame stands
  const gs = A.greenScreen;
  ctx.plane({ w: gs.z1 - gs.z0, h: gs.y1 - gs.y0, pos: [gs.x, (gs.y0 + gs.y1) / 2, (gs.z0 + gs.z1) / 2], rotY: -Math.PI / 2, mat: 'greenScreen' });
  const [cx0, cz0, cx1, cz1] = gs.cyc;
  const cyc = new THREE.Mesh(new THREE.PlaneGeometry(cx1 - cx0, cz1 - cz0), mats.greenScreen);
  cyc.rotation.x = -Math.PI / 2; cyc.position.set((cx0 + cx1) / 2, st.h + 0.01, (cz0 + cz1) / 2); ctx.scene.add(cyc);
  for (const z of [gs.z0 - 0.15, (gs.z0 + gs.z1) / 2, gs.z1 + 0.15]) ctx.box({ size: [0.08, gs.y1 - gs.y0 + 0.3, 0.08], pos: [gs.x - 0.1, gs.y0, z], mat: 'metal' });
  ctx.box({ size: [0.08, 0.08, gs.z1 - gs.z0 + 0.4], pos: [gs.x - 0.1, gs.y1 + 0.2, (gs.z0 + gs.z1) / 2], mat: 'metal' });
  ctx.glow([gs.x - 0.8, (gs.y0 + gs.y1) / 2, 0.5], 0x5aff8a, 9, 0.1);
  const cu = A.curtain; // the old red curtain, half drawn, torn at the hem
  const cm = new THREE.Mesh(curtainGeo(cu.z1 - cu.z0, cu.top - st.h, 14, 0.18), mats.curtain);
  cm.position.set(cu.x, st.h + (cu.top - st.h) / 2, (cu.z0 + cu.z1) / 2); cm.rotation.y = Math.PI / 2; ctx.scene.add(cm);
  ctx.box({ size: [0.12, 0.12, sz1 - sz0], pos: [cu.x, cu.top, (sz0 + sz1) / 2], mat: 'metal' });
  ctx.collider(cu.x - 0.2, st.h, cu.z0, cu.x + 0.2, cu.top, cu.z1);
  // One proscenium column still standing on the south side.
  const as = A.archStanding;
  ctx.box({ size: [as.w, as.h, as.w], pos: [as.x, 0, as.z], mat: 'gold', collide: true });

  // ── Proscenium arch (ABANDONED / BLOCKED): fallen beam, broken columns, rubble ──
  const pr = A.proscenium; const [px0, pz0, px1, pz1] = pr.rect;
  const beam = ctx.box({ size: [11, 1.1, 0.8], pos: [(px0 + px1) / 2, 2.2, (pz0 + pz1) / 2], mat: 'gold', center: true });
  beam.rotation.set(0.25, 0.18, -0.32);
  ctx.box({ size: [0.8, 3.4, 0.8], pos: [px0 + 0.3, 0, pz1 - 0.3], mat: 'gold' }).rotation.z = 0.08;
  rubblePile(ctx, px0 + 3, pz0 + 2.8, 2.8, 1.6, pr.rubbleSeed);
  rubblePile(ctx, px0 + 8, pz0 + 3.2, 3.2, 1.3, pr.rubbleSeed + 1);
  rubblePile(ctx, px0 - 0.6, pz1 - 1.2, 1.4, 0.7, pr.rubbleSeed + 2);
  for (let i = 0; i < 4; i++) { const rope = ctx.cyl({ r: 0.015, h: 6 + i, pos: [px0 + 2 + i * 2.5, H.audCeil - 6 - i, pz0 + 2 + i], mat: 'darkWood', seg: 4 }); rope.rotation.z = (i - 1.5) * 0.08; }
  tape(ctx, [px0 - 1.4, 1.0, pz1 + 0.1], [px0 - 1.4, 1.1, pz0 + 0.3], 0.1);
  tape(ctx, [px0 - 1.4, 1.0, pz1 + 0.1], [px1 - 0.3, st.h + 1.0, pz1 + 0.1], 0.2);
  ctx.collider(px0 - 1.3, 0, pz0, px1, 4, pz1 + 0.12);

  // ── North stairs up (visual steps; walking uses the ramp in rooms.js floors) ───
  const S = A.stairs;
  const run = (S.x1 - S.x0) / S.steps, rise = (S.y1 - S.y0) / S.steps, sw = S.z1 - S.z0;
  for (let i = 0; i < S.steps; i++) {
    const xHi = S.x1 - i * run, h = (i + 1) * rise;
    ctx.box({ size: [run, h, sw], pos: [xHi - run / 2, 0, (S.z0 + S.z1) / 2], mat: i % 2 ? 'wood' : 'darkWood', tile: 1.5 });
  }
  const railH = A.railH;
  const len = S.x1 - S.x0, ang = Math.atan2(S.y1 - S.y0, len);
  const rail = ctx.box({ size: [Math.hypot(len, S.y1 - S.y0), 0.08, 0.08], pos: [(S.x0 + S.x1) / 2, (S.y0 + S.y1) / 2 + railH, S.z1], mat: 'gold', center: true });
  rail.rotation.z = ang;
  for (let i = 1; i < S.steps; i += 2) ctx.box({ size: [0.04, railH, 0.04], pos: [S.x1 - i * run, i * rise, S.z1], mat: 'gold' });
  ctx.collider(S.x0, 0, S.z1 - 0.06, S.x1 - 0.4, S.y1 + railH + 0.4, S.z1 + 0.06);
  // landing box + pillar
  const Ld = A.landing; const [lx0, lz0, lx1, lz1] = Ld.rect;
  ctx.box({ size: [lx1 - lx0, Ld.t, lz1 - lz0], pos: [(lx0 + lx1) / 2, Ld.y - Ld.t, (lz0 + lz1) / 2], mat: 'darkWood', tile: 2 });
  ctx.box({ size: [0.3, Ld.y - Ld.t, 0.3], pos: [lx1 - 0.3, 0, lz1 - 0.2], mat: 'gold', collide: true });

  // ── South "to balcony" stairs (ABANDONED / BLOCKED): collapsed halfway ──
  const SS = A.southStair;
  const srun = (SS.x1 - SS.x0) / SS.steps, srise = F2 / SS.steps;
  for (let i = 0; i < SS.collapseAt; i++) {
    const xHi = SS.x1 - i * srun;
    const m = ctx.box({ size: [srun, (i + 1) * srise, SS.z1 - SS.z0], pos: [xHi - srun / 2, 0, (SS.z0 + SS.z1) / 2], mat: 'darkWood', tile: 1.5 });
    if (i === SS.collapseAt - 1) m.rotation.z = 0.2;
  }
  for (let i = 0; i < 5; i++) { // broken treads hanging from where the stair used to continue
    const t = ctx.box({ size: [srun, 0.06, SS.z1 - SS.z0 - 0.3], pos: [SS.x0 + 0.6 + i * 0.55, F2 - 0.6 - i * 0.35, (SS.z0 + SS.z1) / 2], mat: 'wood', center: true });
    t.rotation.set(0.3 * (i % 2 ? 1 : -1), 0, 0.5 + i * 0.1);
  }
  rubblePile(ctx, SS.x0 + 2, (SS.z0 + SS.z1) / 2, 2.0, 1.2, 88);
  tape(ctx, [SS.x1 + 0.4, 1.0, SS.z0 - 0.2], [SS.x1 + 0.4, 1.1, SS.z1 + 0.1], 0.05);
  ctx.collider(SS.x0, 0, SS.z0 - 0.1, SS.x1 + 0.45, 4, SS.z1 + 0.2);
  ctx.plane({ w: 0.9, h: 0.6, pos: [SS.x1 + 0.45, 1.5, (SS.z0 + SS.z1) / 2], rotY: Math.PI / 2, mat: dangerMat() });

  // EXIT sign above the stalls door (moodboard: red-green glow in the dark)
  const exitTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#2a0a08'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#ff5a3a'; g.font = '700 54px "Noto Serif TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('出口 EXIT', 128, 50); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const ex = A.exitSign.pos;
  ctx.plane({ w: 0.8, h: 0.3, pos: ex, rotY: Math.PI / 2, mat: new THREE.MeshBasicMaterial({ map: exitTex }) });
  ctx.glow([ex[0] + 0.25, ex[1], ex[2]], 0xff4a2a, 1.2, 0.35);
  scatterLitter(ctx, { rect: [9.2, -12, 23.5, 10.6], seed: 81, mix: { paper: 70, chunk: 30, can: 10, tile: 12, bottle: 5 } });

  ctx.plane({ w: 1.6, h: 0.8, pos: A.crewSign.pos, rotY: A.crewSign.rotY, mat: mats.signs.crew });

  // ── Seat remnants ────────────────────────────────────────────────────────
  const seatGroups = [];
  for (const [x, z, yaw, tx, tz, hasBack] of A.seats) {
    const useModel = chairModel && hasBack;
    const s = useModel ? placeChair(chairModel) : brokenSeat(ctx, hasBack);
    s.position.set(x, 0, z); s.rotation.set(tx, yaw, tz);
    ctx.scene.add(s); seatGroups.push(s);
    ctx.collider(x - 0.3, 0, z - 0.3, x + 0.3, 0.9, z + 0.3);
  }
  // The evidence seat: upright, intact, numbered F12, in the key light.
  const es = A.evidenceSeat;
  const evSeat = chairModel ? placeChair(chairModel) : brokenSeat(ctx, true);
  evSeat.position.set(es.pos[0], 0, es.pos[1]); evSeat.rotation.y = es.rotY; ctx.scene.add(evSeat);
  ctx.collider(es.pos[0] - 0.32, 0, es.pos[1] - 0.32, es.pos[0] + 0.32, 0.9, es.pos[1] + 0.32);
  const plate = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#b8903a'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#2a1a10'; g.font = '700 40px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('F 12', 64, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  ctx.plane({ w: 0.16, h: 0.08, pos: [es.pos[0] - 0.33, 0.48, es.pos[1]], rotY: -Math.PI / 2, mat: new THREE.MeshStandardMaterial({ map: plate, metalness: 0.5, roughness: 0.4 }) });
  // A tape "X" on the floor in front of it: the mark for an actor who never comes.
  ctx.box({ size: [0.6, 0.005, 0.08], pos: [es.pos[0] - 1.1, 0.01, es.pos[1]], rotY: 0.785, mat: 'mustardPaint' });
  ctx.box({ size: [0.6, 0.005, 0.08], pos: [es.pos[0] - 1.1, 0.01, es.pos[1]], rotY: -0.785, mat: 'mustardPaint' });

  // ── 20 light stands with panel lights ────────────────────────────────────
  const panels = [];
  const r = rng(77);
  for (const ls of A.lightStands) {
    const [x, z] = ls.pos; const real = !!ls.real;
    const h = real ? 2.7 : 1.6 + r() * 1.4;
    const g = new THREE.Group(); g.position.set(x, 0, z); ctx.scene.add(g);
    for (let k = 0; k < 3; k++) { // tripod legs
      const a = k / 3 * Math.PI * 2 + r();
      const leg = ctx.cyl({ r: 0.015, h: 0.85, pos: [Math.cos(a) * 0.22, 0.38, Math.sin(a) * 0.22], mat: 'blackMatte', seg: 4, parent: g, center: true });
      leg.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    }
    ctx.cyl({ r: 0.022, h, pos: [0, 0.3, 0], mat: 'metal', seg: 5, parent: g });
    if (r() < 0.6) ctx.box({ size: [0.35, 0.12, 0.22], pos: [0.2, 0, 0.1], mat: 'mustardPaint', parent: g, rotY: r() }); // sandbag
    const head = new THREE.Group(); head.position.set(0, h + 0.3, 0); g.add(head);
    const aim = new THREE.Vector3(...ls.aim);
    head.lookAt(aim.x, real ? aim.y : h * 0.6, aim.z);
    ctx.box({ size: [0.62, 0.42, 0.08], pos: [0, 0, 0], mat: 'blackMatte', parent: head, center: true });
    const face = ctx.plane({ w: 0.56, h: 0.36, pos: [0, 0, 0.045], mat: real ? 'panelOn' : 'panelOff', parent: head });
    // barn doors
    for (const sx of [-1, 1]) { const bd = ctx.box({ size: [0.02, 0.42, 0.26], pos: [sx * 0.31, 0, 0.16], mat: 'blackMatte', parent: head, center: true }); bd.rotation.y = sx * 0.5; }
    if (real) { const gl = ctx.glow([0, 0, 0.25], 0xfff0dd, 1.6, 0.55, head); panels.push({ id: ls.real, face, glow: gl }); }
    ctx.collider(x - 0.28, 0, z - 0.28, x + 0.28, h + 0.6, z + 0.28);
  }

  // ── Dolly track + film camera ────────────────────────────────────────────
  const D = A.dolly; const tl = D.x1 - D.x0;
  for (const s of [-1, 1]) ctx.box({ size: [tl, 0.05, 0.05], pos: [(D.x0 + D.x1) / 2, 0.06, D.z + s * D.gauge / 2], mat: 'chrome' });
  for (let x = D.x0 + 0.2; x < D.x1; x += 0.6) ctx.box({ size: [0.1, 0.06, D.gauge + 0.3], pos: [x, 0, D.z], mat: 'darkWood' });
  const cart = new THREE.Group(); cart.position.set(D.cartX, 0.1, D.z); ctx.scene.add(cart);
  ctx.box({ size: [1.0, 0.18, 0.8], pos: [0, 0.05, 0], mat: 'metal', parent: cart });
  for (const [wx, wz] of [[-0.4, -0.31], [0.4, -0.31], [-0.4, 0.31], [0.4, 0.31]]) ctx.cyl({ r: 0.07, h: 0.06, pos: [wx, 0.03, wz], mat: 'blackMatte', rot: [Math.PI / 2, 0, 0], seg: 8, parent: cart, center: true });
  ctx.cyl({ r: 0.06, h: 0.7, pos: [0, 0.23, 0], mat: 'metal', seg: 6, parent: cart });
  const cam = new THREE.Group(); cam.position.set(0, 1.05, 0); cart.add(cam);
  cam.lookAt(new THREE.Vector3(A.evidenceSeat.pos[0], 0.9, A.evidenceSeat.pos[1]).sub(cart.position));
  ctx.box({ size: [0.28, 0.32, 0.55], pos: [0, 0, 0], mat: 'blackMatte', parent: cam, center: true });
  ctx.cyl({ r: 0.08, h: 0.3, pos: [0, 0, 0.4], mat: 'metal', rot: [Math.PI / 2, 0, 0], seg: 10, parent: cam, center: true });
  for (const zz of [-0.12, 0.18]) ctx.cyl({ r: 0.17, h: 0.07, pos: [0, 0.32, zz], mat: 'blackMatte', rot: [0, 0, Math.PI / 2], seg: 12, parent: cam, center: true }); // magazine reels
  ctx.collider(D.cartX - 0.55, 0, D.z - 0.45, D.cartX + 0.55, 1.4, D.z + 0.45);

  // ── Flight cases, tripods, cables ────────────────────────────────────────
  for (const c of A.flightCases) ctx.box({ size: c.size, pos: c.pos, rotY: c.rotY, mat: 'case', tile: 1, collide: true });
  for (const [x, z] of A.tripods) {
    const g = new THREE.Group(); g.position.set(x, 0, z); ctx.scene.add(g);
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; const leg = ctx.cyl({ r: 0.018, h: 1.4, pos: [Math.cos(a) * 0.3, 0.65, Math.sin(a) * 0.3], mat: 'darkWood', seg: 4, parent: g, center: true }); leg.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); }
    ctx.box({ size: [0.2, 0.12, 0.2], pos: [0, 1.32, 0], mat: 'metal', parent: g });
    ctx.collider(x - 0.3, 0, z - 0.3, x + 0.3, 1.4, z + 0.3);
  }
  const cableGeos = [];
  for (const cb of A.cables) {
    const rr = rng(cb.seed); const pts = [];
    const n = 14 * cb.turns;
    for (let i = 0; i < n; i++) {
      const a = i / 14 * Math.PI * 2, k = 1 + (i / n) * 0.35;
      pts.push(new THREE.Vector3(cb.c[0] + Math.cos(a) * cb.rx * k + (rr() - 0.5) * 0.12, 0.025 + (i / n) * 0.02, cb.c[1] + Math.sin(a) * cb.rz * k + (rr() - 0.5) * 0.12));
    }
    pts.push(new THREE.Vector3(cb.c[0] + cb.rx * 3, 0.02, cb.c[1] + (rr() - 0.5) * 2)); // a tail running off
    cableGeos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 3, 0.018, 4));
  }
  ctx.scene.add(new THREE.Mesh(mergeGeometries(cableGeos), mats.cable));

  // ── Ghost seats: the full house, shown briefly by the memory system ──────
  const G = A.ghostSeats;
  const seatGeo = mergeGeometries([
    new THREE.BoxGeometry(0.5, 0.1, 0.48).translate(0, 0.45, 0),
    new THREE.BoxGeometry(0.08, 0.55, 0.48).translate(-0.22, 0.75, 0),
  ]);
  const spots = [];
  for (let x = G.x0; x <= G.x1; x += G.rowStep) for (let z = G.z0; z <= G.z1; z += G.colStep) {
    if (G.aisles.some(([a, b]) => z > a && z < b)) continue;
    if (x < 17.4 && z < -12.2) continue; // stairs
    if (x < 16.6 && z > 8.2) continue;   // collapsed south stair
    spots.push([x, z]);
  }
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0xff9a8a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const ghosts = new THREE.InstancedMesh(seatGeo, ghostMat, spots.length);
  const m4 = new THREE.Matrix4();
  spots.forEach(([x, z], i) => { m4.makeTranslation(x, 0, z); ghosts.setMatrixAt(i, m4); });
  ghosts.visible = false;
  ctx.scene.add(ghosts);

  return { panels, ghosts, ghostMat, evSeat };
}

function dangerMat() {
  const c = document.createElement('canvas'); c.width = 300; c.height = 200; const g = c.getContext('2d');
  g.fillStyle = '#e3c84a'; g.fillRect(0, 0, 300, 200); g.fillStyle = '#1a1410'; g.fillRect(0, 0, 300, 40);
  g.fillStyle = '#e3c84a'; g.font = '700 30px sans-serif'; g.textAlign = 'center'; g.fillText('DANGER  危險', 150, 30);
  g.fillStyle = '#1a1410'; g.font = '700 34px "Noto Serif TC", serif'; g.fillText('樓梯已塌', 150, 100); g.font = '22px sans-serif'; g.fillText('STAIRS COLLAPSED', 150, 150);
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(60,40,10,${Math.random() * 0.25})`; g.fillRect(Math.random() * 300, Math.random() * 200, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide });
}

// Clone the vintage chair GLB.
function placeChair(model) { const c = model.clone(true); const g = new THREE.Group(); g.add(c); return g; }

// Procedural broken seat (fallback, and for the ones missing a backrest).
function brokenSeat(ctx, hasBack) {
  const g = new THREE.Group();
  ctx.box({ size: [0.05, 0.45, 0.5], pos: [0.18, 0, -0.27], mat: 'metal', parent: g });
  ctx.box({ size: [0.05, 0.45, 0.5], pos: [0.18, 0, 0.27], mat: 'metal', parent: g });
  const seat = ctx.box({ size: [0.5, 0.1, 0.5], pos: [0, 0.4, 0], mat: 'velvet', parent: g });
  seat.rotation.z = -0.2;
  ctx.box({ size: [0.5, 0.05, 0.06], pos: [0, 0.62, -0.28], mat: 'darkWood', parent: g });
  if (hasBack) ctx.box({ size: [0.08, 0.6, 0.5], pos: [-0.22, 0.48, 0], mat: 'velvet', parent: g });
  else ctx.box({ size: [0.04, 0.25, 0.04], pos: [-0.22, 0.45, 0.15], mat: 'metal', parent: g }); // snapped stub
  return g;
}

export { H };
