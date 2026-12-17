// Procedural canvas textures + shared materials. No external image files needed.
import * as THREE from 'three';
import { rng } from '../data/rooms.js';

export const PALETTE = {
  oxblood: '#5e1414', oxbloodHi: '#8a2420', mustard: '#c99a2e', teal: '#1f5552', tealHi: '#3f8a80',
  pink: '#c9928c', offwhite: '#e9e0cc', brown: '#2a1a12', black: '#141010', gold: '#b8903a',
};

const SERIF = '"Noto Serif TC", "Playfair Display", "Songti TC", serif';
const DISPLAY = '"Playfair Display", "Noto Serif TC", serif';
const TYPE = '"Special Elite", "Courier New", monospace';
const HAND = '"Caveat", "Ma Shan Zheng", "Comic Sans MS", cursive';

function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function toTex(c, repeat = true, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// ── generic grime helpers ───────────────────────────────────────────────────
function speckle(g, w, h, r, n, colors, aMax = 0.18, size = 2) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = r() * aMax; g.fillStyle = colors[(r() * colors.length) | 0];
    const s = 0.5 + r() * size; g.fillRect(r() * w, r() * h, s, s);
  }
  g.globalAlpha = 1;
}
function stains(g, w, h, r, n, color = '60,40,20', aMax = 0.22) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = 20 + r() * w * 0.18;
    const grd = g.createRadialGradient(x, y, rad * 0.1, x, y, rad);
    const a = r() * aMax;
    grd.addColorStop(0, `rgba(${color},${a})`); grd.addColorStop(0.75, `rgba(${color},${a * 0.6})`); grd.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    // tide-mark ring, the tell-tale of old water damage
    g.strokeStyle = `rgba(${color},${a * 0.9})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.arc(x, y, rad * (0.7 + r() * 0.2), 0, Math.PI * 2); g.stroke();
  }
}
function drips(g, w, h, r, n, color = '40,28,18', aMax = 0.3) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, len = h * (0.2 + r() * 0.7), wid = 2 + r() * 10;
    const grd = g.createLinearGradient(0, 0, 0, len);
    grd.addColorStop(0, `rgba(${color},${r() * aMax})`); grd.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = grd; g.fillRect(x, 0, wid, len);
  }
}
function blob(g, x, y, rad, r, pts = 11) {
  g.beginPath();
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2, rr = rad * (0.55 + r() * 0.6);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * (0.6 + r() * 0.6);
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath();
}
function peel(g, w, h, r, n, under, edge = 'rgba(30,20,12,0.55)') {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = 6 + Math.pow(r(), 2.5) * w * 0.16; // mostly small flakes, a few big patches
    blob(g, x, y, rad, r);
    g.fillStyle = under; g.fill();
    g.strokeStyle = edge; g.lineWidth = 1.5; g.stroke();
    // curled flake highlight
    g.strokeStyle = 'rgba(255,245,225,0.35)'; g.lineWidth = 1; g.beginPath(); g.arc(x - rad * 0.2, y - rad * 0.2, rad * 0.5, 3.6, 4.6); g.stroke();
  }
}
function cracks(g, w, h, r, n, color = 'rgba(15,10,8,0.55)') {
  g.strokeStyle = color;
  for (let i = 0; i < n; i++) {
    let x = r() * w, y = r() * h; g.lineWidth = 0.6 + r() * 1.4; g.beginPath(); g.moveTo(x, y);
    const segs = 4 + r() * 10;
    for (let s = 0; s < segs; s++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; g.lineTo(x, y); }
    g.stroke();
  }
}

// ── surface textures ────────────────────────────────────────────────────────
function plaster({ base, under, seed, stripes = null, size = 1024 }) {
  const [c, g] = cv(size, size); const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  if (stripes) { // faded wallpaper stripes
    for (let x = 0; x < size; x += stripes.w) { g.fillStyle = stripes.color; g.globalAlpha = 0.35; g.fillRect(x, 0, stripes.w * 0.35, size); }
    g.globalAlpha = 1;
    for (let y = 40; y < size; y += 120) for (let x = 20; x < size; x += stripes.w) { g.fillStyle = stripes.motif; g.globalAlpha = 0.25; g.beginPath(); g.arc(x + stripes.w * 0.65, y, 6, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  speckle(g, size, size, r, 9000, ['#000', '#fff', '#3a2a1a'], 0.12);
  stains(g, size, size, r, 14);
  peel(g, size, size, r, 7, under);
  drips(g, size, size, r, 30);
  cracks(g, size, size, r, 10);
  return toTex(c);
}

function checker() {
  const S = 1024, n = 4, ts = S / n; const [c, g] = cv(S, S); const r = rng(3);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const black = (i + j) % 2 === 0;
    const v = black ? 22 + r() * 14 : 205 + r() * 30;
    g.fillStyle = black ? `rgb(${v},${v - 3},${v - 5})` : `rgb(${v},${v - 8},${v - 22})`;
    g.fillRect(i * ts, j * ts, ts, ts);
    if (r() < 0.25) { // chipped corner
      g.fillStyle = '#5a4a3a'; blob(g, i * ts + r() * ts, j * ts + r() * ts, 8 + r() * 18, r); g.fill();
    }
  }
  g.strokeStyle = 'rgba(60,50,40,0.8)'; g.lineWidth = 3;
  for (let k = 0; k <= n; k++) { g.beginPath(); g.moveTo(k * ts, 0); g.lineTo(k * ts, S); g.stroke(); g.beginPath(); g.moveTo(0, k * ts); g.lineTo(S, k * ts); g.stroke(); }
  speckle(g, S, S, r, 14000, ['#000', '#6b5a40', '#fff'], 0.16);
  stains(g, S, S, r, 10, '70,50,25', 0.25);
  cracks(g, S, S, r, 14);
  // scuffed path from decades of queues
  g.globalAlpha = 0.12; g.fillStyle = '#8a7050'; g.fillRect(0, S * 0.35, S, S * 0.3); g.globalAlpha = 1;
  return toTex(c);
}

function concreteFloor() {
  const S = 1024; const [c, g] = cv(S, S); const r = rng(9);
  g.fillStyle = '#4a4037'; g.fillRect(0, 0, S, S);
  speckle(g, S, S, r, 20000, ['#000', '#7a6a58', '#2a221a'], 0.25, 3);
  stains(g, S, S, r, 16, '20,14,10', 0.35);
  // ghost rows of bolt holes where seats were ripped out
  g.fillStyle = 'rgba(10,8,6,0.8)';
  for (let y = 60; y < S; y += 128) for (let x = 30; x < S; x += 78) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); g.beginPath(); g.arc(x + 30, y, 4, 0, 7); g.fill(); }
  // gaffer tape marks (film crew)
  for (let i = 0; i < 2; i++) {
    const x = r() * S, y = r() * S; g.save(); g.translate(x, y); g.rotate(r() * 3); g.scale(0.6, 0.6);
    g.fillStyle = r() > 0.5 ? 'rgba(201,154,46,0.85)' : 'rgba(230,225,210,0.8)';
    g.fillRect(-40, -6, 80, 12); g.rotate(Math.PI / 2); g.fillRect(-40, -6, 80, 12); g.restore();
  }
  // old carpet scraps
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(110,25,25,0.6)'; blob(g, r() * S, r() * S, 40 + r() * 60, r); g.fill(); }
  cracks(g, S, S, r, 16);
  return toTex(c);
}

function wood() {
  const S = 1024; const [c, g] = cv(S, S); const r = rng(12);
  const pw = S / 8;
  for (let i = 0; i < 8; i++) {
    const v = 70 + r() * 30; g.fillStyle = `rgb(${v + 25},${v},${v - 25})`; g.fillRect(i * pw, 0, pw, S);
    for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(30,18,8,${r() * 0.3})`; g.lineWidth = 1; g.beginPath(); const x = i * pw + r() * pw; g.moveTo(x, 0); g.bezierCurveTo(x + 6, S * 0.3, x - 6, S * 0.6, x + 3, S); g.stroke(); }
    g.fillStyle = 'rgba(15,8,4,0.9)'; g.fillRect(i * pw, 0, 3, S);
    const cut = r() * S; g.fillRect(i * pw, cut, pw, 3);
  }
  speckle(g, S, S, r, 8000, ['#000', '#c8b090'], 0.2);
  stains(g, S, S, r, 8, '20,12,6', 0.3);
  return toTex(c);
}

