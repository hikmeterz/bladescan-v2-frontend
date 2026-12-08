// One-button camera switch for drive focus: shows the camera it switches TO
// ("Webcam" while the Insta360 is on screen, "Insta360" while the webcam is).
// It goes through the deck's camera selection (controls.js), so both always
// agree; its state comes from what the preview really shows, because drive
// back switches the preview to the webcam on its own. Hidden during drive back
// by styles.css, as the view is fixed to the webcam there.
export function mountCameraToggle({ button, cameras, preview, session }) {
  const showingWebcam = () => preview.source() === 'webcam';

  function render() {
    const webcam = showingWebcam();
    button.textContent = webcam ? 'Insta360' : 'Webcam';
    button.setAttribute('aria-pressed', String(webcam));
    button.disabled = !webcam && !cameras.isEnabled('webcam');
    button.title = button.disabled ? 'Webcam not connected' : webcam ? 'Show the Insta360' : 'Show the webcam';
  }

  button.addEventListener('click', () => {
    cameras.select(showingWebcam() ? 'insta360' : 'webcam');
    render();
  });
  session.addEventListener('camera-source-change', render);
  render();
  return { render };
}
