import { lensHalves } from './lens-layout.js';

// Draws each Insta360 frame upright on a canvas: every lens half is turned in
// place (lens-layout.js). The <img> keeps receiving the frames from preview.js
// and stays the source; styles.css shows the canvas instead of it while the
// Insta360 is the source. Drawing happens once per new frame (about 10/s), not
// on every screen refresh.
//
// Load check: with ?perf=1 in the address, the average drawing time per frame
// and the frames drawn per second are shown in a corner of the live view.
export function mountLensView({ image, canvas, stats = null }) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let total = 0,
    frames = 0,
    windowStart = performance.now();

  function draw() {
    if (image.dataset.source !== 'insta360' || !image.naturalWidth) return;
    const started = performance.now();
    const width = image.naturalWidth,
      height = image.naturalHeight;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    for (const half of lensHalves(width, height)) {
      // Turn about the centre of the half; a square lens stays in its place.
      ctx.save();
      ctx.translate(half.x + half.width / 2, half.height / 2);
      ctx.rotate((half.turn * Math.PI) / 180);
      ctx.drawImage(image, half.x, 0, half.width, half.height, -half.width / 2, -half.height / 2, half.width, half.height);
      ctx.restore();
    }
    measure(performance.now() - started);
  }

  function measure(ms) {
    if (!stats) return;
    total += ms;
    frames += 1;
    const elapsed = performance.now() - windowStart;
    if (elapsed < 2000) return;
    stats.textContent = `lens view: ${(total / frames).toFixed(1)} ms/frame · ${((frames * 1000) / elapsed).toFixed(1)} frames/s`;
    total = 0;
    frames = 0;
    windowStart = performance.now();
  }

  image.addEventListener('load', draw);
}
