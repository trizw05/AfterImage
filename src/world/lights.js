// Vintage practical lighting with a FIXED POOL of real lights.
// The cinema has ~17 practical lights in data/rooms.js; only CONFIG.lighting.pool of them
// exist as real three.js lights. Every frame the pool is handed to the nearest ones.
// Fixed light counts mean shaders never recompile while you walk.
import * as THREE from 'three';
import { lights as LIGHTS } from '../data/rooms.js';
import { CONFIG } from '../config.js';

// Cheap smooth noise in [-1, 1] from a few incommensurate sines.
const noise = (t, s) => 0.5 * Math.sin(t * 13.1 + s) + 0.3 * Math.sin(t * 7.37 + s * 2.1) + 0.2 * Math.sin(t * 23.3 + s * 3.7);

export function createLights(scene) {
  const C = CONFIG.lighting;
  scene.add(new THREE.AmbientLight(C.ambient.color, C.ambient.intensity));
  scene.add(new THREE.HemisphereLight(C.hemi.sky, C.hemi.ground, C.hemi.intensity));
  const moon = new THREE.DirectionalLight(C.moon.color, C.moon.intensity);
  moon.position.set(...C.moon.pos); scene.add(moon);

  // Data records (virtual lights). `pos` can move (the swinging bulb).
  const byId = {};
  const recs = LIGHTS.map((d, i) => {
    const rec = { d, pos: new THREE.Vector3(...d.pos), target: d.target ? new THREE.Vector3(...d.target) : null, base: d.intensity, level: 1, fade: 0, seed: i * 17.3, broken: { off: 0 }, listeners: [], slot: null };
    byId[d.id] = rec;
    // `light` proxy so other code can move a light: rec.light.position.copy(...)
    rec.light = { position: rec.pos };
    return rec;
  });

  // The real lights.
  const pool = { point: [], spot: [] };
  for (let i = 0; i < C.pool.point; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 2); scene.add(l); pool.point.push({ l, rec: null }); }
  for (let i = 0; i < C.pool.spot; i++) { const l = new THREE.SpotLight(0xffffff, 0, 10, 0.5, 0.5, 2); scene.add(l); scene.add(l.target); pool.spot.push({ l, rec: null }); }

  const tmp = new THREE.Vector3();
  function assign(type, playerPos) {
    const slots = pool[type];
    const cands = recs.filter(r => r.d.type === type)
      .map(r => ({ r, d: r.pos.distanceToSquared(playerPos) - r.d.distance * r.d.distance * 0.25 }))
      .sort((a, b) => a.d - b.d).slice(0, slots.length).map(o => o.r);
    // free slots whose light is no longer wanted
    for (const s of slots) if (s.rec && !cands.includes(s.rec)) { s.rec.slot = null; s.rec.fade = 0; s.rec = null; }
    for (const rec of cands) {
      if (rec.slot) continue;
      const s = slots.find(x => !x.rec); if (!s) break;
      s.rec = rec; rec.slot = s; rec.fade = 0;
      s.l.color.setHex(rec.d.color); s.l.distance = rec.d.distance;
      if (type === 'spot') { s.l.angle = rec.d.angle; s.l.penumbra = rec.d.penumbra; }
    }
  }

  function update(dt, t, playerPos, reduced) {
    assign('point', playerPos); assign('spot', playerPos);
    for (const r of recs) {
      let f = 1;
      const fl = reduced ? Math.min(r.d.flicker, 0.02) : r.d.flicker;
      if (fl > 0) f = 1 - fl * 0.5 * (1 - (noise(t, r.seed) * 0.5 + 0.5));
      if (r.d.broken && !reduced) {
        // a dying lamp: random dropouts and stutters
        if (r.broken.off > 0) { r.broken.off -= dt; f *= 0.05; }
        else if (Math.random() < dt * 0.9) r.broken.off = 0.05 + Math.random() * 0.35;
        else f *= 0.75 + 0.25 * Math.sign(Math.sin(t * 31 + Math.sin(t * 3)));
      }
      r.level = f;
      for (const fn of r.listeners) fn(f);
      if (!r.slot) continue;
      r.fade = Math.min(1, r.fade + dt * 2); // fade in when a slot is (re)assigned
      const l = r.slot.l;
      l.position.copy(r.pos);
      if (r.target) l.target.position.copy(r.target);
      l.intensity = r.base * f * r.fade;
    }
    void tmp;
  }
  // Subscribe to a light's flicker level (e.g. to dim its emissive panel too).
  const onLevel = (id, fn) => byId[id]?.listeners.push(fn);

  return { byId, update, onLevel, moon };
}
