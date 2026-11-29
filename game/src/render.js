// Lantern Clash — everything the eye sees, drawn with canvas 2D shapes: the lantern
// festival arena at night, the two fighters (an ember fox and a tide ox, drawn from
// circles, arcs and lines, no image files), the HUD, and every screen. The world only
// hands it state; all flicker and bob comes from the `now` clock passed in.

import { BODY, FIELD, MATCH, PALETTE } from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_HOWTO = 'howto';

/** Title-screen buttons in logical pixels, so the loop can hit-test the mouse. */
export const TITLE_BUTTONS = {
  two: { x: 340, y: 470, w: 240, h: 64 },
  cpu: { x: 700, y: 470, w: 240, h: 64 },
  howto: { x: 490, y: 556, w: 300, h: 48 },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lantern(ctx, x, y, scale, now, seed) {
  const sway = Math.sin(now * 1.3 + seed) * 4;
  const glow = 0.55 + Math.sin(now * 2.1 + seed * 2) * 0.12;
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -26 * scale);
  ctx.lineTo(0, -8 * scale);
  ctx.stroke();
  const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 46 * scale);
  grad.addColorStop(0, `rgba(255, 150, 60, ${glow})`);
  grad.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 46 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.ellipse(0, 0, 15 * scale, 19 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffc53d';
  ctx.fillRect(-15 * scale, -3 * scale, 30 * scale, 6 * scale);
  ctx.fillStyle = '#7a2d08';
  ctx.fillRect(-6 * scale, -22 * scale, 12 * scale, 4 * scale);
  ctx.fillRect(-6 * scale, 18 * scale, 12 * scale, 4 * scale);
  ctx.restore();
}

