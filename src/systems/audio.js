// Web Audio synthesis only — no sound files. Room tone, projector hum (louder near the
// boarded booth), creaks, footsteps per surface, evidence cue, memory tick, simple reverb.
import { CONFIG } from '../config.js';

const BOOTH = [2.2, 6, -0.75]; // where the projector "is"

export function createAudio() {
  let ac = null, master, dry, wet, hum, humFilter, roomGain, nextCreak = 4;
  let noiseBuf = null;

  function makeNoise(seconds, brown = false) {
    const len = ac.sampleRate * seconds, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return b;
  }
  function impulse(seconds = 2.6, decay = 2.8) {
    const len = ac.sampleRate * seconds, b = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }

  function init() {
    if (ac) { ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = CONFIG.audio.masterVolume; master.connect(ac.destination);
    dry = ac.createGain(); dry.connect(master);
    const conv = ac.createConvolver(); conv.buffer = impulse();
    wet = ac.createGain(); wet.gain.value = 0.35; wet.connect(conv); conv.connect(master);
    noiseBuf = makeNoise(2);

    // Room tone: brown noise + very low drone.
    const rt = ac.createBufferSource(); rt.buffer = makeNoise(6, true); rt.loop = true;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    roomGain = ac.createGain(); roomGain.gain.value = 0.22;
    rt.connect(lp).connect(roomGain).connect(dry); rt.start();
    const drone = ac.createOscillator(); drone.frequency.value = 49; const dg = ac.createGain(); dg.gain.value = 0.025;
    drone.connect(dg).connect(dry); drone.start();

    // Projector hum: mains buzz + shutter flutter + sprocket chatter.
    hum = ac.createGain(); hum.gain.value = 0;
    humFilter = ac.createBiquadFilter(); humFilter.type = 'lowpass'; humFilter.frequency.value = 900;
    hum.connect(humFilter); humFilter.connect(dry); humFilter.connect(wet);
    const buzz = ac.createOscillator(); buzz.type = 'sawtooth'; buzz.frequency.value = 50;
    const bz = ac.createGain(); bz.gain.value = 0.18; buzz.connect(bz).connect(hum); buzz.start();
    const flutter = ac.createOscillator(); flutter.frequency.value = 24; // 24 frames per second
    const fg = ac.createGain(); fg.gain.value = 0.5; flutter.connect(fg);
    const chatter = ac.createBufferSource(); chatter.buffer = noiseBuf; chatter.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 3;
    const cg = ac.createGain(); cg.gain.value = 0.25; fg.connect(cg.gain);
    chatter.connect(bp).connect(cg).connect(hum); chatter.start(); flutter.start();
  }

  function env(node, t0, a, peak, d) {
    node.gain.setValueAtTime(0, t0); node.gain.linearRampToValueAtTime(peak, t0 + a); node.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  }
  function burst({ type = 'bandpass', freq = 1000, q = 1, peak = 0.3, a = 0.004, d = 0.12, when = 0, rate = 1, toWet = 0.15 }) {
    const t0 = ac.currentTime + when;
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = rate;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); env(g, t0, a, peak, d);
    s.connect(f).connect(g); g.connect(dry);
    if (toWet) { const w = ac.createGain(); w.gain.value = toWet; g.connect(w).connect(wet); }
    s.start(t0, Math.random() * 1.5, a + d + 0.05);
  }
  function tone(freq, { type = 'sine', peak = 0.2, a = 0.01, d = 1, when = 0, toWet = 0.5, glideTo = null }) {
    const t0 = ac.currentTime + when;
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t0 + a + d);
    const g = ac.createGain(); env(g, t0, a, peak, d);
    o.connect(g).connect(dry); if (toWet) { const w = ac.createGain(); w.gain.value = toWet; g.connect(w).connect(wet); }
    o.start(t0); o.stop(t0 + a + d + 0.1);
  }

  // Leather-soled shoes: a sharp heel click, then the sole meeting the floor a beat later.
  function footstep(surface, run) {
    if (!ac) return;
    const v = run ? 1.2 : 1, j = 0.9 + Math.random() * 0.2;
    const soleAt = run ? 0.05 : 0.075;
    const heel = (freq, peak, wetAmt) => {
      burst({ type: 'highpass', freq: freq * j, q: 0.7, peak: peak * v, a: 0.001, d: 0.028, toWet: wetAmt });
      tone(140 * j, { peak: peak * 0.5 * v, a: 0.001, d: 0.05, toWet: wetAmt * 0.5 });
    };
    switch (surface) {
      case 'tile':
        heel(3200, 0.24, 0.4); burst({ freq: 1500 * j, q: 1.2, peak: 0.12 * v, d: 0.05, when: soleAt, toWet: 0.3 }); break;
      case 'wood':
        heel(2600, 0.17, 0.3); tone(95 * j, { peak: 0.14 * v, d: 0.11, when: 0.005, toWet: 0.25 });
        burst({ type: 'lowpass', freq: 500, peak: 0.2 * v, d: 0.08, when: soleAt }); break;
      case 'carpet':
        burst({ type: 'lowpass', freq: 650 * j, peak: 0.22 * v, a: 0.004, d: 0.08 }); burst({ type: 'lowpass', freq: 400, peak: 0.12 * v, d: 0.07, when: soleAt, toWet: 0.05 }); break;
      case 'paper':
        heel(2800, 0.1, 0.15);
        for (let i = 0; i < 4; i++) burst({ type: 'highpass', freq: 2500 + Math.random() * 2500, peak: 0.1 * v, d: 0.05 + Math.random() * 0.06, when: 0.02 + i * 0.03 + Math.random() * 0.02, toWet: 0.05 }); break;
      case 'debris':
        heel(2900, 0.16, 0.2); burst({ freq: 1300 * j, q: 0.8, peak: 0.16 * v, d: 0.09, when: soleAt }); burst({ freq: 3800, q: 1, peak: 0.06, d: 0.05, when: soleAt + 0.03 }); break;
      default: // concrete
        heel(3000, 0.22, 0.3); burst({ freq: 1100 * j, q: 1.1, peak: 0.12 * v, d: 0.06, when: soleAt, toWet: 0.2 });
    }
    if (surface === 'wood' && Math.random() < 0.12) creak(0.08);
  }

  // Old paper being unfolded / folded.
  function paper(open) {
    const n = open ? 9 : 6, span = open ? 0.45 : 0.28;
    for (let i = 0; i < n; i++) {
      const w = (i / n) * span + Math.random() * 0.03;
      burst({ type: 'bandpass', freq: 2200 + Math.random() * 3800, q: 0.9, peak: 0.05 + Math.random() * 0.07, a: 0.002, d: 0.03 + Math.random() * 0.07, when: w, toWet: 0.15 });
    }
    burst({ type: 'lowpass', freq: 900, peak: 0.08, a: 0.04, d: open ? 0.35 : 0.2, toWet: 0.1 }); // the sheet's swish
    if (!open) burst({ type: 'lowpass', freq: 300, peak: 0.14, a: 0.002, d: 0.06, when: span }); // flat tap as it lands
  }

  function creak(peak = 0.05) {
    if (!ac) return;
    const f0 = 90 + Math.random() * 80;
    tone(f0, { type: 'sawtooth', peak, a: 0.15, d: 0.6 + Math.random() * 0.6, glideTo: f0 * (1.3 + Math.random() * 0.5), toWet: 0.8 });
  }

  function cue(kind) {
    if (!ac) return;
    if (kind === 'evidence') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f * (0.995 + Math.random() * 0.01), { peak: 0.09, a: 0.03 + i * 0.02, d: 2.8, when: i * 0.09, toWet: 0.9 }));
      tone(130.8, { peak: 0.12, a: 0.4, d: 2.5, toWet: 0.6 });
    } else if (kind === 'memory') {
      tone(1760, { peak: 0.03, d: 0.25, toWet: 0.9 }); tone(1661, { peak: 0.025, d: 0.3, when: 0.08, toWet: 0.9 });
    } else if (kind === 'map') { paper(true);
    } else if (kind === 'whisper') {
      burst({ type: 'bandpass', freq: 3200, q: 4, peak: 0.05, a: 0.3, d: 1.0, toWet: 1 });
    } else if (kind === 'ending') {
      [196, 246.9, 293.7].forEach((f, i) => tone(f, { peak: 0.08, a: 1.5, d: 6, when: i * 0.4, toWet: 1 }));
    } else if (kind === 'paperOpen') { paper(true);
    } else if (kind === 'paperClose') { paper(false);
    } else if (kind === 'torch') {
      burst({ type: 'highpass', freq: 2500, peak: 0.18, a: 0.001, d: 0.02, toWet: 0.1 }); burst({ type: 'bandpass', freq: 1200, peak: 0.1, a: 0.001, d: 0.03, when: 0.03 });
    } else if (kind === 'ui') {
      tone(880, { peak: 0.04, d: 0.08, toWet: 0.2 });
    }
  }

  function update(dt, camPos, reduced) {
    if (!ac) return;
    // projector hum: inverse-square-ish falloff, muffled when far / on another floor
    const dx = camPos.x - BOOTH[0], dy = (camPos.y - BOOTH[1]) * 2.2, dz = camPos.z - BOOTH[2];
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const g = Math.pow(Math.max(0, 1 - d / 18), 2) * 0.55;
    hum.gain.setTargetAtTime(g, ac.currentTime, 0.2);
    humFilter.frequency.setTargetAtTime(300 + 1500 * Math.max(0, 1 - d / 10), ac.currentTime, 0.2);
    nextCreak -= dt;
    if (nextCreak < 0) { creak(reduced ? 0.03 : 0.05); nextCreak = 6 + Math.random() * 12; }
  }

  function setVolume(v) { CONFIG.audio.masterVolume = v; if (master) master.gain.setTargetAtTime(v, ac.currentTime, 0.05); }
  function duck(on) { if (roomGain) roomGain.gain.setTargetAtTime(on ? 0.08 : 0.22, ac.currentTime, 0.4); }

  return { init, footstep, cue, update, setVolume, duck, creak };
}
