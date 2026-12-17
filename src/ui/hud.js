// In-game HUD: objective (corruptible), sub-line, crosshair, prompt, evidence slots, key hints, toasts.
import { t } from '../data/text.js';

const $ = (s) => document.querySelector(s);

export function createHUD() {
  const root = $('#hud'), obj = $('#objective'), sub = $('#subobjective'), prompt = $('#prompt'), ptext = $('#prompt-text'), cross = $('#crosshair'), toastEl = $('#toast');
  let toastTimer = 0;
  return {
    show(v) { root.classList.toggle('show', v); },
    setObjective(text, corrupt) { obj.textContent = text; obj.classList.toggle('corrupt', !!corrupt); },
    flashObjective() { obj.classList.remove('flash'); void obj.offsetWidth; obj.classList.add('flash'); },
    setSub(text) { sub.textContent = text; },
    setPrompt(item, label) {
      const on = !!item;
      prompt.classList.toggle('show', on); cross.classList.toggle('active', on);
      prompt.classList.toggle('evidence', on && item.kind === 'evidence');
      if (on) ptext.textContent = `${item.kind === 'evidence' ? t('inspect') : t('look')} — ${label}`;
    },
    setSlots(has) { document.querySelectorAll('.slot').forEach(s => s.classList.toggle('filled', has(Number(s.dataset.slot)))); },
    setTorch(on) { $('#torchhint').classList.toggle('on', on); },
    toast(text, ms = 4600) {
      toastEl.textContent = text; toastEl.classList.add('show');
      clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
    },
  };
}
