// The game's rules and state, with no drawing and no browser in it: the player's car, the
// pool of obstacles and checkpoints, spawning, collisions, score, lives and level. step()
// advances one fixed step and returns what happened as bit flags, so the caller can react
// without the world knowing about screens or sound. Nothing here allocates after createWorld
// returns.
import { CAR, CHECKPOINT, FIELD, LEVEL, LIVES, OBSTACLE, POOL_SIZE } from './config.js';

export const KIND_OBSTACLE = 0;
export const KIND_CHECKPOINT = 1;

export const EVENT_HIT = 1;
export const EVENT_CHECKPOINT = 2;
export const EVENT_OVER = 4;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const car = { x: 0, y: FIELD.groundY - CAR.height, width: CAR.width, height: CAR.height, invulnerable: 0, lane: 1 };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({ active: false, kind: KIND_OBSTACLE, x: 0, y: 0, width: 0, height: 0, speed: 0 });
  }
  const state = { car, items, score: 0, lives: LIVES, level: 1, elapsed: 0, obstacleTimer: 0, checkpointTimer: 0 };

  function laneX(index) {
    return LANE.left + index * LANE.spacing - CAR.width / 2;
  }

  function reset() {
    car.x = laneX(1);
    car.lane = 1;
    car.invulnerable = 0;
    for (const item of items) item.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.level = 1;
    state.elapsed = 0;
    state.obstacleTimer = OBSTACLE.interval;
    state.checkpointTimer = CHECKPOINT.interval;
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) if (!items[index].active) return items[index];
    return null;
  }

  function spawnObstacle() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_OBSTACLE;
    item.width = OBSTACLE.minWidth + random() * (OBSTACLE.maxWidth - OBSTACLE.minWidth);
    item.height = OBSTACLE.height;
    item.x = laneX(Math.floor(random() * LANE.count));
    item.y = -item.height;
    item.speed = OBSTACLE.speed + OBSTACLE.speedPerLevel * (state.level - 1) + random() * OBSTACLE.speedJitter;
  }

  function spawnCheckpoint() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_CHECKPOINT;
    item.width = CHECKPOINT.width;
    item.height = CHECKPOINT.height;
    item.x = laneX(Math.floor(random() * LANE.count)) + CAR.width / 2 - CHECKPOINT.width / 2;
    item.y = -item.height;
    item.speed = CHECKPOINT.speed;
  }

  function obstacleInterval() {
    return Math.max(OBSTACLE.minInterval, OBSTACLE.interval * OBSTACLE.intervalScale ** (state.level - 1));
  }

  function checkpointInterval() {
    return Math.max(0.8, CHECKPOINT.interval * 0.92 ** (state.level - 1));
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1 (left, still, right). With `harmless` set (the title
   * screen's backdrop) things move but nothing touches the car and nothing scores.
   */
  function step(dt, direction, harmless) {
    let events = 0;
    state.elapsed += dt;
    state.level = Math.min(LEVEL.max, 1 + Math.floor(state.elapsed / LEVEL.seconds));

    // Steer the car toward the target lane, never past the field edges.
    const targetLane = Math.min(LANE.count - 1, Math.max(0, car.lane + direction));
    const targetX = laneX(targetLane);
    car.x = Math.min(FIELD.width - car.width, Math.max(0, car.x + (targetX - car.x) * Math.min(1, CAR.steer * dt / Math.max(1, Math.abs(targetX - car.x)))));
    car.lane = targetLane;
    if (car.invulnerable > 0) car.invulnerable = Math.max(0, car.invulnerable - dt);

    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      state.obstacleTimer += obstacleInterval();
    }
    state.checkpointTimer -= dt;
    if (state.checkpointTimer <= 0) {
      spawnCheckpoint();
      state.checkpointTimer += checkpointInterval();
    }

    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      item.y += item.speed * dt;
      if (item.y > FIELD.groundY) {
        item.active = false;
        if (item.kind === KIND_OBSTACLE && !harmless) state.score += 5;
        continue;
      }
      if (harmless || !overlaps(item, car)) continue;
      if (item.kind === KIND_CHECKPOINT) {
        item.active = false;
        state.score += CHECKPOINT.points;
        events |= EVENT_CHECKPOINT;
      } else if (car.invulnerable === 0) {
        item.active = false;
        state.lives -= 1;
        car.invulnerable = CAR.invulnerable ?? 1.5;
        events |= EVENT_HIT;
        if (state.lives === 0) {
          events |= EVENT_OVER;
          break;
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
