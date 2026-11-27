// Everything the eye sees, drawn on one canvas in a fixed 1280x720 logical space. The turkey,
// the farmer, the farm, the barn, the kitchen and the forest gate are all vector shapes painted
// here: no image files. Screens: title, play, paused, and the two endings (caught / escaped).

import { CORN, FARMER, FIELD, FONT, GOAL_METRES, HAYSTACK, KNIFE, OBSTACLE, PALETTE, STAGES, TURKEY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Deterministic pseudo-random in [0, 1) from an integer, for scenery that never flickers. */
function hash(index) {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');

  function drawSky(state) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    if (state.stageIndex === 2) {
      sky.addColorStop(0, '#7a4a26');
      sky.addColorStop(1, '#5d3a24');
    } else {
      sky.addColorStop(0, PALETTE.skyTop);
      sky.addColorStop(0.55, PALETTE.skyMid);
      sky.addColorStop(1, PALETTE.skyLow);
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);

    // The low autumn sun and drifting clouds (the kitchen keeps its own gloom).
    if (state.stageIndex !== 2) {
      ctx.fillStyle = PALETTE.sun;
      ctx.beginPath();
      ctx.arc(1080, 130, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 217, 122, 0.25)';
      ctx.beginPath();
      ctx.arc(1080, 130, 74, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.cloud;
      for (let index = 0; index < 5; index += 1) {
        const speed = 12 + index * 5;
        const x = (((index * 331 + 140 - state.distance * 8 * (speed / 30)) % (FIELD.width + 360)) + FIELD.width + 360) % (FIELD.width + 360) - 180;
        const y = 60 + hash(index) * 130;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.ellipse(x, y, 70 + hash(index + 9) * 40, 20, 0, 0, Math.PI * 2);
        ctx.ellipse(x + 40, y + 8, 46, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // Rolling hills in the farmyard, barn walls, kitchen tiles.
    if (state.stageIndex === 0) {
      ctx.fillStyle = PALETTE.hillFar;
      ctx.beginPath();
      ctx.moveTo(0, FIELD.groundY);
      for (let x = 0; x <= FIELD.width; x += 80) {
        ctx.lineTo(x, FIELD.groundY - 90 - Math.sin((x + state.distance * 12) * 0.004) * 40);
      }
      ctx.lineTo(FIELD.width, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
      drawBarnSilhouette(150 - ((state.distance * 20) % 1400), 430);
      drawBarnSilhouette(950 - ((state.distance * 20) % 1400), 470);
    } else if (state.stageIndex === 1) {
      ctx.fillStyle = PALETTE.barnDark;
      ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
      ctx.fillStyle = PALETTE.wood;
      for (let x = 0; x < FIELD.width; x += 160) {
        ctx.fillRect(x, 0, 14, FIELD.groundY);
      }
      ctx.fillStyle = '#f7c98a';
      ctx.beginPath();
      ctx.arc(640, 120, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(247, 201, 138, 0.25)';
      ctx.beginPath();
      ctx.arc(640, 120, 60, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = PALETTE.kitchenWall;
      ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
      ctx.strokeStyle = 'rgba(255, 246, 232, 0.08)';
      ctx.lineWidth = 2;
      for (let y = 40; y < FIELD.groundY; y += 56) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(FIELD.width, y);
        ctx.stroke();
      }
      drawHangingPans();
    }
  }

  function drawBarnSilhouette(x, baseY) {
    if (x < -220 || x > FIELD.width + 60) return;
    ctx.fillStyle = PALETTE.barnRed;
    ctx.fillRect(x, baseY - 130, 180, 130);
    ctx.beginPath();
    ctx.moveTo(x - 12, baseY - 130);
    ctx.lineTo(x + 90, baseY - 200);
    ctx.lineTo(x + 192, baseY - 130);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.barnDark;
    ctx.fillRect(x + 70, baseY - 70, 44, 70);
    ctx.fillStyle = '#fff6e8';
    ctx.fillRect(x + 30, baseY - 110, 26, 26);
    ctx.fillRect(x + 126, baseY - 110, 26, 26);
  }

  function drawHangingPans() {
    ctx.strokeStyle = '#2b1d12';
    ctx.lineWidth = 5;
    for (let index = 0; index < 4; index += 1) {
      const x = 120 + index * 320;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 74);
      ctx.stroke();
      ctx.fillStyle = '#3d3d46';
      ctx.beginPath();
      ctx.arc(x, 108, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#565664';
      ctx.beginPath();
      ctx.arc(x, 108, 24, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGround(state) {
    ctx.fillStyle = state.stageIndex === 2 ? PALETTE.kitchenFloor : PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = state.stageIndex === 2 ? '#8a5a2e' : PALETTE.groundTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // Scrolling ground detail: grass tufts outside, floorboards in the kitchen.
    const offset = (state.distance * 26) % 64;
    ctx.strokeStyle = state.stageIndex === 2 ? 'rgba(43, 29, 18, 0.5)' : 'rgba(43, 29, 18, 0.45)';
    ctx.lineWidth = 3;
    for (let x = -offset; x < FIELD.width + 64; x += 64) {
      if (state.stageIndex === 2) {
        ctx.beginPath();
        ctx.moveTo(x, FIELD.groundY + 10);
        ctx.lineTo(x, FIELD.height);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(x, FIELD.groundY + 26);
        ctx.lineTo(x + 8, FIELD.groundY + 12);
        ctx.moveTo(x + 14, FIELD.groundY + 26);
        ctx.lineTo(x + 20, FIELD.groundY + 14);
        ctx.stroke();
      }
    }
    // A fence line trotting past in the farmyard.
    if (state.stageIndex === 0) {
      ctx.fillStyle = PALETTE.wood;
      const fenceOffset = (state.distance * 26) % 180;
      for (let x = -fenceOffset; x < FIELD.width + 180; x += 180) {
        ctx.fillRect(x, FIELD.groundY - 58, 10, 58);
        ctx.fillRect(x + 90, FIELD.groundY - 58, 10, 58);
      }
      ctx.fillRect(0, FIELD.groundY - 52, FIELD.width, 8);
      ctx.fillRect(0, FIELD.groundY - 30, FIELD.width, 8);
    }
  }

  function drawHaystack(stack, front) {
    const x = stack.x;
    const baseY = FIELD.groundY;
    if (!front) {
      ctx.fillStyle = PALETTE.hayDark;
      ctx.beginPath();
      ctx.ellipse(x + stack.width / 2, baseY - 8, stack.width / 2 + 6, stack.height, 0, Math.PI, 0);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + stack.width / 2, baseY - stack.height * 2 - 10, x + stack.width, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 2;
    for (let index = 0; index < 5; index += 1) {
      const t = (index + 1) / 6;
      ctx.beginPath();
      ctx.moveTo(x + stack.width * t, baseY - 6);
      ctx.quadraticCurveTo(x + stack.width * t + 8, baseY - stack.height * t * 1.4, x + stack.width * t + 2, baseY - stack.height * 1.2 * t - 8);
      ctx.stroke();
    }
  }

  function drawObstacle(obstacle) {
    const x = obstacle.x;
    const top = FIELD.groundY - obstacle.height;
    if (obstacle.kind === 'bale') {
      ctx.fillStyle = PALETTE.hayDark;
      ctx.beginPath();
      ctx.arc(x + obstacle.width / 2, top + obstacle.height / 2, obstacle.width / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.arc(x + obstacle.width / 2, top + obstacle.height / 2, obstacle.width / 2 - 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.hayDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + obstacle.width / 2, top + obstacle.height / 2, obstacle.width / 2 - 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + obstacle.width / 2, top + obstacle.height / 2, obstacle.width / 2 - 28, 0, Math.PI * 2);
      ctx.stroke();
    } else if (obstacle.kind === 'fence') {
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(x, top, 8, obstacle.height);
      ctx.fillRect(x + obstacle.width - 8, top, 8, obstacle.height);
      ctx.fillStyle = PALETTE.woodLight;
      ctx.fillRect(x, top + 8, obstacle.width, 10);
      ctx.fillRect(x, top + 32, obstacle.width, 10);
    } else if (obstacle.kind === 'pumpkin') {
      ctx.fillStyle = '#d2691e';
      ctx.beginPath();
      ctx.ellipse(x + obstacle.width / 2, top + obstacle.height / 2 + 4, obstacle.width / 2, obstacle.height / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a0522d';
      ctx.lineWidth = 3;
      for (let index = -1; index <= 1; index += 1) {
        ctx.beginPath();
        ctx.ellipse(x + obstacle.width / 2 + index * 12, top + obstacle.height / 2 + 4, 10, obstacle.height / 2 - 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = PALETTE.cornHusk;
      ctx.fillRect(x + obstacle.width / 2 - 4, top - 8, 8, 12);
    } else if (obstacle.kind === 'oven') {
      ctx.fillStyle = PALETTE.ovenBody;
      roundRect(ctx, x, top, obstacle.width, obstacle.height, 8);
      ctx.fill();
      ctx.fillStyle = '#565664';
      roundRect(ctx, x + 8, top + 10, obstacle.width - 16, 26, 4);
      ctx.fill();
      ctx.fillStyle = PALETTE.ovenGlow;
      roundRect(ctx, x + 12, top + 46, obstacle.width - 24, 52, 6);
      ctx.fill();
      ctx.fillStyle = PALETTE.ovenFire;
      ctx.beginPath();
      ctx.moveTo(x + 22, top + 92);
      ctx.quadraticCurveTo(x + 34, top + 58, x + 48, top + 92);
      ctx.quadraticCurveTo(x + 62, top + 58, x + 74, top + 92);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2b2b33';
      ctx.fillRect(x + obstacle.width / 2 - 4, top - 26, 8, 26);
      ctx.fillStyle = PALETTE.ovenFire;
      ctx.beginPath();
      ctx.arc(x + obstacle.width / 2, top - 30, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCorn(corn) {
    const bob = Math.sin(corn.bob) * 4;
    const x = corn.x;
    const y = corn.y + bob;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 5);
    ctx.fillStyle = corn.golden ? '#ffe066' : PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9a521';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(-4, 8);
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 10);
    ctx.moveTo(4, -8);
    ctx.lineTo(4, 8);
    ctx.stroke();
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(-8, 8);
    ctx.quadraticCurveTo(-14, 18, -6, 16);
    ctx.moveTo(8, 8);
    ctx.quadraticCurveTo(14, 18, 6, 16);
    ctx.fill();
    ctx.restore();
    if (corn.golden) {
      ctx.fillStyle = 'rgba(255, 224, 102, 0.9)';
      ctx.beginPath();
      ctx.arc(x - 12, y - 14, 2.5, 0, Math.PI * 2);
      ctx.arc(x + 12, y - 10, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawKnife(knife) {
    ctx.save();
    ctx.translate(knife.x + knife.width / 2, knife.y + knife.height / 2);
    ctx.rotate(knife.spin);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-26, -5);
    ctx.lineTo(8, -6);
    ctx.lineTo(26, 0);
    ctx.lineTo(8, 6);
    ctx.lineTo(-26, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    roundRect(ctx, -30, -6, 12, 12, 3);
    ctx.fill();
    ctx.restore();
    // A warning label so the player knows at a glance how to beat this knife.
    const label = knife.high ? 'DUCK!' : 'JUMP!';
    ctx.font = `bold 17px ${FONT}`;
    const labelWidth = ctx.measureText(label).width + 16;
    const labelX = knife.x + knife.width / 2 - labelWidth / 2;
    ctx.fillStyle = 'rgba(43, 29, 18, 0.85)';
    roundRect(ctx, labelX, knife.y - 30, labelWidth, 22, 11);
    ctx.fill();
    ctx.fillStyle = knife.high ? '#ffd97a' : '#ff8a7a';
    ctx.textAlign = 'center';
    ctx.fillText(label, knife.x + knife.width / 2, knife.y - 14);
  }

  /** The farmer, running in from the left; the closer his catch meter, the closer he is. */
  function drawFarmer(state) {
    const gap = FARMER.farGap - (FARMER.farGap - FARMER.nearGap) * (state.farmerMeter / 100);
    const x = state.turkey.x - gap;
    if (x < -140) return;
    const baseY = FIELD.groundY;
    const run = state.turkey.runPhase * 1.15;
    const bob = Math.abs(Math.sin(run)) * 5;
    const windup = state.farmer.windup > 0;
    ctx.save();
    ctx.translate(x, baseY - bob);
    // Legs, pumping.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -58);
    ctx.lineTo(-14 + Math.sin(run) * 16, 0);
    ctx.moveTo(0, -58);
    ctx.lineTo(14 - Math.sin(run) * 16, 0);
    ctx.stroke();
    // Overalls and shirt.
    ctx.fillStyle = PALETTE.farmerOveralls;
    roundRect(ctx, -24, -118, 48, 64, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, -26, -118, 52, 26, 8);
    ctx.fill();
    // Pitchfork arm, or the knife-throwing arm when winding up.
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(20, -104);
    if (windup) ctx.lineTo(52, -150);
    else ctx.lineTo(38, -88 + Math.sin(run) * 6);
    ctx.stroke();
    if (windup) {
      ctx.save();
      ctx.translate(52, -150);
      ctx.rotate(-0.5);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.fillRect(-4, -26, 8, 26);
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(-5, -2, 10, 10);
      ctx.restore();
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `bold 26px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('!', 52, -168);
    } else {
      ctx.strokeStyle = '#8a6a3b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(38, -88 + Math.sin(run) * 6);
      ctx.lineTo(58, -140);
      ctx.stroke();
      ctx.strokeStyle = '#c9ced6';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(58, -140);
      ctx.lineTo(50, -158);
      ctx.moveTo(58, -140);
      ctx.lineTo(58, -160);
      ctx.moveTo(58, -140);
      ctx.lineTo(66, -158);
      ctx.stroke();
    }
    // Head, beard, hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(2, -138, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e0d0';
    ctx.beginPath();
    ctx.arc(4, -126, 13, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(2, -152, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-14, -172, 32, 22);
    ctx.fillStyle = '#2b1d12';
    ctx.beginPath();
    ctx.arc(8, -138, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** The turkey: fanned tail, plump body, wattle and snood, legs mid-stride. */
  function drawTurkey(state) {
    const turkey = state.turkey;
    const x = turkey.x;
    const feetY = turkey.feetY;
    const ducking = turkey.ducking || turkey.hidden;
    const flash = turkey.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
    if (flash) ctx.globalAlpha = 0.35;
    const legSwing = Math.sin(turkey.runPhase) * 14;
    const squash = ducking ? 0.62 : 1;
    ctx.save();
    ctx.translate(x, feetY);
    ctx.scale(1, squash);
    // Legs.
    ctx.strokeStyle = PALETTE.leg;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    if (turkey.grounded) {
      ctx.beginPath();
      ctx.moveTo(-8, -26);
      ctx.lineTo(-8 + legSwing, 0);
      ctx.moveTo(8, -26);
      ctx.lineTo(8 - legSwing, 0);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-8, -26);
      ctx.lineTo(-16, -6);
      ctx.moveTo(8, -26);
      ctx.lineTo(16, -10);
      ctx.stroke();
    }
    // Fanned tail feathers.
    for (let index = 0; index < 5; index += 1) {
      const angle = (-0.9 + index * 0.45) - Math.PI / 2;
      const length = 52 - Math.abs(index - 2) * 6;
      ctx.save();
      ctx.translate(-26, -52);
      ctx.rotate(angle + Math.PI / 2);
      ctx.fillStyle = PALETTE.tail[index];
      ctx.beginPath();
      ctx.ellipse(0, -length / 2, 11, length / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body and wing.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, -40, 34, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyBelly;
    ctx.beginPath();
    ctx.ellipse(8, -32, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(-4, -38, 18, 12, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Head, beak, wattle, snood.
    ctx.fillStyle = PALETTE.head;
    ctx.beginPath();
    ctx.arc(28, -72, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b1d12';
    ctx.beginPath();
    ctx.arc(32, -75, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(38, -74);
    ctx.lineTo(50, -70);
    ctx.lineTo(38, -66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(34, -60, 5, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.snood;
    ctx.beginPath();
    ctx.ellipse(40, -82, 3, 7, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
    if (turkey.hidden) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('HIDDEN…', x, feetY - 100);
    }
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.colour;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHearts(x, y, lives) {
    for (let index = 0; index < 3; index += 1) {
      const hx = x + index * 34;
      ctx.fillStyle = index < lives ? '#ff5d4a' : 'rgba(255, 246, 232, 0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, y + 8);
      ctx.bezierCurveTo(hx - 12, y - 4, hx - 4, y - 12, hx, y - 4);
      ctx.bezierCurveTo(hx + 4, y - 12, hx + 12, y - 4, hx, y + 8);
      ctx.fill();
    }
  }

  function drawHud(state, best) {
    // Top bar.
    ctx.fillStyle = 'rgba(43, 29, 18, 0.72)';
    roundRect(ctx, 16, 14, FIELD.width - 32, 62, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 24px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${state.score}`, 34, 40);
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, 34, 66);
    ctx.textAlign = 'center';
    const stage = STAGES[state.stageIndex];
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(stage.name.toUpperCase(), FIELD.width / 2, 40);
    const progress = Math.min(1, state.distance / GOAL_METRES);
    ctx.fillStyle = 'rgba(255, 246, 232, 0.25)';
    roundRect(ctx, FIELD.width / 2 - 130, 50, 260, 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.safe;
    roundRect(ctx, FIELD.width / 2 - 130, 50, 260 * progress, 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText('FOREST GATE', FIELD.width / 2 + 150, 60);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText(`${Math.floor(state.distance)} m`, FIELD.width - 34, 40);
    drawHearts(FIELD.width - 140, 52, state.lives);
    // Farmer meter: how close the chase is.
    const meterX = 34;
    const meterY = 92;
    ctx.fillStyle = 'rgba(43, 29, 18, 0.72)';
    roundRect(ctx, meterX - 10, meterY - 8, 250, 34, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('FARMER', meterX, meterY + 14);
    ctx.fillStyle = 'rgba(255, 246, 232, 0.25)';
    roundRect(ctx, meterX + 78, meterY, 150, 14, 7);
    ctx.fill();
    ctx.fillStyle = state.farmerMeter > 70 ? PALETTE.danger : PALETTE.corn;
    roundRect(ctx, meterX + 78, meterY, 150 * (state.farmerMeter / 100), 14, 7);
    ctx.fill();
    if (state.farmerMeter > 70) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `bold 20px ${FONT}`;
      ctx.fillText('HE IS CLOSE!', meterX + 240, meterY + 15);
    }
  }

  function drawPanel(x, y, width, height) {
    ctx.fillStyle = 'rgba(43, 29, 18, 0.88)';
    roundRect(ctx, x, y, width, height, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, width, height, 18);
    ctx.stroke();
  }

  function drawTitle(state, best) {
    drawPanel(290, 96, 700, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.corn;
    ctx.font = `bold 76px ${FONT}`;
    ctx.fillText('TURKEY', 640, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('ESCAPE', 640, 268);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', 640, 310);
    ctx.fillText('Run the farm, dodge the oven and the knives — reach the forest gate!', 640, 340);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText('← → / A D  move   ·   SPACE / click  jump (×2 = double jump)', 640, 392);
    ctx.fillText('↓ / S / hold  duck & hide   ·   corn = points   ·   P pause   ·   M mute', 640, 422);
    ctx.fillStyle = PALETTE.corn;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO RUN', 640, 476);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `19px ${FONT}`;
      ctx.fillText(`Best score: ${best}`, 640, 506);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawPanel(440, 250, 400, 180);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText('PAUSED', 640, 320);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('Press P or click to keep running', 640, 362);
    ctx.fillText('The farmer waits for no turkey.', 640, 392);
  }

  function drawOver(state, best) {
    const escaped = state.escaped;
    ctx.fillStyle = 'rgba(20, 12, 6, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawPanel(330, 120, 620, 420);
    ctx.textAlign = 'center';
    if (escaped) {
      ctx.fillStyle = PALETTE.safe;
      ctx.font = `bold 64px ${FONT}`;
      ctx.fillText('ESCAPED!', 640, 210);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `22px ${FONT}`;
      ctx.fillText('The turkey slipped through the forest gate', 640, 256);
      ctx.fillText('and Thanksgiving dinner is cancelled.', 640, 288);
    } else {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `bold 64px ${FONT}`;
      ctx.fillText('CAUGHT!', 640, 210);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `22px ${FONT}`;
      ctx.fillText('The farmer got his turkey after all.', 640, 256);
      ctx.fillText('Next year, run faster — and hide better.', 640, 288);
    }
    ctx.fillStyle = PALETTE.corn;
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText(`SCORE ${state.score}`, 640, 352);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `21px ${FONT}`;
    ctx.fillText(`Distance ${Math.floor(state.distance)} m  ·  Best ${Math.max(best, state.score)}`, 640, 392);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO RUN AGAIN', 640, 468);
  }

  function drawForestGate(state) {
    // The gate waits at the end of the run: draw it when the turkey is nearly there.
    if (state.distance < GOAL_METRES - 90) return;
    const approach = Math.min(1, (state.distance - (GOAL_METRES - 90)) / 90);
    const x = FIELD.width - 120 + (1 - approach) * 500;
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(x, FIELD.groundY - 190, 18, 190);
    ctx.fillRect(x + 130, FIELD.groundY - 190, 18, 190);
    ctx.fillStyle = PALETTE.woodLight;
    ctx.fillRect(x - 10, FIELD.groundY - 200, 168, 22);
    ctx.fillStyle = PALETTE.safe;
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('FREEDOM', x + 74, FIELD.groundY - 210);
    ctx.fillStyle = PALETTE.cornHusk;
    for (let index = 0; index < 6; index += 1) {
      ctx.beginPath();
      ctx.arc(x - 30 - index * 8, FIELD.groundY - 30 - hash(index) * 120, 26, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function draw(state, screen, best) {
    drawSky(state);
    drawGround(state);
    drawForestGate(state);
    for (const stack of state.haystacks) drawHaystack(stack, false);
    for (const corn of state.corns) drawCorn(corn);
    for (const obstacle of state.obstacles) drawObstacle(obstacle);
    for (const knife of state.knives) drawKnife(knife);
    drawFarmer(state);
    drawTurkey(state);
    if (state.turkey.hidden) {
      for (const stack of state.haystacks) {
        if (stack.x < state.turkey.x + 60 && stack.x + stack.width > state.turkey.x - 60) drawHaystack(stack, true);
      }
    }
    drawParticles(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
