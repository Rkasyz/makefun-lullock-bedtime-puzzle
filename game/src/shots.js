// The screenshot scenes behind ?shot=start|mid|breathe. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (turn the ring toward the glowing shard's notch, settle it
// when it is aligned), so each frame is what a real session looks like and the
// same seed always gives the same frame.

import { STEP } from './config.js';
import { SCREEN_BREATHE, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const START_SECONDS = 6;
const MID_SECONDS = 240;
const BREATHE_SECONDS = 12;

/** Steer the ring toward the active shard's notch, settle when aligned. */
function autopilot(world) {
  const error = world.activeError();
  if (Math.abs(error) <= 0.1) return { steer: 0, drag: 0, confirm: true };
  // The error grows with the ring's angle, so steer against its sign.
  return { steer: error > 0 ? -1 : 1, drag: 0, confirm: false };
}

/**
 * Set `world` to the named scene (start, mid or breathe; any other name is start).
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'mid' && name !== 'breathe') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, 0, false);
    return;
  }
  // Begin the session, then let the autopilot settle shards.
  world.step(STEP, 0, 0, true);
  const settledTarget = name === 'breathe' ? 7 : 4;
  const limit = MID_SECONDS / STEP;
  for (let index = 0; index < limit; index += 1) {
    if (world.state.screen !== SCREEN_PLAY) break;
    if (world.state.settled >= settledTarget) break;
    const move = autopilot(world);
    world.step(STEP, move.steer, move.drag, move.confirm);
  }
  if (name === 'breathe' && world.state.screen === SCREEN_BREATHE) {
    for (let index = 0; index < BREATHE_SECONDS / STEP; index += 1) {
      if (world.state.screen !== SCREEN_BREATHE) break;
      world.step(STEP, 0, 0, false);
    }
  }
}

export { SCREEN_BREATHE, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE };
