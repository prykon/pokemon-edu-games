// ---------- TV remote / keyboard-only navigation ----------
// The town map, the school book, and the battle keypad already have their
// own dedicated arrow-key handling (see town.js/school.js/battle.js) because
// arrows there drive game actions (walking, flipping pages) rather than
// moving between buttons. Everywhere else — the title/config/starter
// screens, the lesson picker, move/continue buttons, and every modal
// (pause menu, stats, "My Pokémon", confirmations...) — only had mouse/touch
// click handlers. This file adds a generic fallback: arrows move a focus
// highlight between the current screen/modal's buttons and inputs, and the
// remote's OK button (a standard Enter keydown on every TV platform) clicks
// whatever is focused.
//
// It runs AFTER the screen-specific handlers above (this script is loaded
// last, and registers inside its own DOMContentLoaded callback so it
// attaches after theirs) and bails via e.defaultPrevented whenever one of
// them already claimed the key — so it never fights town movement or book
// flipping for the same arrow press.

const REMOTE_FOCUSABLE_SELECTOR = 'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

function remoteNavIsVisible(el) {
  return !!el && !el.disabled && el.getClientRects().length > 0;
}

// The modal overlay takes priority (it sits on top of whatever screen is
// behind it); otherwise it's the currently active full-screen panel.
function remoteNavScope() {
  const overlay = document.getElementById('modal-overlay');
  if (overlay && !overlay.hidden) return overlay;
  return document.querySelector('.screen.active');
}

// The town map (with no modal open) is fully owned by town.js's own
// movement/interact handling — this module stays out of the way there.
function remoteNavEnabledFor(scope) {
  return !!scope && scope.id !== 'screen-town';
}

function remoteNavFocusables(scope) {
  return Array.from(scope.querySelectorAll(REMOTE_FOCUSABLE_SELECTOR)).filter(remoteNavIsVisible);
}

// Samsung's (and likely other TVs') built-in "Internet" browser app only
// sends the D-pad to the page as real keydown events once something on the
// page is actually keyboard-focused — otherwise it drives an on-screen
// mouse-pointer cursor with the D-pad instead, and OK just clicks wherever
// that pointer sits, so the page's own keydown handlers never fire at all.
// This keeps *something* focused at all times, even on the town map, which
// otherwise deliberately keeps nothing focused so arrows go straight to
// town.js's own movement handling: an invisible tabindex="-1" anchor around
// the map itself (#town-map-wrap) there, and the first real focusable
// control in the current scope everywhere else.
//
// Almost every screen/modal update in this app replaces a whole
// container's innerHTML rather than patching it, which blurs whatever was
// focused inside it — but a browser can defer that blur (to a later layout
// pass) past the DOM mutation that caused it, so document.activeElement
// isn't trustworthy for "is our target still good" right when a
// MutationObserver callback fires. Tracking the element we last asked to
// hold focus, and checking THAT node's own presence/visibility instead,
// sidesteps the timing gap.
let remoteNavTarget = null;

function remoteNavFocus(el) {
  if (!el) return;
  remoteNavTarget = el;
  el.focus();
}

function remoteNavTargetValidIn(scope) {
  return !!remoteNavTarget && scope.contains(remoteNavTarget) && remoteNavIsVisible(remoteNavTarget);
}

function remoteNavEstablishFocus() {
  const scope = remoteNavScope();
  if (!scope) return;

  if (scope.id === 'screen-town') {
    const anchor = document.getElementById('town-map-wrap');
    if (remoteNavTarget !== anchor) remoteNavFocus(anchor);
    return;
  }

  if (remoteNavTargetValidIn(scope)) return;
  const items = remoteNavFocusables(scope);
  if (items.length) remoteNavFocus(items[0]);
}

new MutationObserver(remoteNavEstablishFocus).observe(document.body, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ['hidden', 'class']
});

// A TV remote's physical Back/Return button reaches the page as a keydown,
// but which one depends on the platform: most webviews send a plain
// Escape, while Tizen and webOS send their own vendor key values/codes.
// Checking all of them costs nothing, since none of them are used for
// anything else in this app.
function isBackKey(e) {
  return e.key === 'Escape' || e.key === 'GoBack' || e.key === 'BrowserBack' || e.key === 'XF86Back' ||
    e.keyCode === 10009 || e.keyCode === 461;
}

