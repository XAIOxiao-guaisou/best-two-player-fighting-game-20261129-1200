// The screenshot scenes behind ?shot=start|clash|blast|ko. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by the same autopilot
// the CPU uses, so the frame is what a real match looks like and the same seed always
// gives the same frame.
import { STEP } from './config.js';
import { autopilotInput, EVENT_HIT, EVENT_KO, PHASE_FIGHT } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const IDLE = { left: false, right: false, jump: false, block: false, jab: false, kick: false, blast: false, special: false };

function skipIntro(world) {
  while (world.state.phase !== PHASE_FIGHT) world.step(STEP, IDLE, IDLE);
}

/** Set `world` to the named scene and return the screen to draw over it. */
export function stageShot(name, world, random) {
  world.resetMatch();
  if (name === 'start') {
    for (let i = 0; i < 5 / STEP; i += 1) world.step(STEP, IDLE, IDLE);
    return { screen: SCREEN_TITLE };
  }
  if (name === 'blast') {
    skipIntro(world);
    const [a, b] = world.state.fighters;
    a.x = 430;
    b.x = 850;
    a.meter = 100;
    b.meter = 100;
    const blast1 = { ...IDLE, blast: true };
    const blast2 = { ...IDLE, blast: true };
    world.step(STEP, blast1, blast2);
    // Let both bolts fly until they are near the middle of the stage: they spawn on step
    // 13 and meet after about 17 more, so 24 steps after the press catches both
    // mid-flight, before they clash.
    for (let i = 0; i < 24; i += 1) world.step(STEP, IDLE, IDLE);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'ko') {
    skipIntro(world);
    // Kira fights well; Bram stands still, so the round ends in a knockout.
    for (let i = 0; i < 600 / STEP; i += 1) {
      const events = world.step(
        STEP,
        autopilotInput(world, 0, random, 0.9),
        autopilotInput(world, 1, random, 0.7, true),
      );
      if (events & EVENT_KO) break;
    }
    // Hold the K.O. banner a beat so it reads in the frame.
    for (let i = 0; i < 0.5 / STEP; i += 1) world.step(STEP, IDLE, IDLE);
    return { screen: SCREEN_PLAY };
  }
  // 'clash' (and any other name): a real mid-fight exchange, frozen just after a hit lands.
  skipIntro(world);
  let hitAt = -1;
  for (let i = 0; i < 30 / STEP; i += 1) {
    const events = world.step(
      STEP,
      autopilotInput(world, 0, random, 0.75),
      autopilotInput(world, 1, random, 0.75),
    );
    if (events & EVENT_HIT) {
      hitAt = i;
      break;
    }
    if (events & EVENT_KO) break;
  }
  if (hitAt >= 0) {
    for (let i = 0; i < 6; i += 1) world.step(STEP, IDLE, IDLE);
  }
  return { screen: SCREEN_PLAY };
}
