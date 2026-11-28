// Lullock tuning: every number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The moon the shards belong to, and the ring they ride on. */
export const MOON = { x: 640, y: 330, radius: 150 };
export const RING = { radius: 268 };

/** One shard per notch: seven crescents to settle before the breathing cue. */
export const SHARDS = 7;

/** How close, in radians, the glowing shard must be to the notch to settle. */
export const SETTLE_TOLERANCE = 0.14;

/** The ring's own drift: it never sits still, it only ever turns slowly. */
export const DRIFT = 0.055;

/** The fastest the player's steering ever turns the ring, radians per second. */
export const STEER_SPEED = 0.5;

/** How quickly the ring's turn eases toward the steered speed. */
export const STEER_EASE = 4.5;

/** Dragging across the whole field turns the ring by this many radians. */
export const DRAG_TURNS = 2.4;

/** Light and sound fall one step per settled shard, from bright to dim. */
export const DIM = { bright: 1.0, dark: 0.42 };
export const HUSH = { loud: 0.055, quiet: 0.008 };

/** The closing breathing cue: seconds in, seconds out, and how many breaths. */
export const BREATH = { inSeconds: 4, outSeconds: 6, breaths: 3 };

/** A short hush between the last shard settling and the first breath. */
export const BREATH_LEAD_IN = 1.4;

export const PALETTE = {
  skyTop: [16, 20, 46],
  skyBottom: [38, 34, 72],
  star: '#dfe6ff',
  moon: '#f4ead2',
  moonShade: '#d9c9a3',
  ring: '#5d5a86',
  shard: '#ffe9b0',
  shardGlow: '#fff3cf',
  notch: '#9fe8d8',
  text: '#efe9dc',
  muted: '#a9a4c4',
  hint: '#cfe8dd',
  breath: '#f7efdd',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
