// Keyboard and mouse input for Starlight Survey: thrust keys, click-to-scan,
// and the start/restart keys. One object owns every listener so the game
// loop just reads the current state each frame.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    thrustX: 0,
    thrustY: 0,
    click: null,
    started: false,
    restarted: false,
  };

  const KEYMAP = {
    ArrowUp: [0, -1], KeyW: [0, -1],
    ArrowDown: [0, 1], KeyS: [0, 1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0],
    ArrowRight: [1, 0], KeyD: [1, 0],
  };

  function recomputeThrust() {
    let x = 0;
    let y = 0;
    for (const code of keys) {
      const dir = KEYMAP[code];
      if (dir) {
        x += dir[0];
        y += dir[1];
      }
    }
    state.thrustX = x;
    state.thrustY = y;
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Enter' || event.code === 'Space') state.started = true;
    if (event.code === 'KeyR') state.restarted = true;
    if (KEYMAP[event.code]) {
      keys.add(event.code);
      recomputeThrust();
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    recomputeThrust();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    recomputeThrust();
  });

  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.click = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  });

  return state;
}

/** The planet under a click, if the click falls inside one. */
export function planetAt(world, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const planet of world.planets) {
    const d = Math.hypot(x - planet.x, y - planet.y);
    if (d < planet.radius + 26 && d < bestDistance) {
      bestDistance = d;
      best = planet;
    }
  }
  return best;
}