function asphalt() {
  const S = 1024; const [c, g] = cv(S, S); const r = rng(14);
  g.fillStyle = '#1b1c1e'; g.fillRect(0, 0, S, S);
  speckle(g, S, S, r, 30000, ['#000', '#3a3a3a', '#55504a'], 0.4, 2);
  for (let i = 0; i < 6; i++) { // puddles
    const x = r() * S, y = r() * S; const grd = g.createRadialGradient(x, y, 5, x, y, 90 + r() * 80);
    grd.addColorStop(0, 'rgba(70,95,105,0.45)'); grd.addColorStop(1, 'rgba(70,95,105,0)'); g.fillStyle = grd; g.fillRect(0, 0, S, S);
  }
  cracks(g, S, S, r, 20, 'rgba(0,0,0,0.7)');
  return toTex(c);
}
function pavement() {
  const S = 512; const [c, g] = cv(S, S); const r = rng(15);
  g.fillStyle = '#5a554c'; g.fillRect(0, 0, S, S);
  g.strokeStyle = '#2a2621'; g.lineWidth = 3;
  for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * S / 4, 0); g.lineTo(k * S / 4, S); g.stroke(); g.beginPath(); g.moveTo(0, k * S / 4); g.lineTo(S, k * S / 4); g.stroke(); }
  speckle(g, S, S, r, 8000, ['#000', '#888'], 0.3); stains(g, S, S, r, 6, '10,10,10', 0.4);
  return toTex(c);
}
function ceiling() {
  const S = 512; const [c, g] = cv(S, S); const r = rng(16);
  g.fillStyle = '#2b2420'; g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 2;
  for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * S / 4, 0); g.lineTo(k * S / 4, S); g.stroke(); g.beginPath(); g.moveTo(0, k * S / 4); g.lineTo(S, k * S / 4); g.stroke(); }
  stains(g, S, S, r, 10, '70,50,20', 0.35); peel(g, S, S, r, 8, '#4a3f35');
  return toTex(c);
}
function facade() {
  const S = 1024; const [c, g] = cv(S, S); const r = rng(17);
  g.fillStyle = '#cbbd9f'; g.fillRect(0, 0, S, S);
  // art-deco horizontal grooves
  g.fillStyle = 'rgba(80,60,40,0.35)'; for (let y = 0; y < S; y += 64) g.fillRect(0, y, S, 4);
  g.fillStyle = 'rgba(80,60,40,0.25)'; for (let x = 0; x < S; x += 256) g.fillRect(x, 0, 6, S);
  speckle(g, S, S, r, 15000, ['#000', '#fff', '#4a3a2a'], 0.15);
  drips(g, S, S, r, 70, '30,24,18', 0.4);
  stains(g, S, S, r, 12, '40,35,20', 0.3);
  peel(g, S, S, r, 6, '#7a8a80');
  return toTex(c);
}
function curtain() {
  const W = 512, Hh = 512; const [c, g] = cv(W, Hh); const r = rng(18);
  const grd = g.createLinearGradient(0, 0, W, 0);
  const folds = 8;
  for (let i = 0; i <= folds; i++) { const p = i / folds; grd.addColorStop(p, i % 2 ? '#3d0909' : '#8a1d1a'); }
  g.fillStyle = grd; g.fillRect(0, 0, W, Hh);
  speckle(g, W, Hh, r, 6000, ['#000', '#c04040'], 0.15);
  stains(g, W, Hh, r, 5, '20,5,5', 0.4);
  const bottom = g.createLinearGradient(0, Hh * 0.75, 0, Hh); bottom.addColorStop(0, 'rgba(60,40,30,0)'); bottom.addColorStop(1, 'rgba(60,40,30,0.6)');
  g.fillStyle = bottom; g.fillRect(0, 0, W, Hh);
  return toTex(c);
}
function velvet() {
  const S = 256; const [c, g] = cv(S, S); const r = rng(19);
  g.fillStyle = '#6e1717'; g.fillRect(0, 0, S, S);
  speckle(g, S, S, r, 5000, ['#000', '#a83030', '#3a0a0a'], 0.35);
  stains(g, S, S, r, 4, '30,20,10', 0.5);
  return toTex(c);
}
function flightCase() {
  const S = 256; const [c, g] = cv(S, S); const r = rng(20);
  g.fillStyle = '#18181a'; g.fillRect(0, 0, S, S);
  speckle(g, S, S, r, 3000, ['#555', '#000'], 0.4);
  g.strokeStyle = '#9a9a9a'; g.lineWidth = 14; g.strokeRect(7, 7, S - 14, S - 14);
  g.fillStyle = '#c8c8c8'; [[0, 0], [S - 34, 0], [0, S - 34], [S - 34, S - 34]].forEach(([x, y]) => g.fillRect(x, y, 34, 34));
  g.fillStyle = PALETTE.mustard; g.font = `bold 22px ${TYPE}`; g.fillText('GRIP · 03', 40, S / 2);
  return toTex(c, false);
}
function cardboard() {
  const S = 256; const [c, g] = cv(S, S); const r = rng(22);
  g.fillStyle = '#8a6a44'; g.fillRect(0, 0, S, S); speckle(g, S, S, r, 3000, ['#5a4024', '#b08a5a'], 0.4);
  g.fillStyle = 'rgba(210,190,150,0.7)'; g.fillRect(0, S / 2 - 12, S, 24);
  g.fillStyle = 'rgba(40,20,10,0.8)'; g.font = `20px ${TYPE}`; g.fillText('PROPS 道具', 20, 60);
  return toTex(c, false);
}
function screenTex() {
  const S = 512; const [c, g] = cv(S, S); const r = rng(23);
  g.fillStyle = '#b9b6ad'; g.fillRect(0, 0, S, S);
  g.fillStyle = 'rgba(0,0,0,0.12)'; for (let x = 0; x < S; x += 6) for (let y = 0; y < S; y += 6) g.fillRect(x, y, 1, 1); // perforations
  stains(g, S, S, r, 10, '70,60,40', 0.35); drips(g, S, S, r, 25, '60,50,35', 0.3);
  g.fillStyle = 'rgba(40,30,20,0.7)'; blob(g, S * 0.7, S * 0.3, 40, r); g.fill(); // a tear
  return toTex(c, false);
}

