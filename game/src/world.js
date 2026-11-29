// Lantern Clash — the match, with no drawing and no browser in it: two fighters, their
// moves and ranges, projectiles, meter, rounds, the timer and the win. step() advances one
// fixed step and returns what happened as bit flags, so the caller can react (sounds,
// announcements) without the world knowing about screens. Nothing here allocates after
// createWorld returns, except the small particle bursts a hit spawns.

import { BODY, FIELD, FIGHTERS, MATCH, MOVES, PROJECTILE } from './config.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND = 8;
export const EVENT_MATCH = 16;
export const EVENT_BLAST = 32;
export const EVENT_SPECIAL = 64;
export const EVENT_JUMP = 128;

const IDLE_INPUT = { left: false, right: false, jump: false, block: false, jab: false, kick: false, blast: false, special: false };

function makeFighter(def, x, facing) {
  return {
    def,
    x,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    hp: MATCH.maxHp,
    meter: 0,
    facing,
    roundsWon: 0,
    state: 'idle',
    stateTime: 0,
    attack: null,
    blocking: false,
    onGround: true,
    prev: { ...IDLE_INPUT },
  };
}

function makeProjectile() {
  return { active: false, x: 0, y: 0, vx: 0, owner: 0, kind: 'ember', radius: 16, damage: 8, hitstun: 0.42, knockback: 180 };
}

