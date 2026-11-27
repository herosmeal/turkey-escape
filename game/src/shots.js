// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot, so the frame is
// what a short game really looks like and the same seed always gives the same frame. The play
// scene's pilot jumps, ducks and hides well; the end scene's pilot never jumps, so the farmer
// catches it, as a hurried player is caught.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 120;

/** How close, in pixels, an obstacle's front may be to the turkey's nose before the pilot
 * jumps: late enough that the jump's high arc is spent over the obstacle, not before it, so
 * the turkey is back on the ground in time for the next one — and early enough that even the
 * tall oven clears (its window is 29–74 px). */
const JUMP_DISTANCE = 70;
/** The air jump is a last resort only: falling, low, and the obstacle nearly on the turkey. */
const AIR_JUMP_DISTANCE = 60;
const AIR_JUMP_LOW = 90;

/** The pilot's plan for one step: where to shuffle, whether to duck, whether to jump. */
export function autopilot(state, careless) {
  const turkey = state.turkey;
  const box = { x: turkey.x - 31, width: 62 };
  const boxFront = box.x + box.width;
  let move = 0;
  let duck = false;
  let jump = false;

  if (careless) return { move, duck, jump };

  // The nearest obstacle still ahead of the turkey's nose.
  let nearestObstacle = null;
  let nearestDistance = Infinity;
  for (const obstacle of state.obstacles) {
    const distance = obstacle.x - boxFront;
    if (obstacle.x + obstacle.width > box.x - 10 && distance < nearestDistance) {
      nearestDistance = distance;
      nearestObstacle = obstacle;
    }
  }

  // Jump it late on the ground; spend the double jump while falling, low, with an obstacle
  // at the turkey's nose or just under it — the save for a jump that ends on an obstacle.
  if (nearestObstacle !== null) {
    if (turkey.grounded && nearestDistance < JUMP_DISTANCE) jump = true;
    else if (!turkey.grounded && turkey.vy > 0 && turkey.airJumps < 1
      && nearestDistance > -70 && nearestDistance < AIR_JUMP_DISTANCE
      && turkey.feetY > FIELD.groundY - AIR_JUMP_LOW) jump = true;
  }

  // A knife closing in: duck under a high one, jump a low one.
  if (!jump) {
    for (const knife of state.knives) {
      const closing = knife.x + knife.width > box.x - 220 && knife.x < box.x + 80;
      if (!closing) continue;
      if (knife.high) duck = true;
      else if (turkey.grounded) jump = true;
    }
  }

  // A haystack ahead and the farmer close: run to it and hide. Only ever run forward for
  // one — running back to a haystack pins the turkey against the left wall, where the
  // obstacles catch it.
  if (state.farmerMeter > 50) {
    for (const stack of state.haystacks) {
      const centre = stack.x + stack.width / 2;
      if (centre > turkey.x + 20 && centre < box.x + 320) {
        move = centre > turkey.x + 8 ? 1 : 0;
        if (Math.abs(centre - turkey.x) < 46 && turkey.grounded) duck = true;
        break;
      }
    }
  }

  // Otherwise drift toward the nearest corn — but only when the path ahead is clear,
  // never while an obstacle is close enough to need the turkey's full attention, and
  // never backwards: corn behind the turkey is already lost.
  if (move === 0 && !duck) {
    const nearestObstacle = state.obstacles.reduce(
      (nearest, obstacle) => (obstacle.x > box.x && (nearest === null || obstacle.x < nearest) ? obstacle.x : nearest),
      null,
    );
    if (nearestObstacle === null || nearestObstacle > box.x + 380) {
      let corn = null;
      for (const item of state.corns) {
        if (item.x > turkey.x - 40 && item.x < box.x + 420 && (corn === null || item.x < corn.x)) corn = item;
      }
      if (corn) move = corn.x > turkey.x + 10 ? 1 : 0;
    }
  }

  return { move, duck, jump };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, 0, false, false, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const careless = name === 'end';
  const limit = careless ? END_LIMIT_SECONDS : PLAY_SECONDS;
  let jumped = false;
  for (let index = 0; index < limit / STEP; index += 1) {
    const plan = autopilot(world.state, careless);
    const jump = plan.jump && !jumped;
    jumped = plan.jump;
    if (world.step(STEP, plan.move, plan.duck, jump) & EVENT_OVER) break;
  }
  const over = world.state.over !== null;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
