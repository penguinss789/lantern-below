// Input: keyboard, mouse and touch folded into a few actions the game
// reads — primary (cast charge / strike / reel), aim, and menu keys.
// Pointer positions are mapped back into the 1280x720 scene.
import { H, W } from './config.js';

export function makeInput(canvas, onAction) {
  const state = {
    primary: false,
    aimLeft: false,
    aimRight: false,
    pointer: null, // {x, y} in scene coordinates
  };
  const toScene = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / W, rect.height / H);
    const ox = (rect.width - W * scale) / 2;
    const oy = (rect.height - H * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  };
  const press = (down) => {
    if (state.primary === down) return;
    state.primary = down;
    onAction(down ? 'primary-down' : 'primary-up');
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') { event.preventDefault(); press(true); }
    else if (key === 'arrowleft' || key === 'a') state.aimLeft = true;
    else if (key === 'arrowright' || key === 'd') state.aimRight = true;
    else if (key === 'arrowup' || key === 'w') onAction('up');
    else if (key === 'arrowdown' || key === 's') onAction('down');
    else if (key === 'enter') onAction('confirm');
    else if (key === 'b' || key === 'tab') { event.preventDefault(); onAction('shop'); }
    else if (key === 'h') onAction('help');
    else if (key === 'm') onAction('mute');
    else if (key === 'p') onAction('pause');
    else if (key === 'escape') onAction('back');
    else if (key >= '1' && key <= '4') onAction(`bait-${key}`);
    else if (key === 'e') onAction('end-day');
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') press(false);
    else if (key === 'arrowleft' || key === 'a') state.aimLeft = false;
    else if (key === 'arrowright' || key === 'd') state.aimRight = false;
  });
  canvas.addEventListener('pointermove', (event) => { state.pointer = toScene(event); });
  canvas.addEventListener('pointerdown', (event) => {
    state.pointer = toScene(event);
    onAction('pointer-down', state.pointer);
    press(true);
  });
  window.addEventListener('pointerup', () => press(false));
  canvas.addEventListener('pointerleave', () => { state.pointer = null; });
  return state;
}
