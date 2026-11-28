// The puzzle's rules and state, with no drawing and no browser in it: one slow
// ring of seven crescent shards turning around a moon. The player steers the
// ring until the glowing shard meets the notch at the top, then settles it.
// Each settled shard dims the night one step and quiets the hum one step.
// When the seventh settles, the session closes on a slow breathing cue.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can react without the world knowing about screens or sound.

import {
  BREATH,
  BREATH_LEAD_IN,
  DIM,
  DRAG_TURNS,
  DRIFT,
  FIELD,
  HUSH,
  MOON,
  RING,
  SETTLE_TOLERANCE,
  SHARDS,
  STEER_EASE,
  STEER_SPEED,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHE = 'breathe';
export const SCREEN_DONE = 'done';

export const EVENT_SETTLE = 1;
export const EVENT_COMPLETE = 2;
export const EVENT_BREATH_DONE = 4;

/** The notch sits at the top of the moon, where a shard is settled. */
export const NOTCH_ANGLE = -Math.PI / 2;

/** Where a settled shard rests on the moon's rim, spread across its upper arc. */
function slotAngle(index) {
  return -Math.PI + ((index + 0.5) / SHARDS) * Math.PI;
}

function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

export function createWorld(random) {
  const stars = [];
  for (let index = 0; index < 110; index += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * 560,
      radius: 0.6 + random() * 1.5,
      phase: random() * Math.PI * 2,
    });
  }

  const shards = [];
  for (let index = 0; index < SHARDS; index += 1) {
    shards.push({
      home: (index / SHARDS) * Math.PI * 2,
      settled: false,
    });
  }

  const state = {
    screen: SCREEN_TITLE,
    stars,
    shards,
    ringAngle: 0,
    ringSpeed: 0,
    active: 0,
    settled: 0,
    elapsed: 0,
    breathTime: 0,
  };

  function reset() {
    state.screen = SCREEN_TITLE;
    state.ringAngle = 0;
    state.ringSpeed = 0;
    state.active = 0;
    state.settled = 0;
    state.elapsed = 0;
    state.breathTime = 0;
    for (const shard of shards) shard.settled = false;
  }

  /** 1 at the bright opening, DIM.dark at the dim end. */
  function brightness() {
    return DIM.bright - (DIM.bright - DIM.dark) * (state.settled / SHARDS);
  }

  /** 1 at the opening hum, near 0 when the night is quiet. */
  function hush() {
    return HUSH.loud - (HUSH.loud - HUSH.quiet) * (state.settled / SHARDS);
  }

  /** The active shard's angle on the ring, and how far it is from the notch. */
  function activeError() {
    const shard = shards[state.active];
    if (!shard) return 0;
    return wrapAngle(state.ringAngle + shard.home - NOTCH_ANGLE);
  }

  /** Where the breathing cue is: lead-in, then slow breaths, then rest. */
  function breath() {
    const total = BREATH.breaths * (BREATH.inSeconds + BREATH.outSeconds);
    const t = state.breathTime - BREATH_LEAD_IN;
    if (t < 0) return { kind: 'lead', breath: 0, phase: 0 };
    if (t >= total) return { kind: 'rest', breath: BREATH.breaths, phase: 1 };
    const cycle = BREATH.inSeconds + BREATH.outSeconds;
    const index = Math.floor(t / cycle);
    const within = t - index * cycle;
    if (within < BREATH.inSeconds) {
      return { kind: 'in', breath: index + 1, phase: within / BREATH.inSeconds };
    }
    return { kind: 'out', breath: index + 1, phase: (within - BREATH.inSeconds) / BREATH.outSeconds };
  }

  function settleActive() {
    const shard = shards[state.active];
    if (!shard || Math.abs(activeError()) > SETTLE_TOLERANCE) return 0;
    shard.settled = true;
    state.settled += 1;
    let events = EVENT_SETTLE;
    const next = shards.findIndex((s) => !s.settled);
    state.active = next === -1 ? -1 : next;
    if (state.settled >= SHARDS) {
      state.screen = SCREEN_BREATHE;
      state.breathTime = 0;
      events |= EVENT_COMPLETE;
    }
    return events;
  }

  /**
   * One fixed step. `steer` is -1, 0 or 1; `drag` is the sideways drag in pixels
   * since the last step; `confirm` settles the glowing shard when it is aligned.
   */
  function step(dt, steer, drag, confirm) {
    let events = 0;
    state.elapsed += dt;

    if (state.screen === SCREEN_TITLE) {
      state.ringAngle += DRIFT * 0.5 * dt;
      if (confirm) state.screen = SCREEN_PLAY;
      return 0;
    }
    if (state.screen === SCREEN_BREATHE) {
      state.breathTime += dt;
      state.ringAngle += DRIFT * 0.3 * dt;
      const total = BREATH_LEAD_IN + BREATH.breaths * (BREATH.inSeconds + BREATH.outSeconds);
      if (state.breathTime >= total) {
        state.screen = SCREEN_DONE;
        events |= EVENT_BREATH_DONE;
      }
      return events;
    }
    if (state.screen === SCREEN_DONE) {
      state.ringAngle += DRIFT * 0.3 * dt;
      if (confirm) reset();
      return 0;
    }

    // Play: the ring drifts on its own and eases toward the steered turn.
    const target = DRIFT + steer * STEER_SPEED;
    state.ringSpeed += (target - state.ringSpeed) * Math.min(1, STEER_EASE * dt);
    state.ringAngle += state.ringSpeed * dt;
    state.ringAngle += (drag / FIELD.width) * DRAG_TURNS;
    if (confirm) events |= settleActive();
    return events;
  }

  reset();
  return {
    state,
    reset,
    step,
    brightness,
    hush,
    activeError,
    breath,
    slotAngle,
    ringPoint(index) {
      const shard = shards[index];
      const angle = state.ringAngle + shard.home;
      return {
        x: MOON.x + Math.cos(angle) * RING.radius,
        y: MOON.y + Math.sin(angle) * RING.radius,
        angle,
      };
    },
    moonPoint(index) {
      const angle = slotAngle(index);
      return {
        x: MOON.x + Math.cos(angle) * (MOON.radius - 6),
        y: MOON.y + Math.sin(angle) * (MOON.radius - 6),
        angle,
      };
    },
  };
}
