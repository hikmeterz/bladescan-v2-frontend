import { $ } from '../lib/dom.js';

// Drive focus (tablet): the control deck folds away below the screen, the live
// view takes the whole stage, and the driving controls float over the video.
// The joystick, speed slider, all-lights slider and photo/tag buttons are MOVED
// (not copied) between the deck and the overlay, so teleop, the LED control and
// their checks stay exactly the same. Driving is stopped on every switch. The
// overlay's own camera switch lives in camera-toggle.js.
const KEY = 'bladescan.driveFocus', SIDE_KEY = 'bladescan.driveFocusSide';
const store = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const load = k => { try { return localStorage.getItem(k); } catch { return null; } };

export function mountDriveFocus({ teleop }) {
  const consoleEl = $('console'), hud = $('focus-hud'), toggle = $('deck-toggle');
  // Elements that move, and the overlay slot each one goes to.
  const moving = [
    [$('led-sliders').querySelector('[data-channel="all"]'), $('focus-drive')],
    [$('speed-level').closest('.vslider'), $('focus-drive')],
    [$('drive-stick'), $('focus-drive')],
    [$('tag-button'), $('focus-photo')],
    [$('photo-button'), $('focus-photo')],
  ].map(([el, slot]) => ({ el, slot, home: el.parentNode, next: el.nextSibling }));

  function set(on) {
    teleop.stop();
    consoleEl.classList.toggle('drive-focus', on);
    hud.hidden = !on;
    toggle.setAttribute('aria-expanded', String(!on));
    if (on) for (const m of moving) m.slot.append(m.el);
    else for (const m of [...moving].reverse()) m.home.insertBefore(m.el, m.next);
    store(KEY, on ? '1' : '0');
    teleop.syncUi();
  }

  function setSide(side) {
    hud.dataset.side = side;
    store(SIDE_KEY, side);
  }

  toggle.addEventListener('click', () => set(true));
  $('focus-exit').addEventListener('click', () => set(false));
  $('focus-swap').addEventListener('click', () => setSide(hud.dataset.side === 'left' ? 'right' : 'left'));

  setSide(load(SIDE_KEY) === 'left' ? 'left' : 'right');
  if (load(KEY) === '1') set(true);

  // State and distance are written by view.js; only the status tone is mirrored.
  return {
    render() {
      if (hud.hidden) return;
      $('focus-dot').dataset.tone = $('status-dot').dataset.tone || '';
    },
  };
}
