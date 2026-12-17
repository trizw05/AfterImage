// Tai Kwong Cinema — entry point. Wires world, player, systems and UI into one game loop.
//
// Modes: loading → title → intro → play ⇄ (modal | paused | resume) → ending → play
// The map lives in the top-right corner while you play; [M] folds / unfolds it.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { worldLayout } from './data/rooms.js';
import { EVIDENCE, FLAVOUR } from './data/evidence.js';
import { i18n, t, L, applyI18n, AREA_LINES } from './data/text.js';
import { loadAssets, buildWorld } from './world/build.js';
import { Player } from './player/controls.js';
import { createTorch } from './player/torch.js';
import { createAudio } from './systems/audio.js';
import { createPostFX } from './systems/postfx.js';
import { createInteract } from './systems/interact.js';
import { createEvidence } from './systems/evidence.js';
import { createMapUI } from './systems/mapUI.js';
import { createMemory } from './systems/memory.js';
import { createTitle, playIntro, syncLang, syncReduce } from './ui/title.js';
import { createHUD } from './ui/hud.js';
import { createModal } from './ui/modal.js';
import { createPause } from './ui/pause.js';
import { createEnding } from './ui/ending.js';
import { applyPapers } from './ui/paper.js';

const $ = (s) => document.querySelector(s);
const state = { mode: 'loading', reduced: false, visited: new Set(), torchHinted: new Set(), t: 0, fade: 0, fadeTarget: 0 };

