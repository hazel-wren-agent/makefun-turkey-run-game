// Every tuning number and colour for Turkey Run in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule depends on screen size.

export const FIELD = { width: 1280, height: 720, groundTop: 496, feetY: 652 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels per metre of world: distance, the HUD and the escape goal are all measured in metres. */
export const PX_PER_M = 50;

/** Metres to the forest gate: reach it and the turkey has escaped. */
export const ESCAPE_M = 1000;

export const TURKEY = {
  x: 288,
  width: 86,
  standHeight: 78,
  duckHeight: 46,
  gravity: 2650,
  jumpVelocity: 1120,
  doubleJumpVelocity: 980,
  /** Seconds of stumble (half speed, no control) after running into something. */
  stumbleSeconds: 0.55,
  /** Seconds of flashing invulnerability after a stumble, so one fence cannot cost two hearts. */
  invulnerableSeconds: 1.3,
};

export const HEARTS = 3;

/** The farmer, forever a few metres behind: clean running opens the gap, trouble closes it. */
export const FARMER = {
  startGapM: 24,
  maxGapM: 30,
  /** Metres of gap regained per second of unhurt running. */
  recoverPerSecond: 0.5,
  /** Metres lost when the turkey stumbles into an obstacle, and when a knife connects. */
  stumbleCostM: 8,
  knifeCostM: 5,
  /** His on-screen x when the gap is zero (he is drawn behind the turkey, off-screen when far). */
  grabX: 150,
  farX: -120,
};

export const SCROLL = {
  startSpeed: 385,
  maxSpeed: 780,
  /** Extra px/s for every metre run: the run keeps tightening to the forest. */
  speedPerM: 0.42,
};

export const SPAWN = {
  /** Horizontal gap in px between obstacles: wide early, tight late, always jumpable. */
  startGapPx: 560,
  minGapPx: 350,
  gapShrinkPerM: 0.22,
  gapJitterPx: 170,
};

/** Obstacle kinds and their sizes; the action each one asks for is in world.js. */
export const OBSTACLE = {
  hay: { width: 68, height: 56 },
  fence: { width: 30, height: 82 },
  oven: { width: 104, height: 122 },
  knifeHigh: { width: 58, height: 18, flyY: 92 },
  knifeLow: { width: 58, height: 18, flyY: 34 },
  corn: { width: 30, height: 40 },
  pumpkin: { width: 44, height: 36 },
};

export const SCORE = {
  perMetre: 1,
  corn: 25,
  pumpkin: 50,
  nearMiss: 15,
};

export const PALETTE = {
  skyTop: '#7ec3ee',
  skyBottom: '#dceffb',
  sun: '#ffd94d',
  cloud: '#ffffff',
  hillFar: '#9ccb7a',
  hillNear: '#6faf4e',
  barn: '#b5443c',
  barnRoof: '#7e2f2a',
  silo: '#c8ccd4',
  treeTrunk: '#7a4a26',
  leafA: '#e8873a',
  leafB: '#d95f33',
  leafC: '#f2b13c',
  ground: '#8a5a33',
  groundDark: '#744a29',
  track: '#a9743f',
  grass: '#5da244',
  turkeyBody: '#8a5a2e',
  turkeyDark: '#6f4522',
  tailA: '#a0522d',
  tailB: '#d2691e',
  tailC: '#e8a33c',
  head: '#e8e2d4',
  beak: '#f2a03c',
  wattle: '#e5534b',
  farmerSkin: '#f0b98a',
  farmerShirt: '#c9403b',
  farmerOveralls: '#3a5f9e',
  farmerHat: '#e8c85a',
  hay: '#eec95c',
  hayDark: '#d9ab3a',
  fence: '#9a6a3c',
  fenceDark: '#7c532c',
  oven: '#3c414d',
  ovenDark: '#262a33',
  ovenGlow: '#ff7a2f',
  knife: '#d7dde6',
  knifeHandle: '#7a4a26',
  corn: '#f2c94c',
  cornHusk: '#5da244',
  pumpkin: '#ef7d1a',
  pumpkinDark: '#d96a0d',
  panel: 'rgba(20, 26, 38, 0.72)',
  text: '#ffffff',
  muted: '#d7dee9',
  heart: '#ff5a6e',
  accent: '#ffb03a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
