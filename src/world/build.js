// Builds the whole world from data/rooms.js: structure, rooms, lights, guide ribbons, GLB assets.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { worldLayout, guides as GUIDES, H } from '../data/rooms.js';
import { CONFIG } from '../config.js';
import { makeMaterials } from './materials.js';
import { makeContext, boxGeo, planeGeo, floorHeight, inRect } from './helpers.js';
import { createLights } from './lights.js';
import { buildExterior } from './rooms/exterior.js';
import { buildLobby } from './rooms/lobby.js';
import { buildAuditorium } from './rooms/auditorium.js';
import { buildUpper } from './rooms/upper.js';
import { buildPaperRoom } from './rooms/paperRoom.js';
import { buildBackRooms } from './rooms/backrooms.js';

// ── Asset loading (all optional) ────────────────────────────────────────────
async function loadGLB(url) {
  try {
    const head = await fetch(url, { method: 'HEAD' });
    if (!head.ok) throw new Error(`HTTP ${head.status}`);
    return await new GLTFLoader().loadAsync(url);
  } catch (e) {
    console.warn(`%c[Tai Kwong] Asset missing: ${url} — using procedural fallback. (${e.message})`, 'color:#c99a2e');
    return null;
  }
}

function loadImages(urls) {
  return Promise.all(urls.map(u => new Promise((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => { console.warn(`%c[Tai Kwong] Poster missing: ${u} — using a drawn poster.`, 'color:#c99a2e'); res(null); };
    im.src = u;
  }))).then(list => list.filter(Boolean));
}

export async function loadAssets() {
  const A = CONFIG.assets;
  const [ext, chair, posterImages] = await Promise.all([
    A.exterior.enabled ? loadGLB(A.exterior.url) : null,
    A.chair.enabled ? loadGLB(A.chair.url) : null,
    loadImages(A.posters || []),
  ]);
  let chairModel = null;
  if (chair) {
    // Normalise: scale to target height, centre on x/z, sit on y=0, face +x.
    const m = chair.scene;
    m.traverse(o => { if (o.isMesh && o.material) { o.material.flatShading = false; } });
    const box = new THREE.Box3().setFromObject(m), size = box.getSize(new THREE.Vector3());
    const s = A.chair.targetHeight / size.y;
    m.scale.multiplyScalar(s);
    const box2 = new THREE.Box3().setFromObject(m), c = box2.getCenter(new THREE.Vector3());
    m.position.sub(new THREE.Vector3(c.x, box2.min.y, c.z));
    chairModel = new THREE.Group(); const inner = new THREE.Group(); inner.add(m); inner.rotation.y = A.chair.yawOffset; chairModel.add(inner);
  }
  return { exterior: ext, chairModel, posterImages };
}

function placeExterior(scene, gltf, mats) {
  const A = CONFIG.assets.exterior;
  const root = gltf.scene;
  const SIDES = { front: THREE.FrontSide, back: THREE.BackSide, double: THREE.DoubleSide };
  root.traverse(o => {
    if (!o.isMesh) return;
    if (A.overrideMaterial) o.material = mats[A.overrideMaterial].clone();
    if (A.side) o.material.side = SIDES[A.side];
  });
  const holder = new THREE.Group(); holder.add(root); scene.add(holder);
  if (A.mode === 'shell') {
    // Stretch the model's bounding box to the building envelope behind the facade.
    const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3());
    const { min, max } = worldLayout.exterior.shell;
    const target = new THREE.Vector3(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
    root.scale.set(target.x / size.x, target.y / size.y, target.z / size.z);
    const b2 = new THREE.Box3().setFromObject(root);
    root.position.add(new THREE.Vector3(min[0] - b2.min.x, min[1] - b2.min.y, min[2] - b2.min.z));
  } else {
    holder.position.set(...A.position); holder.rotation.y = A.rotationY; holder.scale.setScalar(A.scale);
  }
  console.info('%c[Tai Kwong] Exterior GLB loaded and placed (' + A.mode + ').', 'color:#7fb');
  return holder;
}

