// Keyboard and pointer input for two players on one keyboard, plus the mouse for menus.
// Held keys give movement; attack keys are read every step and the world turns them into
// one-shot presses, so a tap between two frames is never lost and never counted twice.
// Player 1: A/D move, W jump, S block, F jab, G kick, H blast, R special.
// Player 2: arrows move/jump/block, numpad or , . / ' for jab/kick/blast/special.
// P pauses, M mutes, Enter/Space confirms on menus, 1/2 pick a mode on the title screen.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MODE_2P = 4;
export const ACTION_MODE_CPU = 8;

const P1 = {
  left: new Set(['KeyA']),
  right: new Set(['KeyD']),
  jump: new Set(['KeyW']),
  block: new Set(['KeyS']),
  jab: new Set(['KeyF']),
  kick: new Set(['KeyG']),
  blast: new Set(['KeyH']),
  special: new Set(['KeyR']),
};

const P2 = {
  left: new Set(['ArrowLeft']),
  right: new Set(['ArrowRight']),
  jump: new Set(['ArrowUp']),
  block: new Set(['ArrowDown']),
  jab: new Set(['Numpad1', 'Comma']),
  kick: new Set(['Numpad2', 'Period']),
  blast: new Set(['Numpad3', 'Slash']),
  special: new Set(['Numpad0', 'Quote']),
};

function bindKeys(target, map, held) {
  for (const [action, codes] of Object.entries(map)) {
    for (const code of codes) {
      held[code] = { action, target };
    }
  }
}

export function createInput(canvas) {
  const held = {};
  bindKeys(null, P1, held);
  bindKeys(null, P2, held);
  const down = new Set();
  let actions = 0;
  let mouse = { x: 0, y: 0, clicked: false };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const entry = held[event.code];
    if (entry) {
      down.add(event.code);
      event.preventDefault();
      return;
    }
    if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
    else if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    else if (event.code === 'Digit1') actions |= ACTION_MODE_2P;
    else if (event.code === 'Digit2') actions |= ACTION_MODE_CPU;
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    down.delete(event.code);
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    down.clear();
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
      clicked: mouse.clicked,
    };
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
      clicked: true,
    };
    actions |= ACTION_CONFIRM;
  });

  function readPlayer(map) {
    const input = { left: false, right: false, jump: false, block: false, jab: false, kick: false, blast: false, special: false };
    for (const [action, codes] of Object.entries(map)) {
      for (const code of codes) {
        if (down.has(code)) {
          input[action] = true;
          break;
        }
      }
    }
    return input;
  }

  return {
    player1() { return readPlayer(P1); },
    player2() { return readPlayer(P2); },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Mouse position in canvas pixels, plus whether it was clicked since the last read. */
    takeMouse() {
      const m = mouse;
      mouse = { ...mouse, clicked: false };
      return m;
    },
  };
}
