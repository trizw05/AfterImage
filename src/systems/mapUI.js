// The map in your pocket — always open in the top-right corner ([M] folds / unfolds it).
// Shows the annotated map image (or a drawn fallback) with: a little red light that follows
// you, a yellow shine on the projection room, and handwritten notes for each evidence found.
import { CONFIG } from '../config.js';
import { mapLayout } from '../data/rooms.js';
import { t, L } from '../data/text.js';

const HAND = '"Caveat", "Ma Shan Zheng", "Comic Sans MS", cursive';
const SERIF = '"Noto Serif TC", "EB Garamond", serif';

export function createMapUI(root) {
  const M = CONFIG.assets.map;
  const [vx, vy, vw, vh] = CONFIG.minimap.view;
  const canvas = root.querySelector('canvas');
  const g = canvas.getContext('2d');
  let sheet = null;     // processed map (black surround made transparent)
  let base = null;      // sheet scaled to the current canvas size
  let open = CONFIG.minimap.openByDefault;
  const notes = [];
  let player = { x: 0, z: 0, floor: 0, yaw: 0 };

  const im = new Image();
  im.onload = () => { sheet = cutOutSurround(im); base = null; };
  im.onerror = () => { console.warn(`%c[Tai Kwong] Map image missing: ${M.url} — drawing a fallback map.`, 'color:#c99a2e'); sheet = drawFallback(); base = null; };
  im.src = encodeURI(M.url);

  const toMap = (floor, x, z) => { const c = CONFIG.mapCalibration[floor]; return [c.origin[0] + x * c.ex[0] + z * c.ez[0], c.origin[1] + x * c.ex[1] + z * c.ez[1]]; };

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(w * vh / vw);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; base = null; }
  }

  function draw(time) {
    resize();
    if (!sheet || !canvas.width) return;
    const s = canvas.width / vw;
    if (!base) { // cache the scaled sheet; redrawing 1700px every frame is wasteful
      base = document.createElement('canvas'); base.width = canvas.width; base.height = canvas.height;
      base.getContext('2d').drawImage(sheet, vx, vy, vw, vh, 0, 0, base.width, base.height);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(base, 0, 0);
    g.setTransform(s, 0, 0, s, -vx * s, -vy * s); // draw in map-pixel space

    // yellow shine on the projection room (the objective, forever)
    const obj = mapLayout.rooms.find(r => r.objective);
    const [ox, oy] = toMap(obj.floor, (obj.rect[0] + obj.rect[2]) / 2, (obj.rect[1] + obj.rect[3]) / 2);
    const pulse = (Math.sin(time * 2.2) + 1) / 2;
    g.save(); g.globalCompositeOperation = 'lighter';
    const rad = 90 + pulse * 35;
    const yg = g.createRadialGradient(ox, oy, 4, ox, oy, rad);
    yg.addColorStop(0, `rgba(255,220,90,${0.55 + pulse * 0.3})`); yg.addColorStop(0.4, 'rgba(255,190,60,0.22)'); yg.addColorStop(1, 'rgba(255,170,40,0)');
    g.fillStyle = yg; g.beginPath(); g.arc(ox, oy, rad, 0, Math.PI * 2); g.fill();
    g.restore();

    // handwritten evidence notes
    for (const n of notes) {
      const [u, v] = toMap(n.floor, n.at[0], n.at[1]);
      g.save(); g.translate(u, v); g.rotate(n.rot);
      g.font = `700 46px ${HAND}`; g.textAlign = 'center';
      const text = L(n); const w = g.measureText(text).width;
      g.fillStyle = 'rgba(240,226,190,0.82)'; g.fillRect(-w / 2 - 10, -38, w + 20, 50);
      g.fillStyle = '#1f2a5a'; g.fillText(text, 0, 0);
      g.restore();
    }

    // the little red light: me
    const [pu, pv] = toMap(player.floor, player.x, player.z);
    const c = CONFIG.mapCalibration[player.floor];
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
    const ang = Math.atan2(fx * c.ex[1] + fz * c.ez[1], fx * c.ex[0] + fz * c.ez[0]);
    const blink = 0.6 + 0.4 * Math.sin(time * 6);
    g.save(); g.globalCompositeOperation = 'lighter';
    const rg = g.createRadialGradient(pu, pv, 2, pu, pv, 135);
    rg.addColorStop(0, `rgba(255,40,30,${0.9 * blink})`); rg.addColorStop(0.35, `rgba(255,30,20,${0.35 * blink})`); rg.addColorStop(1, 'rgba(255,20,10,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(pu, pv, 135, 0, Math.PI * 2); g.fill();
    g.restore();
    g.save(); g.translate(pu, pv); g.rotate(ang);
    g.fillStyle = 'rgba(200,20,15,0.9)'; g.beginPath(); g.moveTo(72, 0); g.lineTo(26, 20); g.lineTo(26, -20); g.closePath(); g.fill(); // facing tick
    g.fillStyle = '#ff2a1a'; g.beginPath(); g.arc(0, 0, 25, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffd0c0'; g.beginPath(); g.arc(-7, -7, 8, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  return {
    get open() { return open; },
    setPlayer(p) { player = p; },
    toggle(force) { open = force ?? !open; root.classList.toggle('show', open); return open; },
    show(v) { root.style.visibility = v ? '' : 'hidden'; },
    update(time) { if (open) draw(time); },
    addNote(ev) { notes.push({ ...ev.mapNote }); },
    reset() { notes.length = 0; },
    init() { root.classList.toggle('show', open); },
  };

  // Make the black surround of the scanned sheet transparent (flood fill from the border),
  // so the torn paper edge sits on the game like a real piece of paper.
  function cutOutSurround(img) {
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data, W = c.width, Hh = c.height;
    const seen = new Uint8Array(W * Hh), stack = [];
    const dark = (i) => p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2] < 120;
    for (let i = 0; i < W; i++) { stack.push(i, (Hh - 1) * W + i); }
    for (let j = 0; j < Hh; j++) { stack.push(j * W, j * W + W - 1); }
    while (stack.length) {
      const i = stack.pop(); if (seen[i] || !dark(i)) continue;
      seen[i] = 1; p[i * 4 + 3] = 0;
      const xx = i % W;
      if (xx > 0) stack.push(i - 1); if (xx < W - 1) stack.push(i + 1);
      if (i >= W) stack.push(i - W); if (i < W * (Hh - 1)) stack.push(i + W);
    }
    x.putImageData(d, 0, 0);
    return c;
  }

  // No image: draw a parchment map from mapLayout in the same pixel space.
  function drawFallback() {
    const c = document.createElement('canvas'); c.width = M.width; c.height = M.height; const x = c.getContext('2d');
    x.fillStyle = '#d9c49a'; x.fillRect(0, 0, M.width, M.height);
    for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(90,60,20,${Math.random() * 0.08})`; x.fillRect(Math.random() * M.width, Math.random() * M.height, 2, 2); }
    x.fillStyle = '#3a2614'; x.font = `700 40px ${SERIF}`; x.textAlign = 'center';
    x.fillText('GROUND FLOOR', 440, 60); x.fillText('UPPER FLOOR', 1330, 60);
    for (const r of mapLayout.rooms) {
      const pts = [[r.rect[0], r.rect[1]], [r.rect[2], r.rect[1]], [r.rect[2], r.rect[3]], [r.rect[0], r.rect[3]]].map(([a, b]) => toMap(r.floor, a, b));
      x.beginPath(); pts.forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v))); x.closePath();
      x.strokeStyle = '#2a1a10'; x.lineWidth = 4; x.stroke();
      const cx = pts.reduce((s, p) => s + p[0], 0) / 4, cy = pts.reduce((s, p) => s + p[1], 0) / 4;
      x.fillStyle = '#1e140c'; x.font = `700 22px ${SERIF}`; x.fillText(r.name.en.toUpperCase(), cx, cy);
    }
    void t;
    return c;
  }
}
