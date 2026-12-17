// ─────────────────────────────────────────────────────────────────────────────
// ALL world geometry lives here. Units: metres.
// Axes: +x = east (towards the stage), -z = north, +y = up.
// The street is west of the building (x < 0). The plan follows the annotated
// map (assets/map_present.jpg):
//   X  abandoned / blocked : box office, snack bar, south "to balcony" stair,
//                            proscenium arch, grand circle, projection room,
//                            right (south) stair landing
//   —  empty               : dressing rooms, motorbike bay
//   ▬  replanning          : stalls → film & equipment usage area, screen → green
//                            screen, film runner passage → abandoned prop room,
//                            film vault → waste paper room
// Builders in src/world/rooms/* read only from this file.
// ─────────────────────────────────────────────────────────────────────────────

// Small seeded RNG so "random" debris is identical on every run.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const H = {
  floor2: 4.5,       // upper level floor height
  groundCeil: 4.5,   // foyer / side rooms ceiling
  upperCeil: 7.6,
  audCeil: 11,
  facadeTop: 13,
  wallT: 0.3,
  liningT: 0.12,
};

// Wall helpers. wx = wall at constant x running along z; wz = wall at constant z running along x.
const wx = (x, z0, z1, y0, y1, mat, openings = [], t = H.wallT) => ({ axis: 'x', at: x, from: z0, to: z1, y0, y1, mat, openings, t });
const wz = (z, x0, x1, y0, y1, mat, openings = [], t = H.wallT) => ({ axis: 'z', at: z, from: x0, to: x1, y0, y1, mat, openings, t });
const door = (a, b, y1 = 2.5, y0 = 0) => ({ a, b, y0, y1 });

const F2 = H.floor2;
const ENTRANCE = door(-4.5, -1.5, 3.4);
const PAPER_WINDOW = { a: 8, b: 10.5, y0: 5.4, y1: 7 };
const STALL_DOOR = door(-3.6, -0.4, 3.2);
const TOILET_DOOR = door(7.3, 8.5, 2.4);
const DRESS_DOOR = door(18.2, 19.6, 2.4);
const PROPS_DOOR = door(-18.6, -17.2, 2.4);
const MB_DOOR = door(19.6, 21.2, 2.7);
const SNACK_PASS = door(13, 16, 2.8);
const PASS_MB = door(13, 16, 2.8);
const MB_PROP = door(14, 15.6, 2.4);
const PROJ_DOOR = door(-2, 0.5, F2 + 2.5, F2);
const PAPER_DOOR = door(8.5, 9.7, F2 + 2.2, F2);
const LANDING_OPEN = door(-15, -12.6, F2 + 2.7, F2);
const BALCONY_OPEN = door(-12.6, 11, F2 + 2.9, F2 + 1.1); // parapet 1.1 m: you can look, not cross

