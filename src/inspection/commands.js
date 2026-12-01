import { $ } from '../lib/dom.js';
import { api } from '../lib/api.js';

// Finish, Cancel and Take photo. A command whose outcome is unknown is never
// resent automatically; the session poll resolves it.
export function mountCommands({ session, teleop, refresh }) {
  async function command(kind) {
    refresh();
    if ($(kind + '-button').disabled) return;
    const s = session, before = s.current()?.request_id || null;
    s.pending = true;
    s.revision++;
    if (kind === 'finish') s.finishRequestId = before;
    if (kind === 'cancel') s.cancelRequestId = before;
    teleop.stop();
    s.notice = kind === 'finish' ? 'Finishing inspection…' : 'Sending request…';
    refresh();
    try {
      const result = kind === 'finish' ? await api.finishInspection(before) : await api.cancelInspection(before);
      if (!result?.inspection?.state)
        throw Object.assign(new Error('Operation response could not be verified.'), { outcomeUnknown: true });
      s.accept(result.inspection);
      s.notice = '';
    } catch (error) {
      if (kind === 'finish' && !error.outcomeUnknown) s.finishRequestId = null;
      if (kind === 'cancel' && !error.outcomeUnknown) s.cancelRequestId = null;
      s.notice = error.message;
      if (error.outcomeUnknown) {
        s.uncertain = { kind, before };
        s.notice += ' The command will not be sent again until its outcome is verified.';
      }
    } finally {
      s.pending = false;
      s.revision++;
      refresh();
    }
  }

  async function photo() {
    refresh();
    if ($('photo-button').disabled) return;
    const s = session;
    const photoId = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    const id = s.current()?.request_id;
    s.photoPending = true;
    s.photoWaitId = photoId;
    s.revision++;
    teleop.stop();
    s.notice = 'Requesting photo…';
    refresh();
    try {
      const result = await api.capturePhoto(id, photoId);
      s.accept(result.inspection);
      s.notice = '';
    } catch (e) {
      s.notice = e.message;
      if (!e.outcomeUnknown) s.photoWaitId = null;
      else s.notice += ' Photo will not be retried automatically. Finish remains available.';
    } finally {
      s.photoPending = false;
      s.revision++;
      refresh();
    }
  }

  // Tag: the robot takes the time. Shown as a toast over the video, so it is
  // visible with the deck folded away too. Driving is not stopped. A lost reply
  // is retried once with the SAME tag ID (the robot never saves an ID twice).
  let toastTimer = null;
  function toast(text) {
    const el = $('ui-message');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3500);
  }
  const clock = seconds => {
    const t = Math.max(0, Math.floor(seconds)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, sec = t % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(sec).padStart(2, '0');
  };

  async function tag() {
    refresh();
    if ($('tag-button').disabled) return;
    const s = session, id = s.current()?.request_id;
    const tagId = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    s.tagPending = true;
    s.revision++;
    refresh();
    try {
      let result;
      try { result = await api.tagInspection(id, tagId); }
      catch (e) { if (e.status && e.status < 500) throw e; result = await api.tagInspection(id, tagId); }   // lost reply: same ID
      const t = result.tag;
      toast(`Tag ${t.number} saved · ${clock(t.recording_elapsed_s)} · ${Number(t.distance_m).toFixed(2)} m`);
    } catch (e) {
      toast('Tag not saved: ' + e.message);
    } finally {
      s.tagPending = false;
      s.revision++;
      refresh();
    }
  }

  $('tag-button').addEventListener('click', tag);
  $('finish-button').addEventListener('click', () => command('finish'));
  $('cancel-button').addEventListener('click', () => command('cancel'));
  $('photo-button').addEventListener('click', photo);
}
