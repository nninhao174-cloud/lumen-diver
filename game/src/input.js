// Lumen Diver — keyboard + mouse input. One clear job: read the player.
export function createInput(canvas) {
  const input = {
    left: false, right: false, up: false, down: false,
    dash: false, // edge-triggered: true for one step when Space is pressed
    mouseX: 0, mouseY: 0, mouseActive: false,
  };
  const keys = new Set();
  const keyMap = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };

  function refresh() {
    input.left = keys.has('left');
    input.right = keys.has('right');
    input.up = keys.has('up');
    input.down = keys.has('down');
  }

  window.addEventListener('keydown', (e) => {
    if (keyMap[e.code]) {
      keys.add(keyMap[e.code]);
      refresh();
      e.preventDefault();
    }
    if (e.code === 'Space') {
      input.dash = true;
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (keyMap[e.code]) {
      keys.delete(keyMap[e.code]);
      refresh();
    }
  });
  window.addEventListener('blur', () => {
    keys.clear();
    refresh();
    input.mouseActive = false;
  });

  function pointerToWorld(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }
  canvas.addEventListener('pointermove', (e) => {
    const p = pointerToWorld(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseActive = true;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = pointerToWorld(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseActive = true;
  });
  canvas.addEventListener('pointerleave', () => {
    input.mouseActive = false;
  });
  return input;
}

// Call once per fixed step, after the world has consumed the dash edge.
export function clearDash(input) {
  input.dash = false;
}
