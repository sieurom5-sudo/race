// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward from a
// fresh world for a fixed number of steps, steered by a simple autopilot, so the frame is what a
// short race really looks like and the same seed always gives the same frame.
import { FIELD, CAR, STEP } from './config.js';
import { EVENT_OVER, KIND_OBSTACLE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;

/** How far ahead, in seconds, the autopilot checks each way it could steer. */
const HORIZON_PLAY = 0.7;
const HORIZON_END = 0.25;
const SAMPLE = 1 / 30;
const DIRECTIONS = [0, -1, 1];
/** Extra room, each side, it keeps between the car and an obstacle. */
const MARGIN = 10;

/** Seconds until steering in `direction` (-1, 0, 1) runs the car into an obstacle; Infinity when it never does. */
function timeToHit(state, direction, horizon) {
  const car = state.car;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const lane = Math.min(2, Math.max(0, car.lane + direction));
    const targetX = 180 + lane * 460 - CAR.width / 2;
    const x = Math.min(FIELD.width - car.width, Math.max(0, car.x + (targetX - car.x) * Math.min(1, CAR.steer * t / Math.max(1, Math.abs(targetX - car.x)))));
    for (let index = 0; index < state.items.length; index += 1) {
      const item = state.items[index];
      if (!item.active || item.kind !== KIND_OBSTACLE) continue;
      const y = item.y + item.speed * t;
      if (y + item.height > car.y && y < car.y + car.height && item.x < x + car.width + MARGIN && item.x + item.width > x - MARGIN) return t;
    }
  }
  return Infinity;
}

/** Of the safe ways to steer, the one toward the nearest checkpoint lane; else the one that is hit last. */
function autopilot(state, horizon) {
  const car = state.car;
  let checkpoint = null;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (item.active && item.kind !== KIND_OBSTACLE && (checkpoint === null || item.y > checkpoint.y)) checkpoint = item;
  }
  const targetLane = checkpoint === null ? 1 : Math.round((checkpoint.x + checkpoint.width / 2 - 180) / 460);
  const wanted = targetLane > car.lane ? 1 : targetLane < car.lane ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (let index = 0; index < DIRECTIONS.length && bestTime !== Infinity; index += 1) {
    const time = timeToHit(state, DIRECTIONS[index], horizon);
    if (time > bestTime) {
      bestTime = time;
      best = DIRECTIONS[index];
    }
  }
  return best;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let index = 0; index < limit / STEP; index += 1) {
    if (world.step(STEP, autopilot(world.state, horizon), false) & EVENT_OVER) break;
  }
  const over = stateLives(world.state) === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}

function stateLives(state) {
  return state.lives;
}
