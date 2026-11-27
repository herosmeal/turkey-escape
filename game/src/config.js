// Every tuning number and colour for Turkey Escape, in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. Distances are in metres; 26 pixels of scrolling is one metre of running.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels of world scrolled per metre run. */
export const PX_PER_METRE = 26;

export const TURKEY = {
  width: 62,
  height: 74,
  duckHeight: 42,
  /** Horizontal band the turkey may run in. */
  minX: 130,
  maxX: 470,
  /** Base scroll speed, pixels a second; the world moves, the turkey runs in place. */
  runSpeed: 285,
  speedPerStage: 34,
  jumpVelocity: 980,
  /** Gravity tuned so the jump's high arc (feet above a bale for 0.67 s) outlasts the time
   * an obstacle needs to pass under the turkey (0.61 s for a fence at full speed). */
  gravity: 2350,
  /** Air jumps allowed before landing again: one double jump, for tight obstacle pairs. */
  airJumps: 1,
  /** Seconds of flashing safety after a stumble. */
  invulnerable: 1.6,
  /** Metres per second the turkey drifts back toward its favourite spot. */
  driftBack: 90,
};

export const LIVES = 3;

/** The farmer's catch meter: 0 is far behind, 100 is caught. */
export const FARMER = {
  startMeter: 20,
  perStumble: 25,
  creepPerSecond: 0.15,
  perHide: 22,
  /** How far behind the turkey the farmer is drawn, in pixels, at meter 0 and 100. */
  farGap: 430,
  nearGap: 64,
  /** Seconds between knife throws, before the stage shortens them. */
  throwMin: 4.2,
  throwMax: 7.0,
  throwShortenPerStage: 0.7,
  windup: 0.55,
};

/** Ground obstacles the turkey must jump: hay bale, fence, pumpkin, oven (kitchen only). */
export const OBSTACLE = {
  bale: { width: 60, height: 62 },
  fence: { width: 48, height: 56 },
  pumpkin: { width: 44, height: 40 },
  oven: { width: 72, height: 88 },
  /** Seconds between obstacle spawns, before the stage shortens them. */
  interval: 1.45,
  intervalScale: 0.88,
  minInterval: 0.75,
};

/** A thrown carving knife: high ones are ducked under, low ones are jumped over. */
export const KNIFE = {
  width: 54,
  height: 14,
  speed: 620,
  /** Height of the knife's top edge above the ground: high knives are ducked under. */
  highY: 84,
  /** Low knives skim the ground and must be jumped over. */
  lowY: 30,
};

export const CORN = {
  size: 22,
  points: 10,
  goldenPoints: 50,
  /** Seconds between corn arcs. */
  interval: 2.1,
  intervalJitter: 1.0,
};

/** A haystack the turkey can duck into to hide from the farmer. */
export const HAYSTACK = {
  width: 110,
  height: 84,
  interval: 9.5,
  intervalJitter: 3.0,
  /** Seconds of hiding the farmer needs to lose the trail (a haystack passes under the
   * turkey in about half a second, so this must fit inside one pass). */
  hideSeconds: 0.45,
};

/** The three legs of the escape, each ending at a distance in metres. */
export const STAGES = [
  { name: 'Farmyard', untilMetres: 400 },
  { name: 'The Barn', untilMetres: 800 },
  { name: 'The Kitchen', untilMetres: 1200 },
];

/** Reaching this distance, in metres, is the forest gate: escaped. */
export const GOAL_METRES = 1200;

export const PALETTE = {
  skyTop: '#f7b267',
  skyMid: '#f4845f',
  skyLow: '#e85d4a',
  sun: '#ffd97a',
  cloud: '#fff3e0',
  hillFar: '#c98a4b',
  hillNear: '#a86532',
  ground: '#8a5a2e',
  groundTop: '#b5773a',
  barnRed: '#a63d2f',
  barnDark: '#7c2d22',
  wood: '#6b4423',
  woodLight: '#8a5a2e',
  kitchenWall: '#5d3a24',
  kitchenFloor: '#7a4a26',
  ovenBody: '#3d3d46',
  ovenGlow: '#ff9d2e',
  ovenFire: '#ff5d1f',
  turkeyBody: '#8a5230',
  turkeyBelly: '#c98a4b',
  turkeyWing: '#6b3d20',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c94f3d', '#7a4a26'],
  head: '#d9c7a7',
  beak: '#e8a33c',
  wattle: '#e5534b',
  snood: '#d94f3d',
  leg: '#e8a33c',
  farmerShirt: '#4a7c59',
  farmerOveralls: '#3d5a80',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9b36a',
  knifeBlade: '#dfe3e8',
  knifeHandle: '#5d3a24',
  corn: '#f2c94c',
  cornHusk: '#7fb069',
  hay: '#e8c15a',
  hayDark: '#c9a13b',
  panel: '#2b1d12',
  panelEdge: '#e8a33c',
  text: '#fff6e8',
  muted: '#f7c98a',
  danger: '#ff5d4a',
  safe: '#7fb069',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-escape.best';
