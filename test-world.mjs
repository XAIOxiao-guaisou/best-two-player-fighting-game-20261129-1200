// Node checks for Lantern Clash's rules (no browser needed): a full match between two
// autopilots must end with a winner, moves must have different ranges, blocking must
// cut damage, and a blast must cross the stage. Run: node --test test-world.mjs
// (or plain: node test-world.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { MOVES, STEP } from './game/src/config.js';
import { createRandom } from './game/src/random.js';
import { autopilotInput, createWorld, EVENT_BLOCK, EVENT_HIT, EVENT_KO, PHASE_FIGHT, PHASE_MATCH_END } from './game/src/world.js';

const IDLE = { left: false, right: false, jump: false, block: false, jab: false, kick: false, blast: false, special: false };

function skipIntro(world) {
  let n = 0;
  while (world.state.phase !== PHASE_FIGHT && n < 1000) {
    world.step(STEP, IDLE, IDLE);
    n += 1;
  }
}

test('a full match between two autopilots ends with a winner', () => {
  const random = createRandom(7);
  const world = createWorld(random);
  let steps = 0;
  let koSeen = false;
  while (world.state.phase !== PHASE_MATCH_END && steps < 60 * 60 * 8) {
    const events = world.step(
      STEP,
      autopilotInput(world, 0, random, 0.8),
      autopilotInput(world, 1, random, 0.8),
    );
    if (events & EVENT_KO) koSeen = true;
    steps += 1;
  }
  assert.equal(world.state.phase, PHASE_MATCH_END, 'match should finish');
  assert.ok(world.state.winner === 0 || world.state.winner === 1, 'someone wins');
  assert.ok(koSeen, 'at least one knockout happened');
  const winner = world.state.fighters[world.state.winner];
  assert.equal(winner.roundsWon, 2, 'winner took two rounds');
});

test('moves have different ranges: jab < kick < special', () => {
  assert.ok(MOVES.jab.range < MOVES.kick.range, 'jab is shorter than kick');
  assert.ok(MOVES.kick.range < MOVES.special.range, 'kick is shorter than special');
  assert.ok(MOVES.blast.meterCost > 0 && MOVES.special.meterCost > MOVES.blast.meterCost, 'blast and special cost meter');
});

test('a jab only lands inside its range', () => {
  const random = createRandom(3);
  const world = createWorld(random);
  skipIntro(world);
  const [a, b] = world.state.fighters;
  // Far apart: jab whiffs.
  a.x = 300;
  b.x = 900;
  let events = world.step(STEP, { ...IDLE, jab: true }, IDLE);
  for (let i = 0; i < 30; i += 1) events |= world.step(STEP, IDLE, IDLE);
  assert.equal(b.hp, 100, 'far jab does no damage');
  assert.ok(!(events & EVENT_HIT), 'far jab scores no hit');
  // Close up: the same jab lands.
  b.x = a.x + 70;
  b.hp = 100;
  events = world.step(STEP, { ...IDLE, jab: true }, IDLE);
  for (let i = 0; i < 30; i += 1) events |= world.step(STEP, IDLE, IDLE);
  assert.equal(b.hp, 100 - MOVES.jab.damage, 'close jab deals its damage');
  assert.ok(events & EVENT_HIT, 'close jab scores a hit');
  // A kick reaches further than a jab: at 160px centre-to-centre (jab reach 144, kick
  // reach 184) the jab whiffs and the kick lands.
  b.hp = 100;
  b.x = a.x + 160;
  events = world.step(STEP, { ...IDLE, jab: true }, IDLE);
  for (let i = 0; i < 30; i += 1) events |= world.step(STEP, IDLE, IDLE);
  assert.equal(b.hp, 100, 'jab at 160px whiffs');
  events = world.step(STEP, { ...IDLE, kick: true }, IDLE);
  for (let i = 0; i < 40; i += 1) events |= world.step(STEP, IDLE, IDLE);
  assert.equal(b.hp, 100 - MOVES.kick.damage, 'kick at 160px lands');
});

test('blocking cuts a jab to chip damage', () => {
  const random = createRandom(5);
  const world = createWorld(random);
  skipIntro(world);
  const [a, b] = world.state.fighters;
  b.x = a.x + 70;
  let events = world.step(STEP, { ...IDLE, jab: true }, { ...IDLE, block: true });
  for (let i = 0; i < 30; i += 1) events |= world.step(STEP, IDLE, { ...IDLE, block: true });
  assert.equal(b.hp, 99, 'blocked jab deals 1 chip damage');
  assert.ok(events & EVENT_BLOCK, 'block is reported');
});

test('a blast crosses the stage and can be answered by a blast', () => {
  const random = createRandom(11);
  const world = createWorld(random);
  skipIntro(world);
  const [a, b] = world.state.fighters;
  a.x = 300;
  b.x = 980;
  a.meter = 100;
  b.meter = 100;
  world.step(STEP, { ...IDLE, blast: true }, { ...IDLE, blast: true });
  let flew = false;
  for (let i = 0; i < 120; i += 1) {
    world.step(STEP, IDLE, IDLE);
    if (world.state.projectiles.some((p) => p.active)) flew = true;
  }
  assert.ok(flew, 'blasts flew');
  assert.equal(world.state.projectiles.filter((p) => p.active).length, 0, 'both blasts are gone (hit, clashed or left the stage)');
});
