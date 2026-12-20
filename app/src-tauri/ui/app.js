'use strict';
// The app's own pages: first run, starting, error (#panel) and the update prompt (#update). All text is set as text.
const { invoke } = window.__TAURI__.core;
const { listen } = window.__TAURI__.event;
const main = document.getElementById('main');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const box = (cls, ...kids) => { const d = el('div', cls); d.append(...kids); return d; };
// TonalDepth's components, in its own class names
const button = (text, onclick, primary) => {
  const kind = primary ? 'td-coloured' : 'td-primary', b = el('button', `${kind} td-react-button td-react-button--md`);
  b.type = 'button'; b.onclick = onclick; b.append(el('span', `${kind}-label`, text));
  return b;
};
const card = (...kids) => box('td-panel td-react-card--raised stack', ...kids);
// the checkbox's box, with the tick the component expects inside it
const checkBox = () => {
  const NS = 'http://www.w3.org/2000/svg', span = el('span', 'td-check-box'), svg = document.createElementNS(NS, 'svg'), tick = document.createElementNS(NS, 'path');
  span.setAttribute('aria-hidden', 'true'); svg.setAttribute('viewBox', '0 0 24 24');
  for (const [k, v] of Object.entries({ d: 'M5 12.5 10 17.5 19 7', fill: 'none', stroke: 'currentColor', 'stroke-width': '3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) tick.setAttribute(k, v);
  svg.append(tick); span.append(svg);
  return span;
};
const tick = (input, text) => { const l = el('label', 'td-check td-react-check'); l.append(input, checkBox(), el('span', '', text)); return l; };
const spinner = () => { const s = el('span', 'td-spinner'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'running'); return s; };
const dark = window.matchMedia('(prefers-color-scheme: dark)');
const theme = () => { document.documentElement.dataset.theme = dark.matches ? 'dark' : 'light'; };
dark.addEventListener('change', theme); theme();
const show = (...kids) => main.replaceChildren(...kids);

// ---------- first run ----------
const STEPS = [['copy', 'Copy the kit'], ['plugin', 'Plugin'], ['permissions', 'Permission rules'], ['rules', 'Rules file'], ['skills', 'Skills'], ['tools', 'Developer tools'], ['install', 'Install'], ['clean', 'Remove the old kit and install Foreman']];
let setup = null;

async function setupPage() {
  show(el('h1', '', 'Set up this computer'), el('p', 'sub', 'Looking at this computer…'));
  let found;
  try { found = await invoke('detect'); } catch (e) { return errorPage('Could not look at this computer', String(e)); }
  const folders = folderChoice(found.codingRoots);
  const tools = el('input'); tools.type = 'checkbox'; tools.checked = true;
  const toolsLabel = tick(tools, 'Set up developer tools');
  const steps = el('ul', 'steps'), extra = card(), actions = box('row');
  extra.hidden = true;
  const go = button('Install', () => run(false), true);
  const old = button('Remove the old kit and install Foreman', () => listOld());
  actions.append(go, old, button('Quit', () => invoke('quit')));
  setup = { steps, extra, actions, go, rows: {} };
  const run = async (clean) => {
    go.disabled = old.disabled = true; steps.replaceChildren(); setup.rows = {}; extra.hidden = true;
    setup.run = () => run(clean);
    try { await invoke('install', { codingRoots: folders.chosen(), ignored: folders.left(), scanned: folders.scanned(), tools: tools.checked, clean }); } catch (e) { failed(String(e)); }
  };
  // the list first; nothing changes until "Remove and install"
  const listOld = async () => {
    go.disabled = old.disabled = true; extra.hidden = false; extra.replaceChildren(box('row', spinner(), el('p', '', 'Looking for an old kit…')));
    const back = button('Back', () => { extra.hidden = true; go.disabled = old.disabled = false; });
    let list;
    try { list = await invoke('clean_list'); } catch (e) { list = { ok: false, stop: [String(e)], text: '' }; }
    const full = el('pre', 'td-well list', list.text);
    if (list.ok) return extra.replaceChildren(full, box('row', button('Remove and install', () => run(true), true), back));
    // why it cannot go on comes first, with the way on; the whole list stays below
    const why = box('td-well stop', ...(list.stop || []).map((r) => el('p', 'bad', `Cannot continue: ${r}`)), el('p', '', 'Save, commit or remove what this names, then press Check again. Nothing was changed.'));
    why.setAttribute('role', 'alert');
    extra.replaceChildren(why, box('row', button('Check again', () => listOld(), true), back), ...(list.text ? [full] : []));
    why.scrollIntoView({ block: 'nearest' });
  };
  setup.old = old;
  const kit = found.clone ? `Kit found: ${found.kitDir} (git clone${found.version ? `, v${found.version}` : ''})` : `No kit clone found: the app installs its own copy in ${found.kitDir} (v${found.bundledVersion})`;
  const node = found.node ? `Node for Claude Code hooks: found (${found.node})` : 'Node for Claude Code hooks: not found. Install Node 22, because the hooks need it.';
  show(el('h1', '', 'Foreman: set up this computer'), card(el('p', '', kit)), folders.view, card(toolsLabel), card(el('p', found.node ? '' : 'bad', node)), steps, extra, actions);
}

// several coding folders: added with the system's picker, or found by a scan; each can be unticked
function folderChoice(start) {
  const list = el('div', 'stack list'), note = el('p', 'sub');
  const rows = new Map();
  let scanned = false;
  const add = (path, label) => {
    if (rows.has(path)) { rows.get(path).checked = true; return; }
    const input = el('input'); input.type = 'checkbox'; input.checked = true;
    rows.set(path, input); list.append(tick(input, label ? `${path} (${label})` : path));
    note.textContent = '';
  };
  start.forEach((p) => add(p));
  if (!rows.size) note.textContent = 'No folder yet. Add one, or scan this computer. You can also do this later in Foreman.';
  const busy = async (b, text, run) => {
    b.disabled = true; note.textContent = text;
    try { await run(); } catch (e) { note.textContent = String(e); }
    b.disabled = false;
  };
  const pick = button('Add coding folders', () => busy(pick, 'Choose the folders in the dialog.', async () => {
    const r = await invoke('pick_folders'); note.textContent = ''; r.folders.forEach((p) => add(p));
  }));
  const scan = button('Scan this computer', () => busy(scan, 'Scanning every local drive. This can take a minute or two…', async () => {
    const r = await invoke('scan_folders');
    r.folders.forEach((f) => add(f.path, `${f.count} project${f.count === 1 ? '' : 's'}`));
    scanned = true;
    note.textContent = `${r.projects} project${r.projects === 1 ? '' : 's'} found on ${r.drives.length} drive${r.drives.length === 1 ? '' : 's'}${r.complete ? '' : ' (stopped after three minutes)'}. Untick what you do not want.`;
  }));
  return {
    view: card(el('b', '', 'Coding folders'), list, box('row', pick, scan), note),
    chosen: () => [...rows].filter(([, i]) => i.checked).map(([p]) => p),
    scanned: () => scanned,
    left: () => (scanned ? [...rows].filter(([, i]) => !i.checked).map(([p]) => p) : []),
  };
}

function stepRow(id) {
  if (!setup.rows[id]) {
    const li = el('li'), name = el('b', '', (STEPS.find(([k]) => k === id) || [id, id])[1]), state = el('span'), detail = el('small');
    li.append(name, state, detail); setup.steps.append(li); setup.rows[id] = { li, state, detail };
  }
  return setup.rows[id];
}

function failed(detail) {
  setup.extra.hidden = false;
  setup.extra.replaceChildren(el('p', 'bad', detail), box('row', button('Retry', setup.run, true), button('Show log', () => invoke('show_log'))));
  setup.go.disabled = setup.old.disabled = false;
}

function kitEvent(e) {
  if (!setup) return;
  if (e.type === 'step') {
    const r = stepRow(e.id);
    r.li.className = e.status;
    r.state.replaceChildren(e.status === 'running' ? spinner() : el('span', '', e.status));
    r.detail.textContent = e.status === 'failed' ? e.detail || '' : '';
  } else if (e.type === 'account') {
    const text = e.lines.join('\n');
    const copy = button('Copy', () => navigator.clipboard.writeText(text).then(() => { copy.firstChild.textContent = 'Copied'; }));
    const where = e.place || 'Claude app: Settings > Your Claude > Instructions'; // an older kit sends lines only
    setup.account = [el('b', '', 'One step for you'), el('p', '', `Where: ${where}.`), el('p', '', `${e.before || 'Remove any older Mithtech kit or Foreman lines there first.'} Then paste these lines.`), el('pre', 'td-well', text), box('row', copy), el('p', '', [e.shared, e.after || 'Then restart Claude Code.'].filter(Boolean).join(' '))];
  } else if (e.type === 'done') {
    if (!e.ok) return failed('A step failed. Its first line is beside it.');
    setup.extra.hidden = false;
    setup.extra.replaceChildren(...(setup.account || []));
    setup.actions.replaceChildren(button('Open Foreman', () => invoke('open'), true), button('Quit', () => invoke('quit')));
  } else if (e.type === 'failed') failed(e.detail);
}

// ---------- starting and error ----------
function errorPage(title, detail) {
  show(el('h1', '', title), el('p', 'bad', detail), box('row', button('Retry', () => invoke('open'), true), button('Show log', () => invoke('show_log')), button('Quit', () => invoke('quit'))));
}
function panel(p) {
  if (p.view === 'setup') return setupPage();
  setup = null;
  if (p.view === 'error') return errorPage(p.title, p.detail);
  show(box('row', spinner(), el('h1', '', p.title || 'Starting Foreman')));
}

// ---------- update ----------
function updatePage(u, message) {
  const later = button(u ? 'Later' : 'Close', () => window.close());
  if (!u) return show(el('h1', '', 'Updates'), el('p', '', message || 'Checking…'), box('row', later));
  const progress = el('p', 'sub');
  const go = button('Install and restart', async () => {
    go.disabled = later.disabled = true; progress.textContent = 'Downloading…';
    try { await invoke('update_install'); } catch (e) { progress.textContent = `${String(e).replace(/\.$/, '')}. Nothing was changed.`; progress.className = 'bad'; go.disabled = later.disabled = false; }
  }, true);
  show(el('h1', '', `Update available: ${u.version}`), el('pre', 'td-well', u.notes || 'No change list.'), progress, box('row', go, later));
  listen('progress', (e) => { if (e.payload !== null) progress.textContent = `Downloading… ${e.payload}%`; });
}

if (location.hash === '#update') {
  listen('update', (e) => updatePage(e.payload.update, e.payload.message));
  invoke('update_state').then((a) => { if (a) updatePage(a.update, a.message); else updatePage(null); });
} else {
  listen('panel', (e) => panel(e.payload));
  listen('kit', (e) => kitEvent(e.payload));
  invoke('panel_state').then(panel);
}
