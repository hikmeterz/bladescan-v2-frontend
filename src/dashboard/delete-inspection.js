import { request } from '../lib/api.js';
import { plural } from '../lib/format.js';

// Deleting an inspection also deletes its files on the camera SD card (the
// backend refuses when the camera is not connected). This module asks the
// backend what each delete would remove from the camera, turns that into the
// confirmation dialog's text, and sends the delete itself.
const path = id => `/api/inspections/${encodeURIComponent(id)}/delete`;

// The backend gives the camera up to 60 s to delete large videos.
const DELETE_TIMEOUT_MS = 90000;

export function deleteInspection(id) {
  return request(path(id), { method: 'POST', body: { confirm: id }, timeoutMs: DELETE_TIMEOUT_MS });
}

// { details, warning } about the camera for the inspections `ids`.
export async function cameraDeletionText(ids) {
  const previews = await Promise.all(
    ids.map(id => request(path(id), { timeoutMs: 15000 }).then(r => r.preview, () => null)),
  );
  return describeCameraDeletion(previews);
}

// Pure text from the previews (null = could not be checked).
export function describeCameraDeletion(previews) {
  const known = previews.filter(Boolean);
  const sum = pick => known.reduce((n, p) => n + pick(p), 0);
  const files = sum(p => p.camera_files),
    shared = sum(p => p.shared_camera_files),
    videos = sum(p => p.not_downloaded.videos),
    photos = sum(p => p.not_downloaded.photos),
    unknown = previews.length - known.length;

  const details = [
    files
      ? `${plural(files, 'file')} on the camera SD card (videos and photos) ${files === 1 ? 'is' : 'are'} deleted too, so the camera must be connected.`
      : 'There are no files on the camera to delete.',
    shared ? `${plural(shared, 'camera file')} also ${shared === 1 ? 'belongs to another inspection and stays' : 'belong to other inspections and stay'} on the camera.` : '',
    unknown ? `The camera files of ${plural(unknown, 'inspection')} could not be checked.` : '',
  ].filter(Boolean).join(' ');

  const lost = [videos && plural(videos, 'video'), photos && plural(photos, 'photo')].filter(Boolean).join(' and ');
  const warning = lost
    ? `${lost} ${videos + photos === 1 ? 'was' : 'were'} never downloaded to the Jetson: the camera holds the only copy, so ${videos + photos === 1 ? 'it is' : 'they are'} lost permanently.`
    : '';
  return { details, warning };
}