function brick() {
  const S = 1024; const [c, g] = cv(S, S); const r = rng(31);
  g.fillStyle = '#2e1e16'; g.fillRect(0, 0, S, S);
  const bw = 128, bh = 48;
  for (let y = 0, row = 0; y < S; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < S; x += bw) {
    const v = 70 + r() * 40; g.fillStyle = `rgb(${v + 40},${v * 0.55},${v * 0.4})`; g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
  }
  speckle(g, S, S, r, 15000, ['#000', '#b07050'], 0.2); stains(g, S, S, r, 10, '20,15,10', 0.4); drips(g, S, S, r, 30, '10,8,6', 0.4);
  return toTex(c);
}
function tiles({ base, grout, size, n, seed, alt = null }) {
  // glossy old tiles (moodboard: green tiled grids), chipped, stained, some missing
  const [c, g] = cv(size, size); const r = rng(seed); const ts = size / n;
  g.fillStyle = grout; g.fillRect(0, 0, size, size);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (r() < 0.04) continue; // missing tile
    const col = alt && (i + j) % 2 ? alt : base;
    g.fillStyle = col; g.fillRect(i * ts + 2, j * ts + 2, ts - 4, ts - 4);
    g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.08})`; g.fillRect(i * ts + 4, j * ts + 4, ts * 0.6, ts * 0.15); // glaze highlight
    if (r() < 0.08) { g.fillStyle = 'rgba(40,30,20,0.6)'; blob(g, i * ts + r() * ts, j * ts + r() * ts, ts * 0.3, r); g.fill(); }
  }
  stains(g, size, size, r, 10, '60,50,20', 0.35); drips(g, size, size, r, 20, '40,40,20', 0.3); cracks(g, size, size, r, 12);
  return toTex(c);
}
function carpet() {
  // red patterned cinema carpet, worn and stained (moodboard)
  const S = 512; const [c, g] = cv(S, S); const r = rng(33);
  g.fillStyle = '#5a1414'; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 64) for (let x = 0; x < S; x += 64) {
    const ox = (y / 64) % 2 ? 32 : 0;
    g.fillStyle = '#7a2a1c'; g.beginPath(); g.ellipse(x + ox + 32, y + 32, 20, 12, 0, 0, 7); g.fill();
    g.fillStyle = '#c99a2e'; g.globalAlpha = 0.5; g.beginPath(); g.arc(x + ox + 32, y + 32, 5, 0, 7); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(30,60,50,0.5)'; g.lineWidth = 3; g.beginPath(); g.arc(x + ox + 32, y + 32, 26, 0.3, 2.8); g.stroke();
  }
  speckle(g, S, S, r, 9000, ['#000', '#a04030'], 0.3); stains(g, S, S, r, 8, '20,10,5', 0.5);
  g.globalAlpha = 0.25; g.fillStyle = '#7a6a50'; g.fillRect(0, S * 0.4, S, S * 0.2); g.globalAlpha = 1; // worn path
  return toTex(c);
}
function garageFloor() {
  const S = 1024; const [c, g] = cv(S, S); const r = rng(35);
  g.fillStyle = '#4a4740'; g.fillRect(0, 0, S, S);
  speckle(g, S, S, r, 20000, ['#000', '#7a756a'], 0.3, 3);
  g.fillStyle = 'rgba(220,200,80,0.55)'; for (let x = 100; x < S; x += 300) g.fillRect(x, 0, 14, S * 0.7); // faded bay lines
  stains(g, S, S, r, 10, '10,8,6', 0.6); cracks(g, S, S, r, 20);
  return toTex(c);
}
function greenScreenTex() {
  const S = 512; const [c, g] = cv(S, S); const r = rng(37);
  g.fillStyle = '#2f9a4a'; g.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 128) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, 0, 3, S); }
  for (let i = 0; i < 6; i++) { g.save(); g.translate(r() * S, r() * S); g.rotate(r()); g.fillStyle = 'rgba(240,240,240,0.8)'; g.fillRect(-14, -3, 28, 6); g.fillRect(-3, -14, 6, 28); g.restore(); } // tracking marks
  stains(g, S, S, r, 6, '20,40,20', 0.35); drips(g, S, S, r, 12, '10,30,10', 0.3);
  return toTex(c);
}
function tapeTex() {
  const [c, g] = cv(256, 32);
  for (let x = -32; x < 256; x += 32) { g.fillStyle = '#d32a1e'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 16, 0); g.lineTo(x + 32, 32); g.lineTo(x + 16, 32); g.fill(); }
  g.fillStyle = 'rgba(240,235,220,1)'; g.globalCompositeOperation = 'destination-over'; g.fillRect(0, 0, 256, 32);
  return toTex(c);
}
// A real Hong Kong poster photo, aged: faded, yellowed, stained, creased, torn.
function photoPoster(img, seed) {
  const W = 512, Hh = 768; const [c, g] = cv(W, Hh); const r = rng(seed * 131 + 7);
  const s = Math.max(W / img.width, Hh / img.height);
  g.drawImage(img, (W - img.width * s) / 2, (Hh - img.height * s) / 2, img.width * s, img.height * s);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = '#e8c98a'; g.fillRect(0, 0, W, Hh);      // yellowed
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 0.18 + r() * 0.12; g.fillStyle = '#efe2c2'; g.fillRect(0, 0, W, Hh); g.globalAlpha = 1; // sun-faded
  speckle(g, W, Hh, r, 7000, ['#000', '#fff', '#5a3a1a'], 0.22);
  stains(g, W, Hh, r, 9, '110,70,20', 0.4);
  drips(g, W, Hh, r, 8, '60,40,20', 0.3);
  g.strokeStyle = 'rgba(255,250,235,0.45)'; g.lineWidth = 2; // fold creases
  g.beginPath(); g.moveTo(0, Hh / 2 + (r() - 0.5) * 10); g.lineTo(W, Hh / 2 + (r() - 0.5) * 10); g.stroke();
  g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2 + (r() - 0.5) * 8, Hh); g.stroke();
  tornEdges(g, W, Hh, r, 14);
  return toTex(c, false);
}

// ── decorative / story textures ────────────────────────────────────────────
function tornEdges(g, w, h, r, amount = 14) {
  // Cut ragged edges by erasing with destination-out.
  g.save(); g.globalCompositeOperation = 'destination-out';
  for (let side = 0; side < 4; side++) {
    g.beginPath();
    const len = side % 2 ? h : w;
    for (let i = 0; i <= len; i += 6) {
      const d = r() * amount * (r() < 0.05 ? 4 : 1);
      if (side === 0) g.lineTo(i, d); else if (side === 1) g.lineTo(w - d, i); else if (side === 2) g.lineTo(w - i, h - d); else g.lineTo(d, h - i);
    }
    if (side === 0) { g.lineTo(w, 0); g.lineTo(0, 0); } else if (side === 1) { g.lineTo(w, h); g.lineTo(w, 0); } else if (side === 2) { g.lineTo(0, h); g.lineTo(w, h); } else { g.lineTo(0, 0); g.lineTo(0, h); }
    g.closePath(); g.fill();
  }
  // a big missing corner
  g.beginPath(); const cx = r() < 0.5 ? 0 : w, cy = r() < 0.5 ? 0 : h; blob(g, cx, cy, w * (0.12 + r() * 0.18), r); g.fill();
  g.restore();
}

const FILMS = [
  ['夜半歌聲', 'SONG AT MIDNIGHT', '#2a5a5a', '#e8b84a'], ['銀海鴛鴦', 'LOVERS OF THE SILVER SEA', '#8a2a2a', '#f0d8a8'],
  ['大光之夜', 'A NIGHT OF GREAT LIGHT', '#c99a2e', '#3a1010'], ['雨夜花', 'FLOWER IN THE RAINY NIGHT', '#c9928c', '#1f3a3a'],
  ['最後一場', 'THE LAST SCREENING', '#1f5552', '#e9c8a0'], ['金茂坪', 'KAM MAU PING', '#5e1414', '#d9c088'],
  ['未來之城', 'CITY OF TOMORROW', '#2e2a4a', '#f2a65a'], ['重逢', 'REUNION', '#7a4a20', '#efe0c0'],
];
function poster(seed) {
  const W = 512, Hh = 768; const [c, g] = cv(W, Hh); const r = rng(seed * 97 + 5);
  const [zh, en, bg, fg] = FILMS[seed % FILMS.length];
  g.fillStyle = bg; g.fillRect(0, 0, W, Hh);
  // Memphis-ish shapes + silhouettes
  for (let i = 0; i < 6; i++) { g.fillStyle = [PALETTE.mustard, PALETTE.pink, PALETTE.teal, PALETTE.offwhite, '#000'][(r() * 5) | 0]; g.globalAlpha = 0.5; if (r() > 0.5) { g.beginPath(); g.arc(r() * W, r() * Hh * 0.6, 30 + r() * 90, 0, 7); g.fill(); } else g.fillRect(r() * W, r() * Hh * 0.6, 40 + r() * 140, 20 + r() * 80); }
  g.globalAlpha = 0.85; g.fillStyle = '#120c0a';
  g.beginPath(); g.ellipse(W * 0.4, Hh * 0.42, 70, 90, 0, 0, 7); g.fill(); g.fillRect(W * 0.4 - 90, Hh * 0.5, 180, 220);
  g.beginPath(); g.ellipse(W * 0.66, Hh * 0.47, 55, 70, 0, 0, 7); g.fill(); g.fillRect(W * 0.66 - 70, Hh * 0.55, 140, 200);
  g.globalAlpha = 1;
  g.fillStyle = fg; g.font = `900 92px ${SERIF}`; g.textAlign = 'center'; g.fillText(zh, W / 2, Hh * 0.17);
  g.font = `600 26px ${DISPLAY}`; g.fillText(en, W / 2, Hh * 0.23);
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, Hh * 0.86, W, Hh * 0.14);
  g.fillStyle = fg; g.font = `24px ${SERIF}`; g.fillText('大光戲院 · 每日四場 · 1981', W / 2, Hh * 0.93);
  // fade: wash everything toward paper
  g.globalAlpha = 0.38; g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, W, Hh); g.globalAlpha = 1;
  speckle(g, W, Hh, r, 6000, ['#000', '#fff'], 0.2);
  stains(g, W, Hh, r, 8, '90,60,20', 0.35);
  // fold creases
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, Hh / 2); g.lineTo(W, Hh / 2 + 6); g.stroke();
  tornEdges(g, W, Hh, r, 16);
  return toTex(c, false);
}

function bookingChart() {
  const W = 1024, Hh = 768; const [c, g] = cv(W, Hh); const r = rng(42);
  g.fillStyle = '#e4d6b0'; g.fillRect(0, 0, W, Hh);
  g.fillStyle = PALETTE.oxblood; g.font = `700 46px ${SERIF}`; g.textAlign = 'center';
  g.fillText('大光戲院 座位表', W / 2, 62);
  g.font = `22px ${TYPE}`; g.fillStyle = '#3a2a1a'; g.fillText('TAI KWONG CINEMA · SEAT BOOKING · 9:30 PM · 12 DEC 1981', W / 2, 96);
  g.fillStyle = '#2a1a10'; g.fillRect(W * 0.25, 116, W * 0.5, 14); g.font = `14px ${TYPE}`; g.fillStyle = '#e4d6b0'; g.fillText('S C R E E N  銀 幕', W / 2, 128);
  const rows = 'ABCDEFGHIJKLMN'; const cols = 22; const x0 = 80, y0 = 160, cw = (W - 160) / cols, ch = 40;
  g.textAlign = 'center'; g.lineWidth = 1.2;
  for (let i = 0; i < rows.length; i++) {
    g.fillStyle = '#3a2a1a'; g.font = `18px ${TYPE}`; g.fillText(rows[i], x0 - 30, y0 + i * ch + 26);
    for (let j = 0; j < cols; j++) {
      if (j === 7 || j === 14) continue; // aisles
      const x = x0 + j * cw, y = y0 + i * ch;
      g.strokeStyle = 'rgba(60,40,20,0.7)'; g.strokeRect(x + 3, y + 4, cw - 6, ch - 8);
      g.fillStyle = 'rgba(60,40,20,0.6)'; g.font = `11px ${TYPE}`; g.fillText(String(j + 1), x + cw / 2, y + 16);
      if (r() < 0.45 || (rows[i] === 'F' && j === 11)) { // pencil crosses
        g.strokeStyle = rows[i] === 'F' && j === 11 ? 'rgba(140,20,20,0.95)' : 'rgba(50,50,60,0.75)';
        g.lineWidth = rows[i] === 'F' && j === 11 ? 3 : 1.6;
        g.beginPath(); g.moveTo(x + 6, y + 8); g.lineTo(x + cw - 6, y + ch - 8); g.moveTo(x + cw - 6, y + 8); g.lineTo(x + 6, y + ch - 8); g.stroke(); g.lineWidth = 1.2;
      }
    }
  }
  // handwritten note
  g.save(); g.translate(W * 0.68, Hh - 52); g.rotate(-0.05); g.fillStyle = 'rgba(140,20,20,0.9)'; g.font = `34px ${HAND}`; g.fillText('F12 — 留座，會回來', 0, 0); g.restore();
  speckle(g, W, Hh, r, 9000, ['#000', '#7a5a30'], 0.18);
  stains(g, W, Hh, r, 9, '110,70,20', 0.35);
  tornEdges(g, W, Hh, r, 18);
  // the tear across the middle
  g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(W * 0.55, 0);
  for (let y = 0; y <= Hh * 0.55; y += 12) g.lineTo(W * 0.55 + (r() - 0.5) * 30 + y * 0.6, y);
  g.lineTo(W, Hh * 0.55); g.lineTo(W, 0); g.closePath(); g.fill(); g.restore();
  return toTex(c, false);
}

function newspaper(kind) {
  const W = 512, Hh = 680; const [c, g] = cv(W, Hh); const r = rng(kind.length * 31);
  g.fillStyle = '#d8c79a'; g.fillRect(0, 0, W, Hh);
  g.fillStyle = '#1a1410'; g.textAlign = 'left';
  const head = {
    plan1983: ['大光擴建計劃', '將成區內最大戲院', 'TAI KWONG TO BECOME', "DISTRICT'S BIGGEST CINEMA", '— OPENING 1983 —'],
    closing1981: ['大光戲院', '本年底結業', 'TAI KWONG CINEMA', 'TO CLOSE · DEC 1981'],
    roster: ['員工更表', 'STAFF ROSTER', '放映 · 第三卷'],
  }[kind];
  g.font = `16px ${TYPE}`; g.fillText(kind === 'plan1983' ? '華僑日報 · 1981年3月14日' : kind === 'closing1981' ? '工商晚報 · 1981年11月2日' : '大光 · 內部', 18, 30);
  g.fillRect(14, 40, W - 28, 3);
  let y = 100;
  head.forEach((line, i) => {
    const zh = /[一-鿿]/.test(line);
    g.font = zh ? `900 ${kind === 'roster' ? 52 : 58}px ${SERIF}` : `700 ${i === head.length - 1 ? 34 : 28}px ${DISPLAY}`;
    g.fillText(line, 18, y); y += zh ? 66 : 40;
  });
  // photo block
  if (kind === 'plan1983') {
    g.fillStyle = '#3a3026'; g.fillRect(18, y, W * 0.48, 180);
    g.fillStyle = '#9a8a6a'; g.fillRect(36, y + 70, W * 0.4, 90); g.fillRect(60, y + 30, 60, 40); // a drawing of a grand facade
    g.fillStyle = '#1a1410'; g.font = `12px ${TYPE}`; g.fillText('建築師構想圖 Architect\'s impression', 18, y + 196);
  }
  // fake columns of text
  g.fillStyle = 'rgba(30,22,16,0.75)';
  const colX = kind === 'plan1983' ? [W * 0.53, W * 0.76] : [18, W * 0.52];
  for (const cx of colX) for (let ly = y; ly < Hh - 20; ly += 11) g.fillRect(cx, ly, (W * 0.22) * (0.6 + r() * 0.4), 5);
  if (kind === 'plan1983') for (let ly = y + 210; ly < Hh - 20; ly += 11) g.fillRect(18, ly, W * 0.46 * (0.6 + r() * 0.4), 5);
  if (kind === 'closing1981') { // a red pen ring around the date
    g.strokeStyle = 'rgba(150,20,20,0.85)'; g.lineWidth = 4; g.beginPath(); g.ellipse(170, 262, 175, 34, -0.04, 0, 7); g.stroke();
  }
  g.globalAlpha = 0.25; g.fillStyle = '#b08a40'; g.fillRect(0, 0, W, Hh); g.globalAlpha = 1;
  speckle(g, W, Hh, r, 7000, ['#000', '#5a4020'], 0.2);
  stains(g, W, Hh, r, 7, '120,80,20', 0.4);
  tornEdges(g, W, Hh, r, 10);
  return toTex(c, false);
}

// A sign texture. lines: [{text, font, color, y}], bg, optional bulbs border.
function sign(W, Hh, bg, lines, { bulbs = false, border = null, seed = 1, grime = true } = {}) {
  const [c, g] = cv(W, Hh); const r = rng(seed);
  g.fillStyle = bg; g.fillRect(0, 0, W, Hh);
  if (border) { g.strokeStyle = border; g.lineWidth = Math.max(4, Hh * 0.04); g.strokeRect(g.lineWidth, g.lineWidth, W - 2 * g.lineWidth, Hh - 2 * g.lineWidth); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const l of lines) { g.fillStyle = l.color; g.font = l.font; if (l.glow) { g.shadowColor = l.glow; g.shadowBlur = 18; } g.fillText(l.text, W / 2, l.y * Hh); g.shadowBlur = 0; }
  if (bulbs) {
    const n = Math.floor(W / 28);
    for (let i = 0; i < n; i++) for (const y of [10, Hh - 10]) { const dead = r() < 0.35; g.fillStyle = dead ? '#3a2a1a' : '#ffd890'; g.beginPath(); g.arc(14 + i * 28, y, 6, 0, 7); g.fill(); }
  }
  if (grime) { speckle(g, W, Hh, r, W * Hh / 60, ['#000', '#fff'], 0.15); drips(g, W, Hh, r, 10, '20,15,10', 0.35); }
  return toTex(c, false);
}

function windowsGrid() {
  // The tenement across the street: lit windows in the moodboard's saturated colours.
  const W = 1024, Hh = 1024; const [c, g] = cv(W, Hh); const r = rng(51);
  g.fillStyle = '#1a1716'; g.fillRect(0, 0, W, Hh);
  const cols = 8, rows = 8, cw = W / cols, ch = Hh / rows;
  const hues = ['#ffb347', '#ff5e3a', '#ffd23f', '#3fd1a0', '#5e7bff', '#ff4fa3', '#9be15d', '#ffe8b0'];
  const [e, eg] = cv(W, Hh); eg.fillStyle = '#000'; eg.fillRect(0, 0, W, Hh);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = i * cw + cw * 0.15, y = j * ch + ch * 0.2, w = cw * 0.7, h = ch * 0.55;
    g.fillStyle = '#2a2420'; g.fillRect(i * cw + 4, j * ch + ch * 0.8, cw - 8, ch * 0.12); // balcony ledge
    const lit = r() < 0.45; const col = hues[(r() * hues.length) | 0];
    g.fillStyle = lit ? col : '#0d0c0c'; g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x, y + h / 2 - 2, w, 4);
    if (lit) { eg.fillStyle = col; eg.fillRect(x, y, w, h); }
  }
  drips(g, W, Hh, r, 60, '0,0,0', 0.5);
  return { map: toTex(c), emissive: toTex(e) };
}

function paperAtlas() {
  // 2x2 atlas of waste paper sheets; instanced sheets pick a quadrant via UV offset baked in geometry.
  const S = 512; const [c, g] = cv(S, S); const r = rng(61);
  const kinds = ['#e8e0cc', '#d9c89a', '#f0ece2', '#cfc4a8'];
  for (let k = 0; k < 4; k++) {
    const ox = (k % 2) * S / 2, oy = Math.floor(k / 2) * S / 2;
    g.fillStyle = kinds[k]; g.fillRect(ox, oy, S / 2, S / 2);
    g.fillStyle = 'rgba(40,30,20,0.55)';
    for (let y = oy + 20; y < oy + S / 2 - 10; y += 9) g.fillRect(ox + 14, y, (S / 2 - 28) * (0.5 + r() * 0.5), 3);
    if (k === 1) { g.fillStyle = 'rgba(150,20,20,0.6)'; g.font = `bold 28px ${SERIF}`; g.fillText('通告', ox + 20, oy + 40); }
    stains(g, S / 2, S / 2, r, 2, '110,80,30', 0.3);
  }
  return toTex(c, false);
}

function glowTex() {
  const S = 128; const [c, g] = cv(S, S);
  const grd = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.2, 'rgba(255,255,255,0.55)'); grd.addColorStop(0.5, 'rgba(255,255,255,0.12)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, S, S);
  return toTex(c, false);
}
function beamTex() {
  // Soft volumetric-beam gradient: bright at the source (v=1), fading along v and at the edges (u).
  const W = 64, Hh = 256; const [c, g] = cv(W, Hh);
  const img = g.createImageData(W, Hh);
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
    const u = x / (W - 1), v = 1 - y / (Hh - 1);
    const edge = Math.pow(Math.sin(Math.PI * u), 2.2);
    const a = edge * Math.pow(v, 1.6) * 255;
    const i = (y * W + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = a;
  }
  g.putImageData(img, 0, 0);
  return toTex(c, false);
}

// ── build all materials ─────────────────────────────────────────────────────
export function makeMaterials({ posterImages = [] } = {}) {
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, flatShading: true, ...o });
  const tex = {
    glow: glowTex(), beam: beamTex(), paper: paperAtlas(), chart: bookingChart(),
    news: { plan1983: newspaper('plan1983'), closing1981: newspaper('closing1981'), roster: newspaper('roster') },
    // real HK posters (aged in code) first, drawn ones as fallback / extras
    posters: posterImages.length ? posterImages.map((img, i) => photoPoster(img, i + 1)) : Array.from({ length: 8 }, (_, i) => poster(i + 1)),
    windows: windowsGrid(),
  };
  const signs = {
    marquee: sign(2048, 300, '#1a0d0a', [
      { text: '大 光 戲 院', font: `900 150px ${SERIF}`, color: '#f2c86a', y: 0.42, glow: '#ff9a3a' },
      { text: 'T A I   K W O N G   C I N E M A', font: `600 58px ${DISPLAY}`, color: '#e9e0cc', y: 0.82 },
    ], { bulbs: true, border: PALETTE.mustard, seed: 2 }),
    vertical: sign(256, 1280, '#5e1414', [
      { text: '大', font: `900 190px ${SERIF}`, color: '#ffd27a', y: 0.13, glow: '#ff7a2a' },
      { text: '光', font: `900 190px ${SERIF}`, color: '#3a2a1a', y: 0.38 }, // dead neon tube
      { text: '戲', font: `900 190px ${SERIF}`, color: '#ffd27a', y: 0.62, glow: '#ff7a2a' },
      { text: '院', font: `900 190px ${SERIF}`, color: '#ffd27a', y: 0.87, glow: '#ff7a2a' },
    ], { border: PALETTE.mustard, seed: 3 }),
    film: sign(512, 640, '#e9e0cc', [
      { text: '拍攝進行中', font: `900 80px ${SERIF}`, color: PALETTE.oxblood, y: 0.25 },
      { text: 'FILMING IN PROGRESS', font: `600 40px ${DISPLAY}`, color: '#222', y: 0.45 },
      { text: 'STORAGE ONLY · 只作倉庫', font: `30px ${TYPE}`, color: '#222', y: 0.62 },
      { text: 'NO PUBLIC ACCESS', font: `30px ${TYPE}`, color: PALETTE.oxblood, y: 0.78 },
    ], { border: '#222', seed: 4 }),
    crew: sign(768, 384, PALETTE.mustard, [
      { text: '劇組倉庫 · 請勿坐椅', font: `900 64px ${SERIF}`, color: '#1a1410', y: 0.38 },
      { text: 'CREW STORAGE · DO NOT SIT ON THE SEATS', font: `30px ${TYPE}`, color: '#1a1410', y: 0.72 },
    ], { border: '#1a1410', seed: 5 }),
    projection: sign(768, 220, '#2a1a12', [
      { text: '放映室  PROJECTION', font: `700 80px ${SERIF}`, color: '#d9b860', y: 0.52 },
    ], { border: PALETTE.gold, seed: 6 }),
    doorSign: sign(512, 200, '#e9e0cc', [
      { text: '放映室 · 閒人免進', font: `800 58px ${SERIF}`, color: PALETTE.oxblood, y: 0.4 },
      { text: 'PROJECTION ROOM · STAFF ONLY', font: `26px ${TYPE}`, color: '#222', y: 0.78 },
    ], { border: PALETTE.oxblood, seed: 7 }),
    notice: sign(512, 700, '#e6dcc6', [
      { text: '此乃私人地方，', font: `800 52px ${SERIF}`, color: '#222', y: 0.18 },
      { text: '本建築物將於', font: `700 46px ${SERIF}`, color: '#222', y: 0.32 },
      { text: '七月份清拆。', font: `700 46px ${SERIF}`, color: '#222', y: 0.44 },
      { text: 'PRIVATE PROPERTY', font: `600 36px ${DISPLAY}`, color: '#222', y: 0.62 },
      { text: 'SITE TO BE CLEARED', font: `600 36px ${DISPLAY}`, color: PALETTE.oxblood, y: 0.72 },
      { text: '業主啟', font: `40px ${SERIF}`, color: '#222', y: 0.88 },
    ], { seed: 8 }),
    shop: sign(1024, 256, '#121010', [
      { text: '光 華 士 多', font: `900 150px ${SERIF}`, color: '#ff5e3a', y: 0.55, glow: '#ff2a1a' },
    ], { grime: false, seed: 9 }),
  };

  const mats = {
    facade: std({ map: facade() }),
    shell: std({ map: facade(), color: 0x9a8f7a }),
    lobbyWall: std({ map: plaster({ base: '#c4918a', under: '#3f7d77', seed: 101 }) }),
    audWall: std({ map: plaster({ base: '#1d4643', under: '#7a5a3a', seed: 102 }) }),
    corridorWall: std({ map: plaster({ base: '#7d3a22', under: '#d0621e', seed: 103, stripes: { w: 64, color: '#5a3518', motif: '#e3c84a' } }) }),
    paperWall: std({ map: plaster({ base: '#d8cfbd', under: '#7d9a92', seed: 104 }) }),
    boothWall: std({ map: plaster({ base: '#3a2418', under: '#1a1010', seed: 105 }) }),
    checker: std({ map: checker(), roughness: 0.38 }),
    concreteFloor: std({ map: concreteFloor() }),
    wood: std({ map: wood(), roughness: 0.8 }),
    asphalt: std({ map: asphalt(), roughness: 0.6 }),
    pavement: std({ map: pavement() }),
    ceiling: std({ map: ceiling() }),
    curtain: std({ map: curtain(), side: THREE.DoubleSide, roughness: 1 }),
    velvet: std({ map: velvet() }),
    case: std({ map: flightCase(), roughness: 0.6, metalness: 0.2 }),
    cardboard: std({ map: cardboard() }),
    screen: std({ map: screenTex(), emissive: 0x1a2a2a, emissiveIntensity: 0.6 }),
    metal: std({ color: 0x2a2a2c, roughness: 0.45, metalness: 0.7 }),
    chrome: std({ color: 0x9a9a9a, roughness: 0.3, metalness: 0.9 }),
    blackMatte: std({ color: 0x111111, roughness: 0.8 }),
    gold: std({ color: 0xa8823a, roughness: 0.4, metalness: 0.75 }),
    darkWood: std({ color: 0x3a2214, roughness: 0.8 }),
    mustardPaint: std({ color: 0xb8902e, roughness: 0.7 }),
    tealPaint: std({ color: 0x2a6a64, roughness: 0.7 }),
    pinkPaint: std({ color: 0xc9928c, roughness: 0.7 }),
    oxblood: std({ color: 0x5e1414, roughness: 0.8 }),
    plank: std({ map: wood(), color: 0x5a4434, roughness: 0.9 }),
    brick: std({ map: brick() }),
    tileWall: std({ map: tiles({ base: '#5d7a4e', grout: '#2a2a20', size: 1024, n: 16, seed: 201 }), roughness: 0.35 }),
    tileFloor: std({ map: tiles({ base: '#c9c2a8', grout: '#3a342a', size: 1024, n: 12, seed: 202, alt: '#4f6a46' }), roughness: 0.4 }),
    dressWall: std({ map: plaster({ base: '#9a6a4a', under: '#d8cfbd', seed: 107 }) }),
    snackWall: std({ map: plaster({ base: '#c06a2a', under: '#e3c84a', seed: 108 }) }),
    garageWall: std({ map: plaster({ base: '#6a6a3a', under: '#3a3a2a', seed: 109 }) }),
    steelWall: std({ map: plaster({ base: '#4a4d48', under: '#7a3a22', seed: 110 }), metalness: 0.4, roughness: 0.6 }),
    carpet: std({ map: carpet(), roughness: 1 }),
    garageFloor: std({ map: garageFloor(), roughness: 0.7 }),
    greenScreen: std({ map: greenScreenTex(), roughness: 0.95, emissive: 0x0a3a14, emissiveIntensity: 0.5 }),
    tape: std({ map: tapeTex(), side: THREE.DoubleSide, roughness: 0.6 }),
    rubble: std({ color: 0x5a5048, roughness: 1 }),
    porcelain: std({ color: 0xd8d4c8, roughness: 0.3 }),
    mannequin: std({ color: 0xd9b9a0, roughness: 0.5 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x8fb0b0, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.25 }),
    windowSky: new THREE.MeshBasicMaterial({ color: 0x9ab6c8 }),
    paper: std({ map: tex.paper, side: THREE.DoubleSide, roughness: 1 }),
    paperMound: std({ map: tex.paper, color: 0xd8ccb0, roughness: 1 }),
    cable: std({ color: 0x0c0c0c, roughness: 0.6 }),
    tenement: std({ map: tex.windows.map, emissiveMap: tex.windows.emissive, emissive: 0xffffff, emissiveIntensity: 0.8 }),
    neighbour: std({ map: plaster({ base: '#3a3430', under: '#5a4a3a', seed: 106, size: 512 }), color: 0x8a8070 }),
    bulbOn: new THREE.MeshBasicMaterial({ color: 0xffd9a0 }),
    bulbDead: std({ color: 0x3a3028 }),
    panelOn: new THREE.MeshBasicMaterial({ color: 0xfff4e4 }),
    panelOff: std({ color: 0x2a2a2a, roughness: 0.3, emissive: 0x111111 }),
    boothGlow: new THREE.MeshBasicMaterial({ color: 0xffb060 }),
    silhouette: new THREE.MeshBasicMaterial({ color: 0x050302 }),
  };
  // Story planes (alpha cut-out paper)
  const paperMat = (map) => std({ map, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 1 });
  mats.chart = paperMat(tex.chart);
  mats.news = Object.fromEntries(Object.entries(tex.news).map(([k, v]) => [k, paperMat(v)]));
  mats.posters = tex.posters.map(paperMat);
  mats.signs = Object.fromEntries(Object.entries(signs).map(([k, v]) => [k, std({ map: v, roughness: 0.8 })]));
  // Lit signs glow a bit on their own.
  for (const k of ['marquee', 'vertical', 'shop']) { mats.signs[k].emissiveMap = signs[k]; mats.signs[k].emissive = new THREE.Color(0xffffff); mats.signs[k].emissiveIntensity = k === 'shop' ? 1.3 : 0.55; }

  return { mats, tex };
}
