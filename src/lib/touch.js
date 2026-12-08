// Tablet behaviour: a long press must not open Chrome's own menus ("Open image
// in new tab", "Download image", link menus) or drag images and links around.
// Only touch/pen presses are blocked, so a mouse right-click on a desktop still
// works. Text fields keep their menu, so text can still be pasted into them;
// sliders, checkboxes and other inputs do not (the speed slider showed the menu).
// Long-press text selection is switched off in CSS (portal.css, styles.css).
const TEXT_INPUTS = ['text', 'password', 'search', 'number', 'email', 'tel', 'url'];
const EDITABLE = [
  'textarea',
  '[contenteditable]',
  'input:not([type])',
  ...TEXT_INPUTS.map(type => `input[type="${type}"]`),
].join(', ');

export function blockLongPressMenus() {
  let lastPointer = 'mouse';
  window.addEventListener('pointerdown', event => (lastPointer = event.pointerType), true);

  window.addEventListener('contextmenu', event => {
    if (lastPointer === 'mouse') return;
    if (event.target instanceof Element && event.target.closest(EDITABLE)) return;
    event.preventDefault();
  });

  window.addEventListener('dragstart', event => {
    if (event.target instanceof Element && event.target.closest('img, a')) event.preventDefault();
  });
}
