// Plain-language reason for an interrupted inspection, from the robot's
// technical message (robot_inspection inspection_server / camera_session).
// The message lists the cause first; later parts ("Kamera kapanisi: …") are
// consequences of closing the recording.
const RULES = [
  [/multiplex|video kapanisi|video hatti|video giris|video verisi|video dosyasi|mp4/i, 'preview recording error'],
  [/guncellenmiyor|yayini beklenmedik|stoprecording|disconnected|not connected|kamera durdurma/i,
    'camera connection lost'],
  [/odometri|\/odom/i, 'position data lost'],
  [/kayit sureci|kayit dosyasi|rosbag|recorder/i, 'ROS recording stopped'],
  [/photo operation/i, 'photo took too long'],
];

export function failureReason(message) {
  const first = String(message || '').split(';')[0];
  for (const [pattern, reason] of RULES) if (pattern.test(first)) return reason;
  return 'recording error';
}

// Operator text for an aborted inspection: what happened and what to do.
export function interruptedText(message) {
  return `Recording interrupted (${failureReason(message)}). The original video is safe on the camera. `
    + 'Recover it from the dashboard: Details → Recover this inspection.';
}
