// How the Insta360 preview is laid out on the inspection screen. The camera
// lies on its side, so each lens arrives turned by 90 degrees. With
// UPRIGHT_LENSES each lens is turned upright in place: the front lens (left
// half) clockwise, the rear lens (right half) anticlockwise, the same turns the
// backend uses for the front/rear lens crops (src/media/captureGuide.js). The
// two lenses stay side by side and keep their places.
export const UPRIGHT_LENSES = true;

// The two lens halves of a width x height frame and their turn in degrees.
export function lensHalves(width, height) {
  const half = width / 2;
  return [
    { lens: 'front', x: 0, width: half, height, turn: 90 },
    { lens: 'rear', x: half, width: half, height, turn: -90 },
  ];
}
