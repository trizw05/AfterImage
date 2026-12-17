// Post-processing: subtle bloom, then a film pass (grain, vignette, chromatic aberration, warm grade).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CONFIG } from '../config.js';

const FilmShader = {
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uGrain: { value: 0.07 }, uVignette: { value: 0.9 },
    uAberration: { value: 0.0015 }, uFade: { value: 0 }, uPulse: { value: 0 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uGrain, uVignette, uAberration, uFade, uPulse; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec2 c = vUv - 0.5;
      float ab = uAberration * (1.0 + uPulse * 6.0);
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + c * ab).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - c * ab).b;
      // warm, slightly lifted blacks — old print stock
      col = col * vec3(1.04, 1.0, 0.92) + vec3(0.012, 0.008, 0.004);
      float l = dot(col, vec3(0.299,0.587,0.114));
      col = mix(col, vec3(l), 0.12);
      float g = hash(vUv * vec2(1920.0,1080.0) + fract(uTime * 7.13)) - 0.5;
      col += g * uGrain;
      float v = smoothstep(0.85, 0.2, length(c) * uVignette * 1.15);
      col *= mix(0.35, 1.0, v);
      col = mix(col, vec3(0.0), uFade);
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export function createPostFX(renderer, scene, camera) {
  const P = CONFIG.postfx;
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const size = renderer.getSize(new THREE.Vector2());
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), P.bloom.strength, P.bloom.radius, P.bloom.threshold);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const film = new ShaderPass(FilmShader);
  composer.addPass(film);
  const u = film.uniforms;
  u.uGrain.value = P.grain; u.uVignette.value = P.vignette; u.uAberration.value = P.aberration;

  let reduced = false;
  return {
    composer, film,
    setReduced(r) { reduced = r; u.uGrain.value = r ? 0 : P.grain; u.uAberration.value = r ? 0 : P.aberration; bloom.strength = r ? P.bloom.strength * 0.7 : P.bloom.strength; },
    pulse(v) { if (!reduced) u.uPulse.value = Math.max(u.uPulse.value, v); },
    setFade(v) { u.uFade.value = v; },
    render(dt, t) {
      u.uTime.value = t;
      u.uPulse.value *= Math.exp(-dt * 2.5);
      composer.render(dt);
    },
    resize(w, h) { composer.setSize(w, h); bloom.resolution.set(w / 2, h / 2); },
  };
}
