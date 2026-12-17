// Ending, after the concept deck: the instruction fails → the five-part summary →
// "A map is not only a record…" → "This is the cinema as I still hope to find it." → walk in again.
import { t } from '../data/text.js';

const $ = (s) => document.querySelector(s);

export function createEnding({ onAgain, onSound }) {
  const el = $('#ending'), steps = [...el.querySelectorAll('.step')], next = $('#btn-next');
  let i = 0, timer = 0;
  const AUTO = [8000, 17000, 13000, 0]; // ms each slide waits before moving on by itself
  function go(n) {
    clearTimeout(timer);
    i = n; steps.forEach((s, k) => s.classList.toggle('on', k === i));
    next.style.display = i < steps.length - 1 ? '' : 'none';
    onSound?.(i === 0 ? 'paperOpen' : 'paperClose');
    if (AUTO[i]) timer = setTimeout(() => go(i + 1), AUTO[i]);
  }
  next.addEventListener('click', () => { if (i < steps.length - 1) go(i + 1); });
  $('#btn-again').addEventListener('click', onAgain);
  return {
    async show() {
      $('#end-objective').textContent = t('objective');
      el.classList.add('show');
      await new Promise(r => setTimeout(r, 1800));
      go(0);
    },
    hide() { clearTimeout(timer); el.classList.remove('show'); steps.forEach(s => s.classList.remove('on')); },
  };
}
