// Pause menu: Resume, Restart, Language, Reduce effects, Volume.
import { CONFIG } from '../config.js';

const $ = (s) => document.querySelector(s);

export function createPause({ onResume, onRestart, onVolume, onSound }) {
  const el = $('#pause'), vol = $('#volume');
  vol.value = CONFIG.audio.masterVolume;
  $('#btn-resume').addEventListener('click', onResume);
  $('#btn-restart').addEventListener('click', onRestart);
  vol.addEventListener('input', () => onVolume(Number(vol.value)));
  return {
    get open() { return el.classList.contains('show'); },
    show(v) { if (v !== el.classList.contains('show')) onSound?.(v ? 'paperOpen' : 'paperClose'); el.classList.toggle('show', v); },
  };
}
