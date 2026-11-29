// Lantern Clash — boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the renderer paints
// what is there. The game moves between five screens: title, how to play, fight, paused
// and match over. Two modes: two players on one keyboard, or one player against the CPU.
//
// ?seed=N fixes the match's randomness. ?shot=start|clash|blast|ko (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { autopilotInput, createWorld, EVENT_BLAST, EVENT_BLOCK, EVENT_HIT, EVENT_JUMP, EVENT_KO, EVENT_MATCH, EVENT_ROUND, EVENT_SPECIAL, PHASE_MATCH_END } from './world.js';
import { ACTION_CONFIRM, ACTION_MODE_2P, ACTION_MODE_CPU, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_HOWTO, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, TITLE_BUTTONS } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the streak then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world, random);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, { best: 0, hover: {} }, performance.now() / 1000);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let mode = '2p';
  let best = readBest();
  let streak = 0;
  let accumulator = 0;
  let last = performance.now();
  let hover = {};

  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM' && !event.repeat) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
  });

  // Screen readers (and anyone watching the page's text) hear the screen changes and each round.
  function announce(message) {
    status.textContent = message;
  }

  function startMatch(nextMode) {
    mode = nextMode;
    world.resetMatch();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.play('round');
    announce(`Round 1. ${mode === 'cpu' ? 'You are Kira, against Bram, the CPU.' : 'Two players. Kira versus Bram.'} Fight!`);
  }

  function endMatch() {
    screen = SCREEN_OVER;
    const winner = world.state.winner;
    if (mode === 'cpu') {
      if (winner === 0) {
        streak += 1;
        if (streak > best) {
          best = streak;
          saveBest(best);
        }
      } else streak = 0;
    }
    const name = world.state.fighters[winner].def.name;
    announce(`${name} wins the match. Press Enter to play again.`);
  }

  function inRect(m, r) {
    return m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h;
  }

  function handleTitle() {
    const actions = input.takeActions();
    const mouse = input.takeMouse();
    hover = {
      two: inRect(mouse, TITLE_BUTTONS.two),
      cpu: inRect(mouse, TITLE_BUTTONS.cpu),
      howto: inRect(mouse, TITLE_BUTTONS.howto),
    };
    if (actions & ACTION_MODE_2P) startMatch('2p');
    else if (actions & ACTION_MODE_CPU) startMatch('cpu');
    else if (mouse.clicked) {
      audio.unlock();
      if (hover.two) startMatch('2p');
      else if (hover.cpu) startMatch('cpu');
      else if (hover.howto) {
        screen = SCREEN_HOWTO;
        announce('How to play. Press Escape to go back.');
      }
    } else if (actions & ACTION_CONFIRM) startMatch('2p');
  }

  function handleHowto() {
    const actions = input.takeActions();
    const mouse = input.takeMouse();
    if ((actions & (ACTION_CONFIRM | ACTION_PAUSE)) || mouse.clicked) {
      screen = SCREEN_TITLE;
      announce('Lantern Clash. Choose a mode.');
    }
  }

  function handleOver() {
    const actions = input.takeActions();
    const mouse = input.takeMouse();
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_TITLE;
      world.resetMatch();
      announce('Lantern Clash. Choose a mode.');
    } else if ((actions & ACTION_CONFIRM) || mouse.clicked) startMatch(mode);
  }

  function handlePaused() {
    const actions = input.takeActions();
    const mouse = input.takeMouse();
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_TITLE;
      world.resetMatch();
      announce('Lantern Clash. Choose a mode.');
    } else if ((actions & ACTION_CONFIRM) || mouse.clicked) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    const p1 = input.player1();
    const p2 = mode === 'cpu' ? autopilotInput(world, 1, random, 0.72) : input.player2();
    const events = world.step(STEP, p1, p2);
    if (events & EVENT_HIT) audio.play('hit');
    if (events & EVENT_BLOCK) audio.play('block');
    if (events & EVENT_JUMP) audio.play('jump');
    if (events & EVENT_BLAST) audio.play('blast');
    if (events & EVENT_SPECIAL) audio.play('special');
    if (events & EVENT_KO) {
      audio.play('ko');
      announce(`Knockout! ${world.state.fighters[world.state.roundWinner].def.name} takes round ${world.state.round}.`);
    } else if (events & EVENT_ROUND) {
      audio.play('bell');
      if (world.state.lastResult === 'time') announce(`Time! ${world.state.fighters[world.state.roundWinner].def.name} takes round ${world.state.round} on health.`);
      else if (world.state.lastResult === 'draw') announce('Draw! The round is fought again.');
    }
    if (events & EVENT_MATCH) audio.play('bell');
    if (world.state.phase === PHASE_MATCH_END && world.state.phaseTime > 1.6 && screen === SCREEN_PLAY) endMatch();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const ui = { best, hover, mode };
    if (screen === SCREEN_TITLE) {
      handleTitle();
      while (accumulator >= STEP) {
        world.step(STEP, { left: false, right: false, jump: false, block: false, jab: false, kick: false, blast: false, special: false }, { left: false, right: false, jump: false, block: false, jab: false, kick: false, blast: false, special: false });
        accumulator -= STEP;
      }
      renderer.draw(world.state, screen, ui, now / 1000);
      return;
    }
    if (screen === SCREEN_HOWTO) {
      handleHowto();
      renderer.draw(world.state, screen, ui, now / 1000);
      return;
    }
    if (screen === SCREEN_OVER) {
      handleOver();
      renderer.draw(world.state, screen, ui, now / 1000);
      return;
    }
    if (screen === SCREEN_PAUSED) {
      handlePaused();
      renderer.draw(world.state, screen, ui, now / 1000);
      return;
    }
    // SCREEN_PLAY
    const actions = input.takeActions();
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      renderer.draw(world.state, screen, ui, now / 1000);
      return;
    }
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
      if (screen !== SCREEN_PLAY) break;
    }
    renderer.draw(world.state, screen, ui, now / 1000);
  }

  // Leaving the tab pauses a running game rather than letting the timer run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Lantern Clash. Two players, or against the CPU. Press 1 or 2 to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
