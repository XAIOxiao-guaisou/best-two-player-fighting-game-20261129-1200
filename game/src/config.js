// Lantern Clash — every tuning number, colour and move in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size. All times are seconds, all speeds px/s.

export const FIELD = { width: 1280, height: 720, groundY: 612, leftWall: 48, rightWall: 1232 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const MATCH = {
  maxHp: 100,
  maxMeter: 100,
  roundSeconds: 60,
  roundsToWin: 2,
  introSeconds: 1.6,
  roundEndSeconds: 2.4,
  matchEndSeconds: 4.0,
  gravity: 2600,
  jumpSpeed: 880,
  walkPush: 26,
};

export const BODY = { width: 62, height: 148 };

/**
 * One move. range is the reach of the hitbox in front of the fighter's chest;
 * startup/active/recovery are seconds; damage is HP; knockback is px/s shove;
 * hitstun is how long the victim cannot act; meterCost is spent, meterGain is earned on hit.
 */
export const MOVES = {
  jab:     { startup: 0.08, active: 0.08, recovery: 0.14, range: 82,  damage: 5,  knockback: 130, hitstun: 0.26, blockstun: 0.12, meterCost: 0,  meterGain: 6 },
  kick:    { startup: 0.15, active: 0.10, recovery: 0.26, range: 122, damage: 9,  knockback: 240, hitstun: 0.38, blockstun: 0.16, meterCost: 0,  meterGain: 9 },
  blast:   { startup: 0.20, active: 0.02, recovery: 0.32, range: 0,   damage: 8,  knockback: 180, hitstun: 0.42, blockstun: 0.18, meterCost: 25, meterGain: 7 },
  special: { startup: 0.24, active: 0.16, recovery: 0.42, range: 172, damage: 16, knockback: 460, hitstun: 0.62, blockstun: 0.24, meterCost: 50, meterGain: 0 },
};

export const PROJECTILE = {
  ember: { speed: 640, radius: 16, damage: 8 },
  tide:  { speed: 470, radius: 22, damage: 8 },
};

export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'Kira',
    title: 'the Ember Fox',
    walkSpeed: 275,
    jumpSpeed: 920,
    colors: { fur: '#e8641f', furDark: '#b8430f', belly: '#ffd9a0', ear: '#7a2d08', flame: '#ffb347', flameHot: '#ffe066', eye: '#2b1206' },
    blastKind: 'ember',
    blastName: 'Ember Bolt',
    specialName: 'Foxfire Spiral',
    blurb: 'A quick-footed fox spirit who dances between the lanterns and throws fire.',
  },
  bram: {
    id: 'bram',
    name: 'Bram',
    title: 'the Tide Ox',
    walkSpeed: 195,
    jumpSpeed: 820,
    colors: { fur: '#2e7f8a', furDark: '#1d5560', belly: '#bfe8e2', ear: '#123f47', flame: '#7fd4ff', flameHot: '#d6f6ff', eye: '#08262b' },
    blastKind: 'tide',
    blastName: 'Tide Wave',
    specialName: 'Quake Slam',
    blurb: 'A slow, heavy ox of the river who answers every rush with a horn and a wave.',
  },
};

export const PALETTE = {
  skyTop: '#1a1033',
  skyMid: '#3b1d4e',
  skyLow: '#7a2d3f',
  moon: '#ffe9b0',
  mountainFar: '#2c1c44',
  mountainNear: '#211631',
  stageTop: '#8a5a34',
  stageSide: '#5e3a20',
  stageEdge: '#c98f4e',
  plank: '#6b4426',
  lanternRed: '#ff5a3c',
  lanternGold: '#ffc53d',
  torch: '#ff9a3c',
  hudBack: '#171224',
  hudBorder: '#f4e8c8',
  hpFull: '#ffd23d',
  hpLow: '#ff4d3d',
  meter: '#57c8ff',
  meterFull: '#8ef7ff',
  text: '#f7efdc',
  muted: '#b9a98c',
  ko: '#ff5340',
  banner: '#241a33',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best result (most rounds won in a row, vs CPU) is kept between visits. */
export const BEST_KEY = 'lantern-clash.best-streak';
