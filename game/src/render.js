// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the night colour. Flat shapes, soft glows and canvas text; the whole
// scene is veiled darker as shards settle, so the dimming is one smooth fall.

import { FIELD, FONT, MOON, PALETTE, RING, SETTLE_TOLERANCE, SHARDS } from './config.js';
import { NOTCH_ANGLE, SCREEN_BREATHE, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

function mix(rgb, dark, amount) {
  const out = [];
  for (let index = 0; index < 3; index += 1) {
    out.push(Math.round(rgb[index] + (dark[index] - rgb[index]) * amount));
  }
  return `rgb(${out[0]}, ${out[1]}, ${out[2]})`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  /** A crescent moon shard, its open side turned by `rotation`. */
  function crescent(x, y, radius, rotation, color) {
    const ox = Math.cos(rotation) * radius * 0.55;
    const oy = Math.sin(rotation) * radius * 0.55;
    context.beginPath();
    context.arc(x, y, radius, rotation - 1.15, rotation + 1.15, false);
    context.arc(x + ox, y + oy, radius * 0.82, rotation + 1.15, rotation - 1.15, true);
    context.closePath();
    context.fillStyle = color;
    context.fill();
  }

  function drawSky(brightness, elapsed) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, mix(PALETTE.skyTop, [4, 5, 12], 1 - brightness));
    gradient.addColorStop(1, mix(PALETTE.skyBottom, [8, 7, 18], 1 - brightness));
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawStars(state, brightness) {
    for (const star of state.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.elapsed * 0.4 + star.phase);
      context.globalAlpha = 0.75 * twinkle * brightness;
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoon(world, brightness, breathScale) {
    const radius = MOON.radius * breathScale;
    const glow = context.createRadialGradient(MOON.x, MOON.y, radius * 0.4, MOON.x, MOON.y, radius * 1.9);
    glow.addColorStop(0, `rgba(244, 234, 210, ${0.16 * brightness})`);
    glow.addColorStop(1, 'rgba(244, 234, 210, 0)');
    context.fillStyle = glow;
    context.fillRect(MOON.x - radius * 2, MOON.y - radius * 2, radius * 4, radius * 4);
    context.fillStyle = mix([244, 234, 210], [90, 86, 72], 1 - brightness);
    context.beginPath();
    context.arc(MOON.x, MOON.y, radius, 0, Math.PI * 2);
    context.fill();
    // Three soft craters, low contrast so the moon stays calm.
    context.fillStyle = mix([217, 201, 163], [80, 76, 62], 1 - brightness);
    for (const [dx, dy, r] of [[-52, -38, 22], [38, 30, 16], [58, -58, 12]]) {
      context.beginPath();
      context.arc(MOON.x + dx, MOON.y + dy, r, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawRing(world, brightness, elapsed) {
    context.strokeStyle = mix([93, 90, 134], [30, 29, 46], 1 - brightness);
    context.lineWidth = 2;
    context.beginPath();
    context.arc(MOON.x, MOON.y, RING.radius, 0, Math.PI * 2);
    context.stroke();
    // The notch at the top: a small glowing marker the shard must meet.
    const nx = MOON.x + Math.cos(NOTCH_ANGLE) * RING.radius;
    const ny = MOON.y + Math.sin(NOTCH_ANGLE) * RING.radius;
    const pulse = 0.6 + 0.4 * Math.sin(elapsed * 1.2);
    context.fillStyle = PALETTE.notch;
    context.globalAlpha = 0.45 + 0.4 * pulse * brightness;
    context.beginPath();
    context.arc(nx, ny, 12, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
  }

  function drawShards(world, brightness, elapsed) {
    const state = world.state;
    for (let index = 0; index < SHARDS; index += 1) {
      const shard = state.shards[index];
      if (shard.settled) {
        const at = world.moonPoint(index);
        crescent(at.x, at.y, 26, at.angle + Math.PI / 2, PALETTE.shard);
        continue;
      }
      const at = world.ringPoint(index);
      const isActive = index === state.active && state.screen === SCREEN_PLAY;
      const radius = isActive ? 30 + 3 * Math.sin(elapsed * 1.6) : 26;
      if (isActive) {
        context.globalAlpha = 0.14 + 0.06 * Math.sin(elapsed * 1.6);
        context.fillStyle = PALETTE.shardGlow;
        context.beginPath();
        context.arc(at.x, at.y, radius + 9, 0, Math.PI * 2);
        context.fill();
        context.globalAlpha = 1;
      }
      crescent(at.x, at.y, radius, at.angle + Math.PI / 2, isActive ? PALETTE.shardGlow : PALETTE.shard);
    }
  }

  function drawProgress(state, brightness) {
    const gap = 26;
    const startX = FIELD.width / 2 - ((SHARDS - 1) * gap) / 2;
    const y = FIELD.height - 34;
    for (let index = 0; index < SHARDS; index += 1) {
      context.fillStyle = index < state.settled ? PALETTE.shard : PALETTE.muted;
      context.globalAlpha = index < state.settled ? 0.95 : 0.45 * brightness + 0.1;
      context.beginPath();
      context.arc(startX + index * gap, y, 6, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawPanel(title, lines, prompt) {
    const width = 640;
    const height = 150 + lines.length * 36;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20, 22, 44, 0.72)';
    context.fillRect(x, y, width, height);
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 122 + index * 36, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 30, 22, PALETTE.hint, 'center');
  }

  const TITLE_LINES = [
    'One slow puzzle. Turn the ring, settle seven crescents on the moon,',
    'and the night dims and quiets around you — no score, no timer, no hurry.',
    'Steer with ← → or drag. Settle with Space or a tap.',
  ];

  /** Paint one frame: the night, the moon and its ring, then the screen's words. */
  function draw(world) {
    const state = world.state;
    const brightness = world.brightness();
    const breath = world.breath();
    // The moon breathes with the player during the closing cue.
    let breathScale = 1;
    if (state.screen === SCREEN_BREATHE && breath.kind === 'in') breathScale = 1 + 0.03 * breath.phase;
    if (state.screen === SCREEN_BREATHE && breath.kind === 'out') breathScale = 1.03 - 0.03 * breath.phase;

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#0a0c1c';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    drawSky(brightness, state.elapsed);
    drawStars(state, brightness);
    drawMoon(world, brightness, breathScale);
    drawRing(world, brightness, state.elapsed);
    drawShards(world, brightness, state.elapsed);

    // The night veil: one smooth fall of light as the shards settle.
    context.fillStyle = `rgba(6, 7, 18, ${(1 - brightness) * 0.5})`;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    text('Lullock', 28, 46, 30, PALETTE.text, 'left');
    text('a bedtime puzzle', 28, 76, 16, PALETTE.muted, 'left');

    if (state.screen === SCREEN_TITLE) {
      drawPanel('Lullock', TITLE_LINES, 'Press Space or click to begin');
      return;
    }
    if (state.screen === SCREEN_PLAY) {
      drawProgress(state, brightness);
      const aligned = Math.abs(world.activeError()) <= SETTLE_TOLERANCE;
      if (aligned) text('The shard is home — press Space to settle it', FIELD.width / 2, FIELD.height - 64, 21, PALETTE.hint, 'center');
      else text('Turn the glowing crescent to the light at the top', FIELD.width / 2, FIELD.height - 64, 19, PALETTE.muted, 'center');
      return;
    }
    if (state.screen === SCREEN_BREATHE) {
      drawProgress(state, brightness);
      if (breath.kind === 'lead') {
        text('The moon is whole.', FIELD.width / 2, 600, 26, PALETTE.breath, 'center');
      } else if (breath.kind === 'in') {
        text('Breathe in…', FIELD.width / 2, 596, 40, PALETTE.breath, 'center');
        text(`Breath ${breath.breath} of 3`, FIELD.width / 2, 640, 18, PALETTE.muted, 'center');
      } else if (breath.kind === 'out') {
        text('…and out', FIELD.width / 2, 596, 40, PALETTE.breath, 'center');
        text(`Breath ${breath.breath} of 3`, FIELD.width / 2, 640, 18, PALETTE.muted, 'center');
      }
      return;
    }
    // Done.
    drawPanel('Goodnight.', ['The moon is whole. The night is quiet.', 'Sleep well.'], 'Press R or click to begin again');
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
