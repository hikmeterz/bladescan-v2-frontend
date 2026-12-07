// Hardware status on the inspection screen, from /api/hardware/status (polled
// every 3 s): the device grid and readings in the status dialog, and in the
// status bar the device count plus a green/red badge per device fitted on this robot.
// Devices not fitted (configured === false, the second robot's) are greyed in
// the dialog and left out of the bar and the count, as on the dashboard.
const DEVICES = [
  ['motors', 'Motors'], ['thermal', 'Thermal'], ['dslr', 'DSLR'], ['imu', 'IMU'],
  ['lidar', 'LiDAR'], ['realsense', 'RealSense'], ['insta360', 'Insta360'],
  ['lidar3d', '3D LiDAR'], ['leds', 'LEDs'], ['webcam', 'Webcam'],
];
const READINGS = [
  ['robot_temp', 'robot-temp', '°C'],
  ['led_temp', 'led-temp', '°C'],
  ['battery_percentage', 'battery-value', '%'],
];

export function startHardwareStatus() {
  const grid = document.getElementById('hardware-grid');
  const summary = document.getElementById('hardware-summary');
  const bar = document.getElementById('device-pills');
  const controls = new Map();
  for (const [id, name] of DEVICES) {
    const row = document.createElement('label');
    row.className = 'hardware-node';
    row.dataset.state = 'error';
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.disabled = true;
    check.setAttribute('aria-label', name + ' node status');
    const label = document.createElement('span');
    label.textContent = name;
    row.append(check, label);
    grid.append(row);
    controls.set(id, { name, row, check });
  }

  let running = true, timer;
  // Devices fitted on this robot, from the last good status: shown red while
  // the status cannot be read, so a lost connection does not hide them.
  let lastFitted = [];

  function render(data, error) {
    const fitted = [];
    for (const [id, { name, row, check }] of controls) {
      const item = data?.items?.find(i => i.id === id);
      if (!error && item?.configured === false) {
        check.checked = false;
        row.dataset.state = 'unused';
        row.title = item.detail || 'Not used on this robot';
        continue;
      }
      check.checked = !error && item?.ok === true;
      row.dataset.state = check.checked ? 'ready' : 'error';
      row.title = error || item?.detail || 'Status unavailable';
      if (!error && item) fitted.push({ name, ok: check.checked, detail: row.title });
    }

    if (!error) lastFitted = fitted.map(d => d.name);
    const shown = error ? lastFitted.map(name => ({ name, ok: false, detail: error })) : fitted;
    summary.textContent = !error && fitted.length
      ? `Devices ${fitted.filter(d => d.ok).length}/${fitted.length}` : 'Devices —';
    bar.replaceChildren(...shown.map(d => {
      const pill = document.createElement('span');
      pill.className = 'device';
      pill.dataset.state = d.ok ? 'ok' : 'error';
      pill.title = d.detail;
      pill.textContent = d.name;
      return pill;
    }));

    for (const [id, target, unit] of READINGS) {
      const item = data?.items?.find(i => i.id === id), el = document.getElementById(target);
      el.textContent = (!error && item?.ok === true && Number.isFinite(item.value) ? item.value.toFixed(1) : '—') + ' ' + unit;
      el.title = error || item?.detail || 'No sensor data';
    }
    const insta = data?.items?.find(i => i.id === 'insta360');
    document.getElementById('insta-reading').textContent = error ? 'Unavailable' : insta?.ok ? 'Online' : 'Offline';
  }

  async function poll() {
    try {
      const r = await fetch('/api/hardware/status', {
        cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.timeout(2500),
      });
      if (!r.ok) throw Error('Status unavailable');
      const data = await r.json();
      if (!Array.isArray(data.items)) throw Error('Invalid status');
      if (running) render(data);
    } catch {
      if (running) render(null, 'Status unavailable');
    }
    if (running) timer = setTimeout(poll, 3000);
  }

  render(null, 'Checking…');
  poll();
  const offline = () => render(null, 'Connection lost');
  window.addEventListener('offline', offline);
  return () => {
    running = false;
    clearTimeout(timer);
    window.removeEventListener('offline', offline);
  };
}
