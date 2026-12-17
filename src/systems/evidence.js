// The three ghost evidences: subtle glowing highlight, collection state, callbacks.
import * as THREE from 'three';
import { EVIDENCE } from '../data/evidence.js';

export function createEvidence(scene, tex) {
  const collected = new Set();
  const listeners = [];
  const marks = EVIDENCE.map((ev, i) => {
    const grp = new THREE.Group(); grp.position.set(...ev.pos); scene.add(grp);
    const color = [0xffc070, 0xff9a8a, 0xffb050][i];
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.setScalar(1.4); grp.add(halo);
    // a few motes circling it
    const n = 24, pos = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const motes = new THREE.Points(g, new THREE.PointsMaterial({ map: tex.glow, color, size: 0.05, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    grp.add(motes);
    return { ev, grp, halo, motes, fade: 1, seed: i * 2.3 };
  });

  return {
    list: EVIDENCE,
    has: (id) => collected.has(id),
    get count() { return collected.size; },
    get all() { return collected.size === EVIDENCE.length; },
    onCollect(fn) { listeners.push(fn); },
    collect(id) {
      if (collected.has(id)) return;
      collected.add(id);
      const ev = EVIDENCE.find(e => e.id === id);
      listeners.forEach(fn => fn(ev, collected.size));
    },
    reset() { collected.clear(); marks.forEach(m => { m.fade = 1; m.grp.visible = true; }); },
    update(dt, t) {
      for (const m of marks) {
        const target = collected.has(m.ev.id) ? 0 : 1;
        m.fade += (target - m.fade) * Math.min(1, dt * 1.5);
        m.grp.visible = m.fade > 0.01;
        const pulse = 0.5 + 0.5 * Math.sin(t * 2 + m.seed);
        m.halo.material.opacity = (0.18 + 0.22 * pulse) * m.fade;
        m.halo.scale.setScalar(1.1 + 0.3 * pulse);
        const p = m.motes.geometry.attributes.position.array;
        for (let i = 0; i < p.length / 3; i++) {
          const a = t * (0.3 + (i % 5) * 0.07) + i * 2.4, r = 0.35 + 0.25 * Math.sin(i * 1.7 + t * 0.5);
          p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = Math.sin(t * 0.6 + i) * 0.35; p[i * 3 + 2] = Math.sin(a) * r;
        }
        m.motes.geometry.attributes.position.needsUpdate = true;
        m.motes.material.opacity = 0.9 * m.fade;
      }
    },
  };
}
