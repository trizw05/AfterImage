// Geometry helpers shared by the room builders.
import * as THREE from 'three';

// BoxGeometry whose UVs are in metres / tile, so a shared repeating texture keeps
// the same scale on every box regardless of its size.
export function boxGeo(w, h, d, tile = 3) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; // px nx py ny pz nz
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i;
    uv.setXY(k, uv.getX(k) * dims[f][0] / tile, uv.getY(k) * dims[f][1] / tile);
  }
  return g;
}

export function planeGeo(w, h, tile = null) {
  const g = new THREE.PlaneGeometry(w, h);
  if (tile) { const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / tile, uv.getY(k) * h / tile); }
  return g;
}

// The build context handed to every room builder.
export function makeContext(scene, mats, tex) {
  const ctx = {
    scene, mats, tex,
    colliders: [],      // { min:[x,y,z], max:[x,y,z] }
    updaters: [],       // fn(dt, t, state)
    flavourAnchors: {}, // id -> Object3D (optional highlight targets)

    collider(minX, minY, minZ, maxX, maxY, maxZ) { ctx.colliders.push({ min: [minX, minY, minZ], max: [maxX, maxY, maxZ] }); },

    // Box. pos is the BOTTOM-centre unless center:true.
    box({ size, pos, mat, rotY = 0, collide = false, tile = 3, parent = scene, center = false, rot = null }) {
      const [w, h, d] = size;
      const m = new THREE.Mesh(boxGeo(w, h, d, tile), typeof mat === 'string' ? mats[mat] : mat);
      m.position.set(pos[0], center ? pos[1] : pos[1] + h / 2, pos[2]);
      m.rotation.y = rotY;
      if (rot) m.rotation.set(rot[0], rotY, rot[2]);
      parent.add(m);
      if (collide) {
        // axis-aligned bounds of the (possibly rotated) footprint
        const c = Math.abs(Math.cos(rotY)), s = Math.abs(Math.sin(rotY));
        const hx = (w * c + d * s) / 2, hz = (w * s + d * c) / 2;
        const y0 = center ? pos[1] - h / 2 : pos[1];
        ctx.collider(pos[0] - hx, y0, pos[2] - hz, pos[0] + hx, y0 + h, pos[2] + hz);
      }
      return m;
    },

    cyl({ r, r2 = r, h, pos, mat, seg = 8, rot = [0, 0, 0], parent = scene, center = false }) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, seg), typeof mat === 'string' ? mats[mat] : mat);
      m.position.set(pos[0], center ? pos[1] : pos[1] + h / 2, pos[2]);
      m.rotation.set(...rot);
      parent.add(m);
      return m;
    },

    // Vertical plane facing direction rotY (0 => facing +z).
    plane({ w, h, pos, rotY = 0, mat, parent = scene, rotZ = 0 }) {
      const m = new THREE.Mesh(planeGeo(w, h), typeof mat === 'string' ? mats[mat] : mat);
      m.position.set(...pos); m.rotation.set(0, rotY, rotZ);
      parent.add(m);
      return m;
    },

    // Additive glow sprite – the cheap stand-in for lights we can't afford.
    glow(pos, color = 0xffb060, size = 0.8, opacity = 0.8, parent = scene) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
      s.position.set(...pos); s.scale.set(size, size, size);
      parent.add(s);
      return s;
    },

    // A bare bulb: emissive sphere + glow sprite.
    bulb(pos, { color = 0xffc070, size = 0.07, glow = 0.6, dead = false, parent = scene } = {}) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 0), dead ? mats.bulbDead : mats.bulbOn);
      m.position.set(...pos); parent.add(m);
      const g = dead ? null : ctx.glow(pos, color, glow, 0.7, parent);
      return { mesh: m, glow: g };
    },

    // Wall sconce: brass plate + shade + bulb glow.
    sconce({ pos, rotY }) {
      const grp = new THREE.Group(); grp.position.set(...pos); grp.rotation.y = rotY; scene.add(grp);
      ctx.box({ size: [0.18, 0.28, 0.04], pos: [0, -0.14, 0], mat: 'gold', parent: grp });
      ctx.cyl({ r: 0.13, r2: 0.05, h: 0.18, pos: [0, 0.02, 0.14], mat: 'mustardPaint', seg: 6, parent: grp });
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 0), mats.bulbOn); b.position.set(0, 0.05, 0.14); grp.add(b);
      ctx.glow([0, 0.12, 0.16], 0xffa850, 0.9, 0.75, grp);
      return grp;
    },

    update(fn) { ctx.updaters.push(fn); },
  };
  return ctx;
}

// Height at (x,z) of a floor record from rooms.js (flat or ramp).
export function floorHeight(f, x, z) {
  if (!f.ramp) return f.y;
  const { axis, from, to, y0, y1 } = f.ramp;
  const p = axis === 'x' ? x : z;
  const k = THREE.MathUtils.clamp((p - from) / (to - from), 0, 1);
  return y0 + (y1 - y0) * k;
}
export const inRect = (r, x, z, pad = 0) => x >= r[0] - pad && x <= r[2] + pad && z >= r[1] - pad && z <= r[3] + pad;
