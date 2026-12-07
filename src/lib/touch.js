// Tablet behaviour: a long press must not open Chrome's own menus ("Open image
// in new tab", "Download image", link menus) or drag images and links around.
// Only touch/pen presses are blocked, so a mouse right-click on a desktop still
// works. Form fields keep their menu, so text can still be pasted into them.
// Long-press text selection is switched off in CSS (portal.css, styles.css).
const EDITABLE = 'input, textarea, [contenteditable]';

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
