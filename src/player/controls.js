// First-person player: PointerLockControls for looking, custom walking with
// AABB collisions, floor/ramp following, gravity, head-bob and footsteps.
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { CONFIG } from '../config.js';
import { groundAt, roomAt } from '../world/build.js';

const P = CONFIG.player;

export class Player {
  constructor(camera, dom, colliders, audio) {
    this.camera = camera;
    this.controls = new PointerLockControls(camera, dom);
    this.colliders = colliders;
    this.audio = audio;
    this.feet = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.vy = 0;
    this.keys = new Set();
    this.bob = 0;          // distance-driven bob phase
    this.lastStep = 0;
    this.room = null;
    this.moving = false;
    this.reduced = false;
    this.frozen = true;
    this._f = new THREE.Vector3(); this._r = new THREE.Vector3(); this._w = new THREE.Vector3();

    addEventListener('keydown', (e) => this.keys.add(e.code));
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }

  get locked() { return this.controls.isLocked; }
  // Request pointer lock ourselves so a refusal (embedded preview, too soon after Esc) is caught
  // and turned into the "click to return" overlay instead of an unhandled promise rejection.
  lock() {
    const fail = () => dispatchEvent(new Event('tk-lockfail'));
    try { const p = this.controls.domElement.requestPointerLock(); if (p && p.catch) p.catch(fail); } catch { fail(); }
  }
  unlock() { if (this.controls.isLocked) this.controls.unlock(); }

  reset(spawn) {
    this.feet.set(...spawn.pos); this.vel.set(0, 0, 0); this.vy = 0; this.bob = 0; this.lastStep = 0;
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(0, spawn.yaw, 0);
    this._place(0);
  }

  // Is a circle at (x,z) at the current height clear of every collider?
  _clear(x, z, ignore = null) {
    const r = P.radius, y0 = this.feet.y + P.stepUp * 0.7, y1 = this.feet.y + P.height;
    for (const c of this.colliders) {
      if (c.max[1] <= y0 || c.min[1] >= y1) continue;
      if (ignore && ignore.has(c)) continue;
      const cx = Math.max(c.min[0], Math.min(x, c.max[0])), cz = Math.max(c.min[2], Math.min(z, c.max[2]));
      const dx = x - cx, dz = z - cz;
      if (dx * dx + dz * dz < r * r) return false;
    }
    return true;
  }

  update(dt) {
    const k = this.keys;
    const run = k.has('ShiftLeft') || k.has('ShiftRight');
    const ix = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    const iz = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);

    const f = this._f; this.camera.getWorldDirection(f); f.y = 0; f.normalize();
    const r = this._r.set(-f.z, 0, f.x);
    const wish = this._w.set(0, 0, 0);
    if (!this.frozen) wish.addScaledVector(f, iz).addScaledVector(r, ix);
    if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(run ? P.runSpeed : P.walkSpeed);
    this.vel.lerp(wish, 1 - Math.exp(-P.accel * dt));

    // Move one axis at a time so we slide along walls.
    const ox = this.feet.x, oz = this.feet.z;
    // spawned/teleported inside something: ignore only the colliders we are already inside
    const stuck = this._clear(ox, oz) ? null : new Set(this.colliders.filter(c => !this._clear(ox, oz, new Set(this.colliders.filter(o => o !== c)))));
    const nx = ox + this.vel.x * dt;
    if (this._clear(nx, oz, stuck) && groundAt(nx, oz, this.feet.y, P.stepUp) !== null) this.feet.x = nx; else this.vel.x = 0;
    const nz = oz + this.vel.z * dt;
    if (this._clear(this.feet.x, nz, stuck) && groundAt(this.feet.x, nz, this.feet.y, P.stepUp) !== null) this.feet.z = nz; else this.vel.z = 0;

    // Floors / ramp / gravity.
    const g = groundAt(this.feet.x, this.feet.z, this.feet.y, P.stepUp) ?? this.feet.y;
    if (g > this.feet.y) { this.feet.y = Math.min(g, this.feet.y + dt * 6 + (g - this.feet.y) * 0.5); this.vy = 0; }
    else if (g < this.feet.y - 0.02) { this.vy -= P.gravity * dt; this.feet.y = Math.max(g, this.feet.y + this.vy * dt); if (this.feet.y === g) this.vy = 0; }
    else { this.feet.y = g; this.vy = 0; }

    const moved = Math.hypot(this.feet.x - ox, this.feet.z - oz);
    this.moving = moved > 0.0005;
    this.room = roomAt(this.feet.x, this.feet.y, this.feet.z);

    // Head-bob: phase advances with distance walked, so steps match movement.
    this.bob += moved / P.stepLength * Math.PI;
    const stepIndex = Math.floor(this.bob / Math.PI);
    if (stepIndex !== this.lastStep) {
      this.lastStep = stepIndex;
      this.audio?.footstep(this.room?.surface ?? 'concrete', run);
    }
    this._place(run ? 1.25 : 1);
  }

  _place(intensity) {
    const amp = this.reduced ? 0.3 : 1;
    const settle = Math.min(1, this.vel.length() / P.walkSpeed);
    const by = Math.abs(Math.sin(this.bob)) * P.bobAmp * amp * intensity * settle;
    const bx = Math.cos(this.bob) * P.bobSway * amp * settle;
    const r = this._r;
    this.camera.position.set(this.feet.x + r.x * bx, this.feet.y + P.eyeHeight - P.bobAmp * 0.5 * settle + by, this.feet.z + r.z * bx);
    // the body rocks a little with each step (roll), like a real walk
    this.camera.rotation.z = Math.sin(this.bob) * P.bobRoll * amp * settle;
  }
}