// The button that represents a safe "step back/cancel" action inside
// whichever modal is open — checked in this order, first visible one wins.
// Kept as an id list here instead of touching every openModal() call site;
// a modal with no matching id (e.g. the nickname prompt, which has no
// cancel option even by mouse) just means Back does nothing there, same as
// a mouse user would find.
const MODAL_BACK_BUTTON_IDS = [
  'btn-resume',       // pause menu -> resume
  'btn-reset-no',     // "reset game?" confirm -> cancel
  'btn-ng-no',        // "start new game?" confirm -> cancel
  'modal-close-btn',  // generic single-button message modals
  'btn-howtoplay-close',
  'btn-pokemon-close',
  'btn-stats-close'
];

function pressBack() {
  const overlay = document.getElementById('modal-overlay');
  if (overlay && !overlay.hidden) {
    for (const id of MODAL_BACK_BUTTON_IDS) {
      const btn = document.getElementById(id);
      if (btn && remoteNavIsVisible(btn)) { btn.click(); return; }
    }
    return;
  }

  const screen = document.querySelector('.screen.active');
  if (!screen) return;

  if (screen.id === 'screen-town') {
    const menuBtn = document.getElementById('btn-menu');
    if (menuBtn) menuBtn.click();
  } else if (screen.id === 'screen-school') {
    const toLessonPicker = document.getElementById('btn-school-back'); // book view -> lesson picker
    const toTown = document.getElementById('btn-school-exit');         // lesson picker -> town
    if (toLessonPicker && remoteNavIsVisible(toLessonPicker)) toLessonPicker.click();
    else if (toTown && remoteNavIsVisible(toTown)) toTown.click();
  } else if (screen.id === 'screen-battle') {
    const notepad = document.getElementById('notepad');
    if (notepad && !notepad.hidden) document.getElementById('btn-toggle-notepad').click();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  remoteNavEstablishFocus();

  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented) return;

    if (isBackKey(e)) { e.preventDefault(); pressBack(); return; }

    const isArrow = e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight';
    const isOk = e.key === 'Enter';
    if (!isArrow && !isOk) return;

    const scope = remoteNavScope();
    if (!remoteNavEnabledFor(scope)) return;

    const active = document.activeElement;
    const isTextField = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA');
    // number/range inputs use Up/Down (spin) and Left/Right (caret/slide)
    // natively for both axes — a plain text input only uses Left/Right for
    // its caret, so Up/Down there are free for us to repurpose as
    // next/previous-field navigation instead of doing nothing.
    const isPlainTextField = (active && active.tagName === 'INPUT' && active.type !== 'number' && active.type !== 'range') ||
      (active && active.tagName === 'TEXTAREA');
    const verticalArrow = e.key === 'ArrowUp' || e.key === 'ArrowDown';

    if (isOk) {
      if (isTextField) {
        // There's no <form> here for Enter to submit, so treat it as "I'm
        // done with this field" and press the screen/modal's main button.
        const primary = scope.querySelector('.rpg-btn-primary:not([disabled])') ||
          remoteNavFocusables(scope).find(el => el !== active);
        if (primary) { e.preventDefault(); primary.click(); }
        return;
      }
      const items = remoteNavFocusables(scope);
      if (!items.includes(active)) {
        // Nothing usable focused yet — first OK press just reveals where
        // focus is, same as a first arrow press would, rather than
        // blind-clicking something the player hasn't seen highlighted.
        if (items.length) { e.preventDefault(); remoteNavFocus(items[0]); }
        return;
      }
      e.preventDefault();
      active.click();
      return;
    }

    // Arrow keys: inside a number/range input, or using Left/Right inside a
    // plain text input, let the browser do its native thing (spin a number,
    // slide a range, move the caret) instead of hijacking the key to change
    // focus. Up/Down inside a plain text input falls through below, since
    // the browser does nothing with them there anyway.
    if (isTextField && !(isPlainTextField && verticalArrow)) return;

    const items = remoteNavFocusables(scope);
    if (!items.length) return;
    e.preventDefault();

    const forward = e.key === 'ArrowDown' || e.key === 'ArrowRight';
    let idx = items.indexOf(active);
    if (idx === -1) {
      idx = forward ? 0 : items.length - 1;
    } else {
      idx = (idx + (forward ? 1 : -1) + items.length) % items.length;
    }
    remoteNavFocus(items[idx]);
  });
});