export function createWorld(random) {
  const fighters = [makeFighter(FIGHTERS.kira, 420, 1), makeFighter(FIGHTERS.bram, 860, -1)];
  const projectiles = [];
  for (let i = 0; i < 8; i += 1) projectiles.push(makeProjectile());
  const particles = [];
  const state = {
    fighters,
    projectiles,
    particles,
    phase: PHASE_INTRO,
    phaseTime: 0,
    round: 1,
    timer: MATCH.roundSeconds,
    winner: -1,
    roundWinner: -1,
    lastResult: '',
    shake: 0,
    elapsed: 0,
  };

  function burst(x, y, kind, count, colors) {
    for (let i = 0; i < count; i += 1) {
      if (particles.length >= 160) return;
      const angle = random() * Math.PI * 2;
      const speed = 60 + random() * 320;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
        life: 0.35 + random() * 0.45,
        max: 0.8,
        kind,
        color: colors[Math.floor(random() * colors.length)],
        size: 3 + random() * 6,
        grav: kind === 'ember' ? -60 : 500,
      });
    }
  }

  function spawnProjectile(fighter, index) {
    for (const p of projectiles) {
      if (p.active) continue;
      const spec = PROJECTILE[fighter.def.blastKind];
      p.active = true;
      p.x = fighter.x + fighter.facing * (BODY.width / 2 + spec.radius + 6);
      p.y = fighter.y - 104;
      p.vx = fighter.facing * spec.speed;
      p.owner = index;
      p.kind = fighter.def.blastKind;
      p.radius = spec.radius;
      p.damage = spec.damage;
      p.hitstun = 0.42;
      p.knockback = 180;
      burst(p.x, p.y, fighter.def.blastKind, 6, [fighter.def.colors.flame, fighter.def.colors.flameHot, '#ffffff']);
      return true;
    }
    return false;
  }

  function startAttack(fighter, kind) {
    const move = MOVES[kind];
    if (kind === 'blast' || kind === 'special') {
      if (fighter.meter < move.meterCost) return false;
      fighter.meter -= move.meterCost;
    }
    fighter.state = 'attack';
    fighter.stateTime = 0;
    fighter.attack = { kind, t: 0, hasHit: false, hasSpawned: false };
    fighter.vx = 0;
    return true;
  }

  function applyHit(attacker, defender, move, isProjectile) {
    const blocked = defender.blocking && defender.onGround && defender.state !== 'hit' && defender.state !== 'ko';
    const dmg = blocked ? 1 : move.damage;
    defender.hp = Math.max(0, defender.hp - dmg);
    attacker.meter = Math.min(MATCH.maxMeter, attacker.meter + (blocked ? 2 : move.meterGain));
    defender.meter = Math.min(MATCH.maxMeter, defender.meter + (blocked ? 1 : move.meterGain / 2));
    const dir = attacker.facing;
    if (blocked) {
      defender.state = 'block';
      defender.stateTime = move.blockstun;
      defender.vx = dir * 70;
      burst(defender.x + dir * -30, defender.y - 100, 'block', 8, ['#ffe066', '#ffffff', '#9fb7ff']);
      return EVENT_BLOCK;
    }
    defender.state = 'hit';
    defender.stateTime = move.hitstun;
    defender.attack = null;
    defender.vx = dir * move.knockback;
    if (!defender.onGround) defender.vy = -120;
    burst(defender.x, defender.y - 100, 'hit', 12, ['#ff5340', '#ffd23d', '#ffffff']);
    state.shake = Math.max(state.shake, move.damage >= 16 ? 10 : 5);
    if (defender.hp <= 0) {
      defender.state = 'ko';
      defender.stateTime = 0;
      defender.vx = dir * 160;
      return EVENT_HIT | EVENT_KO;
    }
    return EVENT_HIT;
  }

  function attackHitbox(fighter, move) {
    const front = fighter.x + fighter.facing * (BODY.width / 2);
    const x0 = fighter.facing > 0 ? front : front - move.range;
    return { x0, x1: x0 + move.range, y0: fighter.y - 132, y1: fighter.y - 24 };
  }

  function bodyBox(fighter) {
    return { x0: fighter.x - BODY.width / 2, x1: fighter.x + BODY.width / 2, y0: fighter.y - BODY.height, y1: fighter.y };
  }

  function boxesOverlap(a, b) {
    return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  }

  function tryAttackHit(attacker, defender, aIndex) {
    const atk = attacker.attack;
    if (!atk || atk.hasHit) return 0;
    const move = MOVES[atk.kind];
    if (atk.kind === 'blast') return 0;
    if (atk.t < move.startup || atk.t > move.startup + move.active) return 0;
    if (!boxesOverlap(attackHitbox(attacker, move), bodyBox(defender))) return 0;
    atk.hasHit = true;
    return applyHit(attacker, defender, move, false);
  }

  function updateFighter(fighter, foe, input, index) {
    const prev = fighter.prev;
    const pressed = (key) => input[key] && !prev[key];
    fighter.prev = { ...input };

    if (fighter.state === 'ko' || fighter.state === 'win') {
      fighter.vx *= 0.86;
      fighter.x += fighter.vx * (1 / 60);
      return;
    }
    if (fighter.state === 'hit' || fighter.state === 'block') {
      fighter.stateTime -= 1 / 60;
      fighter.x += fighter.vx * (1 / 60);
      fighter.vx *= 0.86;
      if (!fighter.onGround) {
        fighter.vy += MATCH.gravity * (1 / 60);
        fighter.y += fighter.vy * (1 / 60);
        if (fighter.y >= FIELD.groundY) {
          fighter.y = FIELD.groundY;
          fighter.vy = 0;
          fighter.onGround = true;
        }
      }
      if (fighter.stateTime <= 0) {
        fighter.state = 'idle';
        fighter.stateTime = 0;
        fighter.vx = 0;
      }
      return;
    }
    if (fighter.state === 'attack') {
      const atk = fighter.attack;
      atk.t += 1 / 60;
      const move = MOVES[atk.kind];
      if (atk.kind === 'blast' && !atk.hasSpawned && atk.t >= move.startup - 1e-9) {
        atk.hasSpawned = true;
        spawnProjectile(fighter, index);
      }
      if (atk.t >= move.startup + move.active + move.recovery) {
        fighter.state = 'idle';
        fighter.stateTime = 0;
        fighter.attack = null;
      }
      return;
    }

    // Idle / walk / jump: face the foe, then move, jump, block or strike.
    fighter.facing = foe.x >= fighter.x ? 1 : -1;
    fighter.blocking = false;
    let events = 0;
    if (fighter.onGround) {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      fighter.vx = dir * fighter.def.walkSpeed;
      fighter.state = dir !== 0 ? 'walk' : 'idle';
      if (input.block) {
        fighter.blocking = true;
        fighter.state = 'block';
        fighter.stateTime = 0;
        fighter.vx = 0;
      } else if (pressed('jump')) {
        fighter.vy = -fighter.def.jumpSpeed;
        fighter.onGround = false;
        fighter.state = 'jump';
        events |= EVENT_JUMP;
      } else if (pressed('jab')) startAttack(fighter, 'jab');
      else if (pressed('kick')) startAttack(fighter, 'kick');
      else if (pressed('blast')) { if (startAttack(fighter, 'blast')) events |= EVENT_BLAST; }
      else if (pressed('special')) { if (startAttack(fighter, 'special')) events |= EVENT_SPECIAL; }
    } else {
      fighter.state = 'jump';
    }
    fighter.x += fighter.vx * (1 / 60);
    if (!fighter.onGround) {
      fighter.vy += MATCH.gravity * (1 / 60);
      fighter.y += fighter.vy * (1 / 60);
      if (fighter.y >= FIELD.groundY) {
        fighter.y = FIELD.groundY;
        fighter.vy = 0;
        fighter.onGround = true;
        fighter.state = 'idle';
      }
    }
    return events;
  }

  function updateProjectiles() {
    let events = 0;
    for (const p of projectiles) {
      if (!p.active) continue;
      p.x += p.vx * (1 / 60);
      const foe = fighters[1 - p.owner];
      const owner = fighters[p.owner];
      if (foe.state !== 'ko' && boxesOverlap(
        { x0: p.x - p.radius, x1: p.x + p.radius, y0: p.y - p.radius, y1: p.y + p.radius },
        bodyBox(foe),
      )) {
        p.active = false;
        events |= applyHit(owner, foe, { damage: p.damage, hitstun: p.hitstun, knockback: p.knockback, blockstun: 0.18, meterGain: 7 }, true);
        continue;
      }
      const other = projectiles.find((q) => q.active && q !== p && q.owner !== p.owner
        && Math.abs(q.x - p.x) < p.radius + q.radius && Math.abs(q.y - p.y) < 40);
      if (other) {
        p.active = false;
        other.active = false;
        burst(p.x, p.y, 'clash', 14, ['#ffffff', '#ffd23d', '#57c8ff']);
        continue;
      }
      if (p.x < FIELD.leftWall - 40 || p.x > FIELD.rightWall + 40) p.active = false;
    }
    return events;
  }

  function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const pt = particles[i];
      pt.life -= 1 / 60;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.grav * (1 / 60);
      pt.x += pt.vx * (1 / 60);
      pt.y += pt.vy * (1 / 60);
    }
  }

  function separateBodies() {
    const [a, b] = fighters;
    if (a.state === 'ko' || b.state === 'ko') return;
    const overlap = (BODY.width - 8) - Math.abs(a.x - b.x);
    if (overlap > 0 && Math.abs(a.y - b.y) < BODY.height) {
      const push = overlap / 2;
      const dir = a.x <= b.x ? -1 : 1;
      a.x = Math.max(FIELD.leftWall + BODY.width / 2, a.x + dir * push);
      b.x = Math.min(FIELD.rightWall - BODY.width / 2, b.x - dir * push);
    }
  }

  function resetRound() {
    fighters[0].x = 420;
    fighters[1].x = 860;
    for (const f of fighters) {
      f.y = FIELD.groundY;
      f.vx = 0;
      f.vy = 0;
      f.hp = MATCH.maxHp;
      f.meter = 0;
      f.state = 'idle';
      f.stateTime = 0;
      f.attack = null;
      f.blocking = false;
      f.onGround = true;
      f.prev = { ...IDLE_INPUT };
    }
    fighters[0].facing = 1;
    fighters[1].facing = -1;
    for (const p of projectiles) p.active = false;
    particles.length = 0;
    state.timer = MATCH.roundSeconds;
    state.roundWinner = -1;
    state.lastResult = '';
    state.shake = 0;
  }

  function resetMatch() {
    for (const f of fighters) f.roundsWon = 0;
    state.round = 1;
    state.winner = -1;
    resetRound();
    state.phase = PHASE_INTRO;
    state.phaseTime = 0;
  }

  function endRound(winnerIndex, result) {
    state.roundWinner = winnerIndex;
    state.lastResult = result;
    if (winnerIndex >= 0) {
      fighters[winnerIndex].roundsWon += 1;
      fighters[winnerIndex].state = 'win';
      fighters[winnerIndex].stateTime = 0;
      fighters[winnerIndex].attack = null;
    }
    state.phase = PHASE_ROUND_END;
    state.phaseTime = 0;
    let events = EVENT_ROUND;
    if (winnerIndex >= 0 && fighters[winnerIndex].roundsWon >= MATCH.roundsToWin) {
      state.winner = winnerIndex;
      state.phase = PHASE_MATCH_END;
      events |= EVENT_MATCH;
    }
    return events;
  }

  function step(dt, input1, input2) {
    let events = 0;
    state.elapsed += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
    updateParticles();
    if (state.phase === PHASE_INTRO) {
      state.phaseTime += dt;
      if (state.phaseTime >= MATCH.introSeconds) {
        state.phase = PHASE_FIGHT;
        state.phaseTime = 0;
      }
      return 0;
    }
    if (state.phase === PHASE_ROUND_END) {
      state.phaseTime += dt;
      if (state.phaseTime >= MATCH.roundEndSeconds) {
        if (state.winner >= 0) {
          state.phase = PHASE_MATCH_END;
          state.phaseTime = 0;
        } else {
          state.round += 1;
          resetRound();
          state.phase = PHASE_INTRO;
          state.phaseTime = 0;
        }
      }
      return 0;
    }
    if (state.phase === PHASE_MATCH_END) {
      state.phaseTime += dt;
      return 0;
    }

    // PHASE_FIGHT
    state.timer -= dt;
    const e1 = updateFighter(fighters[0], fighters[1], input1 ?? IDLE_INPUT, 0) || 0;
    const e2 = updateFighter(fighters[1], fighters[0], input2 ?? IDLE_INPUT, 1) || 0;
    events |= e1 | e2;
    separateBodies();
    for (const f of fighters) {
      f.x = Math.min(FIELD.rightWall - BODY.width / 2, Math.max(FIELD.leftWall + BODY.width / 2, f.x));
    }
    events |= tryAttackHit(fighters[0], fighters[1], 0);
    events |= tryAttackHit(fighters[1], fighters[0], 1);
    events |= updateProjectiles();
    if (events & EVENT_KO) {
      const loser = fighters[0].hp <= 0 ? 0 : 1;
      const winner = 1 - loser;
      events |= endRound(winner, 'ko');
      return events;
    }
    if (state.timer <= 0) {
      state.timer = 0;
      const [a, b] = fighters;
      if (a.hp === b.hp) events |= endRound(-1, 'draw');
      else events |= endRound(a.hp > b.hp ? 0 : 1, 'time');
      return events;
    }
    return events;
  }

  resetMatch();
  return { state, step, resetMatch, resetRound, burst };
}

