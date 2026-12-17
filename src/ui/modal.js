// Evidence card: one language only, on its own aged sheet (each evidence a different paper).
import { L } from '../data/text.js';
import { paperURL } from './paper.js';

const $ = (s) => document.querySelector(s);
const TONES = [[226, 214, 176], [236, 205, 186], [232, 210, 150]];

export function createModal({ onSound } = {}) {
  const el = $('#modal'), card = $('#card'), btn = $('#btn-close');
  const sheets = {};
  let onClose = null;
  const close = () => {
    if (!el.classList.contains('show')) return;
    el.classList.remove('show'); onSound?.('paperClose');
    const f = onClose; onClose = null; f && f();
  };
  btn.addEventListener('click', close);
  addEventListener('keydown', (e) => { if (el.classList.contains('show') && !e.repeat && (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space')) { e.preventDefault(); close(); } });
  return {
    get open() { return el.classList.contains('show'); },
    show(ev, cb) {
      sheets[ev.id] ??= paperURL({ w: 900, h: 1000, seed: 300 + ev.slot * 17, tone: TONES[ev.slot % 3], coffee: ev.slot === 1 ? 2 : 1, water: 2 + ev.slot, folds: 1 + (ev.slot % 2), foxing: 20 + ev.slot * 8, torn: 14 });
      card.style.backgroundImage = `url(${sheets[ev.id]})`;
      card.style.setProperty('--accent', ev.accent);
      $('#card-cat').textContent = L(ev.category);
      $('#card-title').textContent = L(ev.title);
      $('#card-text').innerHTML = L(ev.text).map(s => `<p>${s}</p>`).join('');
      onClose = cb; el.classList.add('show'); onSound?.('paperOpen');
    },
  };
}