// ═════════════════════════════════════════════════════════════════════════════
// WORLD LAYOUT
// ═════════════════════════════════════════════════════════════════════════════
export const worldLayout = {
  spawn: { pos: [-11, 0, -3], yaw: -Math.PI / 2 }, // facing east, toward the facade

  // Rooms: "where am I" (area whispers, footstep surface, dark-area torch hint).
  // floor: 0 ground, 1 upper, -1 stairs. state: map annotation (normal | blocked | empty | replan)
  rooms: [
    { id: 'street', floor: 0, rect: [-16, -22, 0, 22], surface: 'debris' },
    { id: 'posters', floor: 0, rect: [0, -20, 7, -15], surface: 'carpet' },
    { id: 'foyer', floor: 0, rect: [0, -15, 8.8, 10.7], surface: 'tile' },
    { id: 'snack', floor: 0, rect: [0, 10.7, 10.2, 20], surface: 'debris', state: 'blocked' },
    { id: 'passage', floor: 0, rect: [10.2, 11, 17.7, 20], surface: 'concrete' },
    { id: 'motorbike', floor: 0, rect: [17.7, 11, 27.7, 20], surface: 'concrete', state: 'empty', dark: true },
    { id: 'propRoom', floor: 0, rect: [27.7, 11, 36, 20], surface: 'wood', state: 'replan', dark: true },
    { id: 'toilets', floor: 0, rect: [7, -20, 14.4, -15], surface: 'tile', dark: true },
    { id: 'dressing', floor: 0, rect: [14.4, -20, 22, -15], surface: 'wood', state: 'empty', dark: true },
    { id: 'props', floor: 0, rect: [22, -20, 36, -15], surface: 'concrete', dark: true },
    { id: 'stairs', floor: -1, rect: [10, -15, 17, -12.6], surface: 'wood', dark: true },
    { id: 'stalls', floor: 0, rect: [8.6, -15, 24, 11], surface: 'concrete', state: 'replan' },
    { id: 'stage', floor: 0, rect: [24, -9.5, 36, 11], surface: 'wood', state: 'replan' },
    { id: 'landing', floor: 1, rect: [7, -15, 10.05, -12.6], surface: 'wood', dark: true },
    { id: 'corridor', floor: 1, rect: [4.6, -18, 7.05, 14], surface: 'wood', dark: true },
    { id: 'paperRoom', floor: 1, rect: [0, 5.2, 4.65, 14.2], surface: 'paper', state: 'replan' },
  ],

  // Walkable surfaces. The player stands on the highest one within step height.
  // Anything outside every floor rect is out of bounds.
  floors: [
    { id: 'street', rect: [-15.5, -21.5, 0.2, 21.5], y: 0 },
    { id: 'foyer', rect: [0, -15, 8.8, 10.7], y: 0 },
    { id: 'posters', rect: [0, -20, 7, -15], y: 0 },
    { id: 'snack', rect: [0, 10.7, 10.2, 20], y: 0 },
    { id: 'passage', rect: [10.2, 11, 17.7, 20], y: 0 },
    { id: 'motorbike', rect: [17.7, 11, 27.7, 20], y: 0 },
    { id: 'propRoom', rect: [27.7, 11, 36, 20], y: 0 },
    { id: 'toilets', rect: [7, -20, 14.4, -15], y: 0 },
    { id: 'dressing', rect: [14.4, -20, 22, -15], y: 0 },
    { id: 'props', rect: [22, -20, 36, -15], y: 0 },
    { id: 'stalls', rect: [8.6, -15, 24, 11], y: 0 },
    { id: 'stage', rect: [24, -9.5, 36, 11], y: 0.9 },
    { id: 'stageSteps', rect: [22.6, 3.5, 24.05, 6], ramp: { axis: 'x', from: 22.6, to: 24.05, y0: 0, y1: 0.9 } },
    { id: 'stairs', rect: [10, -15, 17, -12.6], ramp: { axis: 'x', from: 17, to: 10, y0: 0, y1: F2 } },
    { id: 'landing', rect: [7, -15, 10.05, -12.6], y: F2 },
    { id: 'corridor', rect: [4.6, -18, 7.05, 14], y: F2 },
    { id: 'paper', rect: [0.2, 5.2, 4.65, 14.2], y: F2 },
  ],

  walls: [
    // Building shell
    wx(0, -22, 22, 0, H.facadeTop, 'facade', [ENTRANCE, PAPER_WINDOW]),
    wz(-20, 0, 36, 0, H.audCeil, 'brick'),
    wz(20, 0, 36, 0, 8, 'brick'),
    wx(36, -20, 20, 0, H.audCeil, 'brick'),
    // Foyer + posters alcove
    wx(0.22, -20, 10.7, 0, H.groundCeil, 'lobbyWall', [ENTRANCE], H.liningT),
    wx(8.8, -15, 11, 0, H.groundCeil, 'audWall', [STALL_DOOR]),
    wx(8.66, -15, 10.7, 0, H.groundCeil, 'lobbyWall', [STALL_DOOR], H.liningT),
    wz(-15, 7, 8.8, 0, H.groundCeil, 'lobbyWall', [TOILET_DOOR]),
    wx(7, -20, -15, 0, H.groundCeil, 'tileWall'),
    // North rooms: toilets | dressing rooms (empty) | props storage
    wx(14.4, -20, -15, 0, H.groundCeil, 'tileWall'),
    wx(22, -20, -15, 0, H.groundCeil, 'dressWall', [PROPS_DOOR]),
    // Auditorium (stalls + stage)
    wz(-15, 8.8, 24, 0, H.audCeil, 'audWall', [DRESS_DOOR]),
    wz(-15, 24, 36, 0, H.audCeil, 'audWall'),
    wz(11, 8.8, 36, 0, H.audCeil, 'audWall', [MB_DOOR]),
    // South rooms: snack bar (abandoned) | side passage | motorbike bay (empty) | prop room
    wx(0.22, 10.7, 20, 0, H.groundCeil, 'snackWall', [], H.liningT),
    wx(10.2, 11, 20, 0, H.groundCeil, 'snackWall', [SNACK_PASS]),
    wx(17.7, 11, 20, 0, H.groundCeil, 'garageWall', [PASS_MB]),
    wx(27.7, 11, 20, 0, H.groundCeil, 'garageWall', [MB_PROP]),
    // Upper corridor (dark), landing, grand circle parapet
    wx(4.6, -18, 14, F2, H.upperCeil, 'corridorWall', [PROJ_DOOR, PAPER_DOOR]),
    wx(7, -18, 14, F2, H.audCeil, 'corridorWall', [LANDING_OPEN, BALCONY_OPEN]),
    wz(-18, 4.6, 7, F2, H.upperCeil, 'steelWall'),
    wz(14, 4.6, 7, F2, H.upperCeil, 'corridorWall'),
    wz(-15, 7, 8.8, F2, H.audCeil, 'audWall'),
    // Projection room (sealed) + waste paper room (ex film vault)
    wz(-8.4, 0, 4.6, F2, H.upperCeil, 'boothWall'),
    wx(0.22, -8.4, 5.2, F2, H.upperCeil, 'boothWall', [], H.liningT),
    wz(5.2, 0, 4.6, F2, H.upperCeil, 'paperWall'),
    wz(14.2, 0, 4.6, F2, H.upperCeil, 'paperWall'),
    wx(0.22, 5.2, 14.2, F2, H.upperCeil, 'paperWall', [PAPER_WINDOW], H.liningT),
  ],

  // Flat surfaces (floors face up, ceilings face down). Visual only. tex = metres per texture tile.
  surfaces: [
    { rect: [-35, -35, 0, 35], y: 0, mat: 'asphalt', up: true, tex: 4 },
    { rect: [-4, -22, 0, 22], y: 0.01, mat: 'pavement', up: true, tex: 2 },
    { rect: [0, -15, 8.8, 10.7], y: 0, mat: 'checker', up: true, tex: 2 },
    { rect: [0, -20, 7, -15], y: 0, mat: 'carpet', up: true, tex: 2 },
    { rect: [0, 10.7, 10.2, 20], y: 0, mat: 'carpet', up: true, tex: 2 },
    { rect: [10.2, 11, 27.7, 20], y: 0, mat: 'garageFloor', up: true, tex: 4 },
    { rect: [27.7, 11, 36, 20], y: 0, mat: 'wood', up: true, tex: 2 },
    { rect: [7, -20, 14.4, -15], y: 0, mat: 'tileFloor', up: true, tex: 1.5 },
    { rect: [14.4, -20, 22, -15], y: 0, mat: 'wood', up: true, tex: 2 },
    { rect: [22, -20, 36, -15], y: 0, mat: 'concreteFloor', up: true, tex: 4 },
    { rect: [8.8, -15, 36, 11], y: 0, mat: 'concreteFloor', up: true, tex: 4 },
    // ground ceilings
    { rect: [0, -20, 8.8, 10.7], y: H.groundCeil - 0.01, mat: 'ceiling', up: false, tex: 3 },
    { rect: [8.8, -20, 36, -15], y: H.groundCeil - 0.01, mat: 'ceiling', up: false, tex: 3 },
    { rect: [0, 10.7, 36, 20], y: H.groundCeil - 0.01, mat: 'ceiling', up: false, tex: 3 },
    { rect: [7, -15, 36, 11], y: H.audCeil, mat: 'ceiling', up: false, tex: 4 },
    // upper
    { rect: [4.6, -18, 7, 14], y: F2 + 0.01, mat: 'wood', up: true, tex: 2 },
    { rect: [4.6, -18, 7, 14], y: H.upperCeil, mat: 'ceiling', up: false, tex: 3 },
    { rect: [7, -15, 8.8, 11], y: F2 + 0.01, mat: 'wood', up: true, tex: 2 },     // landing + grand circle cross-aisle
    { rect: [0, 5.2, 4.6, 14.2], y: F2 + 0.01, mat: 'wood', up: true, tex: 2 },
    { rect: [0, 5.2, 4.6, 14.2], y: H.upperCeil, mat: 'ceiling', up: false, tex: 3 },
    { rect: [0, -8.4, 4.6, 5.2], y: F2 + 0.01, mat: 'wood', up: true, tex: 2 },
    { rect: [0, -8.4, 4.6, 5.2], y: H.upperCeil, mat: 'ceiling', up: false, tex: 3 },
  ],

  // ── Per-space prop data ───────────────────────────────────────────────────
  exterior: {
    canopy: { x0: -2.6, x1: 0, z0: -7, z1: 1, y: 3.7, t: 0.35, bulbs: 14 },
    marquee: { x: -0.18, z0: -9.5, z1: 3.5, y0: 4.8, y1: 6.6 },
    verticalSign: { x: -1.0, z: 5.5, y0: 5.4, y1: 12, w: 1.1, d: 0.35 },
    posterCases: [{ z: -16 }, { z: -12.5 }, { z: 6.5 }, { z: 10 }],
    posterCaseSize: { w: 1.6, h: 2.3, d: 0.18, y: 1.9 },
    looseAPoster: [{ z: -8.6, y: 1.6 }, { z: 2.6, y: 1.8 }],
    curtain: { x: 0.4, z0: -4.5, z1: -1.5, y1: 3.4, gap: 1.0 },
    lamp: { x: -9, z: -14, h: 5.2 },
    opposite: { x0: -24, x1: -16, z0: -35, z1: 35, h: 16 },
    neighbours: [
      { x0: -4, x1: 38, z0: -35, z1: -22.2, h: 14 },
      { x0: -4, x1: 38, z0: 22.2, z1: 35, h: 18 },
    ],
    filmSign: { pos: [-5.5, 0, -0.4], rotY: 1.2 },
    cases: [{ pos: [-3.2, 0, -10], size: [1.1, 0.6, 0.6], rotY: 0.2 }, { pos: [-3.4, 0.6, -10.1], size: [0.8, 0.45, 0.5], rotY: -0.1 }],
    debris: { count: 90, rect: [-14, -20, -1, 20], seed: 11 },
    shell: { min: [0.3, -0.2, -19.9], max: [35.9, 12.4, 19.9] },
  },

  foyer: {
    booth: { rect: [0.3, 5, 6, 10.6], h: 2.7, window: { x0: 1.2, x1: 5.0, y0: 1.1, y1: 2.1 } }, // window on the NORTH face, boarded
    chart: { pos: [3.1, 1.62, 4.88] },
    snack: {
      counter: [[1.0, 13.0, 3.6, 0.0], [4.0, 13.4, 2.2, 0.35], [6.6, 14.6, 2.0, 1.1]], // [x, z, length, yaw]
      toppled: [[7.4, 17.2, 1.6, 0.4]],
      shelves: [[0.5, 15.5], [0.5, 18.4]],
      popcorn: [2.2, 19.2],
    },
    posters: [
      { pos: [0.31, 1.9, -18.6], rotY: Math.PI / 2 }, { pos: [0.31, 1.9, -16.6], rotY: Math.PI / 2 },
      { pos: [1.9, 1.9, -19.83], rotY: 0 }, { pos: [3.9, 1.9, -19.83], rotY: 0 }, { pos: [5.8, 1.9, -19.83], rotY: 0 },
      { pos: [0.31, 1.9, -11.5], rotY: Math.PI / 2 }, { pos: [0.31, 1.9, -8.5], rotY: Math.PI / 2 },
      { pos: [8.58, 1.9, -11], rotY: -Math.PI / 2 }, { pos: [8.58, 1.9, 3.6], rotY: -Math.PI / 2 }, { pos: [8.58, 1.9, 7.6], rotY: -Math.PI / 2 },
    ],
    posterSize: { w: 1.1, h: 1.6 },
    audCurtain: { x: 8.5, z0: -3.6, z1: -0.4, y1: 3.2, gap: 1.4 },
    chandeliers: [[4.4, 4.1, -6], [4.4, 4.1, 2]],
    sconces: [
      { pos: [0.4, 2.9, -13], rotY: Math.PI / 2 }, { pos: [0.4, 2.9, 1], rotY: Math.PI / 2 },
      { pos: [8.5, 2.9, -8], rotY: -Math.PI / 2 }, { pos: [8.5, 2.9, 5.6], rotY: -Math.PI / 2 },
    ],
    stanchions: [[7.7, -4.3], [6.5, -4.3], [7.7, 0.3], [6.5, 0.3]],
    storage: [
      { pos: [6.2, 0, -13.4], size: [1.2, 0.8, 0.8], rotY: 0.1, mat: 'case' },
      { pos: [6.3, 0.8, -13.4], size: [0.9, 0.5, 0.6], rotY: -0.15, mat: 'cardboard' },
      { pos: [1.4, 0, -13.6], size: [0.7, 0.7, 0.7], rotY: 0.5, mat: 'cardboard' },
    ],
    hangingTiles: [[3, -10, 0.6], [5.6, -2.5, -0.5], [2.2, 8.5, 0.9], [6, 15, -0.7], [3.2, 17.5, 0.4], [7.6, 12.6, 0.8]],
    toilets: { cubicles: [8.0, 9.5, 11.0, 12.5], sinks: [-17.6, -16.2] },
  },

  backRooms: {
    dressing: { mirrors: [15.4, 17.2, 19, 20.8], rail: [16, -16.2, 3.2] },
    props: { shelves: [[23.5, -19.6, 0], [27, -19.6, 0], [30.5, -19.6, 0], [34.2, -17.5, Math.PI / 2]] },
    sideDoor: { x0: 14, x1: 15.5, z: 19.84 },
    motorbike: { stains: [[20.5, 14.5, 1.4], [24.3, 17.2, 1.1], [22.1, 18.6, 0.8]], tire: [25.8, 13.2], helmet: [19.4, 18.8] },
    propRoom: {
      mannequins: [[29.4, 13.0, 0.4], [30.3, 13.4, -0.8], [34.8, 18.6, 2.6]],
      columns: [[32.6, 12.2], [35.2, 12.0]],
      flats: [[30.2, 19.4, 0], [33, 19.5, 0.1]],
      chairs: [[33.8, 15.2], [34.4, 15.9], [33.6, 16.6]],
      crates: [[29, 18.6, 1.0], [31, 16.4, 0.8], [35, 14.2, 0.9]],
      tree: [31.2, 17.8],
      frames: [[35.83, 1.6, 16.5], [35.83, 2.2, 18.3]],
    },
  },

  auditorium: {
    stage: { rect: [24, -9.5, 36, 11], h: 0.9 },
    steps: { x0: 22.6, x1: 24, z0: 3.5, z1: 6, n: 4 },
    greenScreen: { x: 35.6, z0: -8, z1: 9, y0: 0.9, y1: 8.6, cyc: [31.6, -8, 35.6, 9] },
    curtain: { x: 28.6, z0: -9.4, z1: 2.6, top: 9.6 },
    proscenium: { rect: [24, -15, 36, -9.5], rubbleSeed: 41 },
    archStanding: { x: 23.9, z: 10.6, h: 9.6, w: 0.8 },
    stairs: { x0: 10, x1: 17, z0: -15, z1: -12.6, y0: 0, y1: F2, steps: 16 },
    landing: { rect: [8.8, -15, 10, -12.6], y: F2, t: 0.35 },
    southStair: { x0: 10, x1: 16, z0: 8.4, z1: 10.8, steps: 12, collapseAt: 6 },
    railH: 1.0,
    evidenceSeat: { pos: [16, 0], rotY: 0 },
    seats: (() => {
      const r = rng(7); const out = [];
      const spots = [[11.6, -7.4], [12.3, -4.8], [11.4, 3.6], [13.2, 5.2], [14.2, -9.6], [17.4, 4.6], [18.4, -4.2],
        [19.5, 1.8], [20.6, 4.8], [21.5, -6.2], [10.6, -10.8], [19.8, -10.4], [22.2, 1.2], [16.4, -7.4]];
      for (const [x, z] of spots) out.push([x, z, (r() - 0.5) * 2.4, (r() - 0.5) * 0.5, (r() - 0.5) * 0.7, r() > 0.4]);
      return out;
    })(),
    // 20 light stands. The first three carry REAL lights (see lights below).
    lightStands: (() => {
      const fixed = [
        { pos: [13.5, -2.6], aim: [16, 0.7, 0], real: 'key' },
        { pos: [18.8, 3.8], aim: [16, 0.7, 0], real: 'fill' },
        { pos: [21, -7.2], aim: [16, 0, -3], real: 'flicker' },
      ];
      const keepOut = [[8.6, -5, 13, 1], [15.8, -12.8, 21, -9.6], [14.3, -1.7, 17.7, 1.7], [10, 5.8, 23, 7.8],
        [9.5, 7.8, 16.8, 11], [21.4, 3, 24, 6.6], [18.4, 8.4, 22.4, 11], [17.2, -15, 20.6, -12.2], [22.4, -15, 24, -9]];
      const r = rng(21); const out = [...fixed];
      let guard = 0;
      while (out.length < 20 && guard++ < 3000) {
        const x = 10 + r() * 13.2, z = -11.6 + r() * 20;
        if (keepOut.some(([a, b, c, d]) => x > a && x < c && z > b && z < d)) continue;
        if (out.some(o => Math.hypot(o.pos[0] - x, o.pos[1] - z) < 1.8)) continue;
        out.push({ pos: [x, z], aim: [x + (r() - 0.5) * 6, 0, z + (r() - 0.5) * 6], real: null });
      }
      return out;
    })(),
    dolly: { x0: 11, x1: 22, z: 6.8, gauge: 0.62, cartX: 15.4 },
    flightCases: [
      { pos: [22.3, 0, 9.8], size: [1.2, 0.8, 0.7], rotY: 0 },
      { pos: [22.4, 0.8, 9.8], size: [1.0, 0.6, 0.6], rotY: 0.1 },
      { pos: [10.2, 0, -11.4], size: [1.0, 0.8, 0.7], rotY: -0.05 },
      { pos: [22.2, 0, -8.1], size: [1.1, 0.9, 0.7], rotY: 0.02 },
      { pos: [9.6, 0, 6.4], size: [1.0, 0.7, 0.7], rotY: 0.3 },
      { pos: [26, 0.9, 9.8], size: [1.3, 0.9, 0.8], rotY: 0.02 },
      { pos: [27.6, 0.9, 10], size: [1.0, 0.7, 0.6], rotY: -0.2 },
    ],
    tripods: [[12.6, 4.6], [20.4, -1.6], [17.6, -3.6], [22.6, 7.6], [10.6, -1.2], [26.5, 3.2]],
    cables: (() => { const r = rng(5); return Array.from({ length: 8 }, () => ({ c: [10.5 + r() * 12, -9 + r() * 16], rx: 0.5 + r() * 0.9, rz: 0.4 + r() * 0.7, turns: 2 + Math.floor(r() * 2), seed: Math.floor(r() * 1000) })); })(),
    ghostSeats: { x0: 10.4, x1: 22.6, rowStep: 1.0, z0: -11.8, z1: 10, colStep: 0.62, aisles: [[-0.9, 0.9]] },
    crewSign: { pos: [8.97, 2.4, 4.2], rotY: Math.PI / 2 },
    exitSign: { pos: [8.97, 3.5, -2] },
  },

  upper: {
    corridorRunner: { rect: [5.3, -17.6, 6.3, 13.6] },
    // Boarded projection-room door. Built in a local frame (planks span local x, face local -z),
    // then rotated so local -z points into the corridor (+x).
    boards: { x: 4.6, zc: -0.75, width: 2.5, y0: F2, y1: F2 + 2.5, planks: 8, gap: 0.07, rotY: -Math.PI / 2 },
    clippings: [ // local x along the boards, absolute y
      { lx: -0.35, y: 5.9, w: 0.8, h: 1.06, rot: -0.04, kind: 'plan1983' },
      { lx: 0.78, y: 5.5, w: 0.46, h: 0.62, rot: 0.07, kind: 'closing1981' },
      { lx: -1.02, y: 5.05, w: 0.3, h: 0.36, rot: 0.12, kind: 'roster' },
    ],
    booth: { glowZ: 4.2, reel: { lx: 0.1, y: 6.0, lz: 2.3, r: 0.55 }, projector: { lx: -0.7, lz: 3.2 } },
    ports: [[-6.5, 6.9], [4.2, 6.9]], // little glowing projection ports high on the corridor wall (z, y)
    beams: { length: 2.3, drop: 0.9 },
    dust: { count: 420, box: [4.7, F2 + 0.1, -4.5, 6.95, H.upperCeil - 0.1, 3] },
    sconces: [{ pos: [6.95, 6.4, -9.5], rotY: -Math.PI / 2, dead: false }, { pos: [4.75, 6.4, 6], rotY: Math.PI / 2, dead: true }],
    fireDoor: { x: 5.8, z: -17.84 },
    southBlock: { z: 13.84 },
    grandCircle: { x0: 8.8, x1: 14, z0: -12.6, z1: 11, tiers: 4, drop: 0.3, bottom: 3.4, holeZ: [1, 5.2] },
    paperDoorSign: { pos: [4.76, 6.95, 9.1], rotY: Math.PI / 2 },
  },

  paperRoom: {
    bulb: { pos: [2.3, H.upperCeil, 9.7], cord: 1.1, swingAmp: 0.22, speed: 0.85 },
    window: { x: 0.25, ...PAPER_WINDOW },
    sheets: { count: 1100, rect: [0.4, 5.6, 4.3, 13.8], seed: 33 },
    mounds: [
      { pos: [1.1, 6.4], r: 1.1, h: 0.9 }, { pos: [3.6, 6.3], r: 1.0, h: 0.7 }, { pos: [1.0, 13.1], r: 1.2, h: 1.0 },
      { pos: [3.7, 13.3], r: 0.9, h: 0.6 }, { pos: [2.6, 11.8], r: 0.7, h: 0.4 },
    ],
    boxes: [
      { pos: [0.8, 0, 9.0], size: [0.6, 0.45, 0.45], rotY: 0.3 }, { pos: [0.7, 0.45, 8.9], size: [0.55, 0.4, 0.4], rotY: -0.2 },
      { pos: [4.0, 0, 7.4], size: [0.6, 0.5, 0.45], rotY: 0.6 },
    ],
    cabinet: { pos: [4.1, 0, 13.6], size: [0.6, 1.4, 0.55] },
    filmCans: [[3.8, 11.0], [3.9, 10.4]], // what is left of the film vault
    notice: { pos: [2.3, 5.8, 5.37], rotY: 0 },
  },
};

