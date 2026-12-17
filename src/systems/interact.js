// Finds the inspectable the player is looking at (or standing close to).
import * as THREE from 'three';
import { CONFIG } from '../config.js';

export function createInteract(camera) {
  const items = [];
  const cosMax = Math.cos(THREE.MathUtils.degToRad(CONFIG.interact.maxAngleDeg));
  const fwd = new THREE.Vector3(), to = new THREE.Vector3();
  let current = null;

  return {
    // item: { id, kind:'evidence'|'flavour', pos:[x,y,z], radius, anyAngle?, enabled():bool, label():string, activate() }
    add(item) { item.p = new THREE.Vector3(...item.pos); items.push(item); },
    get current() { return current; },
    update() {
      camera.getWorldDirection(fwd);
      let best = null, bestScore = Infinity;
      for (const it of items) {
        if (!it.enabled()) continue;
        to.subVectors(it.p, camera.position);
        if (Math.abs(to.y) > 2.6) continue;               // different floor
        const d = to.length();
        if (d > it.radius) continue;
        const dot = to.normalize().dot(fwd);
        const ok = it.anyAngle || d < CONFIG.interact.closeRange || dot > cosMax;
        if (!ok) continue;
        // prefer what you look at, then what's near; evidence beats flavour
        const score = d * (2 - dot) * (it.kind === 'evidence' ? 0.45 : 1);
        if (score < bestScore) { bestScore = score; best = it; }
      }
      current = best;
      return current;
    },
    activate() { if (current) current.activate(); return !!current; },
  };
}
