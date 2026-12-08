import { node } from '../lib/dom.js';
import { request } from '../lib/api.js';
import { sectionLabel } from '../lib/format.js';

// "Edit…" in Details: corrects a finished inspection's plant, turbine, blade
// and section (backend inspection/inspectionEditor.js, which also renames its
// folder on the Jetson). Values come from the same catalog as the start form.
// Resolves true when the change was saved. Styles: portal.css (#edit-inspection).
// TODO(frontend cleanup): the plant -> turbine select logic also lives in
// inspection-options.js; share one helper once the start form is refactored.
const FIELDS = [
  ['plant', 'Plant'],
  ['turbine', 'Turbine'],
  ['blade', 'Blade'],
  ['section', 'Section'],
];

function select(name) {
  const el = node('select');
  el.name = name;
  return el;
}

function fill(el, values, current, label = v => v) {
  el.replaceChildren(...values.map(v => new Option(label(v), v)));
  // A value no longer in the catalog stays visible but cannot be saved.
  if (current && !values.includes(current)) el.prepend(new Option(`${label(current)} (not listed)`, current));
  el.value = current || values[0] || '';
}

export function editInspection(r, { exportedToUsb = false } = {}) {
  let dialog = document.getElementById('edit-inspection');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'edit-inspection';
    document.body.append(dialog);
  }
  return new Promise(resolve => {
    let saved = false,
      catalog = null;
    const fields = Object.fromEntries(FIELDS.map(([name]) => [name, select(name)]));
    const grid = node('div', undefined, 'edit-grid');
    for (const [name, title] of FIELDS) {
      const label = node('label', title);
      label.append(fields[name]);
      grid.append(label);
    }
    const heading = node('div', undefined, 'dialog-heading');
    heading.append(node('h2', 'Edit inspection'));
    const note = node(
      'p',
      'Correct the plant, turbine, blade or section. The inspection folder on the Jetson is renamed to match; ' +
        'videos, photos and history stay with the inspection.',
      'muted',
    );
    const warning = node(
      'p',
      exportedToUsb ? 'This inspection was already exported to USB: the ZIP there keeps the old name.' : '',
      'edit-warning',
    );
    const error = node('p', '', 'form-message');
    error.setAttribute('role', 'alert');
    const cancel = node('button', 'Cancel');
    cancel.type = 'button';
    const save = node('button', 'Save', 'primary');
    save.type = 'button';
    const actions = node('div', undefined, 'dialog-actions');
    actions.append(cancel, save);
    dialog.replaceChildren(heading, note, grid, warning, error, actions);

    const values = () => Object.fromEntries(FIELDS.map(([name]) => [name, fields[name].value]));
    const changed = () => FIELDS.some(([name]) => fields[name].value !== r[name]);
    const sync = () => {
      save.disabled = !catalog || !changed();
    };
    const turbines = plant => catalog?.plants.find(p => p.name === plant)?.turbines || [];

    fields.plant.addEventListener('change', () => {
      fill(fields.turbine, turbines(fields.plant.value), fields.plant.value === r.plant ? r.turbine : '');
      sync();
    });
    for (const name of ['turbine', 'blade', 'section']) fields[name].addEventListener('change', sync);
    cancel.addEventListener('click', () => dialog.close());
    dialog.onclose = () => resolve(saved);
    save.addEventListener('click', async () => {
      save.disabled = cancel.disabled = true;
      error.textContent = '';
      try {
        await request(`/api/inspections/${encodeURIComponent(r.request_id)}/edit`, {
          method: 'POST',
          body: values(),
          timeoutMs: 15000,
        });
        saved = true;
        dialog.close();
      } catch (e) {
        error.textContent = e.message;
        cancel.disabled = false;
        sync();
      }
    });

    for (const el of Object.values(fields)) el.disabled = true;
    save.disabled = true;
    dialog.showModal();
    request('/api/inspection-options', { timeoutMs: 15000 })
      .then(data => {
        catalog = data;
        fill(fields.plant, data.plants.map(p => p.name), r.plant);
        fill(fields.turbine, turbines(r.plant), r.turbine);
        fill(fields.blade, data.blades, r.blade);
        fill(fields.section, data.sections, r.section, sectionLabel);
        for (const el of Object.values(fields)) el.disabled = false;
        sync();
      })
      .catch(e => {
        error.textContent = `${e.message} Close and try again.`;
      });
  });
}
