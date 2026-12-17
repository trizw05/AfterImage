// ENTRANCE / street: placeholder facade (always built unless config hides it), canopy, signs, posters.
import * as THREE from 'three';
import { worldLayout, H, rng } from '../../data/rooms.js';

export function buildExterior(ctx) {
  const E = worldLayout.exterior;
  const { mats } = ctx;
  const facadeGroup = new THREE.Group(); facadeGroup.name = 'placeholderFacade'; ctx.scene.add(facadeGroup);

  // Canopy (red) with a row of bulbs under the lip.
  const cn = E.canopy;
  const cw = cn.x1 - cn.x0, cd = cn.z1 - cn.z0, cx = (cn.x0 + cn.x1) / 2, cz = (cn.z0 + cn.z1) / 2;
  ctx.box({ size: [cw, cn.t, cd], pos: [cx, cn.y, cz], mat: 'oxblood', parent: facadeGroup });
  ctx.box({ size: [0.12, 0.5, cd + 0.1], pos: [cn.x0, cn.y - 0.1, cz], mat: 'mustardPaint', parent: facadeGroup });
  const r = rng(4);
  for (let i = 0; i < cn.bulbs; i++) {
    const z = cn.z0 + 0.3 + (i / (cn.bulbs - 1)) * (cd - 0.6);
    ctx.bulb([cn.x0 + 0.15, cn.y - 0.06, z], { dead: r() < 0.35, glow: 0.5, parent: facadeGroup });
  }
  // canopy chains
  for (const z of [cn.z0 + 0.3, cn.z1 - 0.3]) ctx.box({ size: [0.04, 2.5, 0.04], pos: [cn.x0 + 0.4, cn.y + cn.t, z], mat: 'metal', rot: [0, 0, -0.75], parent: facadeGroup });

  // Marquee board above the canopy.
  const mq = E.marquee;
  ctx.plane({ w: mq.z1 - mq.z0, h: mq.y1 - mq.y0, pos: [mq.x - 0.12, (mq.y0 + mq.y1) / 2, (mq.z0 + mq.z1) / 2], rotY: -Math.PI / 2, mat: mats.signs.marquee, parent: facadeGroup });
  ctx.box({ size: [0.2, mq.y1 - mq.y0 + 0.3, mq.z1 - mq.z0 + 0.3], pos: [mq.x + 0.06, mq.y0 - 0.15, (mq.z0 + mq.z1) / 2], mat: 'blackMatte', parent: facadeGroup });

  // Vertical blade sign, half its neon dead.
  const vs = E.verticalSign;
  const blade = ctx.box({ size: [vs.w, vs.y1 - vs.y0, vs.d], pos: [vs.x, vs.y0, vs.z], mat: 'oxblood', parent: facadeGroup });
  for (const s of [1, -1]) ctx.plane({ w: vs.w - 0.08, h: vs.y1 - vs.y0 - 0.1, pos: [vs.x, (vs.y0 + vs.y1) / 2, vs.z + s * (vs.d / 2 + 0.01)], rotY: s > 0 ? 0 : Math.PI, mat: mats.signs.vertical, parent: facadeGroup });
  ctx.box({ size: [1.0, 0.12, 0.12], pos: [vs.x + 0.5, vs.y1 - 0.4, vs.z], mat: 'metal', parent: facadeGroup });
  ctx.glow([vs.x - 0.3, vs.y1 - 0.9, vs.z], 0xff8a3a, 2.2, 0.35, facadeGroup);
  void blade;

  // Poster cases with a bulb on top of each.
  const pc = E.posterCaseSize;
  E.posterCases.forEach((p, i) => {
    ctx.box({ size: [pc.d, pc.h + 0.2, pc.w + 0.2], pos: [-0.15 - pc.d / 2, pc.y - pc.h / 2 - 0.1, p.z], mat: 'gold', parent: facadeGroup });
    ctx.plane({ w: pc.w, h: pc.h, pos: [-0.15 - pc.d - 0.01, pc.y, p.z], rotY: -Math.PI / 2, mat: mats.posters[i % mats.posters.length], parent: facadeGroup });
    ctx.plane({ w: pc.w, h: pc.h, pos: [-0.15 - pc.d - 0.03, pc.y, p.z], rotY: -Math.PI / 2, mat: 'glass', parent: facadeGroup });
    ctx.bulb([-0.15 - pc.d - 0.12, pc.y + pc.h / 2 + 0.18, p.z], { dead: i === 2, glow: 0.8, parent: facadeGroup });
  });
  // Torn posters glued straight onto the render.
  E.looseAPoster.forEach((p, i) => ctx.plane({ w: 0.9, h: 1.3, pos: [-0.17, p.y, p.z], rotY: -Math.PI / 2, rotZ: (i ? 0.06 : -0.04), mat: mats.posters[(i + 5) % mats.posters.length], parent: facadeGroup }));

  // Entrance curtain: two heavy halves leaving a gap to walk through.
  const cu = E.curtain;
  const half = ((cu.z1 - cu.z0) - cu.gap) / 2;
  for (const side of [-1, 1]) {
    const zc = side < 0 ? cu.z0 + half / 2 : cu.z1 - half / 2;
    const m = ctx.plane({ w: half, h: cu.y1, pos: [cu.x, cu.y1 / 2, zc], rotY: Math.PI / 2, mat: 'curtain' });
    m.geometry = curtainGeo(half, cu.y1, 8); m.userData.dynamic = true;
  }
  ctx.box({ size: [0.15, 0.15, cu.z1 - cu.z0 + 0.4], pos: [cu.x, cu.y1, (cu.z0 + cu.z1) / 2], mat: 'gold' });

  // Street lamp
  const L = E.lamp;
  ctx.cyl({ r: 0.09, h: L.h, pos: [L.x, 0, L.z], mat: 'metal', seg: 6 });
  ctx.box({ size: [0.9, 0.08, 0.08], pos: [L.x + 0.45, L.h, L.z], mat: 'metal' });
  ctx.bulb([L.x + 0.6, L.h - 0.15, L.z], { color: 0xbfe0d8, size: 0.12, glow: 1.8 });

  // Tenement across the street and the neighbours.
  const op = E.opposite;
  const ten = ctx.box({ size: [op.x1 - op.x0, op.h, op.z1 - op.z0], pos: [(op.x0 + op.x1) / 2, 0, (op.z0 + op.z1) / 2], mat: 'tenement', tile: 8 });
  void ten;
  ctx.plane({ w: 5, h: 1.25, pos: [op.x1 + 0.4, 3.4, -4], rotY: Math.PI / 2, mat: mats.signs.shop });
  ctx.glow([op.x1 + 1.2, 3.4, -4], 0xff4a2a, 4, 0.3);
  ctx.box({ size: [1.4, 0.15, 12], pos: [op.x1 + 0.7, 2.6, -4], mat: 'tealPaint' }); // shop awning
  for (const n of E.neighbours) ctx.box({ size: [n.x1 - n.x0, n.h, n.z1 - n.z0], pos: [(n.x0 + n.x1) / 2, 0, (n.z0 + n.z1) / 2], mat: 'neighbour', tile: 6 });

  // "Filming in progress" A-frame.
  const fs = E.filmSign;
  const af = new THREE.Group(); af.position.set(...fs.pos); af.rotation.y = fs.rotY; ctx.scene.add(af);
  for (const s of [1, -1]) {
    const p = ctx.plane({ w: 0.8, h: 1.0, pos: [0, 0.55, s * 0.18], rotY: s > 0 ? 0 : Math.PI, mat: mats.signs.film, parent: af });
    p.rotation.x = s * -0.18;
  }
  ctx.collider(fs.pos[0] - 0.5, 0, fs.pos[2] - 0.5, fs.pos[0] + 0.5, 1.1, fs.pos[2] + 0.5);
  for (const c of E.cases) ctx.box({ size: c.size, pos: c.pos, rotY: c.rotY, mat: 'case', tile: 1, collide: true });

  // Debris: crumpled paper and leaves on the street.
  const d = E.debris; const rr = rng(d.seed);
  const geo = new THREE.TetrahedronGeometry(0.08, 0);
  const inst = new THREE.InstancedMesh(geo, mats.paperMound, d.count);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < d.count; i++) {
    const x = d.rect[0] + rr() * (d.rect[2] - d.rect[0]), z = d.rect[1] + rr() * (d.rect[3] - d.rect[1]);
    e.set(rr() * 6, rr() * 6, rr() * 6); q.setFromEuler(e);
    const s = 0.6 + rr() * 1.4;
    m4.compose(new THREE.Vector3(x, 0.04, z), q, new THREE.Vector3(s, s * 0.5, s));
    inst.setMatrixAt(i, m4);
  }
  ctx.scene.add(inst);

  return { facadeGroup };
}

// A wavy curtain plane: sin folds along its width.
export function curtainGeo(w, h, folds = 8, depth = 0.08) {
  const g = new THREE.PlaneGeometry(w, h, folds * 4, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w + 0.5) * folds * Math.PI * 2) * depth);
  g.computeVertexNormals();
  return g;
}

export { H };
