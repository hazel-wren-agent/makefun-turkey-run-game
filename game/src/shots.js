// The screenshot scenes behind ?shot=start|play|end. Each plays the real rules forward from a
// fresh world, steered by an autopilot that reads the nearest hazard and jumps or ducks it, so
// the frame is what a real run looks like and the same seed always gives the same frame.
// The play scene's pilot is sharp; the end scene's pilot gives up after a while — it stops
// dodging, stumbles, and the farmer closes in, as a tired player's run ends.

import { ESCAPE_M, OBSTACLE, STEP, TURKEY } from './config.js';
import {
  EVENT_CAUGHT, EVENT_ESCAPED, KIND_FENCE, KIND_HAY, KIND_KNIFE_HIGH, KIND_KNIFE_LOW, KIND_OVEN,
} from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_STEPS = 4 / STEP;
const PLAY_SECONDS = 15;
const END_LIMIT_SECONDS = 240;

/** The control the autopilot asks for this step, given the hazards ahead (pickups ignored). */
function pilotControl(state, sharp) {
  const t = state.turkey;
  const hazards = [];
  for (const ob of state.obstacles) {
    if (ob.done || ob.passed) continue;
    if (ob.kind === 'corn' || ob.kind === 'pumpkin') continue;
    if (ob.x + OBSTACLE[ob.kind].width <= TURKEY.x) continue; // already behind the turkey
    hazards.push(ob);
  }
  hazards.sort((a, b) => a.x - b.x);
  const control = { jumpPressed: false, duck: false };
  const nearest = hazards[0];
  if (!nearest) return control;
  const gapPx = nearest.x - (TURKEY.x + TURKEY.width);
  // Jump late enough that the turkey is still high when the obstacle's tail passes under it:
  // the whole obstacle must cross the turkey's span inside one jump's safe window.
  const reactPx = sharp ? 165 : 110;
  if (nearest.kind === KIND_KNIFE_HIGH) {
    // Duck under it — and if caught mid-jump, ducking drops the turkey back to the ground fast.
    control.duck = gapPx < 320 && gapPx > -70;
  } else if (nearest.kind === KIND_KNIFE_LOW) {
    if (gapPx < reactPx + 40 && gapPx > 0 && t.grounded) control.jumpPressed = true;
  } else if (nearest.kind === KIND_HAY || nearest.kind === KIND_FENCE || nearest.kind === KIND_OVEN) {
    if (gapPx < reactPx && gapPx > 0) {
      if (t.grounded) control.jumpPressed = true;
      // Falling toward a second hazard close behind the first: flap again to stay up.
      else if (sharp && t.jumps === 1 && state.turkey.vy < 0 && gapPx < 170) control.jumpPressed = true;
    }
    // The oven is tall: a second flap near its face gets the turkey cleanly over.
    if (nearest.kind === KIND_OVEN && !t.grounded && t.jumps === 1 && gapPx < 120 && gapPx > 20) {
      control.jumpPressed = true;
    }
  }
  return control;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_STEPS; i += 1) world.step(STEP, { jumpPressed: false, duck: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    const steps = Math.floor(PLAY_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      world.step(STEP, pilotControl(world.state, true), false);
      if (world.state.status !== 'running') break;
    }
    // If the sharp pilot somehow finished or fell, the play frame still shows a live run.
    if (world.state.status !== 'running') {
      world.reset();
      for (let i = 0; i < Math.floor(9 / STEP); i += 1) world.step(STEP, pilotControl(world.state, true), false);
    }
    // Hold the frame a few seconds longer if needed, until the shot is rich: a ground hazard
    // in mid-field and company on the field, so the still shows the game being played.
    const rich = () => {
      let groundHazard = false;
      let onField = 0;
      for (const ob of world.state.obstacles) {
        if (ob.done || ob.passed) continue;
        onField += 1;
        if ((ob.kind === KIND_HAY || ob.kind === KIND_FENCE || ob.kind === KIND_OVEN) && ob.x > 480 && ob.x < 1150) groundHazard = true;
      }
      return groundHazard && onField >= 2;
    };
    for (let i = 0; i < Math.floor(7 / STEP) && world.state.status === 'running' && !rich(); i += 1) {
      world.step(STEP, pilotControl(world.state, true), false);
    }
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  // end: the sharp pilot runs well past halfway, then tires and stops reacting.
  const limit = Math.floor(END_LIMIT_SECONDS / STEP);
  let events = 0;
  for (let i = 0; i < limit; i += 1) {
    const tired = world.state.distanceM > ESCAPE_M * 0.45;
    events = world.step(STEP, tired ? { jumpPressed: false, duck: false } : pilotControl(world.state, true), false);
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
  }
  return { screen: SCREEN_OVER, best: Math.floor(world.state.score) };
}
