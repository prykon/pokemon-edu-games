// ---------- USB/Bluetooth gamepad support ----------
// Samsung's built-in TV browser has no supported way for a webpage to
// receive real D-pad key events (see remote-nav.js's comments) — but a
// USB/Bluetooth gamepad plugged into whatever's actually running the
// browser (a PC, mini PC, Android box... feeding the TV over HDMI) uses
// the standard W3C Gamepad API, which works the same way in any real
// desktop/Android browser regardless of TV vendor.
//
// The Gamepad API has no "keydown"-style events — it has to be polled —
// so this polls every frame and translates D-pad/stick/button presses
// into the exact same synthetic keydown events a real keyboard would
// send. That means it reuses 100% of the existing arrow/Enter/Escape
// handling (town movement, remote-nav's menu navigation, Back) with no
// changes to any of those files.

// Standard Gamepad mapping (https://w3c.github.io/gamepad/#remapping):
// face button 0 ("A"/Cross) = confirm, button 1 ("B"/Circle) = back,
// buttons 12-15 = D-pad up/down/left/right. Most USB/Bluetooth gamepads
// report this mapping in Chrome/Firefox; an unusual controller that
// doesn't would need different indices here.
const GAMEPAD_BTN_CONFIRM = 0;
const GAMEPAD_BTN_BACK = 1;
const GAMEPAD_BTN_UP = 12;
const GAMEPAD_BTN_DOWN = 13;
const GAMEPAD_BTN_LEFT = 14;
const GAMEPAD_BTN_RIGHT = 15;
const GAMEPAD_STICK_DEADZONE = 0.5;

// Matches a held key's native OS auto-repeat (first repeat after a short
// delay, then faster) — movement should keep going while held, but
// confirm/back are one-shot per press regardless of how long it's held.
const GAMEPAD_REPEAT_DELAY_MS = 450;
const GAMEPAD_REPEAT_RATE_MS = 350;

function gamepadDispatchKey(key) {
  document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

function gamepadButtonPressed(btn) {
  return !!btn && btn.pressed;
}

// name -> { active: was this logical input down as of the last poll,
// nextFireAt: performance.now() timestamp of the next allowed repeat }
const gamepadInputState = {};

function gamepadUpdateInput(name, isActive, key, repeats) {
  const now = performance.now();
  let s = gamepadInputState[name];
  if (!s) { s = { active: false, nextFireAt: 0 }; gamepadInputState[name] = s; }

  if (!isActive) { s.active = false; return; }

  if (!s.active) {
    s.active = true;
    gamepadDispatchKey(key);
    s.nextFireAt = now + GAMEPAD_REPEAT_DELAY_MS;
  } else if (repeats && now >= s.nextFireAt) {
    gamepadDispatchKey(key);
    s.nextFireAt = now + GAMEPAD_REPEAT_RATE_MS;
  }
}

function gamepadPoll() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const pad = pads && Array.prototype.find.call(pads, p => p && p.connected);

  if (pad) {
    const buttons = pad.buttons || [];
    const axes = pad.axes || [];
    const stickX = axes[0] || 0;
    const stickY = axes[1] || 0;

    const up = gamepadButtonPressed(buttons[GAMEPAD_BTN_UP]) || stickY < -GAMEPAD_STICK_DEADZONE;
    const down = gamepadButtonPressed(buttons[GAMEPAD_BTN_DOWN]) || stickY > GAMEPAD_STICK_DEADZONE;
    const left = gamepadButtonPressed(buttons[GAMEPAD_BTN_LEFT]) || stickX < -GAMEPAD_STICK_DEADZONE;
    const right = gamepadButtonPressed(buttons[GAMEPAD_BTN_RIGHT]) || stickX > GAMEPAD_STICK_DEADZONE;
    const confirm = gamepadButtonPressed(buttons[GAMEPAD_BTN_CONFIRM]);
    const back = gamepadButtonPressed(buttons[GAMEPAD_BTN_BACK]);

    gamepadUpdateInput('up', up, 'ArrowUp', true);
    gamepadUpdateInput('down', down, 'ArrowDown', true);
    gamepadUpdateInput('left', left, 'ArrowLeft', true);
    gamepadUpdateInput('right', right, 'ArrowRight', true);
    gamepadUpdateInput('confirm', confirm, 'Enter', false);
    gamepadUpdateInput('back', back, 'Escape', false);
  }

  requestAnimationFrame(gamepadPoll);
}

document.addEventListener('DOMContentLoaded', () => {
  window.addEventListener('gamepadconnected', (e) => {
    console.log('Gamepad connected:', e.gamepad.id, 'mapping:', e.gamepad.mapping);
  });
  requestAnimationFrame(gamepadPoll);
});
