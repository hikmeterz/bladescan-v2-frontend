// Capture guide: a green box in the middle of each Insta360 lens, showing the
// operator what a photo frame takes from that lens (as in BladeScan v1,
// grstech-bladescan-APP-UI/src/components/imagestream.jsx). Every photo's
// front/rear lens crops are cut from exactly this area by the backend; the
// geometry is defined there (backend src/media/captureGuide.js) and the two
// numbers below must stay equal to it.
//
// In camera pixels the box is upright (the camera lies on its side). When the
// lenses are shown upright (lens-layout.js, lens-view.js) the box turns with
// them and lies flat, as in v1. It is an SVG drawn in the picture's own pixels
// (viewBox = frame size), laid over the picture with the same "contain" fit, so
// it stays on the same spot in fullscreen, drive focus or any tablet
// orientation. styles.css hides it while there is no picture or the webcam is shown.
import { UPRIGHT_LENSES } from './lens-layout.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
// Short side of the box as a share of the lens size (v1 value, tuned by eye),
// and the photo frame's long/short ratio.
const SHORT_SIDE_RATIO = 0.3;
const PHOTO_RATIO = 16 / 9;

// The two boxes for a frame of width x height (two square lenses side by side).
// Each box turns about its lens centre with the lens, so only its sides swap.
export function guideBoxes(width, height, upright = UPRIGHT_LENSES) {
  const half = width / 2,
    lens = Math.min(half, height);
  const short = lens * SHORT_SIDE_RATIO,
    long = short * PHOTO_RATIO;
  const [w, h] = upright ? [long, short] : [short, long];
  return [half / 2, half + half / 2].map(cx => ({ x: cx - w / 2, y: height / 2 - h / 2, width: w, height: h }));
}

export function mountCaptureGuide({ image, svg }) {
  let size = '';

  function rect(box, className, strokeWidth) {
    const r = document.createElementNS(SVG_NS, 'rect');
    for (const [k, v] of Object.entries(box)) r.setAttribute(k, String(v));
    r.setAttribute('class', className);
    r.setAttribute('stroke-width', String(strokeWidth));
    return r;
  }

  function draw(width, height) {
    if (`${width}x${height}` === size) return;
    size = `${width}x${height}`;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const stroke = Math.max(2, Math.round(Math.min(width / 2, height) * 0.004));
    // A dark edge under the green line keeps it visible on bright walls.
    svg.replaceChildren(
      ...guideBoxes(width, height).flatMap(box => [rect(box, 'edge', stroke + 2), rect(box, 'line', stroke)]),
    );
  }

  // Follow the real frame size; webcam frames do not change the guide.
  image.addEventListener('load', () => {
    if (image.dataset.source === 'insta360' && image.naturalWidth && image.naturalHeight)
      draw(image.naturalWidth, image.naturalHeight);
  });
  draw(1920, 960); // the robot's preview size, until the first frame arrives
}
