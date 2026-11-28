// The Turkey Run simulation: a turkey sprinting for the forest gate 1,000 m away, the farmer
// forever a few metres behind. The turkey jumps hay bales, fences and the dreaded oven, ducks
// the farmer's flying carving knives (or leaps them), grabs corn and pumpkins, and loses ground
// every time it stumbles: three lost hearts, or a farmer gap of zero, and it is caught. All
// rules live here; input.js gathers intent, render.js only draws what this state says.

import {
  ESCAPE_M, FARMER, FIELD, HEARTS, OBSTACLE, PX_PER_M, SCORE, SCROLL, SPAWN, TURKEY,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_CAUGHT = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_COLLECT = 8;
export const EVENT_NEAR = 16;

export const KIND_HAY = 'hay';
export const KIND_FENCE = 'fence';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE_HIGH = 'knifeHigh';
export const KIND_KNIFE_LOW = 'knifeLow';
export const KIND_CORN = 'corn';
export const KIND_PUMPKIN = 'pumpkin';

const HAZARDS = new Set([KIND_HAY, KIND_FENCE, KIND_OVEN, KIND_KNIFE_HIGH, KIND_KNIFE_LOW]);

/** Vertical band a knife occupies, as [bottom, top] in px above the ground line. */
function knifeBand(kind) {
  const spec = OBSTACLE[kind];
  const bottom = kind === KIND_KNIFE_HIGH ? 58 : 10;
  return { bottom, top: bottom + spec.height };
}

export function createWorld(random) {
  const state = {
    status: 'running',
    time: 0,
    distanceM: 0,
    score: 0,
    hearts: HEARTS,
    farmerGapM: FARMER.startGapM,
    speed: SCROLL.startSpeed,
    scrollX: 0,
    turkey: {
      heightAbove: 0,
      vy: 0,
      grounded: true,
      ducking: false,
      jumps: 0,
      stumble: 0,
      invulnerable: 0,
    },
    obstacles: [],
    popups: [],
    stats: { corn: 0, pumpkins: 0, nearMisses: 0, dodged: 0 },
  };
  let spawnInPx = 620;

  function reset() {
    state.status = 'running';
    state.time = 0;
    state.distanceM = 0;
    state.score = 0;
    state.hearts = HEARTS;
    state.farmerGapM = FARMER.startGapM;
    state.speed = SCROLL.startSpeed;
    state.scrollX = 0;
    state.turkey.heightAbove = 0;
    state.turkey.vy = 0;
    state.turkey.grounded = true;
    state.turkey.ducking = false;
    state.turkey.jumps = 0;
    state.turkey.stumble = 0;
    state.turkey.invulnerable = 0;
    state.obstacles.length = 0;
    state.popups.length = 0;
    state.stats.corn = 0;
    state.stats.pumpkins = 0;
    state.stats.nearMisses = 0;
    state.stats.dodged = 0;
    spawnInPx = 620;
  }

  function popup(x, y, text) {
    state.popups.push({ x, y, text, age: 0 });
  }

  function spawn() {
    const roll = random.next();
    const x = FIELD.width + 90;
    if (roll < 0.16) {
      // A snack instead of a hazard: corn at ground level or floating on the jump arc.
      const airy = random.chance(0.45);
      state.obstacles.push({ kind: KIND_CORN, x, lift: airy ? random.range(64, 120) : 0, passed: false, done: false, near: false });
      return;
    }
    if (roll < 0.21) {
      state.obstacles.push({ kind: KIND_PUMPKIN, x, lift: 0, passed: false, done: false, near: false });
      return;
    }
    // Hazards, weighted: the oven grows commoner the deeper the run goes.
    const ovenWeight = 0.13 + Math.min(0.1, state.distanceM / ESCAPE_M * 0.1);
    const pick = random.next();
    let kind = KIND_HAY;
    if (pick < ovenWeight) kind = KIND_OVEN;
    else if (pick < ovenWeight + 0.24) kind = KIND_FENCE;
    else if (pick < ovenWeight + 0.46) kind = KIND_KNIFE_HIGH;
    else if (pick < ovenWeight + 0.62) kind = KIND_KNIFE_LOW;
    state.obstacles.push({ kind, x, lift: 0, passed: false, done: false, near: false });
  }

  function turkeyBox() {
    const t = state.turkey;
    const height = t.ducking && t.grounded ? TURKEY.duckHeight : TURKEY.standHeight;
    return {
      left: TURKEY.x + 8,
      right: TURKEY.x + TURKEY.width - 6,
      bottom: t.heightAbove,
      top: t.heightAbove + height,
    };
  }

  /** Clearance in px between the turkey and a hazard it is currently alongside; <0 means a hit. */
  function clearance(ob, box) {
    if (ob.kind === KIND_KNIFE_HIGH || ob.kind === KIND_KNIFE_LOW) {
      const band = knifeBand(ob.kind);
      if (box.top <= band.bottom) return band.bottom - box.top; // passed underneath
      if (box.bottom >= band.top) return box.bottom - band.top; // sailed over it
      return -1;
    }
    // Ground hazards are cleared from above only.
    return box.bottom - OBSTACLE[ob.kind].height;
  }

  function stumble(events, ob, knife) {
    const t = state.turkey;
    ob.done = true;
    state.hearts -= 1;
    state.farmerGapM -= knife ? FARMER.knifeCostM : FARMER.stumbleCostM;
    t.stumble = TURKEY.stumbleSeconds;
    t.invulnerable = TURKEY.invulnerableSeconds;
    t.ducking = false;
    popup(TURKEY.x + 40, 150, knife ? 'SLICED!' : 'OUCH!');
    events |= EVENT_HIT;
    if (state.hearts <= 0 || state.farmerGapM <= 0) {
      state.farmerGapM = Math.max(0, state.farmerGapM);
      state.status = 'caught';
      events |= EVENT_CAUGHT;
    }
    return events;
  }

  function step(dt, control, ambient) {
    state.time += dt;
    let events = 0;

    // Popups always drift and fade, whatever the turkey is doing.
    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      const p = state.popups[i];
      p.age += dt;
      p.y -= 34 * dt;
      if (p.age > 0.9) state.popups.splice(i, 1);
    }

    if (ambient) {
      // Title screen: an easy jog through an empty farm, scenery rolling by.
      state.scrollX += 130 * dt;
      return events;
    }
    if (state.status !== 'running') return events;

    const t = state.turkey;

    // --- the turkey's own motion ---
    if (control.jumpPressed && t.stumble <= 0) {
      if (t.grounded) {
        t.vy = TURKEY.jumpVelocity;
        t.grounded = false;
        t.jumps = 1;
        t.ducking = false;
      } else if (t.jumps < 2) {
        t.vy = TURKEY.doubleJumpVelocity;
        t.jumps = 2;
      }
    }
    t.ducking = Boolean(control.duck) && t.grounded && t.stumble <= 0;
    if (!t.grounded) {
      const gravity = TURKEY.gravity * (control.duck ? 2.1 : 1);
      t.vy -= gravity * dt;
      t.heightAbove += t.vy * dt;
      if (t.heightAbove <= 0) {
        t.heightAbove = 0;
        t.vy = 0;
        t.grounded = true;
        t.jumps = 0;
      }
    }
    if (t.stumble > 0) t.stumble -= dt;
    if (t.invulnerable > 0) t.invulnerable -= dt;

    // --- the run itself ---
    const baseSpeed = Math.min(SCROLL.maxSpeed, SCROLL.startSpeed + state.distanceM * SCROLL.speedPerM);
    state.speed = baseSpeed * (t.stumble > 0 ? 0.45 : 1);
    const metres = (state.speed * dt) / PX_PER_M;
    state.distanceM += metres;
    state.score += metres * SCORE.perMetre;
    state.scrollX += state.speed * dt;
    if (t.stumble <= 0) {
      state.farmerGapM = Math.min(FARMER.maxGapM, state.farmerGapM + FARMER.recoverPerSecond * dt);
    }

    // --- spawning ---
    spawnInPx -= state.speed * dt;
    if (spawnInPx <= 0) {
      spawn();
      const shrink = Math.max(SPAWN.minGapPx, SPAWN.startGapPx - state.distanceM * SPAWN.gapShrinkPerM);
      spawnInPx = shrink + random.range(0, SPAWN.gapJitterPx);
    }

    // --- obstacles: move, collide, pass ---
    const box = turkeyBox();
    for (let i = state.obstacles.length - 1; i >= 0; i -= 1) {
      const ob = state.obstacles[i];
      const spec = OBSTACLE[ob.kind];
      ob.x -= state.speed * dt;
      if (ob.kind === KIND_KNIFE_HIGH || ob.kind === KIND_KNIFE_LOW) ob.x -= 235 * dt;
      if (ob.x + spec.width < -80) {
        state.obstacles.splice(i, 1);
        continue;
      }
      const overlapsX = ob.x < box.right && ob.x + spec.width > box.left;
      if (!ob.done && overlapsX) {
        if (ob.kind === KIND_CORN || ob.kind === KIND_PUMPKIN) {
          const bottom = ob.lift;
          const top = ob.lift + spec.height;
          if (box.top > bottom && box.bottom < top) {
            ob.done = true;
            const points = ob.kind === KIND_CORN ? SCORE.corn : SCORE.pumpkin;
            state.score += points;
            if (ob.kind === KIND_CORN) state.stats.corn += 1;
            else state.stats.pumpkins += 1;
            popup(ob.x, 120, `+${points}`);
            events |= EVENT_COLLECT;
          }
        } else if (t.invulnerable <= 0) {
          const gap = clearance(ob, box);
          if (gap < 0) {
            events = stumble(events, ob, ob.kind === KIND_KNIFE_HIGH || ob.kind === KIND_KNIFE_LOW);
            if (state.status !== 'running') break;
          } else if (gap <= 15) {
            ob.near = true;
          }
        }
      }
      if (!ob.passed && ob.x + spec.width < box.left) {
        ob.passed = true;
        if (HAZARDS.has(ob.kind) && !ob.done) {
          state.stats.dodged += 1;
          if (ob.near) {
            state.stats.nearMisses += 1;
            state.score += SCORE.nearMiss;
            popup(TURKEY.x + 30, 110, `CLOSE! +${SCORE.nearMiss}`);
            events |= EVENT_NEAR;
          }
        }
      }
    }

    if (state.status === 'running' && state.distanceM >= ESCAPE_M) {
      state.status = 'escaped';
      state.score += 250;
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  return { state, reset, step };
}