// ── Renderer / scene / camera ───────────────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, CONFIG.postfx.pixelRatioMax));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = CONFIG.lighting.exposure;
$('#app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0d10);
scene.fog = new THREE.FogExp2(CONFIG.lighting.fog.color, CONFIG.lighting.fog.density);
const camera = new THREE.PerspectiveCamera(CONFIG.player.fov, innerWidth / innerHeight, 0.05, 220);
scene.add(camera);

// ── UI that exists before loading finishes ──────────────────────────────────
const sfx = (k) => audio?.cue(k);
function setLang(l) { i18n.set(l); applyI18n(); syncLang(); memory?.refreshLang(); updateSub(); }
function setReduced(v) { state.reduced = v; syncReduce(v); postfx?.setReduced(v); if (player) player.reduced = v; }
const title = createTitle({ onLang: setLang, onReduce: setReduced });
applyPapers();
applyI18n();

// Fonts are drawn into canvas textures, so make sure the CJK slices we use are loaded first.
const CJK = '大光戲院座位表銀幕留座會回來華僑日報年月日工商晚報內部擴建計劃將成區內最大本底結業員工更放映第三卷建築師構想圖拍攝進行中只作倉庫劇組請勿坐椅室閒人免進此乃私人地方物於七份清拆主啟士多華通告票房出口防火門暫停營業危險樓梯已塌夜半歌聲海鴛鴦之雨花後一場金茂坪未城重逢每四';
const HANDZH = '戲票困在小格子裏的記憶沒有觀眾只有燈封了一九八三來';
async function loadFonts() {
  const timeout = new Promise(r => setTimeout(r, 3500));
  const jobs = [
    document.fonts.load('900 60px "Noto Serif TC"', CJK), document.fonts.load('700 60px "Noto Serif TC"', CJK),
    document.fonts.load('30px "Ma Shan Zheng"', HANDZH), document.fonts.load('700 30px "Caveat"'),
    document.fonts.load('600 30px "Playfair Display"'), document.fonts.load('20px "Special Elite"'),
    document.fonts.load('40px "Rye"'), document.fonts.load('20px "EB Garamond"'),
  ];
  await Promise.race([Promise.allSettled(jobs), timeout]);
}

// ── Build everything ────────────────────────────────────────────────────────
let world, audio, player, torch, postfx, hud, modal, map, evidence, memory, interact, pause, ending;

async function boot() {
  await loadFonts();
  const assets = await loadAssets();
  world = buildWorld(scene, assets);
  audio = createAudio();
  player = new Player(camera, renderer.domElement, world.colliders, audio);
  player.reset(worldLayout.spawn);
  torch = createTorch(scene, camera);
  postfx = createPostFX(renderer, scene, camera);
  hud = createHUD();
  modal = createModal({ onSound: sfx });
  map = createMapUI($('#map')); map.init();
  evidence = createEvidence(scene, world.tex);
  memory = createMemory({ hud, audio, ghosts: world.aud.ghosts, ghostMat: world.aud.ghostMat, postfx });
  interact = createInteract(camera);
  pause = createPause({ onResume: () => player.lock(), onRestart: resetGame, onVolume: (v) => audio.setVolume(v), onSound: sfx });
  ending = createEnding({ onAgain: resetGame, onSound: sfx });

  for (const ev of EVIDENCE) interact.add({
    id: ev.id, kind: 'evidence', pos: ev.pos, radius: ev.radius, anyAngle: ev.id === 'future',
    enabled: () => !evidence.has(ev.id), label: () => L(ev.title), activate: () => inspectEvidence(ev),
  });
  for (const f of FLAVOUR) interact.add({
    id: f.id, kind: 'flavour', pos: f.pos, radius: f.radius,
    enabled: () => !f.after || evidence.has(f.after), label: () => L(f.label),
    activate: () => { hud.toast(L(f.line)); audio.cue('whisper'); },
  });
  evidence.onCollect(onCollect);

  wireEvents();
  // Debug handle for the console, e.g. __tk.tp(5.9, 4.5, -2, -Math.PI / 2) to stand at the boards.
  window.__tk = {
    state, player, camera, evidence, map, world, torch, startPlay, inspectEvidence,
    tp(x, y, z, yaw = null) { player.feet.set(x, y, z); if (yaw !== null) camera.rotation.set(0, yaw, 0); player.update(0); },
  };
  setReduced(state.reduced);
  memory.reset(); updateSub();
  state.mode = 'title';
  title.ready();
  requestAnimationFrame(frame);

  if (new URLSearchParams(location.search).has('skip')) { // dev shortcut: index.html?skip
    title.hide(); startPlay();
    addEventListener('click', () => audio.init(), { once: true });
    return;
  }
  await title.waitStart();
  audio.init();
  title.hide();
  state.mode = 'intro';
  await playIntro(audio);
  startPlay();
}

function startPlay() {
  state.mode = 'play';
  hud.show(true);
  player.frozen = false;
  player.controls.enabled = true;
  player.lock();
}

// ── Game logic ──────────────────────────────────────────────────────────────
function updateSub() {
  if (!evidence || !hud) return;
  const n = evidence.count;
  const base = evidence.all ? t('sub_done') : evidence.has('future') ? t('sub_afterFuture') : t('sub_start');
  hud.setSub(n ? `${base}  ·  ${t('sub_progress', { n })}` : base);
}

function inspectEvidence(ev) {
  state.mode = 'modal';
  player.frozen = true; player.controls.enabled = false;
  hud.setPrompt(null);
  evidence.collect(ev.id);
  audio.cue('evidence');
  postfx.pulse(1);
  player.unlock();
  modal.show(ev, afterCard);
}

function afterCard() {
  if (evidence.all) return endGame();
  state.mode = 'play';
  player.frozen = false; player.controls.enabled = true;
  player.lock();
  hud.toast(`${t('evidenceFound')}  [M]`, 3000);
}

function onCollect(ev) {
  map.addNote(ev);
  hud.setSlots((i) => evidence.has(EVIDENCE[i].id));
  updateSub();
  if (ev.id === 'ideal') memory.summonGhosts(0.34, 6);
}

function endGame() {
  state.mode = 'ending';
  hud.show(false);
  player.frozen = true; player.controls.enabled = false;
  audio.cue('ending');
  state.fadeTarget = 1;
  ending.show();
}

function resetGame() {
  evidence.reset(); map.reset(); memory.reset(); torch.reset();
  state.visited.clear(); state.torchHinted.clear(); state.fade = 0; state.fadeTarget = 0; postfx.setFade(0);
  player.reset(worldLayout.spawn);
  hud.setSlots(() => false); updateSub();
  ending.hide(); pause.show(false);
  $('#resume').classList.remove('show');
  audio.duck(false);
  startPlay();
}

function wireEvents() {
  player.controls.addEventListener('lock', () => {
    $('#resume').classList.remove('show'); pause.show(false); audio.duck(false);
    if (state.mode === 'paused' || state.mode === 'resume') { state.mode = 'play'; player.frozen = false; player.controls.enabled = true; }
  });
  player.controls.addEventListener('unlock', () => {
    if (state.mode === 'play') { state.mode = 'paused'; player.frozen = true; pause.show(true); audio.duck(true); }
  });
  const lockFailed = () => {
    if (state.mode === 'play' || state.mode === 'paused') { state.mode = 'resume'; player.frozen = true; pause.show(false); $('#resume').classList.add('show'); }
  };
  document.addEventListener('pointerlockerror', lockFailed);
  addEventListener('tk-lockfail', lockFailed);
  $('#resume').addEventListener('click', () => player.lock());
  renderer.domElement.addEventListener('click', () => { if (state.mode === 'play' && !player.locked) player.lock(); });

  addEventListener('keydown', (e) => {
    if (e.repeat || state.mode !== 'play') return;
    if (e.code === 'KeyE') interact.activate();
    else if (e.code === 'KeyM') { map.toggle(); audio.cue(map.open ? 'paperOpen' : 'paperClose'); }
    else if (e.code === 'KeyT') { const on = torch.toggle(); hud.setTorch(on); audio.cue('torch'); }
  });

  addEventListener('resize', fitToWindow);
}

// Also called every frame: the page may have been created hidden (0×0) and shown later.
function fitToWindow() {
  const w = innerWidth, h = innerHeight;
  if (!w || !h) return;
  const cur = renderer.getSize(new THREE.Vector2());
  if (cur.x === w && cur.y === h) return;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setSize(w, h); postfx.resize(w, h);
}

// ── Main loop ───────────────────────────────────────────────────────────────
const clock = new THREE.Clock();
const guideLevel = { main: 1, memory: 0, ideal: 0 };

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  state.t += dt;
  const T = state.t;
  fitToWindow();

  if (state.mode !== 'title' && state.mode !== 'intro') player.update(dt);
  torch.update(dt, T, player.bob, state.reduced);
  world.update(dt, T, state);
  evidence.update(dt, T);
  world.lights.update(dt, T, camera.position, state.reduced);

  if (state.mode === 'play') {
    const it = interact.update();
    hud.setPrompt(it, it ? it.label() : '');
    const room = player.room;
    if (room && !state.visited.has(room.id)) {
      state.visited.add(room.id);
      if (AREA_LINES[room.id]) { hud.toast(L(AREA_LINES[room.id])); audio.cue('whisper'); }
    }
    // dark places: suggest the torch (once per room)
    if (room?.dark && !torch.on && !state.torchHinted.has(room.id)) {
      state.torchHinted.add(room.id);
      setTimeout(() => { if (!torch.on && state.mode === 'play') hud.toast(t('torchNeed'), 3800); }, 2600);
    }
    memory.update(dt, room?.id === 'stalls', state.reduced);
  }

  // Shift: hurry — light up the hint and widen the view a touch, so the speed is felt
  const hurrying = state.mode === 'play' && player.moving && (player.keys.has('ShiftLeft') || player.keys.has('ShiftRight'));
  $('#shifthint').classList.toggle('on', hurrying);
  const fov = CONFIG.player.fov + (hurrying ? 5 : 0);
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); }

  map.setPlayer({ x: player.feet.x, z: player.feet.z, floor: player.feet.y > 2.2 ? 1 : 0, yaw: camera.rotation.y });
  map.update(T);
  audio.update(dt, camera.position, state.reduced);

  // Guide ribbons: the main line until the future is found, then faint lines to what remains.
  const fut = evidence.has('future');
  const targets = { main: fut ? 0 : 1, memory: fut && !evidence.has('memory') ? 0.75 : 0, ideal: fut && !evidence.has('ideal') ? 0.75 : 0 };
  for (const k in targets) { guideLevel[k] += (targets[k] - guideLevel[k]) * Math.min(1, dt * 0.8); world.guides[k].material.uniforms.uOpacity.value = guideLevel[k]; world.guides[k].visible = guideLevel[k] > 0.01; }

  state.fade += (state.fadeTarget - state.fade) * Math.min(1, dt * 0.9);
  postfx.setFade(state.fade);
  postfx.render(dt, T);
}

boot().catch((e) => { console.error(e); $('#btn-start span').textContent = 'Error — see console'; });