/**
 * A simple autopilot: walks into range, strikes, blocks sometimes, throws a blast when
 * the meter allows. Used for the CPU opponent and for the screenshot scenes. `skill` 0..1
 * scales how often it picks the right move; `passive` makes it stand still (a punching bag).
 */
export function autopilotInput(world, index, random, skill = 0.7, passive = false) {
  const { state } = world;
  const me = state.fighters[index];
  const foe = state.fighters[1 - index];
  const input = { ...IDLE_INPUT };
  if (state.phase !== PHASE_FIGHT || me.state === 'ko' || me.state === 'win') return input;
  if (passive) return input;
  if (me.state === 'hit' || me.state === 'block' || me.state === 'attack') return input;
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = foe.x > me.x ? 'left' : 'right';
  const r = random();
  if (foe.state === 'attack' && foe.attack && foe.attack.t < MOVES[foe.attack.kind].startup && dist < 200 && r < 0.35 * skill) {
    input.block = true;
    return input;
  }
  if (dist > 300) {
    input[toward] = true;
    if (me.meter >= MOVES.blast.meterCost && r < 0.10 * skill) input.blast = true;
    if (r < 0.02) input.jump = true;
    return input;
  }
  if (dist > MOVES.kick.range + 30) {
    input[toward] = true;
    if (me.meter >= MOVES.blast.meterCost && r < 0.06 * skill) input.blast = true;
    if (r < 0.05 * skill) input.kick = true;
    return input;
  }
  if (r < 0.10 * skill) { input[away] = true; return input; }
  if (r < 0.16 * skill) { input.block = true; return input; }
  if (me.meter >= MOVES.special.meterCost && r < 0.12 * skill) { input.special = true; return input; }
  if (r < 0.55) input.jab = true;
  else if (r < 0.85) input.kick = true;
  else if (me.meter >= MOVES.blast.meterCost) input.blast = true;
  return input;
}