// ═════════════════════════════════════════════════════════════════════════════
// LIGHTS. All practical. Only a fixed pool of real lights exists (see lights.js);
// each frame the pool is given to the nearest entries here. intensity = candela.
// ═════════════════════════════════════════════════════════════════════════════
export const lights = [
  { id: 'canopy', type: 'point', pos: [-1.6, 3.3, -3], color: 0xffa64d, intensity: 30, distance: 14, flicker: 0.12 },
  { id: 'streetLamp', type: 'point', pos: [-8.4, 5.0, -14], color: 0xbfe0d8, intensity: 18, distance: 18, flicker: 0.04 },
  { id: 'foyerPosters', type: 'point', pos: [3.5, 3.6, -16.8], color: 0xffa04a, intensity: 24, distance: 11, flicker: 0.1 },
  { id: 'foyerBooth', type: 'point', pos: [4.6, 3.5, 2.2], color: 0xffb060, intensity: 26, distance: 12, flicker: 0.08 },
  { id: 'foyerCurtain', type: 'point', pos: [7.5, 2.4, -2], color: 0xff3a2a, intensity: 14, distance: 8, flicker: 0.15 },
  { id: 'snackFluoro', type: 'point', pos: [4.6, 4.0, 15.6], color: 0xc8ffd8, intensity: 14, distance: 10, flicker: 1, broken: true },
  { id: 'toilets', type: 'point', pos: [10.7, 3.6, -17.6], color: 0x8affb0, intensity: 5, distance: 7, flicker: 0.4 },
  { id: 'greenSpill', type: 'point', pos: [32.5, 4.5, 0.5], color: 0x6dffa0, intensity: 60, distance: 16, flicker: 0.04 },
  { id: 'motorbike', type: 'point', pos: [22.6, 3.9, 15.6], color: 0xffc890, intensity: 6, distance: 8, flicker: 0.3 },
  { id: 'propRoom', type: 'point', pos: [32, 3.7, 15.6], color: 0xffa860, intensity: 9, distance: 9, flicker: 0.12 },
  { id: 'paperBulb', type: 'point', pos: [2.3, 6.4, 9.7], color: 0xffa24a, intensity: 16, distance: 10, flicker: 0.08, swing: true },
  { id: 'filmKey', type: 'spot', pos: [13.5, 2.9, -2.6], target: [16, 0.7, 0], color: 0xfff0d8, intensity: 220, distance: 20, angle: 0.55, penumbra: 0.6, flicker: 0.02 },
  { id: 'filmFill', type: 'spot', pos: [18.8, 2.7, 3.8], target: [16, 0.7, 0], color: 0xffbb77, intensity: 110, distance: 18, angle: 0.6, penumbra: 0.7, flicker: 0.03 },
  { id: 'filmFlicker', type: 'spot', pos: [21, 2.8, -7.2], target: [16, 0, -3], color: 0xe8f4ff, intensity: 160, distance: 20, angle: 0.6, penumbra: 0.5, flicker: 1, broken: true },
  { id: 'stageWash', type: 'spot', pos: [27, 7.5, -4], target: [35.5, 3.5, 0.5], color: 0xf4fff0, intensity: 160, distance: 22, angle: 0.75, penumbra: 0.7, flicker: 0.02 },
  { id: 'boothLeak', type: 'spot', pos: [1.6, 6.4, -0.75], target: [7.5, F2, -0.75], color: 0xffa040, intensity: 70, distance: 12, angle: 0.55, penumbra: 0.8, flicker: 0.06 },
  { id: 'paperWindow', type: 'spot', pos: [-3, 8.2, 9.25], target: [3, F2, 9.6], color: 0xc6dcff, intensity: 90, distance: 16, angle: 0.45, penumbra: 0.6, flicker: 0 },
];

