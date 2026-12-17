// Title screen + typed intro sequence.
import { i18n, INTRO, applyI18n } from '../data/text.js';

const $ = (s) => document.querySelector(s);

export function createTitle({ onLang, onReduce }) {
  const el = $('#title'), btn = $('#btn-start');
  bindLangButtons(onLang);
  bindReduce(onReduce);
  return {
    ready() { btn.disabled = false; btn.querySelector('span').dataset.i18n = 'start'; applyI18n(); },
    waitStart() { return new Promise(res => btn.addEventListener('click', () => res(), { once: true })); },
    hide() { el.classList.remove('show'); },
  };
}

// Types the intro lines one by one. Click skips typing / continues.
export function playIntro(audio) {
  const el = $('#intro'), box = $('#typed');
  el.classList.add('show'); el.classList.remove('ready'); box.innerHTML = '';
  const lines = INTRO[i18n.lang];
  let skip = false;
  const onClick = () => { skip = true; };
  el.addEventListener('click', onClick);
  return new Promise(async (resolve) => {
    for (let i = 0; i < lines.length; i++) {
      const span = document.createElement('span'); span.className = 'line' + (i === 2 ? ' task' : ''); box.appendChild(span);
      const caret = document.createElement('span'); caret.className = 'caret';
      for (const ch of lines[i]) {
        span.textContent += ch; span.appendChild(caret);
        if (!skip) { if (ch !== ' ' && Math.random() < 0.5) audio?.cue('ui'); await wait(i === 2 ? 70 : 38); }
      }
      caret.remove();
      if (!skip) await wait(650);
    }
    el.classList.add('ready');
    el.removeEventListener('click', onClick);
    el.addEventListener('click', () => { el.classList.remove('show'); resolve(); }, { once: true });
  });
}
const wait = (ms) => new Promise(r => setTimeout(r, ms));

// Shared widgets (title + pause both have them).
export function bindLangButtons(onLang) {
  document.querySelectorAll('.lang').forEach(b => b.addEventListener('click', () => onLang(b.dataset.lang)));
  syncLang();
}
export function syncLang() { document.querySelectorAll('.lang').forEach(b => b.classList.toggle('active', b.dataset.lang === i18n.lang)); }
export function bindReduce(onReduce) {
  document.querySelectorAll('.reduce-toggle').forEach(c => c.addEventListener('change', () => onReduce(c.checked)));
}
export function syncReduce(v) { document.querySelectorAll('.reduce-toggle').forEach(c => (c.checked = v)); }