function drawArena(ctx, now) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Stars.
  ctx.fillStyle = 'rgba(255, 240, 200, 0.7)';
  for (let i = 0; i < 60; i += 1) {
    const sx = (i * 211) % FIELD.width;
    const sy = (i * 97) % 260;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(now * 0.8 + i));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Moon.
  const moon = ctx.createRadialGradient(1080, 110, 10, 1080, 110, 90);
  moon.addColorStop(0, 'rgba(255, 233, 176, 0.95)');
  moon.addColorStop(0.4, 'rgba(255, 233, 176, 0.35)');
  moon.addColorStop(1, 'rgba(255, 233, 176, 0)');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(1080, 110, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(1080, 110, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 164, 90, 0.5)';
  ctx.beginPath();
  ctx.arc(1066, 100, 8, 0, Math.PI * 2);
  ctx.arc(1092, 122, 6, 0, Math.PI * 2);
  ctx.fill();

  // Mountains.
  ctx.fillStyle = PALETTE.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(180, 300);
  ctx.lineTo(360, 470);
  ctx.lineTo(560, 330);
  ctx.lineTo(760, 470);
  ctx.lineTo(980, 310);
  ctx.lineTo(1280, 470);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.mountainNear;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.lineTo(260, 400);
  ctx.lineTo(520, 520);
  ctx.lineTo(820, 390);
  ctx.lineTo(1080, 520);
  ctx.lineTo(1280, 430);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();

  // Festival stalls, silhouettes with warm windows.
  ctx.fillStyle = '#170f24';
  for (const [x, w] of [[60, 150], [1070, 150]]) {
    ctx.fillRect(x, 470, w, 90);
    ctx.beginPath();
    ctx.moveTo(x - 12, 472);
    ctx.lineTo(x + w / 2, 428);
    ctx.lineTo(x + w + 12, 472);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 180, 80, 0.85)';
  ctx.fillRect(92, 496, 34, 26);
  ctx.fillRect(1096, 496, 34, 26);

  // Lantern strings.
  ctx.strokeStyle = '#241a33';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 190);
  ctx.quadraticCurveTo(320, 250, 640, 200);
  ctx.quadraticCurveTo(960, 150, 1280, 205);
  ctx.stroke();
  const spots = [[120, 212, 1], [300, 228, 0.8], [520, 214, 1.1], [760, 182, 0.9], [980, 172, 1], [1160, 196, 0.85]];
  for (let i = 0; i < spots.length; i += 1) lantern(ctx, spots[i][0], spots[i][1], spots[i][2], now, i * 1.7);

  // The wooden stage.
  ctx.fillStyle = PALETTE.stageSide;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = PALETTE.stageTop;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 14);
  ctx.fillStyle = PALETTE.stageEdge;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 3);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 2;
  for (let x = 40; x < FIELD.width; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY + 14);
    ctx.lineTo(x, FIELD.height);
    ctx.stroke();
  }

  // Torches at the stage ends, flames flickering.
  for (const x of [70, 1210]) {
    ctx.strokeStyle = '#4a2c14';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY);
    ctx.lineTo(x, FIELD.groundY - 64);
    ctx.stroke();
    const fl = 1 + Math.sin(now * 9 + x) * 0.15;
    const fg = ctx.createRadialGradient(x, FIELD.groundY - 78, 2, x, FIELD.groundY - 78, 34);
    fg.addColorStop(0, 'rgba(255, 200, 90, 0.9)');
    fg.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(x, FIELD.groundY - 78, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.torch;
    ctx.beginPath();
    ctx.ellipse(x, FIELD.groundY - 76, 8, 15 * fl, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.ellipse(x, FIELD.groundY - 72, 4, 8 * fl, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draw one fighter, facing `facing` (1 right, -1 left), feet at (x, y). */
function drawFighter(ctx, fighter, now) {
  const def = fighter.def;
  const c = def.colors;
  const t = fighter.stateTime;
  const bob = fighter.state === 'idle' ? Math.sin(now * 2.4 + fighter.x) * 2 : 0;
  const isFox = def.id === 'kira';
  const bulk = isFox ? 1 : 1.22;

  ctx.save();
  ctx.translate(fighter.x, fighter.y - bob);

  if (fighter.state === 'ko') {
    // Lying flat, stars circling.
    ctx.rotate(fighter.facing * 1.45);
    ctx.translate(0, -6);
    drawBody(ctx, def, c, bulk, isFox, 'ko', 0, now);
    ctx.restore();
    ctx.save();
    ctx.translate(fighter.x, fighter.y - 170);
    ctx.fillStyle = '#ffd23d';
    for (let i = 0; i < 3; i += 1) {
      const a = now * 2 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 26, Math.sin(a) * 8 - 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (fighter.state === 'win') {
    // Victorious: one arm raised, tail flame high.
    ctx.scale(fighter.facing, 1);
    drawBody(ctx, def, c, bulk, isFox, 'win', 0, now);
    ctx.restore();
    return;
  }

  ctx.scale(fighter.facing, 1);
  let pose = fighter.state;
  let progress = 0;
  if (fighter.state === 'attack' && fighter.attack) {
    const move = fighter.attack;
    const total = { jab: 0.30, kick: 0.51, blast: 0.54, special: 0.82 }[move.kind];
    progress = Math.min(1, move.t / total);
    pose = move.kind;
  }
  drawBody(ctx, def, c, bulk, isFox, pose, progress, now, fighter);
  ctx.restore();

  // Hit flash.
  if (fighter.state === 'hit') {
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(fighter.x, fighter.y - 78, 34 * bulk, 76, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Block shimmer.
  if (fighter.blocking || (fighter.state === 'block' && fighter.stateTime > 0)) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#9fd8ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(fighter.x + fighter.facing * 44, fighter.y - 92, 42, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
    ctx.restore();
  }
}

function drawBody(ctx, def, c, bulk, isFox, pose, progress, now, fighter) {
  const lean = pose === 'jab' ? 8 * Math.sin(progress * Math.PI)
    : pose === 'kick' ? 12 * Math.sin(progress * Math.PI)
    : pose === 'special' ? 14 * Math.sin(progress * Math.PI)
    : pose === 'hit' ? -10 : 0;
  const crouch = pose === 'block' ? 10 : pose === 'kick' ? 4 : 0;
  const hipY = -78 + crouch;
  const shoulderY = -128 + crouch;
  const headY = -158 + crouch - lean * 0.2;

  // Tail behind the body.
  ctx.strokeStyle = c.furDark;
  ctx.lineWidth = isFox ? 13 : 8;
  ctx.lineCap = 'round';
  if (isFox) {
    const wag = Math.sin(now * 3 + (fighter ? fighter.x : 0)) * 8;
    ctx.beginPath();
    ctx.moveTo(-14 * bulk, hipY + 6);
    ctx.quadraticCurveTo(-52 * bulk, hipY - 6 + wag, -58 * bulk, hipY - 52 + wag);
    ctx.stroke();
    const fg = ctx.createRadialGradient(-58 * bulk, hipY - 52 + wag, 2, -58 * bulk, hipY - 52 + wag, 22);
    fg.addColorStop(0, c.flameHot);
    fg.addColorStop(0.6, c.flame);
    fg.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(-58 * bulk, hipY - 52 + wag, 22, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-16 * bulk, hipY + 4);
    ctx.quadraticCurveTo(-34 * bulk, hipY + 16, -30 * bulk, hipY + 34);
    ctx.stroke();
    ctx.fillStyle = c.furDark;
    ctx.beginPath();
    ctx.arc(-30 * bulk, hipY + 36, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legs.
  ctx.strokeStyle = c.furDark;
  ctx.lineWidth = 13 * bulk;
  ctx.lineCap = 'round';
  const swing = pose === 'walk' && fighter ? Math.sin(fighter.stateTime * 10) * 14 : 0;
  const legFront = pose === 'kick'
    ? { x: 66 * Math.sin(progress * Math.PI), y: hipY + 66 - 30 * Math.sin(progress * Math.PI) }
    : { x: 12 + swing, y: 0 };
  const legBack = pose === 'kick'
    ? { x: -16, y: 0 }
    : { x: -14 - swing, y: 0 };
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(legBack.x, legBack.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(legFront.x, legFront.y);
  ctx.stroke();

  // Body.
  ctx.fillStyle = c.fur;
  ctx.beginPath();
  ctx.ellipse(lean * 0.4, (shoulderY + hipY) / 2, 30 * bulk, (hipY - shoulderY) / 2 + 12, lean * 0.015, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.belly;
  ctx.beginPath();
  ctx.ellipse(10 * bulk + lean * 0.4, (shoulderY + hipY) / 2 + 4, 16 * bulk, (hipY - shoulderY) / 2 - 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back arm.
  ctx.strokeStyle = c.furDark;
  ctx.lineWidth = 11 * bulk;
  ctx.beginPath();
  ctx.moveTo(-6, shoulderY + 6);
  ctx.lineTo(-24, shoulderY + 34);
  ctx.stroke();

  // Head.
  ctx.fillStyle = c.fur;
  ctx.beginPath();
  ctx.arc(8 + lean * 0.4, headY, 25, 0, Math.PI * 2);
  ctx.fill();
  if (isFox) {
    ctx.fillStyle = c.ear;
    ctx.beginPath();
    ctx.moveTo(-6, headY - 18);
    ctx.lineTo(2, headY - 44);
    ctx.lineTo(12, headY - 20);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, headY - 20);
    ctx.lineTo(26, headY - 42);
    ctx.lineTo(32, headY - 16);
    ctx.closePath();
    ctx.fill();
    // Snout.
    ctx.fillStyle = c.belly;
    ctx.beginPath();
    ctx.ellipse(28, headY + 6, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b1206';
    ctx.beginPath();
    ctx.arc(38, headY + 4, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Horns.
    ctx.strokeStyle = '#e8dcc0';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, headY - 18);
    ctx.quadraticCurveTo(-22, headY - 34, -30, headY - 22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(18, headY - 20);
    ctx.quadraticCurveTo(30, headY - 38, 40, headY - 26);
    ctx.stroke();
    // Muzzle.
    ctx.fillStyle = c.belly;
    ctx.beginPath();
    ctx.ellipse(24, headY + 10, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#08262b';
    ctx.beginPath();
    ctx.arc(30, headY + 6, 3, 0, Math.PI * 2);
    ctx.arc(36, headY + 10, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = c.eye;
  ctx.beginPath();
  ctx.arc(16, headY - 6, 3.5, 0, Math.PI * 2);
  ctx.fill();
  if (pose === 'hit') {
    ctx.strokeStyle = c.eye;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, headY - 10);
    ctx.lineTo(20, headY - 2);
    ctx.moveTo(20, headY - 10);
    ctx.lineTo(12, headY - 2);
    ctx.stroke();
  }

  // Front arm: the striking limb.
  ctx.strokeStyle = c.fur;
  ctx.lineWidth = 12 * bulk;
  ctx.lineCap = 'round';
  if (pose === 'jab') {
    const ext = Math.sin(progress * Math.PI);
    ctx.beginPath();
    ctx.moveTo(6, shoulderY + 8);
    ctx.lineTo(6 + 58 * ext, shoulderY + 2 - 6 * ext);
    ctx.stroke();
    ctx.fillStyle = c.belly;
    ctx.beginPath();
    ctx.arc(6 + 58 * ext, shoulderY + 2 - 6 * ext, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (pose === 'blast') {
    const ext = Math.sin(progress * Math.PI);
    ctx.beginPath();
    ctx.moveTo(6, shoulderY + 8);
    ctx.lineTo(6 + 44 * ext, shoulderY - 6);
    ctx.stroke();
    const gg = ctx.createRadialGradient(6 + 44 * ext, shoulderY - 6, 2, 6 + 44 * ext, shoulderY - 6, 26);
    gg.addColorStop(0, c.flameHot);
    gg.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(6 + 44 * ext, shoulderY - 6, 26, 0, Math.PI * 2);
    ctx.fill();
  } else if (pose === 'special') {
    const spin = Math.sin(progress * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(6, shoulderY + 8);
    ctx.lineTo(6 + 50 * Math.abs(spin), shoulderY - 10 - 20 * spin);
    ctx.stroke();
    ctx.fillStyle = c.flame;
    ctx.beginPath();
    ctx.arc(6 + 50 * Math.abs(spin), shoulderY - 10 - 20 * spin, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (pose === 'win') {
    ctx.beginPath();
    ctx.moveTo(6, shoulderY + 8);
    ctx.lineTo(26, shoulderY - 46);
    ctx.stroke();
  } else if (pose === 'block') {
    ctx.beginPath();
    ctx.moveTo(6, shoulderY + 8);
    ctx.lineTo(34, shoulderY - 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, shoulderY + 8);
    ctx.lineTo(30, shoulderY + 22);
    ctx.stroke();
  } else {
    const swingArm = pose === 'walk' && fighter ? Math.sin(fighter.stateTime * 10) * 8 : 0;
    ctx.beginPath();
    ctx.moveTo(6, shoulderY + 8);
    ctx.lineTo(20 + swingArm, shoulderY + 36);
    ctx.stroke();
  }

  // Sash.
  ctx.strokeStyle = isFox ? '#ffd23d' : '#7fd4ff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-24 * bulk, shoulderY + 26);
  ctx.lineTo(24 * bulk, hipY - 6);
  ctx.stroke();
}

function drawProjectile(ctx, p, now) {
  const pulse = 1 + Math.sin(now * 14) * 0.12;
  if (p.kind === 'ember') {
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 2.2 * pulse);
    g.addColorStop(0, '#ffe066');
    g.addColorStop(0.5, '#ff7a2f');
    g.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 2.2 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 2 * pulse);
    g.addColorStop(0, '#d6f6ff');
    g.addColorStop(0.5, '#57c8ff');
    g.addColorStop(1, 'rgba(47, 127, 138, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.radius * 1.5 * pulse, p.radius * 0.9 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(p.x - 4, p.y - 4, p.radius * 0.5, p.radius * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + p.life / p.max), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function healthBar(ctx, x, y, w, h, frac, flip) {
  ctx.fillStyle = PALETTE.hudBack;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();
  const fw = Math.max(0, (w - 6) * frac);
  const fx = flip ? x + w - 3 - fw : x + 3;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, PALETTE.hpFull);
  grad.addColorStop(1, frac < 0.3 ? PALETTE.hpLow : '#ff9a3c');
  ctx.fillStyle = grad;
  rr(ctx, fx, y + 3, fw, h - 6, 4);
  ctx.fill();
}

function drawHud(ctx, state, ui) {
  const [a, b] = state.fighters;
  ctx.textBaseline = 'alphabetic';
  // Names.
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.fillText(`${a.def.name} · ${a.def.title}`, 48, 36);
  ctx.textAlign = 'right';
  ctx.fillText(`${b.def.name} · ${b.def.title}`, FIELD.width - 48, 36);
  // Health bars.
  healthBar(ctx, 48, 46, 480, 22, a.hp / MATCH.maxHp, false);
  healthBar(ctx, FIELD.width - 48 - 480, 46, 480, 22, b.hp / MATCH.maxHp, true);
  // Round pips.
  for (let i = 0; i < MATCH.roundsToWin; i += 1) {
    ctx.fillStyle = i < a.roundsWon ? '#ffd23d' : 'rgba(244, 232, 200, 0.25)';
    ctx.beginPath();
    ctx.arc(62 + i * 24, 84, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? '#ffd23d' : 'rgba(244, 232, 200, 0.25)';
    ctx.beginPath();
    ctx.arc(FIELD.width - 62 - i * 24, 84, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Timer.
  ctx.fillStyle = PALETTE.hudBack;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(FIELD.width / 2, 62, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = state.timer <= 10 ? PALETTE.ko : PALETTE.text;
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(state.timer)), FIELD.width / 2, 73);
  // Round label.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillText(`ROUND ${state.round}`, FIELD.width / 2, 116);
  // Meters.
  const meter = (x, frac, flip) => {
    ctx.fillStyle = 'rgba(23, 18, 36, 0.9)';
    rr(ctx, x, FIELD.height - 34, 300, 14, 7);
    ctx.fill();
    const fw = 294 * frac;
    ctx.fillStyle = frac >= 1 ? PALETTE.meterFull : PALETTE.meter;
    if (fw > 0) {
      const fx = flip ? x + 297 - fw : x + 3;
      rr(ctx, fx, FIELD.height - 31, fw, 8, 4);
      ctx.fill();
    }
  };
  meter(48, a.meter / MATCH.maxMeter, false);
  meter(FIELD.width - 348, b.meter / MATCH.maxMeter, true);
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = a.meter >= 50 ? PALETTE.meterFull : PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.fillText(a.meter >= 50 ? 'SPECIAL READY (R)' : 'METER', 48, FIELD.height - 42);
  ctx.fillStyle = b.meter >= 50 ? PALETTE.meterFull : PALETTE.muted;
  ctx.textAlign = 'right';
  ctx.fillText(b.meter >= 50 ? "SPECIAL READY (')" : 'METER', FIELD.width - 48, FIELD.height - 42);
  // Controls hint, one line so it never collides with the meter bars.
  ctx.fillStyle = 'rgba(185, 169, 140, 0.85)';
  ctx.font = '12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText("P1  A/D move · W jump · S block · F jab · G kick · H blast · R special      |      P2  ←/→ move · ↑ jump · ↓ block · , jab · . kick · / blast · ' special      |      P pause · M mute", FIELD.width / 2, FIELD.height - 8);
}

function banner(ctx, big, small, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(23, 18, 36, 0.72)';
  ctx.fillRect(0, 258, FIELD.width, 150);
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
  ctx.shadowColor = color;
  ctx.shadowBlur = 26;
  ctx.fillText(big, FIELD.width / 2, 336);
  ctx.shadowBlur = 0;
  if (small) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.fillText(small, FIELD.width / 2, 384);
  }
  ctx.restore();
}

function button(ctx, rect, label, hover) {
  ctx.fillStyle = hover ? '#ffc53d' : '#2c2140';
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 2;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hover ? '#241a33' : PALETTE.text;
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 8);
}

function drawTitle(ctx, state, ui, now) {
  const [a, b] = state.fighters;
  // Fighters posed on the stage, facing each other.
  const left = { ...a, x: 400, y: FIELD.groundY, state: 'idle', stateTime: 0, facing: 1, attack: null, blocking: false };
  const right = { ...b, x: 880, y: FIELD.groundY, state: 'idle', stateTime: 0, facing: -1, attack: null, blocking: false };
  drawFighter(ctx, left, now);
  drawFighter(ctx, right, now);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.moon;
  ctx.font = 'bold 92px "Trebuchet MS", sans-serif';
  ctx.shadowColor = '#ff7a2f';
  ctx.shadowBlur = 30;
  ctx.fillText('LANTERN CLASH', FIELD.width / 2, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillText('Duel of the Ember Fox and the Tide Ox', FIELD.width / 2, 210);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '17px "Trebuchet MS", sans-serif';
  ctx.fillText('Two fighters. One lantern-lit stage. Best of three rounds.', FIELD.width / 2, 244);

  // Name plates.
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = a.def.colors.flame;
  ctx.fillText('KIRA — the Ember Fox', 400, 300);
  ctx.fillStyle = b.def.colors.flame;
  ctx.fillText('BRAM — the Tide Ox', 880, 300);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillText('Fast · Ember Bolt · Foxfire Spiral', 400, 326);
  ctx.fillText('Heavy · Tide Wave · Quake Slam', 880, 326);

  const hover = ui.hover || {};
  button(ctx, TITLE_BUTTONS.two, '2 PLAYERS  (1)', hover.two);
  button(ctx, TITLE_BUTTONS.cpu, 'VS CPU  (2)', hover.cpu);
  button(ctx, TITLE_BUTTONS.howto, 'HOW TO PLAY', hover.howto);
  if (ui.best > 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '16px "Trebuchet MS", sans-serif';
    ctx.fillText(`Best win streak vs CPU: ${ui.best}`, FIELD.width / 2, 632);
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillText('Click a mode or press 1 / 2 — P pauses, M mutes', FIELD.width / 2, 664);
}

function drawHowto(ctx) {
  ctx.fillStyle = 'rgba(23, 18, 36, 0.88)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
  ctx.fillText('HOW TO PLAY', FIELD.width / 2, 110);
  ctx.font = '20px "Trebuchet MS", sans-serif';
  const lines = [
    'Win two rounds to take the match. A round ends by knockout or when the 60-second timer runs out.',
    '',
    'PLAYER 1 — Kira, the Ember Fox',
    'A / D move · W jump · S block · F jab (close) · G kick (mid) · H Ember Bolt (far, 25 meter) · R Foxfire Spiral (50 meter)',
    '',
    'PLAYER 2 — Bram, the Tide Ox',
    '← / → move · ↑ jump · ↓ block · , jab (close) · . kick (mid) · / Tide Wave (far, 25 meter) · \' Quake Slam (50 meter)',
    '',
    'Blocking stops almost all damage. Meter grows when you hit and when you are hit.',
    'Jump over a blast, or meet it with one of your own — two blasts cancel each other out.',
    '',
    'P pauses · M mutes · Enter starts · Esc back to the title screen',
  ];
  let y = 170;
  for (const line of lines) {
    ctx.fillStyle = line.startsWith('PLAYER') ? PALETTE.moon : PALETTE.text;
    ctx.fillText(line, FIELD.width / 2, y);
    y += 34;
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '17px "Trebuchet MS", sans-serif';
  ctx.fillText('Press Esc or click to go back', FIELD.width / 2, 660);
}

function drawOver(ctx, state, ui) {
  const winner = state.fighters[state.winner];
  ctx.fillStyle = 'rgba(23, 18, 36, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = winner.def.colors.flame;
  ctx.font = 'bold 76px "Trebuchet MS", sans-serif';
  ctx.shadowColor = winner.def.colors.flame;
  ctx.shadowBlur = 24;
  ctx.fillText(`${winner.def.name.toUpperCase()} WINS!`, FIELD.width / 2, 300);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillText(`${winner.def.name} ${winner.def.title} takes the lanterns, ${winner.roundsWon} rounds to ${state.fighters[1 - state.winner].roundsWon}.`, FIELD.width / 2, 352);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '19px "Trebuchet MS", sans-serif';
  ctx.fillText('Press Enter or click to play again · Esc for the title screen', FIELD.width / 2, 420);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function draw(state, screen, ui, now) {
    ctx.save();
    if (state.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    drawArena(ctx, now);
    if (screen === SCREEN_TITLE) {
      drawTitle(ctx, state, ui, now);
      ctx.restore();
      return;
    }
    if (screen === SCREEN_HOWTO) {
      drawHowto(ctx);
      ctx.restore();
      return;
    }
    for (const p of state.projectiles) if (p.active) drawProjectile(ctx, p, now);
    for (const f of state.fighters) drawFighter(ctx, f, now);
    drawParticles(ctx, state.particles);
    drawHud(ctx, state, ui);

    if (state.phase === PHASE_INTRO) {
      if (state.phaseTime < 0.9) banner(ctx, `ROUND ${state.round}`, 'First to two rounds takes the match', PALETTE.text);
      else banner(ctx, 'FIGHT!', '', PALETTE.moon);
    } else if (state.phase === PHASE_ROUND_END) {
      if (state.lastResult === 'ko') banner(ctx, 'K.O.!', state.roundWinner >= 0 ? `${state.fighters[state.roundWinner].def.name} takes the round` : '', PALETTE.ko);
      else if (state.lastResult === 'time') banner(ctx, 'TIME UP', state.roundWinner >= 0 ? `${state.fighters[state.roundWinner].def.name} takes the round` : '', PALETTE.moon);
      else banner(ctx, 'DRAW', 'The round is fought again', PALETTE.text);
    } else if (state.phase === PHASE_MATCH_END && screen === SCREEN_PLAY) {
      const w = state.fighters[state.winner];
      banner(ctx, `${w.def.name.toUpperCase()} WINS!`, `${w.def.name} ${w.def.title} takes the match`, w.def.colors.flame);
    }
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(23, 18, 36, 0.72)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 56px "Trebuchet MS", sans-serif';
      ctx.fillText('PAUSED', FIELD.width / 2, 330);
      ctx.font = '20px "Trebuchet MS", sans-serif';
      ctx.fillText('P or click to resume · Esc for the title screen', FIELD.width / 2, 380);
    }
    if (screen === SCREEN_OVER) drawOver(ctx, state, ui);
    ctx.restore();
  }

  return { draw };
}