// ── Walls (with openings) and flat surfaces ─────────────────────────────────
function buildStructure(ctx) {
  const { mats, scene } = ctx;
  for (const w of worldLayout.walls) {
    const ops = [...w.openings].sort((a, b) => a.a - b.a);
    const pieces = []; // [from, to, y0, y1]
    let cur = w.from;
    for (const o of ops) {
      if (o.a > cur) pieces.push([cur, o.a, w.y0, w.y1]);
      if (o.y0 > w.y0) pieces.push([o.a, o.b, w.y0, o.y0]);
      if (o.y1 < w.y1) pieces.push([o.a, o.b, o.y1, w.y1]);
      cur = Math.max(cur, o.b);
    }
    if (cur < w.to) pieces.push([cur, w.to, w.y0, w.y1]);
    for (const [a, b, y0, y1] of pieces) {
      const len = b - a, h = y1 - y0, mid = (a + b) / 2;
      const size = w.axis === 'x' ? [w.t, h, len] : [len, h, w.t];
      const pos = w.axis === 'x' ? [w.at, y0, mid] : [mid, y0, w.at];
      ctx.box({ size, pos, mat: w.mat, collide: true, tile: 3 });
    }
  }
  for (const s of worldLayout.surfaces) {
    const [x0, z0, x1, z1] = s.rect; const w = x1 - x0, d = z1 - z0;
    const m = new THREE.Mesh(planeGeo(w, d, s.tex), mats[s.mat]);
    m.rotation.x = s.up ? -Math.PI / 2 : Math.PI / 2;
    m.position.set((x0 + x1) / 2, s.y, (z0 + z1) / 2);
    scene.add(m);
  }
}

// ── Glowing guide ribbons on the floor ──────────────────────────────────────
export function groundAt(x, z, feetY, stepUp = 0.6) {
  let best = null;
  for (const f of worldLayout.floors) {
    if (!inRect(f.rect, x, z)) continue;
    const h = floorHeight(f, x, z);
    if (h <= feetY + stepUp && (best === null || h > best)) best = h;
  }
  return best;
}

