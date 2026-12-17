// Aged paper for the UI — every sheet is different: torn edges, coffee rings, water tide
// marks, foxing, fold creases, burnt/darkened borders. Generated once, used as CSS backgrounds.
import { rng } from '../data/rooms.js';

function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

// Jagged outline inset from the canvas edge.
function tornPath(g, w, h, r, torn) {
  const pts = [];
  const edge = (x0, y0, x1, y1, nx, ny) => {
    // a wandering tear: depth drifts like a random walk with fine jitter, plus the odd bite
    const len = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(4, Math.floor(len / 3));
    let d = torn * 0.5, bite = 0;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      d = Math.min(torn, Math.max(1, d + (r() - 0.5) * torn * 0.35));
      if (bite <= 0 && r() < 0.012) bite = 6 + Math.floor(r() * 10);
      const extra = bite > 0 ? Math.sin((bite--) / 16 * Math.PI) * torn * 1.6 : 0;
      const jit = (r() - 0.5) * 1.6;
      pts.push([x0 + (x1 - x0) * t + nx * (d + extra + jit), y0 + (y1 - y0) * t + ny * (d + extra + jit)]);
    }
  };
  edge(0, 0, w, 0, 0, 1); edge(w, 0, w, h, -1, 0); edge(w, h, 0, h, 0, -1); edge(0, h, 0, 0, 1, 0);
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
}

export function paperURL({ w = 600, h = 400, seed = 1, tone = [232, 214, 170], torn = 9, coffee = 1, water = 2, folds = 1, foxing = 14, burn = 0.6, lined = false } = {}) {
  const [c, g] = cv(w, h); const r = rng(seed * 977 + 13);
  g.save(); tornPath(g, w, h, r, torn); g.clip();
  // base tone, a little uneven
  const [R, G, B] = tone;
  const base = g.createRadialGradient(w * (0.3 + r() * 0.4), h * (0.3 + r() * 0.4), 10, w / 2, h / 2, Math.max(w, h) * 0.75);
  base.addColorStop(0, `rgb(${R + 10},${G + 10},${B + 8})`); base.addColorStop(1, `rgb(${R - 30},${G - 38},${B - 45})`);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  if (lined) { g.strokeStyle = 'rgba(70,90,120,0.18)'; g.lineWidth = 1; for (let y = 40; y < h; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
  // fibres + grain
  for (let i = 0; i < w * h / 300; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '90,60,30' : '255,250,235'},${0.04 + r() * 0.05})`; g.lineWidth = 0.6; const x = r() * w, y = r() * h, a = r() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); g.stroke(); }
  for (let i = 0; i < w * h / 40; i++) { g.fillStyle = `rgba(60,40,20,${r() * 0.07})`; g.fillRect(r() * w, r() * h, 1.2, 1.2); }
  // water stains with tide lines
  for (let i = 0; i < water; i++) {
    const x = r() * w, y = r() * h, rad = Math.min(w, h) * (0.15 + r() * 0.35);
    const grd = g.createRadialGradient(x, y, rad * 0.2, x, y, rad);
    grd.addColorStop(0, 'rgba(150,110,50,0.02)'); grd.addColorStop(0.85, 'rgba(150,100,40,0.1)'); grd.addColorStop(1, 'rgba(150,100,40,0)');
    g.fillStyle = grd; g.beginPath();
    const ph = [r() * 6, r() * 6, r() * 6];
    for (let k = 0; k <= 64; k++) { const a = k / 64 * Math.PI * 2, rr = rad * (0.85 + 0.09 * Math.sin(a * 3 + ph[0]) + 0.06 * Math.sin(a * 5 + ph[1]) + 0.03 * Math.sin(a * 11 + ph[2])); k ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(120,80,30,0.16)'; g.lineWidth = 1.2; g.stroke();
  }
  // coffee rings
  for (let i = 0; i < coffee; i++) {
    const x = w * (0.15 + r() * 0.7), y = h * (0.15 + r() * 0.7), rad = 26 + r() * 34;
    for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(110,60,20,${0.12 + r() * 0.12})`; g.lineWidth = 2 + r() * 4; g.beginPath(); g.arc(x + r() * 3, y + r() * 3, rad + k * 1.5, r() * 6, r() * 6 + 4 + r() * 2); g.stroke(); }
    g.fillStyle = 'rgba(120,70,20,0.05)'; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  // foxing (rust-brown spots)
  for (let i = 0; i < foxing; i++) {
    const x = r() * w, y = r() * h, n = 2 + Math.floor(r() * 6);
    for (let k = 0; k < n; k++) { g.fillStyle = `rgba(140,85,35,${0.1 + r() * 0.25})`; g.beginPath(); g.arc(x + (r() - 0.5) * 14, y + (r() - 0.5) * 14, 0.8 + r() * 3, 0, 7); g.fill(); }
  }
  // fold creases
  for (let i = 0; i < folds; i++) {
    const vertical = r() < 0.5, p = (vertical ? w : h) * (0.3 + r() * 0.4);
    const shade = g.createLinearGradient(vertical ? p - 20 : 0, vertical ? 0 : p - 20, vertical ? p + 20 : 0, vertical ? 0 : p + 20);
    shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(0.5, 'rgba(80,50,20,0.1)'); shade.addColorStop(0.52, 'rgba(255,250,235,0.18)'); shade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = shade; g.fillRect(0, 0, w, h);
  }
  // darkened, slightly burnt edges
  const e = Math.min(w, h) * 0.12;
  for (const [x0, y0, x1, y1] of [[0, 0, 0, e], [0, h, 0, h - e], [0, 0, e, 0], [w, 0, w - e, 0]]) {
    const grd = g.createLinearGradient(x0, y0, x1, y1); grd.addColorStop(0, `rgba(70,40,15,${0.45 * burn})`); grd.addColorStop(1, 'rgba(70,40,15,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  }
  g.restore();
  tornPath(g, w, h, rng(seed * 977 + 13), torn); // same outline
  g.strokeStyle = `rgba(60,35,15,${0.5 * burn + 0.2})`; g.lineWidth = 2; g.stroke();
  return c.toDataURL('image/png');
}

// The deep-brown textured backdrop of the concept deck.
export function brownURL() {
  const [c, g] = cv(512, 512); const r = rng(5);
  g.fillStyle = '#5a3520'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '160,110,70'},${r() * 0.09})`; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
  for (let i = 0; i < 300; i++) { g.strokeStyle = `rgba(30,15,5,${r() * 0.08})`; g.beginPath(); const x = r() * 512, y = r() * 512; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 30); g.stroke(); }
  return c.toDataURL('image/png');
}

// Apply generated papers to every [data-paper] element. Each element gets its own sheet.
// data-paper="w,h,seed[,tone]" where tone is one of: cream, yellow, grey, pink.
const TONES = { cream: [232, 214, 170], yellow: [228, 205, 140], grey: [214, 205, 184], pink: [232, 200, 182], white: [240, 232, 210] };
export function applyPapers(root = document) {
  root.querySelectorAll('[data-paper]').forEach((el) => {
    const [w, h, seed, tone = 'cream', extra = ''] = el.dataset.paper.split(',');
    const url = paperURL({ w: +w, h: +h, seed: +seed, tone: TONES[tone], coffee: extra.includes('c') ? 1 : 0, water: extra.includes('w') ? 2 : 1, folds: extra.includes('f') ? 2 : 1, lined: extra.includes('l') });
    el.style.backgroundImage = `url(${url})`;
  });
  document.documentElement.style.setProperty('--brown-tex', `url(${brownURL()})`);
}