// Guide ribbons on the floor ("glowing lines on the left"). y is computed from floors.
export const guides = {
  main: [[-9, -2.4], [-1.2, -3.4], [3, -3.2], [7.2, -2], [10.5, -2.2], [13, -8.5], [18.6, -13.8], [10, -13.8], [8.3, -13.8], [5.9, -13.8], [5.9, -1.4]],
  memory: [[18.6, -12.2], [13, -8.5], [10.5, -2.2], [7.2, -2], [6.8, 2], [4.2, 4.2]],
  ideal: [[18.6, -12.2], [17.5, -6], [15.2, -1.4]],
};

// ═════════════════════════════════════════════════════════════════════════════
// MAP LAYOUT — what the printed map promises (used for the fallback drawing and
// the objective glow). Same coordinate frame as the world.
// ═════════════════════════════════════════════════════════════════════════════
export const mapLayout = {
  rooms: [
    { id: 'entrance', floor: 0, rect: [-3, -6, 0, 0], name: { en: 'Entrance', zh: '戲院入口' } },
    { id: 'foyer', floor: 0, rect: [0, -20, 8.8, 10.7], name: { en: 'Posters', zh: '海報' } },
    { id: 'boxOffice', floor: 0, rect: [0.3, 5, 6, 10.6], name: { en: 'Box Office', zh: '票房' } },
    { id: 'snackBar', floor: 0, rect: [0, 10.7, 10.2, 20], name: { en: 'Snack Bar', zh: '小食部' } },
    { id: 'toilets', floor: 0, rect: [7, -20, 14.4, -15], name: { en: 'Toilets', zh: '洗手間' } },
    { id: 'dressing', floor: 0, rect: [14.4, -20, 22, -15], name: { en: 'Dressing Rooms', zh: '化妝間' } },
    { id: 'props', floor: 0, rect: [22, -20, 36, -15], name: { en: 'Props Storage', zh: '道具倉' } },
    { id: 'stalls', floor: 0, rect: [8.8, -15, 24, 11], name: { en: 'Stalls', zh: '觀眾席' } },
    { id: 'stage', floor: 0, rect: [24, -9.5, 36, 11], name: { en: 'Stage', zh: '舞台' } },
    { id: 'motorbike', floor: 0, rect: [17.7, 11, 27.7, 20], name: { en: 'Motorbike Bay', zh: '電單車停泊' } },
    { id: 'runner', floor: 0, rect: [27.7, 11, 36, 20], name: { en: 'Film Runner Passage', zh: '走片通道' } },
    { id: 'projection', floor: 1, rect: [0, -8.4, 4.6, 5.2], name: { en: 'Projection Room', zh: '放映室' }, objective: true },
    { id: 'filmVault', floor: 1, rect: [0, 5.2, 4.6, 14.2], name: { en: 'Film Vault', zh: '菲林庫' } },
    { id: 'grandCircle', floor: 1, rect: [7, -12.6, 14, 11], name: { en: 'Grand Circle', zh: '超等座' } },
  ],
};
