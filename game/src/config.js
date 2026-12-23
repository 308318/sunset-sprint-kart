// Every tuning number and colour for Sunset Sprint Kart, in one place.
// The whole circuit fits one fixed 1280x720 logical field; the renderer scales
// it to the window, so no rule below depends on the screen size.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const LAPS = 3;
export const ROAD_HALF = 48;
export const COUNTDOWN_SECONDS = 3;

export const KART = {
  length: 30,
  width: 18,
  accel: 430,
  brake: 720,
  reverseMax: 130,
  maxSpeed: 345,
  boostSpeed: 545,
  offRoadMax: 165,
  turnRate: 3.4,
  driftTurn: 4.7,
  grip: 8.5,
  driftGrip: 2.4,
  spinSeconds: 1.1,
  shieldSeconds: 5,
  boostSeconds: 1.6,
};

export const ITEM = {
  boxRadius: 30,
  boxRespawn: 6,
  rocketSpeed: 620,
  rocketLife: 2.2,
  bananaLife: 25,
};

/** The four racers. The player is YOU in pink; the three rivals have their own skill and their own racing line (lane), so they spread across the road instead of stacking on the centreline. */
export const RACERS = [
  { name: 'YOU', color: '#ff4d6d', dark: '#c9184a', trim: '#fff0f3', skill: 1.0, lane: 0, player: true },
  { name: 'NOVA', color: '#4361ee', dark: '#1d2f9e', trim: '#dbe4ff', skill: 0.965, lane: -20 },
  { name: 'PIP', color: '#ffb703', dark: '#9c6d00', trim: '#fff3d6', skill: 0.94, lane: 20 },
  { name: 'MOSS', color: '#2ec4b6', dark: '#0f766e', trim: '#d8fffb', skill: 0.915, lane: -10 },
];

export const PALETTE = {
  grass: '#58a34a',
  grassDark: '#4c8f41',
  asphalt: '#3d4450',
  asphaltLine: '#f5f1e6',
  curbRed: '#e63946',
  curbWhite: '#f8f9fa',
  sand: '#e9c46a',
  water: '#4cc9f0',
  tree: '#2d6a4f',
  treeDark: '#1b4332',
  panel: '#20242e',
  panelEdge: '#3a4152',
  text: '#f8f9fa',
  muted: '#b7bec9',
  gold: '#ffd60a',
  boost: '#00e5ff',
  banner: '#ff4d6d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best race time is kept between visits (this browser only). */
export const BEST_KEY = 'sunset-sprint-kart.best-ms';
