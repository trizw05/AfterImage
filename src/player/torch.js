// [T] A hand-held torch: a warm spotlight that trails your gaze a little (searching,
// surveillance), a faint volumetric cone, and a vintage flashlight in the lower right.
import * as THREE from 'three';
import { CONFIG } from '../config.js';

export function createTorch(scene, camera) {
  const C = CONFIG.torch;
  const group = new THREE.Group(); scene.add(group);

  const light = new THREE.SpotLight(C.color, 0, C.distance, C.angle, C.penumbra, 1.6);
  light.position.set(0.2, -0.22, -0.3);
  light.target.position.set(0, -0.35, -8);
  group.add(light, light.target);

  // Beam: an open cone with a soft lengthwise gradient (bright at the lens).
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 128); grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.4, 'rgba(255,255,255,0.35)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 4, 128);
  const beamTex = new THREE.CanvasTexture(c);
  const coneGeo = new THREE.CylinderGeometry(0.04, 1.9, 8, 20, 1, true).rotateX(Math.PI / 2).translate(0, 0, -4);
  const cone = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ map: beamTex, color: C.color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  cone.position.set(0.2, -0.22, -0.9); cone.rotation.x = -0.04; group.add(cone);

  // The torch itself, drawn on top of everything so it never clips into walls.
  const model = new THREE.Group(); model.position.set(0.3, -0.3, -0.52); model.rotation.set(0.06, 0.12, 0); model.scale.setScalar(0.62); group.add(model);
  const onTop = (m) => { m.material.depthTest = false; m.renderOrder = 999; return m; };
  const body = onTop(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.26, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: 0.5, metalness: 0.6 })));
  const head = onTop(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 0.08, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9a8a6a, roughness: 0.3, metalness: 0.9 })));
  head.position.z = -0.16;
  const lensMat = new THREE.MeshBasicMaterial({ color: 0x3a3428 });
  const lens = onTop(new THREE.Mesh(new THREE.CircleGeometry(0.042, 14), lensMat)); lens.rotation.y = Math.PI; lens.position.z = -0.201;
  const ring = onTop(new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 4, 12), new THREE.MeshStandardMaterial({ color: 0x9a8a6a, metalness: 0.9, roughness: 0.3 }))); ring.position.z = 0.05;
  model.add(body, head, lens, ring);

  let on = C.defaultOn, level = on ? 1 : 0, stutter = 0;
  const q = new THREE.Quaternion();

  return {
    get on() { return on; },
    set(v) { on = v; },
    toggle() { on = !on; return on; },
    reset() { on = C.defaultOn; level = on ? 1 : 0; },
    setVisible(v) { model.visible = v; },
    update(dt, t, bob, reduced) {
      // trail the camera a little: the beam lags and sweeps
      group.position.copy(camera.position);
      q.copy(camera.quaternion);
      group.quaternion.slerp(q, 1 - Math.exp(-C.lag * dt));
      // hand sway with the steps
      model.position.y = -0.27 + Math.sin(bob * 2) * 0.006;
      model.position.x = 0.31 + Math.cos(bob) * 0.008;
      // old batteries: rare stutters
      if (!reduced && on) { if (stutter > 0) stutter -= dt; else if (Math.random() < dt * 0.06) stutter = 0.08 + Math.random() * 0.25; }
      const target = on ? (stutter > 0 ? 0.25 + 0.3 * Math.random() : 1) : 0;
      level += (target - level) * Math.min(1, dt * (on ? 14 : 20));
      light.intensity = C.intensity * level;
      cone.material.opacity = 0.022 * level;
      lensMat.color.setRGB(0.23 + 0.5 * level, 0.2 + 0.45 * level, 0.16 + 0.3 * level);
    },
  };
}