function ribbon(points, color, width = 0.07) {
  // Sample the polyline, follow the floors (incl. the stair ramp), build a flat strip.
  const samples = [];
  let y = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2));
    for (let k = 0; k < n; k++) {
      const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n;
      const g = groundAt(x, z, y, 0.6); if (g !== null) y = g;
      samples.push(new THREE.Vector3(x, y + 0.025, z));
    }
  }
  const last = points[points.length - 1]; samples.push(new THREE.Vector3(last[0], y + 0.025, last[1]));
  const pos = [], dist = [], idx = [];
  let acc = 0;
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i], q = samples[Math.min(i + 1, samples.length - 1)], pp = samples[Math.max(i - 1, 0)];
    const dir = new THREE.Vector3().subVectors(q, pp).setY(0).normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(width / 2);
    if (i > 0) acc += p.distanceTo(samples[i - 1]);
    pos.push(p.x - side.x, p.y, p.z - side.z, p.x + side.x, p.y, p.z + side.z);
    dist.push(acc, acc);
    if (i < samples.length - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('dist', new THREE.Float32BufferAttribute(dist, 1));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: 1 }, uLen: { value: acc } },
    vertexShader: `attribute float dist; varying float vD; void main(){ vD = dist; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float uTime; uniform vec3 uColor; uniform float uOpacity; uniform float uLen; varying float vD;
      void main(){
        float pulse = 0.35 + 0.65 * smoothstep(0.0, 1.0, fract(vD * 0.35 - uTime * 0.45));   // light travelling forward
        float dash = step(0.25, fract(vD * 2.2));                                           // worn, broken line
        float endFade = smoothstep(0.0, 1.5, vD) * smoothstep(0.0, 1.0, uLen - vD);
        gl_FragColor = vec4(uColor * pulse * 1.6, uOpacity * pulse * mix(0.55, 1.0, dash) * endFade);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  return new THREE.Mesh(geo, mat);
}

// ── Main entry ──────────────────────────────────────────────────────────────
export function buildWorld(scene, assets) {
  const { mats, tex } = makeMaterials({ posterImages: assets.posterImages });
  const ctx = makeContext(scene, mats, tex);
  const lights = createLights(scene);

  buildStructure(ctx);
  const ext = buildExterior(ctx);
  buildLobby(ctx);
  const aud = buildAuditorium(ctx, assets.chairModel);
  buildBackRooms(ctx, assets.chairModel);
  buildUpper(ctx);
  const paper = buildPaperRoom(ctx);

  if (assets.exterior) {
    placeExterior(scene, assets.exterior, mats);
    if (CONFIG.assets.exterior.hideFallbackFacade) ext.facadeGroup.visible = false;
  }

  // The swinging bulb carries its real light with it.
  const wp = new THREE.Vector3();
  ctx.update(() => { paper.bulbMesh.getWorldPosition(wp); lights.byId.paperBulb.light.position.copy(wp); });
  // Film panels dim with their light's flicker.
  for (const p of aud.panels) {
    const id = { key: 'filmKey', fill: 'filmFill', flicker: 'filmFlicker' }[p.id];
    lights.onLevel(id, (f) => { p.face.material = f > 0.4 ? mats.panelOn : mats.panelOff; if (p.glow) p.glow.material.opacity = 0.55 * f; });
  }

  mergeStatic(scene);

  const guides = {
    main: ribbon(GUIDES.main, 0xffb84a, 0.09),
    memory: ribbon(GUIDES.memory, 0xff8f8a, 0.06),
    ideal: ribbon(GUIDES.ideal, 0xff8f8a, 0.06),
  };
  guides.memory.material.uniforms.uOpacity.value = 0;
  guides.ideal.material.uniforms.uOpacity.value = 0;
  Object.values(guides).forEach(g => scene.add(g));

  return {
    ctx, mats, tex, lights, aud, guides,
    colliders: ctx.colliders,
    update(dt, t, state) {
      for (const fn of ctx.updaters) fn(dt, t, state);
      for (const g of Object.values(guides)) g.material.uniforms.uTime.value = t;
    },
  };
}

// Merge static, opaque meshes that sit directly in the scene into one mesh per material.
// Cuts several hundred draw calls. Anything animated is either in a group or flagged userData.dynamic.
function mergeStatic(scene) {
  scene.updateMatrixWorld(true);
  const buckets = new Map();
  for (const o of [...scene.children]) {
    if (!o.isMesh || o.isInstancedMesh || o.userData.dynamic) continue;
    const m = o.material;
    if (Array.isArray(m) || m.transparent || !o.geometry.index) continue;
    if (!buckets.has(m)) buckets.set(m, []);
    buckets.get(m).push(o);
  }
  let removed = 0;
  for (const [mat, list] of buckets) {
    if (list.length < 2) continue;
    const geos = list.map(o => { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; });
    const merged = mergeGeometries(geos);
    if (!merged) continue;
    list.forEach(o => scene.remove(o)); removed += list.length;
    scene.add(new THREE.Mesh(merged, mat));
  }
  console.info(`[Tai Kwong] merged ${removed} static meshes`);
}

// Which worldLayout room contains this position?
export function roomAt(x, y, z) {
  const fl = y > H.floor2 - 1 ? 1 : 0;
  for (const r of worldLayout.rooms) {
    if (!inRect(r.rect, x, z)) continue;
    if (r.floor === -1 && y > 0.15 && y < H.floor2 - 0.05) return r; // on the stairs
    if (r.floor === fl) return r;
  }
  return null;
}

export { boxGeo };
