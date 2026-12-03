// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 664 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const CAR = {
  width: 60,
  height: 30,
  speed: 420,
  steer: 520,
};

export const LIVES = 3;

export const OBSTACLE = {
  minWidth: 50,
  maxWidth: 130,
  height: 40,
  speed: 200,
  speedPerLevel: 25,
  speedJitter: 80,
  interval: 0.7,
  intervalScale: 0.9,
  minInterval: 0.16,
};

export const CHECKPOINT = {
  width: 100,
  height: 12,
  speed: 200,
  interval: 2.2,
  intervalJitter: 0.6,
  points: 50,
};

export const LANE = {
  count: 3,
  left: 180,
  right: 1100,
  spacing: (1100 - 180) / 2,
};

/** Seconds of play per level, and the last level: speeds and spawn rates stop growing there. */
export const LEVEL = { seconds: 15, max: 15 };

/** How many obstacles and checkpoints can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 96;

export const PALETTE = {
  backdrop: '#0b0d14',
  sky: '#0e1118',
  ground: '#141822',
  car: '#00d4ff',
  obstacle: '#ff3b3b',
  checkpoint: '#4ade80',
  panel: '#1c212c',
  text: '#eef1f5',
  muted: '#8b93a3',
  trackEdge: '#252a36',
  trackLine: '#3a3f4e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'neon-racer.best';
