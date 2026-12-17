// Dementia: the objective line slowly corrupts (letter swaps, repeats, old names)
// and periodically snaps back. Also drives the "ghost audience" in the auditorium.
import { CONFIG } from '../config.js';
import { t, i18n, CORRUPT } from '../data/text.js';

export function createMemory({ hud, audio, ghosts, ghostMat, postfx }) {
  const C = CONFIG.memory;
  let clock = 0, stepClock = 0, text = t('objective'), corrupted = false;
  let ghostClock = C.ghostSeatEvery * 0.5, ghost = 0, ghostTarget = 0, ghostHold = 0, ghostPeak = 0.16;

  function swapLetters(s) {
    const i = 1 + Math.floor(Math.random() * (s.length - 2));
    if (s[i] === ' ' || s[i + 1] === ' ') return s;
    return s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2);
  }
  function repeatWord(s) {
    const w = s.split(' '); if (w.length < 2) return s + s.slice(-1);
    const i = Math.floor(Math.random() * w.length); w.splice(i, 0, w[i]); return w.join(' ');
  }
  function oldName(s) {
    const dict = CORRUPT[i18n.lang].swaps;
    const hits = dict.filter(([k]) => s.includes(k)); if (!hits.length) return s;
    const [k, opts] = hits[Math.floor(Math.random() * hits.length)];
    return s.replace(k, opts[Math.floor(Math.random() * opts.length)]);
  }
  function corruptOnce(s) {
    const r = Math.random();
    const out = r < 0.4 ? swapLetters(s) : r < 0.65 ? repeatWord(s) : oldName(s);
    return out.length > 90 ? s : out;
  }

  function reset() {
    clock = 0; stepClock = 0; text = t('objective'); corrupted = false;
    hud.setObjective(text, false);
  }

  return {
    reset,
    refreshLang: reset,
    // trigger the full ghost house (stronger) — used when the "ideal" evidence is found
    summonGhosts(strength = 0.32, hold = 5) { ghostPeak = strength; ghostTarget = 1; ghostHold = hold; },
    update(dt, inAuditorium, reduced) {
      clock += dt;
      if (clock > C.resetAfter) {
        reset(); audio.cue('memory'); postfx.pulse(0.6); hud.flashObjective();
      } else if (clock > C.corruptDelay) {
        stepClock += dt;
        const step = reduced ? C.corruptStep * 2 : C.corruptStep;
        if (stepClock > step) { stepClock = 0; text = corruptOnce(text); corrupted = true; hud.setObjective(text, corrupted); }
      }

      // Ghost audience flickers in now and then while you're in the auditorium.
      if (inAuditorium) {
        ghostClock -= dt;
        if (ghostClock < 0 && ghostTarget === 0) { ghostClock = C.ghostSeatEvery * (0.7 + Math.random() * 0.6); ghostPeak = 0.14; ghostTarget = 1; ghostHold = 2.2; }
      }
      if (ghostTarget === 1 && ghost > 0.98) { ghostHold -= dt; if (ghostHold < 0) ghostTarget = 0; }
      ghost += (ghostTarget - ghost) * Math.min(1, dt * (ghostTarget ? 0.8 : 0.5));
      const flick = reduced ? 1 : 0.8 + 0.2 * Math.sin(performance.now() * 0.03);
      ghostMat.opacity = ghost * ghostPeak * flick;
      ghosts.visible = ghost > 0.01;
    },
  };
}
