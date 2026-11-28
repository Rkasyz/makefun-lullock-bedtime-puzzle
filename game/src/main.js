// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), the hum follows
// the dimming, and the renderer paints what is there. The session moves between
// four screens: title, play, breathing and goodnight.
//
// ?seed=N fixes the night sky. ?shot=start|mid|breathe (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_COMPLETE, EVENT_SETTLE } from './world.js';
import { ACTION_AGAIN, ACTION_CONFIRM, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
// A read-only handle for local play-testing (screen, settled count, brightness).
window.__lullock = world;
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    // One frame's confirm and drag are spent on the first step, never replayed.
    let confirm = (actions & ACTION_CONFIRM) !== 0 || (actions & ACTION_AGAIN) !== 0;
    let drag = input.takeDrag();
    while (accumulator >= STEP) {
      const events = world.step(STEP, input.direction(), drag, confirm);
      drag = 0;
      confirm = false;
      if (events & EVENT_SETTLE) {
        audio.chime();
        announce(`A crescent settles. ${world.state.settled} of 7 rest on the moon.`);
      }
      if (events & EVENT_COMPLETE) announce('The moon is whole. Breathe in… and out.');
      audio.setHush(world.hush());
      accumulator -= STEP;
    }
    renderer.draw(world);
  }

  // The hum starts on the first gesture, as browsers require.
  window.addEventListener('pointerdown', () => audio.start(), { once: true });
  window.addEventListener('keydown', () => audio.start(), { once: true });

  // Leaving the tab quiets nothing: the night simply waits for the player.
  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
