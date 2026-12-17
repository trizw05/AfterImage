// Global tunables. Asset paths, GLB placement, map calibration, lighting, post FX.
// Every asset is optional: if a file is missing the game logs a message and uses a fallback.

export const CONFIG = {
  assets: {
    // Your exterior model. Exported from Cinema.blend.
    exterior: {
      url: 'assets/cinema.blend.glb',
      enabled: true,
      // 'shell'  : stretch the model's bounding box to worldLayout.exterior.shell (wraps the building massing)
      // 'manual' : use position / rotationY / scale below as-is
      mode: 'shell',
      position: [-8, 0, -8],
      rotationY: 0,
      scale: 1,
      // Replace the model's own materials with the weathered facade render (null = keep GLB materials)
      overrideMaterial: 'shell',
      // Face culling. The current Cinema.blend cube has inward-facing normals, so 'back'
      // shows its outside and hides it from inside. Use 'front' for a normal model.
      side: 'back',
      // Hide the procedural facade (canopy, signs, posters) when a full facade model is used
      hideFallbackFacade: false,
    },
    // Vintage chair (from the same .blend) — used for the remaining seats.
    chair: {
      url: 'assets/vintage_chair.glb',
      enabled: true,
      targetHeight: 0.95,       // metres; auto-scaled to this height
      yawOffset: -Math.PI / 2,  // rotate so the chair faces +x (the screen)
    },
    // Hong Kong film posters (from hkposters.zip). Aged in code; missing files fall back to drawn posters.
    posters: ['assets/poster1.jpg', 'assets/poster2.jpg', 'assets/poster3.jpg', 'assets/poster4.jpg', 'assets/poster5.jpg'],
    // The map in your pocket: the cinema as you still hope to find it (memories, hopes, stories).
    map: { url: 'assets/map_hope.jpg', width: 1492, height: 1054 },
  },

  // Map calibration: world (x, z) -> map image pixel (u, v), one affine per floor.
  //   u = origin[0] + x * ex[0] + z * ez[0]
  //   v = origin[1] + x * ex[1] + z * ez[1]
  // Ground floor panel: entrance on the left, north at the top.
  // Upper floor panel: rotated — the projection room (west) is at the top.
  mapCalibration: {
    0: { origin: [105, 537], ex: [19.3, 0], ez: [0, 19.9] },
    1: { origin: [1133, 130], ex: [0, 23.9], ez: [15.8, 0] },
  },

  minimap: {
    openByDefault: true,
    // which part of the image the corner map shows (pixels) — the whole sheet
    view: [0, 0, 1492, 1054],
  },

  player: {
    eyeHeight: 1.62,
    height: 1.75,
    radius: 0.3,
    walkSpeed: 2.0,
    runSpeed: 3.8,      // Shift
    accel: 9,
    stepUp: 0.5,
    gravity: 18,
    bobAmp: 0.055,      // head bob vertical (m)
    bobSway: 0.03,      // head bob lateral (m)
    bobRoll: 0.009,     // head roll (rad) — the body rocking with each step
    stepLength: 0.72,   // metres per footstep
    fov: 72,
  },

  torch: {
    color: 0xffe2b4,
    intensity: 28,
    distance: 22,
    angle: 0.42,
    penumbra: 0.55,
    lag: 9,             // how loosely the beam follows your view (higher = tighter)
    defaultOn: false,
  },

  interact: { maxAngleDeg: 40, closeRange: 1.1 },

  lighting: {
    exposure: 1.45,
    ambient: { color: 0x3e2818, intensity: 0.7 },        // low, warm
    hemi: { sky: 0x2a4048, ground: 0x241608, intensity: 0.35 },
    moon: { color: 0x7fa6b8, intensity: 0.35, pos: [-30, 40, 10] },
    fog: { color: 0x120d0a, density: 0.03 },
    // A fixed pool of real lights is re-assigned to the nearest practical lights every frame.
    // (Fixed counts = no shader recompiles; more = prettier, slower.)
    pool: { point: 6, spot: 4 },
  },

  postfx: {
    bloom: { strength: 0.55, radius: 0.6, threshold: 0.72 },
    grain: 0.085,
    vignette: 1.0,
    aberration: 0.0018,
    pixelRatioMax: 1.5,
  },

  memory: {
    corruptDelay: 9,      // s of clean objective before corruption starts
    corruptStep: 1.3,     // s between corruption steps
    resetAfter: 26,       // s until the memory "snaps back"
    ghostSeatEvery: 38,   // s between ghost-audience flickers in the auditorium
  },

  audio: { masterVolume: 0.7 },
};
