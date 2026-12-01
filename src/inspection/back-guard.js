// "Are you sure?" for the back button on the inspection screen.
//
// Chrome's back button and the tablet's back gesture both go back one history
// entry. An extra entry for this same page is added, so "back" lands on it and
// the page can ask before leaving. Chrome skips entries added without a user
// gesture, so the entry is added on the operator's first touch or key press
// (driving always starts with a touch). On a touch screen the gesture counts
// only when the finger lifts (pointerup/touchend), not on pointerdown.
//
// Leaving the page on purpose (buttons, end of inspection) must go through
// leavePage(), which first removes the extra entry; otherwise the next "back"
// on the dashboard would land on this page again.
let armed = false;
let leaving = null;   // { url, replace } while removing the extra entry

function arm() {
  if (armed || leaving) return;
  history.pushState({ backGuard: true }, '');
  armed = true;
}

// beforeAsk(): called first (stop driving). message(): question text.
export function installBackGuard({ beforeAsk, message }) {
  for (const type of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(type, arm, true);
  window.addEventListener('popstate', () => {
    if (leaving) {
      const { url, replace } = leaving;
      if (url) replace ? location.replace(url) : location.assign(url);
      return;
    }
    if (!armed) return;
    armed = false;   // the extra entry is gone: we are on the page's own entry now
    beforeAsk();
    if (confirm(message())) {
      leaving = { url: null };
      history.back();
    } else {
      arm();
    }
  });
}

// Navigate away without asking.
export function leavePage(url, { replace = false } = {}) {
  if (!armed) {
    if (replace) location.replace(url);
    else location.assign(url);
    return;
  }
  leaving = { url, replace };
  armed = false;
  history.back();   // popstate then performs the navigation
}
