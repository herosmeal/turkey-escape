// The simulation: a turkey runs right across farmyard, barn and kitchen toward the forest
// gate while the farmer chases from behind. The world scrolls left; the turkey shuffles within
// its band, jumps, ducks, hides in haystacks, gathers corn and dodges hay bales, fences,
// pumpkins, the kitchen oven and the farmer's thrown carving knives. Three stumbles, or the
// farmer's catch meter filling, means caught; reaching the gate means escaped. Everything here
// is pure numbers: drawing lives in render.js, sound in audio.js.

import {
  CORN, FARMER, FIELD, GOAL_METRES, HAYSTACK, KNIFE, LIVES, OBSTACLE, PX_PER_METRE,
  STAGES, TURKEY,
} from './config.js';
import { createRandom } from './random.js';

export const EVENT_PICKUP = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_HIDE = 8;
export const EVENT_ESCAPE = 16;

const OBSTACLE_KINDS = ['bale', 'fence', 'pumpkin'];

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(randomSeed) {
  const seed = randomSeed >>> 0;
  let rng = createRandom(seed);
  let state = freshState();

  function freshState() {
    return {
      time: 0,
      distance: 0,
      score: 0,
      lives: LIVES,
      farmerMeter: FARMER.startMeter,
      stageIndex: 0,
      speed: TURKEY.runSpeed,
      turkey: {
        x: 260, feetY: FIELD.groundY, vy: 0, grounded: true, airJumps: 0,
        ducking: false, hidden: false, hideTime: 0, invulnerable: 0, runPhase: 0,
      },
      farmer: { throwTimer: 5, windup: 0, throwingHigh: true },
      obstacles: [],
      corns: [],
      knives: [],
      haystacks: [],
      particles: [],
      obstacleTimer: 1.6,
      cornTimer: 1.2,
      hayTimer: 6,
      over: null,
      escaped: false,
    };
  }

  function reset() {
    rng = createRandom(seed);
    state = freshState();
  }

  function turkeyBox() {
    const turkey = state.turkey;
    const height = turkey.ducking || turkey.hidden ? TURKEY.duckHeight : TURKEY.height;
    return {
      x: turkey.x - TURKEY.width / 2 + 6,
      y: turkey.feetY - height,
      width: TURKEY.width - 12,
      height,
    };
  }

  function spawnObstacle() {
    const inKitchen = state.stageIndex === 2;
    const kind = inKitchen && rng.chance(0.35) ? 'oven' : rng.pick(OBSTACLE_KINDS);
    const size = OBSTACLE[kind];
    state.obstacles.push({
      kind, x: FIELD.width + 60, width: size.width, height: size.height, scored: false,
    });
    const interval = Math.max(
      OBSTACLE.minInterval,
      OBSTACLE.interval * Math.pow(OBSTACLE.intervalScale, state.stageIndex),
    );
    state.obstacleTimer = interval * rng.range(0.85, 1.25);
  }

  function spawnCornArc() {
    const golden = rng.chance(0.18);
    const baseX = FIELD.width + 60;
    const count = rng.int(3, 5);
    const high = rng.chance(0.5);
    for (let index = 0; index < count; index += 1) {
      const arc = Math.sin((index / (count - 1)) * Math.PI);
      state.corns.push({
        x: baseX + index * 46,
        y: FIELD.groundY - 34 - (high ? arc * 150 : arc * 40),
        golden: golden && index === Math.floor(count / 2),
        bob: rng.range(0, Math.PI * 2),
      });
    }
    state.cornTimer = CORN.interval + rng.range(-CORN.intervalJitter, CORN.intervalJitter);
  }

  function spawnHaystack() {
    state.haystacks.push({ x: FIELD.width + 60, width: HAYSTACK.width, height: HAYSTACK.height });
    state.hayTimer = HAYSTACK.interval + rng.range(-HAYSTACK.intervalJitter, HAYSTACK.intervalJitter);
  }

  function farmerThrowsKnife() {
    const high = state.farmer.throwingHigh;
    state.knives.push({
      x: state.turkey.x - 260,
      y: FIELD.groundY - (high ? KNIFE.highY : KNIFE.lowY),
      width: KNIFE.width,
      height: KNIFE.height,
      high,
      spin: 0,
    });
    state.farmer.throwTimer = rng.range(FARMER.throwMin, FARMER.throwMax)
      - FARMER.throwShortenPerStage * state.stageIndex;
  }

  function burst(x, y, colour, count, speed) {
    for (let index = 0; index < count; index += 1) {
      const angle = rng.range(0, Math.PI * 2);
      const velocity = rng.range(speed * 0.4, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 120,
        life: rng.range(0.4, 0.9),
        maxLife: 0.9,
        colour,
        size: rng.range(3, 7),
      });
    }
  }

  function stumble(events) {
    const turkey = state.turkey;
    state.lives -= 1;
    state.farmerMeter = Math.min(100, state.farmerMeter + FARMER.perStumble);
    turkey.invulnerable = TURKEY.invulnerable;
    turkey.vy = -320;
    turkey.grounded = false;
    burst(turkey.x, turkey.feetY - 40, '#ffd97a', 14, 260);
    if (state.lives <= 0 || state.farmerMeter >= 100) {
      state.over = 'caught';
      return events | EVENT_HIT | EVENT_OVER;
    }
    return events | EVENT_HIT;
  }

  /**
   * Advance the world one fixed step. `move` is -1/0/1, `duck` is held, `jump` is a fresh press.
   * In `demo` mode (the title screen's attract run) nothing can hurt or score: the farm just
   * lives behind the title. Returns an event bitmask.
   */
  function step(dt, move, duck, jump, demo = false) {
    const turkey = state.turkey;
    let events = 0;
    if (state.over) {
      updateParticles(dt);
      return events;
    }
    state.time += dt;
    state.speed = TURKEY.runSpeed + TURKEY.speedPerStage * state.stageIndex;
    state.distance += (state.speed * dt) / PX_PER_METRE;
    const stageAt = STAGES.findIndex((stage) => state.distance < stage.untilMetres);
    state.stageIndex = stageAt === -1 ? STAGES.length - 1 : stageAt;

    // The turkey shuffles within its band and drifts back toward its favourite spot.
    turkey.x += move * 300 * dt;
    if (move === 0) turkey.x += (260 - turkey.x) * TURKEY.driftBack * dt / 300;
    turkey.x = Math.max(TURKEY.minX, Math.min(TURKEY.maxX, turkey.x));
    turkey.runPhase += dt * (state.speed / 26);

    // Jumping and gravity: a fresh press on the ground jumps; one more press mid-air,
    // while falling, spends the double jump.
    if (jump && turkey.grounded && !turkey.hidden) {
      turkey.vy = -TURKEY.jumpVelocity;
      turkey.grounded = false;
    } else if (jump && !turkey.grounded && turkey.vy > 0 && turkey.airJumps < TURKEY.airJumps) {
      turkey.vy = -TURKEY.jumpVelocity * 0.92;
      turkey.airJumps += 1;
    }
    if (!turkey.grounded) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.feetY += turkey.vy * dt;
      if (turkey.feetY >= FIELD.groundY) {
        turkey.feetY = FIELD.groundY;
        turkey.vy = 0;
        turkey.grounded = true;
        turkey.airJumps = 0;
      }
    }
    turkey.ducking = duck && turkey.grounded && !turkey.hidden;
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;

    // Hiding: ducking inside a haystack makes the farmer lose the trail.
    const box = turkeyBox();
    turkey.hidden = false;
    for (const stack of state.haystacks) {
      const stackBox = { x: stack.x, y: FIELD.groundY - stack.height, width: stack.width, height: stack.height };
      if (duck && turkey.grounded && boxesOverlap(box, stackBox)) {
        turkey.hidden = true;
        turkey.hideTime += dt;
        if (!demo) {
          state.farmerMeter = Math.max(0, state.farmerMeter - (FARMER.perHide / HAYSTACK.hideSeconds) * dt);
          if (turkey.hideTime >= HAYSTACK.hideSeconds) events |= EVENT_HIDE;
        }
        break;
      }
    }
    if (!turkey.hidden) turkey.hideTime = 0;

    // The farmer creeps closer over time, and throws knives when he can see the turkey.
    if (!demo && !turkey.hidden) state.farmerMeter = Math.min(100, state.farmerMeter + FARMER.creepPerSecond * dt);
    const farmer = state.farmer;
    if (farmer.windup > 0) {
      farmer.windup -= dt;
      if (farmer.windup <= 0 && !demo) farmerThrowsKnife();
    } else if (!demo && !turkey.hidden) {
      farmer.throwTimer -= dt;
      if (farmer.throwTimer <= 0) {
        farmer.windup = FARMER.windup;
        farmer.throwingHigh = rng.chance(0.55);
      }
    }
    if (state.farmerMeter >= 100 && !demo) {
      state.over = 'caught';
      return events | EVENT_OVER;
    }

    // Spawning and scrolling.
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) spawnObstacle();
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) spawnCornArc();
    state.hayTimer -= dt;
    if (state.hayTimer <= 0) spawnHaystack();

    const scroll = state.speed * dt;
    for (const obstacle of state.obstacles) obstacle.x -= scroll;
    for (const corn of state.corns) { corn.x -= scroll; corn.bob += dt * 4; }
    for (const stack of state.haystacks) stack.x -= scroll;
    for (const knife of state.knives) { knife.x += KNIFE.speed * dt; knife.spin += dt * 14; }
    state.obstacles = state.obstacles.filter((o) => o.x + o.width > -80);
    state.corns = state.corns.filter((c) => c.x > -40);
    state.haystacks = state.haystacks.filter((s) => s.x + s.width > -80);
    state.knives = state.knives.filter((k) => k.x < FIELD.width + 80);

    if (!demo) {
      // Corn: gathered on touch.
      const stillCorn = [];
      for (const corn of state.corns) {
        const cornBox = { x: corn.x - CORN.size / 2, y: corn.y - CORN.size / 2, width: CORN.size, height: CORN.size };
        if (boxesOverlap(box, cornBox)) {
          state.score += corn.golden ? CORN.goldenPoints : CORN.points;
          burst(corn.x, corn.y, corn.golden ? '#ffe066' : '#f2c94c', 6, 140);
          events |= EVENT_PICKUP;
        } else {
          stillCorn.push(corn);
        }
      }
      state.corns = stillCorn;

      // Obstacles: jumped cleanly they pay a dodge bonus; touched, a stumble.
      for (const obstacle of state.obstacles) {
        const obstacleBox = { x: obstacle.x, y: FIELD.groundY - obstacle.height, width: obstacle.width, height: obstacle.height };
        if (!obstacle.scored && obstacle.x + obstacle.width < box.x) {
          obstacle.scored = true;
          state.score += 2;
        }
        if (turkey.invulnerable <= 0 && boxesOverlap(box, obstacleBox)) {
          obstacle.scored = true;
          events = stumble(events);
          state.obstacles = state.obstacles.filter((o) => o !== obstacle);
          if (events & EVENT_OVER) return events;
        }
      }

      // Knives: a hit is a stumble, and the knife is spent.
      for (const knife of state.knives) {
        if (turkey.invulnerable <= 0 && boxesOverlap(box, knife)) {
          events = stumble(events);
          state.knives = state.knives.filter((k) => k !== knife);
          if (events & EVENT_OVER) return events;
        }
      }
    }

    // The forest gate: reaching the goal is an escape.
    if (!demo && state.distance >= GOAL_METRES) {
      state.over = 'escaped';
      state.escaped = true;
      burst(turkey.x, turkey.feetY - 60, '#7fb069', 40, 320);
      burst(turkey.x, turkey.feetY - 60, '#ffd97a', 30, 260);
      return events | EVENT_OVER | EVENT_ESCAPE;
    }

    updateParticles(dt);
    return events;
  }

  function updateParticles(dt) {
    for (const particle of state.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 500 * dt;
      particle.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
  }

  // `state` is a live getter: reset() swaps the state object, and readers (the renderer, the
  // screenshot stager) must always see the current one, never a stale snapshot.
  return {
    get state() { return state; },
    reset, step, turkeyBox,
  };
}
