'use strict';
// Foreman's page. All text from files is set as text, never as HTML.
const KEY = document.querySelector('meta[name="foreman"]').content, DEMO = window.FOREMAN_DEMO || null;
const $ = (id) => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined && x !== null) e.textContent = x; return e; };
const num = (n) => Number(n || 0).toLocaleString('en');
let sayT; const say = (x, ms = 5000) => { const s = $('say'); s.textContent = x; s.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => { s.hidden = true; }, ms); };
async function call(method, name, o) {
  if (DEMO) return DEMO(method, name, o || {});
  const q = method === 'GET' && o ? `?${new URLSearchParams(o)}` : '';
  let r; try { r = await fetch(`/api/${name}${q}`, { method, headers: { 'x-foreman': KEY, 'content-type': 'application/json' }, body: method === 'POST' ? JSON.stringify(o || {}) : undefined }); } catch { throw new Error('Foreman is not running. Start it again.'); }
  const j = await r.json(); if (!r.ok) throw new Error(j.error || 'That did not work.'); return j;
}
const get = (n, o) => call('GET', n, o), send = (n, o) => call('POST', n, o);
const btn = (x, f, main) => { const b = el('button', main ? 'main-btn' : 'soft', x); b.type = 'button'; b.onclick = async () => { b.disabled = true; try { await f(b); } catch (e) { say(e.message, 8000); } b.disabled = false; }; return b; };
const copy = (t, m) => navigator.clipboard.writeText(t).then(() => say(m || 'Copied.'), () => say(t, 15000));
const line = (t, s, ...b) => { const l = el('div', 'line'), d = el('div'); d.append(el('b', '', t)); if (s) d.append(el('small', '', s)); l.append(d, ...b); return l; };
const card = (t, ...k) => { const c = el('section', 'card'); if (t) c.append(el('h2', '', t)); c.append(...k); return c; };
const title = (t, s) => { const d = el('div'); d.append(el('h1', '', t), el('p', 'sub', s)); return d; };
const field = (label, v, rows, code) => { const l = el('label'), a = el(rows ? 'textarea' : 'input', `field${code ? ' code' : ''}`); l.append(el('b', '', label)); a.value = v || ''; if (rows) a.rows = rows; else a.style.margin = '4px 0 12px'; l.append(a); return [l, a]; };
const wc = (s) => s.trim().split(/\s+/).filter(Boolean).length;

// The four places in the side menu. The others are reached from them (a project's page, a button, the Go to box).
const MAIN = [['inbox', 'Inbox'], ['projects', 'Projects'], ['list', 'Instructions'], ['numbers', 'Numbers']];
const TABS = [...MAIN, ['reads', 'What Claude reads here'], ['sug', 'Suggestions']];
const SETTINGS = ['Folders', 'AI and models', 'Tools', 'Extensions', 'Kit and upkeep', 'App', 'Workflow', 'Shortcuts'];
const PTABS = ['Overview', 'Instructions', 'Claude reads', 'Scripts', 'Sessions', 'Numbers', 'Clean up'];
const NTABS = ['Time and tokens', 'Use', 'Guard', 'Test runs', 'This computer'];
const KEYS = [['1 to 4', 'Inbox, Projects, Instructions, Numbers'], ['⌘K or Ctrl K', 'Go to anything, or run a command'], [',', 'Settings'], ['/', 'Search this screen'], ['↑ ↓ or J K', 'Move in a list'], ['Enter', 'Open the chosen item'], ['A', 'Accept or approve (Inbox)'], ['X', 'Not now (Inbox)'], ['P', 'Pin the chosen project'], ['E', 'Edit the chosen instruction'], ['[ and ]', 'Previous and next tab'], ['R', 'Refresh'], ['Z', 'Undo the last change'], ['Esc', 'Close, or go back'], ['?', 'This list']];
const COUNT = {}; let WK = null;
const WHEN = { start: 'Every session', project: 'In that project', needed: 'When needed', machine: 'Enforced, not read', state: 'Work notes' };
const GROUPS = [['type', 'Type'], ['cat', 'Category'], ['topic', 'Topic'], ['project', 'Project'], ['problem', 'Problem']];
const SOURCES = [['kit', 'Kit'], ['computer', 'This computer'], ['project', 'Projects']];
const F0 = { fw: 'Any time', fprob: false, frecent: false, fplans: false };
const SAFE = /^(E07|E08|E09|E10|E28|E35|F16|F17|F22|B0[1-4])$/;
const S = { view: DEMO ? 'edit' : 'read', rq: '', rshow: 'Everything', ropen: new Set(), wfs: [], src: 'project', fw: 'Any time', fprob: false, frecent: false, fplans: false, tab: 'inbox', sheet: '', ptab: 'Overview', ntab: 'Time and tokens', ib: 'All', ix: 0, pins: [], hidden: [], drive: 'All drives', stack: 'All stacks', proj: '', by: 'type', at: 'Rule', sel: null, mode: '', max: 60, hits: null, kind: '', show: 'new', site: '', wf: 'all' };
const ago = (t) => { if (!t) return 'never'; const m = (Date.now() - new Date(t)) / 6e4; return m < 60 ? `${Math.max(1, Math.round(m))} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
const plural = (n, a, b) => `${num(n)} ${n === 1 ? a : b || `${a}s`}`;
const check = (label, on, sub) => { const l = el('label', 'ck'), i = el('input'), s = el('span'); i.type = 'checkbox'; i.checked = !!on; s.append(el('b', '', label)); if (sub) s.append(el('small', 'path', sub)); l.append(i, s); return [l, i]; };
// A choice from a short list: TonalDepth's Select (its logic, drawn here). Returns an element with .value and .disabled.
let TDS = null, selN = 0;
const set = (n, a) => { for (const [k, x] of Object.entries(a)) { if (k === 'class') n.setAttribute('class', [].concat(x).filter(Boolean).join(' ')); else if (x === undefined || x === false) n.removeAttribute(k); else n.setAttribute(k, x === true ? '' : x); } };
function choose(label, list, v) {
  const T = TDS, root = el('div');
  if (!T) { const s = el('select', 'field small'); s.setAttribute('aria-label', label); for (const x of list) { const o = el('option', '', x); o.value = x; s.append(o); } s.value = v; return s; } // only without the TonalDepth package
  const opts = list.map((x) => ({ value: x, label: x })), ctx = { options: opts }, id = `sel${++selN}`, wrap = el('div'), trig = el('button'), val = el('span', 'td-select-value'), ul = el('ul');
  const chev = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); chev.setAttribute('viewBox', '0 0 12 12'); chev.innerHTML = '<path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';
  let st = T.initialState(v), off = false;
  const draw1 = () => {
    set(root, T.rootAttrs(st)); set(wrap, T.wrapperAttrs({ disabled: off, size: 'sm' })); set(trig, { ...T.triggerAttrs(st, { id, disabled: off }), 'aria-label': label }); set(chev, T.chevronAttrs()); val.textContent = st.value ?? '';
    set(ul, T.listAttrs(id)); ul.hidden = !st.open;
    if (st.open) ul.replaceChildren(...opts.map((o, i) => { const li = el('li'); li.append(el('span', '', o.label)); set(li, T.optionAttrs(st, i, o, id)); li.onpointerdown = (e) => { e.preventDefault(); step({ type: 'pick', index: i }); }; li.onpointermove = () => { if (st.active !== i) step({ type: 'hover', index: i }); }; return li; }));
  };
  const run = (r) => {
    const was = st.value; st = r.state;
    for (const f of r.effects) {
      if (f.type === 'place') { const b = trig.getBoundingClientRect(); st = T.transition(st, { type: 'place', ...T.placement({ triggerTop: b.top, triggerBottom: b.bottom, viewportHeight: innerHeight }) }, ctx).state; }
      if (f.type === 'emit' && f.value !== was) root.dispatchEvent(new Event('change'));
    }
    draw1(); if (st.open && st.active >= 0) ul.children[st.active]?.scrollIntoView({ block: 'nearest' });
  };
  const step = (ev) => run(T.transition(st, ev, ctx));
  trig.onclick = () => step({ type: 'toggle' }); trig.onblur = () => step({ type: 'blur' });
  trig.onkeydown = (e) => { const r = T.keydown(st, { key: e.key, altKey: e.altKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey, now: Date.now() }, ctx); if (r.preventDefault) e.preventDefault(); run(r); };
  trig.append(val); wrap.append(trig, chev); root.append(wrap, ul);
  Object.defineProperty(root, 'value', { get: () => st.value }); Object.defineProperty(root, 'disabled', { get: () => off, set: (x) => { off = !!x; draw1(); } });
  draw1(); return root;
}
let st = null, L = null, P = null;

const mine = (e) => !S.proj || e.project === S.proj || (e.when === 'start' && !e.project) || (e.type === 'Rule' && e.when === 'start');
const keys = (e) => (S.by === 'type' ? [e.type] : S.by === 'when' ? [WHEN[e.when]] : S.by === 'topic' ? (e.topics.length ? e.topics : ['No clear topic']) : S.by === 'project' ? [e.project || 'This computer'] : S.by === 'cat' ? (e.cat ? [e.cat] : []) : [...new Set(P.items.filter((p) => p.id === e.id).map((p) => p.kind))]);
// every filter but the source; then the source
const PROB = () => new Set(P.items.map((p) => p.id));
const passes = (e, bad = PROB()) => mine(e) && (!S.hits || S.hits.has(e.id)) && (S.fplans || e.type !== 'Plan or brief') && (S.fw === 'Any time' || WHEN[e.when] === S.fw) && (!S.fprob || bad.has(e.id)) && (!S.frecent || e.mtime > Date.now() - 6048e5);
const seen = () => { const bad = PROB(); return L.entries.filter((e) => e.source === S.src && passes(e, bad)); };
async function load(fresh) { if (!TDS) TDS = await import('/td/select.mjs').catch(() => null); let F; [st, L, P, F] = await Promise.all([get('state'), get('list', fresh ? { fresh: 1 } : {}), get('problems'), get('folders').catch(() => ({}))]); S.pins = F.pins || []; S.hidden = F.hidden || []; }
const open = (by, at, id) => { const e = id && L.entries.find((x) => x.id === id), k = by === 'problem' && P.items.find((p) => p.kind === at); Object.assign(S, F0, { tab: 'list', view: 'edit', by, at, sel: id || null, mode: '', max: 60, hits: null, fprob: by === 'problem', fplans: e?.type === 'Plan or brief' }); if (e) S.src = e.source; else if (k) S.src = L.entries.find((x) => x.id === k.id)?.source || S.src; else { const c = {}; for (const x of L.entries) if ((by === 'type' && x.type === at) || (by === 'cat' && x.cat === at)) c[x.source] = (c[x.source] || 0) + 1; S.src = Object.keys(c).sort((a, b) => c[b] - c[a])[0] || S.src; } $('q').value = ''; return draw(); };
const openRule = (k) => { const e = L.entries.find((x) => x.type === 'Rule' && x.key === k); return e ? open('cat', e.cat, e.id) : say(`Rule ${k} is not here.`); };

function bars(list, name, value, text) { const d = el('div'), top = Math.max(1, ...list.map(value)); for (const x of list) { const r = el('div', 'barrow'), b = el('span'), i = el('i'); i.style.width = `${(value(x) / top) * 100}%`; b.append(i); r.append(el('span', '', name(x)), b, el('span', '', text(x))); d.append(r); } return d; }
const hours = (m) => (m >= 90 ? `${(m / 60).toFixed(1)} h` : `${Math.round(m)} min`);
const wait = (c, p, f) => { const w = el('p', 'sub', 'Working on it…'); c.append(w); p.then((d) => { w.remove(); f(d); }, (e) => { w.textContent = e.message; }); return c; };

// ---------- running a script ----------
function runner(id, o, box) {
  box.replaceChildren(); const pre = el('pre', 'text', 'Starting…'), stop = btn('Stop', () => send('stop', { id: no })); let no = '';
  box.append(pre, stop);
  return send('run', { script: id, project: S.proj, ...o }).then(async (r) => {
    no = r.job;
    for (;;) { const j = await get('job', { id: no }); pre.textContent = j.out.trim() || 'Running…'; pre.scrollTop = pre.scrollHeight; if (j.done) { stop.remove(); const t = el('p'); t.append(el('span', `tag ${j.code ? 'warn' : 'good'}`, j.code ? `Ended with something to look at, ${j.secs} s` : `Finished, ${j.secs} s`)); box.prepend(t); return; } await new Promise((ok) => setTimeout(ok, 700)); }
  }, (e) => { box.replaceChildren(el('p', 'sub', e.message)); });
}
function script(s, box) {
  const l = line(s.name, s.what), ask = s.need || s.opt; let a = null;
  if (ask) { a = el('input', 'field'); a.style.cssText = 'flex:1 1 200px;width:auto'; a.placeholder = ask === 'site' ? `Dev site${s.need ? '' : ' (Frappe only)'}` : 'http://localhost:5173'; a.setAttribute('aria-label', ask === 'site' ? 'Dev site' : 'Page address'); if (ask === 'site') a.value = S.site; l.append(a); }
  l.append(btn('Run', () => { if (s.ask && !window.confirm(s.ask)) return undefined; if (ask === 'site') S.site = a.value.trim(); return runner(s.id, ask ? { [ask]: a.value.trim() } : {}, box); })); return l;
}

// ---------- screens ----------
// Work: where the projects are. Folders are picked with the system's dialog, or found by a scan of every local drive.
function foldersCard() {
  const c = card('Coding folders'), list = el('div'), found = el('div', 'stack'), bar = el('div', 'btns');
  const again = () => { S.wfresh = 1; load(true).then(draw, (e) => say(e.message)); };
  const add = async (paths, scanned, ignore) => { if (!paths.length && !ignore?.length) return; await send('addFolders', { paths, scanned, ignore }); say(`Added ${plural(paths.length, 'folder')}.`); again(); };
  get('folders').then(({ folders, auto, ignored = [], hidden = [] }) => {
    if (ignored.length) c.append(el('h3', '', 'Never added by itself'), ...ignored.map((f) => line(f, '', btn('Allow again', async () => { await send('allowFolder', { path: f }); draw(); }))));
    if (hidden.length) c.append(el('h3', '', 'Hidden projects'), ...hidden.map((p) => line(p, '', btn('Show again', async () => { await mark('hide', p, false); draw(); }))));
    for (const f of folders) list.append(line(f.path, f.there ? plural(f.projects, 'project') : 'Not there now (is the drive plugged in?)', btn('Remove', async () => { await send('removeFolder', { path: f.path }); again(); })));
    if (!folders.length) list.append(el('p', 'sub', 'No coding folder yet. Add one, or scan this computer.'));
    const [al, ai] = check('Add new projects by itself', auto, 'Once a day, after a scan. A removed folder stays removed.'); ai.onchange = () => send('autoScan', { on: ai.checked }).catch((x) => say(x.message));
    c.append(al);
  }, (e) => list.append(el('p', 'sub', e.message)));
  bar.append(btn('Add coding folders', async () => add((await send('pickFolders')).paths, false)), btn('Scan this computer', async () => {
    found.replaceChildren(el('p', 'sub', 'Scanning every local drive. This can take a minute or two…'));
    const r = await send('scanFolders'), fresh = r.folders.filter((f) => !f.added), boxes = fresh.map((f) => [f, ...check(f.path, true, `${plural(f.count, 'project')}: ${f.names.join(', ')}`)]);
    found.replaceChildren(el('p', 'sub', `${plural(r.projects, 'project')} on ${plural(r.drives.length, 'drive')}${r.complete ? '' : ' (stopped after three minutes)'}. ${fresh.length ? 'Tick the folders to add.' : 'Nothing new.'}`), ...boxes.map(([, label]) => label));
    if (fresh.length) found.append(btn('Add ticked folders', () => add(boxes.filter(([, , input]) => input.checked).map(([f]) => f.path), true, boxes.filter(([, , input]) => !input.checked).map(([f]) => f.path)), true));
  }));
  c.append(list, bar, found);
  return c;
}

const V = {
  inbox(m) {
    m.append(title('Inbox', 'Everything that waits for you, then what is broken. Nothing changes until you accept.'));
    const box = el('div', 'stack'); m.append(box);
    wait(box, inboxItems(), (items) => {
      const kinds = ['All', 'Approvals', 'Questions', 'Broken', 'Ideas', 'Lessons', 'Fixes'];
      const seg = el('div', 'seg'); for (const k of kinds) { const n = k === 'All' ? items.length : items.filter((x) => x.kind === k).length, b = el('button', '', `${k} (${n})`); b.type = 'button'; b.setAttribute('aria-pressed', String(S.ib === k)); b.onclick = () => { S.ib = k; S.ix = 0; draw(); }; seg.append(b); }
      const shown = items.filter((x) => S.ib === 'All' || x.kind === S.ib); S.ix = Math.max(0, Math.min(S.ix, shown.length - 1)); S.shown = shown;
      const list = el('div', 'card rows'), side = el('section', 'card');
      shown.forEach((x, i) => { const b = el('button', 'row'); b.type = 'button'; b.setAttribute('aria-pressed', String(i === S.ix)); b.append(el('b', '', x.title), el('span', 'path', `${x.kind} · ${x.where}`)); b.onclick = () => { S.ix = i; draw().then(() => document.querySelectorAll('#main .rows .row')[i]?.focus()); }; list.append(b); });
      const x = shown[S.ix];
      if (x) { side.append(el('h2', '', x.title), el('p', 'sub', x.where)); if (x.detail) side.append(el('div', 'text', x.detail)); const bb = el('div', 'btns'); bb.append(btn(`${x.verb} (A)`, x.act, true)); if (x.later) bb.append(btn('Not now (X)', x.later)); if (x.project) bb.append(btn('Open the project', () => openProject(x.project))); side.append(bb); }
      else { list.append(el('p', 'sub', S.ib === 'All' ? 'Nothing waits for you.' : 'Nothing of this kind.')); side.append(el('p', 'sub', 'Carry on below.')); }
      const two = el('div', 'halves'); two.append(list, side);
      const carry = card('Carry on');
      const recent = (WK?.projects || []).filter((p) => p.sessions.length).slice(0, 4);
      for (const p of recent) carry.append(line(p.name, `Last session: ${p.sessions[0].title || 'without a title'} · ${ago(p.sessions[0].at)}`, btn('Open project', () => openProject(p.name))));
      if (!recent.length) carry.append(el('p', 'sub', 'No recent Claude session.'));
      // only what can be done without reading each one: accepting ideas, and dropping folders that are not there
      const many = shown.filter((y) => y.bulk);
      const ask = el('div');
      if (S.ib !== 'All' && many.length > 1) box.append(seg, btn(`Do all ${many.length} of this kind (preview first)`, () => ask.replaceChildren(el('h3', '', 'Do these?'), ...many.map((y) => el('p', 'path', `${y.verb}: ${y.title}`)), btn(`Yes, do ${many.length}`, async () => { for (const y of many) await y.bulk(); say(`${many.length} done.`); draw(); }, true), btn('Cancel', () => ask.replaceChildren()))), ask);
      else box.append(seg);
      box.append(two, carry, hint(['↑↓', 'move'], ['A', 'accept'], ['X', 'not now'], ['Enter', 'choose']));
    });
  },

  projects(m) {
    if (S.proj) return projectPage(m);
    const head = el('div', 'bar'), b = el('div', 'btns'); b.append(btn('Coding folders', () => openSheet('Folders')), btn('Scan this computer', () => { openSheet('Folders'); setTimeout(() => [...document.querySelectorAll('#sheet button')].find((x) => x.textContent === 'Scan this computer')?.click(), 400); }));
    head.append(title('Projects', 'Every project in your coding folders, with the kit or without it.'), b); m.append(head);
    const box = el('div', 'stack'); m.append(box);
    wait(box, work(), (d) => {
      const busy = (p) => p.changed + p.unpushed + p.stashes + p.worktrees.length + p.unmerged.length;
      const need = (p) => p.programs.some((g) => g.waiting.length || g.questions) || p.ask.length, open = (p) => p.changed || p.unpushed || p.stashes, dirty = (p) => p.cleanup.n > 0;
      const quiet = (p) => !open(p) && !need(p) && !dirty(p) && !p.worktrees.length && !S.pins.includes(p.path) && Date.now() - when(p) > 2592e6;
      const SORTS = { 'Newest first': (a, c) => when(c) - when(a), 'Most open work': (a, c) => busy(c) - busy(a), 'Waits for you first': (a, c) => Number(need(c)) - Number(need(a)) || when(c) - when(a), Name: (a, c) => a.name.localeCompare(c.name) };
      const F = [['all', 'All', () => true], ['pin', 'Pinned', (p) => S.pins.includes(p.path)], ['need', 'Waits for you', need], ['open', 'Unsaved or unpushed', open], ['clean', 'Needs cleanup', dirty], ['kit', 'Kit projects', (p) => p.kit]];
      const draw2 = () => {
        box.replaceChildren();
        const P2 = d.projects.filter((p) => !S.hidden.includes(p.path));
        const seg = el('div', 'seg'); for (const [id, n, f] of F) { const x = el('button', '', `${n} (${P2.filter(f).length})`); x.type = 'button'; x.setAttribute('aria-pressed', String(id === 'all' ? !S.wfs.length : S.wfs.includes(id))); x.onclick = () => { S.wfs = id === 'all' ? [] : S.wfs.includes(id) ? S.wfs.filter((y) => y !== id) : [...S.wfs, id]; draw2(); }; seg.append(x); }
        const fq = el('input', 'field find'); fq.type = 'search'; fq.placeholder = 'Find a project  ( / )'; fq.setAttribute('aria-label', 'Find a project'); fq.value = S.wq || ''; fq.oninput = () => { S.wq = fq.value; clearTimeout(fq.t); fq.t = setTimeout(() => { draw2(); const n = box.querySelector('.find'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200); };
        const pickOne = (label, list, key) => { const c = choose(label, list, S[key]); c.addEventListener('change', () => { S[key] = c.value; draw2(); }); return c; };
        const bar = el('div', 'filters'); bar.append(pickOne('Drive', ['All drives', ...new Set(P2.map(drive))], 'drive'), pickOne('Stack', ['All stacks', ...new Set(P2.map((p) => p.stack))], 'stack'));
        const so = choose('Sort projects', Object.keys(SORTS), S.wsort || 'Newest first'); so.addEventListener('change', () => { S.wsort = so.value; draw2(); });
        const vw = el('div', 'seg'); for (const [id, n] of [['list', 'List'], ['cards', 'Cards']]) { const x = el('button', '', n); x.type = 'button'; x.setAttribute('aria-pressed', String((S.wview || 'list') === id)); x.onclick = () => { S.wview = id; draw2(); }; vw.append(x); }
        bar.append(so, fq, vw); box.append(seg, bar);
        const all = P2.filter((p) => S.wfs.every((id) => F.find((y) => y[0] === id)[2](p)) && (S.drive === 'All drives' || drive(p) === S.drive) && (S.stack === 'All stacks' || p.stack === S.stack) && (!S.wq || `${p.name} ${p.place}`.toLowerCase().includes(S.wq.trim().toLowerCase())))
          .sort((a, c) => S.pins.includes(c.path) - S.pins.includes(a.path) || SORTS[S.wsort || 'Newest first'](a, c));
        const still = all.filter(quiet), l = S.quiet || S.wq || S.wfs.length ? all : all.filter((p) => !quiet(p));
        const g = el('div', S.wview === 'cards' ? 'halves' : 'card rows');
        for (const p of l) {
          const pinned = S.pins.includes(p.path), h = tags(p), acts = el('div', 'btns');
          acts.append(btn(pinned ? 'Unpin' : 'Pin', async () => { await mark('pin', p.path, !pinned); draw2(); frame(); }), btn('Hide', async () => { await mark('hide', p.path, true); draw2(); say('Hidden. Settings, Folders shows it again.'); }));
          const w = el('div', S.wview === 'cards' ? 'card' : 'wrow'), r = el('button', 'row'); r.type = 'button'; r.dataset.path = p.path;
          const top = el('span', 'wtop'); top.append(el('b', '', `${pinned ? '★ ' : ''}${p.name}`), el('span', 'num', p.last ? ago(p.last.at) : '')); r.append(top, el('span', 'path', p.place), h);
          r.onclick = () => openProject(p.name); w.append(r, acts); g.append(w);
        }
        if (!l.length) box.append(el('p', 'sub', d.projects.length ? 'No project here. Choose "All".' : 'No project yet. Add a coding folder, or scan this computer.'));
        box.append(g);
        if (still.length && !S.quiet && !S.wq && !S.wfs.length) box.append(btn(`Show ${plural(still.length, 'quiet project')}: nothing open, no work for 30 days`, () => { S.quiet = true; draw2(); }));
        if (d.outside) box.append(el('p', 'sub', `${plural(d.outside, 'project')} outside your coding folders came from Claude's session records.`));
        box.append(hint(['↑↓', 'move'], ['Enter', 'open'], ['P', 'pin'], ['/', 'find']));
      }; draw2();
    });
    return undefined;
  },

  numbers(m) {
    m.append(title('Numbers', 'Time, tokens, use, guard blocks and test runs, from the records on this computer. Nothing is sent anywhere.'));
    const seg = el('div', 'seg'); for (const t of NTABS) { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', String(S.ntab === t)); b.onclick = () => { S.ntab = t; draw(); }; seg.append(b); }
    const sub = el('div', 'stack'); m.append(seg, sub);
    if (S.ntab === 'Use') part(sub, V.stats); else V.use(sub, S.ntab);
    m.append(hint(['[ ]', 'tabs']));
  },

  ai(m) {
    m.append(title('AI and models', 'Which model Claude uses for which work, and which other AI helpers it may use, for what. Claude follows these choices.'));
    const box = el('div', 'halves'); m.append(box);
    wait(box, get('agents'), (d) => {
      const MODELS = Object.keys(d.models), EFF = d.efforts;
      const a = card('Claude: model for each kind of work'), rows = el('div', 'routes');
      a.append(el('p', 'sub', d.source ? 'Saved in kit/routing.json of the kit\'s source folder. The agents are updated and checked after each save. Other computers get it with the next release.' : 'Read only: this computer has the installed kit, not its source folder.'));
      const pick2 = d.routes.map((r) => { const w = el('div', 'route'), mm = choose(`Model for ${r.work}`, MODELS, r.model), ee = choose(`Effort for ${r.work}`, EFF, r.effort); mm.disabled = ee.disabled = !d.source; const t = el('div'); t.append(el('b', '', r.work), el('small', 'path', r.id)); w.append(t, mm, ee); rows.append(w); return { id: r.id, mm, ee }; });
      a.append(rows); for (const f of d.floors) a.append(el('p', 'sub', `Never lower than ${f.min.model} ${f.min.effort} for ${f.ids.join(', ')}. This is a safety floor and stays.`));
      const [fl, fi] = check('Allow Fable for the largest work', d.allowFable, 'The last step when a task keeps failing. May bill to usage credits.');
      a.append(fl); if (d.source) a.append(btn('Save models', async () => { const r = await send('agents', { routes: pick2.map((x) => ({ id: x.id, model: x.mm.value, effort: x.ee.value })), allowFable: fi.checked }); say(r.message, 8000); draw(); }, true)); else a.append(btn('Save', async () => { const r = await send('agents', { allowFable: fi.checked }); say(r.message); }, true));
      const mx = d.minimax, b = card('MiniMax'), t = el('div', 'meta'); t.append(el('span', `tag ${mx.ready ? 'good' : 'warn'}`, mx.ready ? 'Set up' : `Not set up: ${mx.problem}`), el('span', 'tag', mx.on ? 'On' : 'Off'));
      const [ml, mi] = check('Use MiniMax', mx.on), out = el('div'), bb = el('div', 'btns');
      b.append(t, el('p', 'sub', 'MiniMax makes creative and marketing work. Claude checks every result. Voice-overs always stay on VoiceStudio.'), ml, el('h3', '', 'Use it for'));
      const uses = mx.uses.map((u) => { const [l, i] = check(u.name, u.on, u.what); b.append(l); return { id: u.id, i }; });
      const sync = () => { for (const u of uses) u.i.disabled = !mi.checked; }; mi.onchange = sync; sync();
      bb.append(btn('Save MiniMax', async () => { const r = await send('agents', { minimax: { on: mi.checked, uses: Object.fromEntries(uses.map((u) => [u.id, u.i.checked])) } }); say(r.message); draw(); }, true), btn('Check its setup', () => runner('minimax', {}, out)));
      b.append(bb, out);
      if (!mx.ready) b.append(el('p', 'sub', `To set it up: put minimax.envFile and minimax.outputDir in ${d.cfg}, then press "Check its setup".`));
      const c = card('Other AI helpers on this computer'), found = d.others.filter((x) => x.found), gone = d.others.filter((x) => !x.found);
      c.append(el('p', 'sub', 'Claude uses a helper only when it is on here, and only for what you write beside it.'));
      const ed = found.map((x) => { const w = el('div', 'agent'), [l, i] = check(x.name, x.on, `${x.kind === 'app' ? 'App' : 'Program'}: ${x.where}`), [l2, u] = field('Use it for', x.use), [l3, mo] = field('Model (optional)', x.model); w.append(l, l2, l3); c.append(w); return { id: x.id, i, u, mo }; });
      if (!found.length) c.append(el('p', '', 'None found. Foreman looks for Codex, Gemini, Aider, OpenCode, Goose, Cursor, Ollama, LM Studio and others.'));
      if (gone.length) { const dd = el('details'), s = el('summary', '', `Not on this computer (${gone.length})`); dd.append(s, el('p', 'sub', gone.map((x) => x.name).join(', '))); c.append(dd); }
      if (found.length) c.append(btn('Save helpers', async () => { const r = await send('agents', { others: Object.fromEntries(ed.map((x) => [x.id, { on: x.i.checked, use: x.u.value.trim(), model: x.mo.value.trim() }])) }); say(r.message); draw(); }, true));
      const e = card('What Claude is told'); e.append(el('p', 'sub', 'The session start prints this line in every project. minimax.mjs refuses a use that is off.'), el('div', 'text', d.line || '(nothing: every choice is the default)'));
      const l = el('div', 'stack'), r = el('div', 'stack'); l.append(a, e); r.append(b, c); box.replaceChildren(l, r);
    });
  },

  reads(m) {
    m.append(title('What Claude reads here', 'Pick a project and a kind of task. Worked out from the files alone: what loads at the start, what a task adds, and the token cost. No tokens used.'));
    const f = el('div', 'filters'), pj = choose('Project', st.projects.length ? st.projects : ['(none)'], S.proj || st.projects.find((p) => /(^|\/)(foreman|mithtech-kit)$/.test(p)) || st.projects[0]), tk = choose('Task', ['Frappe feature (DocType change)', 'Screen change', 'Bug fix', 'Money, permissions or data', 'Push to main'], S.task || 'Bug fix');
    pj.addEventListener('change', () => { S.proj = pj.value; draw(); }); tk.addEventListener('change', () => { S.task = tk.value; draw(); }); f.append(pj, tk); m.append(f);
    const g = el('div', 'halves'); m.append(g);
    wait(g, get('reads', { project: pj.value, task: tk.value }), (r) => {
      const a = card(`Read at the start: ${num(r.total)} tokens`), sp = el('div', 'split'); for (const [k, v] of [['k', r.split.kit], ['c', r.split.computer], ['p', r.split.project]]) { const i = el('i', k); i.style.width = `${(v / Math.max(1, r.total)) * 100}%`; sp.append(i); }
      a.append(sp, el('p', 'sub', `Kit ${num(r.split.kit)} · This computer ${num(r.split.computer)} · Project ${num(r.split.project)}. Stack skill: ${r.stack}.`)); for (const x of r.start) a.append(line(x.name, x.why, el('span', 'tag', `${num(x.tokens)} tokens`)));
      const c = card(`Added for this task: ${num(r.added)} tokens`); if (r.note) c.append(el('p', 'sub', r.note)); if (!r.task.length && !r.note) c.append(el('p', 'sub', 'Nothing more.')); for (const x of r.task) c.append(line(x.name, x.why, el('span', 'tag', `${num(x.tokens)} tokens`)));
      if (r.problems) c.append(el('p', 'note', `${plural(r.problems, 'line')} in this project may contradict a kit rule. Open Instructions, Has a problem.`));
      g.append(a, c);
    });
  },

  stats(m) {
    m.append(title('Analytics', 'Per project, from the session records on this computer. A small index reads only new records. Nothing is added to your sessions.'));
    const f = el('div', 'filters'), box = el('div', 'halves'); m.append(f, box);
    wait(box, get('usage', { days: S.days || 30, project: S.sp || '' }), (u) => {
      const pj = choose('Project', ['All projects', ...u.all], S.sp || 'All projects'), pd = choose('Period', ['Last 14 days', 'Last 30 days', 'Last 90 days'], `Last ${S.days || 30} days`);
      pj.addEventListener('change', () => { S.sp = pj.value === 'All projects' ? '' : pj.value; draw(); }); pd.addEventListener('change', () => { S.days = Number(pd.value.match(/\d+/)[0]); draw(); }); f.append(pj, pd);
      const top = (o, n = 12) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
      const use = card('Use of skills, commands, agents and MCP servers'); use.append(table(['Name', 'Kind', 'Used', 'Last used'], [...top(u.skill).map(([k, n]) => [k, 'Skill', n, ago(u.last[`skill:${k}`])]), ...top(u.cmd, 6).map(([k, n]) => [`/${k}`, 'Command', n, ago(u.last[`cmd:${k}`])]), ...top(u.agent, 6).map(([k, n]) => [k, 'Agent', n, ago(u.last[`agent:${k}`])]), ...top(u.mcp, 6).map(([k, n]) => [k, 'MCP server', n, ago(u.last[`mcp:${k}`])])]), el('p', 'sub', 'Skills, commands and servers that were never used are listed under Instructions, by type.'));
      const q = card('Questions and waits', line(`${num(u.q.n)} questions, ${num(Math.round(u.q.mins / 6) / 10)} hours`, `${num(u.q.long)} waited over 10 minutes. Nights count too.`)); for (const [h, n] of top(u.qh, 6)) q.append(line(h, `${plural(n, 'question')}`));
      const gb = card('What the guard stopped or asked', table(['Why', 'Blocked', 'Asked'], [...new Set([...Object.keys(u.block), ...Object.keys(u.asks)])].map((k) => [k, u.block[k] || 0, u.asks[k] || 0]).sort((a, b) => b[1] + b[2] - a[1] - a[2]).slice(0, 15)));
      const rn = card('Time on runs, with failures', table(['Kind', 'Runs', 'Hours', 'Failed'], Object.entries(u.run).sort((a, b) => b[1].min - a[1].min).map(([k, r]) => [k, r.n, Math.round(r.min / 6) / 10, r.failed])));
      const ld = card('Instructions read at session start'); ld.append(el('p', 'sub', 'Open What Claude reads here for one project and one task.'), btn('Open it', () => { S.tab = 'reads'; if (S.sp && st.projects.includes(S.sp)) S.proj = S.sp; draw(); }));
      const ba = card('Before and after a change'); ba.append(el('p', 'sub', 'Pick a change to the kit\'s rules, skills, lessons or hooks; see the week before and the week after.'));
      wait(ba, get('changes'), ({ items }) => { if (!items.length) return ba.append(el('p', 'sub', 'No change in the last 90 days.')); const ch = choose('Change', items.map((x) => `${x.at.slice(0, 10)} ${x.what}`.slice(0, 90)), `${(S.change || items[0]).at.slice(0, 10)} ${(S.change || items[0]).what}`.slice(0, 90)), out = el('div'); ba.append(ch, out);
        const show = () => { const x = items.find((y) => `${y.at.slice(0, 10)} ${y.what}`.slice(0, 90) === ch.value) || items[0]; S.change = x; out.replaceChildren(); wait(out, get('around', { at: x.at, project: S.sp || '' }), (r) => { const kinds = [...new Set([...Object.keys(r.before.runs), ...Object.keys(r.after.runs)])]; out.append(table(['Measure', 'Week before', 'Week after'], [['Questions', r.before.q, r.after.q], ['Guard blocks', r.before.blocks, r.after.blocks], ...kinds.map((k) => [`${k} (hours)`, Math.round((r.before.runs[k]?.min || 0) / 6) / 10, Math.round((r.after.runs[k]?.min || 0) / 6) / 10])]), el('p', 'sub', r.complete ? '' : 'The week after is not over yet.')); }); };
        ch.addEventListener('change', show); show(); });
      box.append(use, q, gb, rn, ld, ba);
    });
  },

  list(m) {
    const inProject = S.tab === 'projects' && S.proj;
    if (!inProject && S.view === 'read') return readView(m);
    const all = seen(), g = el('div', 'three'), pl = el('div', 'card places'), n = new Map();
    for (const e of all) for (const k of keys(e)) n.set(k, (n.get(k) || 0) + 1);
    if (!n.has(S.at)) { S.at = [...n.keys()][0] || ''; }
    m.append(title(S.hits ? `Search: ${$('q').value.trim()}` : 'Instructions', 'Three sources, never mixed. The filters combine; plans and briefs stay hidden unless you ask for them.'));
    if (!inProject) {
      m.append(viewBar());
      const views = el('div', 'seg'), now = S.fprob ? 'Problems' : S.by === 'type' && S.at === 'Hook' ? 'Hooks and blockers' : S.by === 'type' && S.at === 'Memory' ? 'Memories' : S.by === 'type' && S.at === 'Lesson' ? 'Lessons' : 'All';
      for (const [n, f] of [['All', () => Object.assign(S, F0, { by: 'type', at: 'Rule', src: 'kit', sel: null })], ['Problems', () => Object.assign(S, F0, { fprob: true, at: '', sel: null, src: L.entries.find((e) => e.id === P.items[0]?.id)?.source || S.src })], ['Hooks and blockers', () => open('type', 'Hook')], ['Memories', () => open('type', 'Memory')], ['Lessons', () => open('type', 'Lesson')]]) { const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', String(now === n)); b.onclick = () => { if (!f()?.then) draw(); }; views.append(b); }
      const b = el('div', 'btns'); b.append(btn('Suggestions', () => { S.tab = 'sug'; draw(); }));
      m.append(views, b);
    }
    const bad = PROB(), src = el('div', 'seg'); src.setAttribute('aria-label', 'Source');
    for (const [id, x] of SOURCES) { const b = el('button', '', `${x} (${num(L.entries.filter((e) => e.source === id && passes(e, bad)).length)})`); b.type = 'button'; b.setAttribute('aria-pressed', String(S.src === id)); b.onclick = () => { S.src = id; S.at = ''; S.sel = null; S.mode = ''; if (S.by === 'cat' && id !== 'kit') S.by = 'type'; draw(); }; src.append(b); }
    const f = el('div', 'filters'), projs = ['All projects', ...st.projects], fp = choose('Project', projs, S.proj || 'All projects'), fw = choose('When Claude reads it', ['Any time', ...Object.values(WHEN)], S.fw);
    const gb = choose('Group by', GROUPS.filter(([id]) => (id !== 'cat' || S.src === 'kit') && (id !== 'project' || S.src === 'project')).map(([, x]) => `Group by ${x.toLowerCase()}`), `Group by ${(GROUPS.find(([id]) => id === S.by) || GROUPS[0])[1].toLowerCase()}`);
    fp.addEventListener('change', () => { S.proj = fp.value === 'All projects' ? '' : fp.value; S.at = ''; S.sel = null; draw(); }); fw.addEventListener('change', () => { S.fw = fw.value; S.at = ''; draw(); });
    gb.addEventListener('change', () => { S.by = GROUPS.find(([, x]) => `Group by ${x.toLowerCase()}` === gb.value)[0]; S.at = ''; S.sel = null; draw(); });
    f.append(fp, fw, gb); for (const [k, x] of [['fprob', `Has a problem (${num(all.filter((e) => bad.has(e.id)).length)})`], ['frecent', 'Changed in the last 7 days'], ['fplans', 'Show plans and briefs']]) { const [l, c] = check(x, S[k]); c.onchange = () => { S[k] = c.checked; S.at = ''; draw(); }; f.append(l); }
    if (S.fprob || S.frecent || S.fplans || S.fw !== 'Any time' || S.proj) f.append(btn('Clear filters', () => { Object.assign(S, F0, { proj: '', at: '' }); draw(); }));
    m.append(src, f);
    const place = (k) => { const b = el('button'); b.type = 'button'; b.append(el('span', '', k), el('span', 'num', num(n.get(k)))); b.setAttribute('aria-pressed', String(S.at === k)); b.onclick = () => { S.at = k; S.sel = null; S.mode = ''; S.max = 60; draw(); }; return b; };
    if (S.by === 'cat') { const cats = L.groups.filter((c) => n.has(c.title)), rest = [...n.keys()].filter((k) => !cats.some((c) => c.title === k)); for (const [h, l] of [['Global rules', cats.filter((c) => !c.skill).map((c) => c.title)], ['Rules for one kind of work', cats.filter((c) => c.skill).map((c) => c.title)], ['Lessons', rest]]) if (l.length) pl.append(el('h3', '', h), ...l.map(place)); } else pl.append(...[...n.keys()].sort((a, b) => (S.by === 'when' ? 0 : S.by === 'project' ? a.localeCompare(b) : n.get(b) - n.get(a))).map(place));
    if (S.by === 'topic') pl.append(el('p', 'sub', 'Topics are guessed from the words.'));
    const rows = all.filter((e) => keys(e).includes(S.at)), r = el('div', 'card rows'), grp = S.by === 'cat' && L.groups.find((c) => c.title === S.at);
    if (grp) { const h = line(grp.title, `${rows.length} rules, ${num(rows.reduce((s, e) => s + e.words, 0))} words. ${grp.skill ? `Read with the skill ${grp.skill}` : 'Read in every session'}. kit/rules/${grp.file}`); h.style.padding = '12px'; if (st.source) h.append(btn('Add a rule', () => { S.sel = null; S.mode = 'add'; draw(); }, true), btn('Rename', () => { S.sel = null; S.mode = 'rename'; draw(); })); r.append(h); }
    if (S.by === 'type' && S.at === 'Memory') memdups(r);
    const fa = el('div'), kinds = {}; for (const p of P.items) if (FIXABLE.has(p.kind) && rows.some((e) => e.id === p.id && e.edit)) (kinds[p.kind] ||= new Set()).add(p.id);
    if (Object.keys(kinds).length) { const h = el('div', 'btns'); h.style.padding = '8px 12px'; for (const [k, ids] of Object.entries(kinds)) { const n = P.items.filter((p) => p.kind === k && ids.has(p.id)).length; h.append(btn(`Fix all ${plural(n, ...({ Repeat: ['repeat'], Outdated: ['retired rule number'], Conflict: ['conflict'] }[k]))} here`, () => fixPreview(fa, { ids: [...ids], kind: k }))); } r.append(h, fa); }
    if (!rows.length) r.append(el('p', 'sub', 'Nothing matches. Clear the filters or pick another source.'));
    for (const e of rows.slice(0, S.max)) {
      const b = el('button', 'row'), t = el('span', 'meta'); b.type = 'button'; b.setAttribute('aria-pressed', String(S.sel === e.id));
      t.append(el('span', 'tag', e.type), el('span', 'tag', WHEN[e.when])); if (e.words) t.append(el('span', 'tag', `${num(e.words)} words`)); if (e.by) t.append(el('span', 'tag good', 'Checked by a program'));
      for (const p of P.items.filter((x) => x.id === e.id).slice(0, 2)) t.append(el('span', 'tag warn', p.kind));
      b.append(el('b', '', e.name), el('span', 'path', e.place + (e.line ? `, line ${e.line}` : '')), t); b.onclick = () => { S.sel = e.id; S.mode = ''; draw(); }; r.append(b);
    }
    if (rows.length > S.max) r.append(btn(`Show ${num(rows.length - S.max)} more`, () => { S.max += 300; draw(); }));
    const tv = S.by === 'type' && TYPEVIEW[S.at];
    if (tv) { const w = el('div', 'stack'); tv(w, rows); g.classList.add('wide'); g.append(pl, w); m.append(g); return; }
    const d = el('aside', 'card detail'); detail(d, grp); g.append(pl, r, d); m.append(g);
  },

  sug(m) {
    m.append(title('Suggestions', 'Ideas to work faster, from numbers of this computer and from Claude. Nothing changes until you accept one.'));
    const box = el('div', 'stack'); m.append(box);
    wait(box, get('suggestions'), ({ items }) => {
      const draw2 = () => {
        box.replaceChildren(); const seg = el('div', 'seg'), count = (s) => items.filter((x) => x.state === s).length;
        for (const [id, n] of [['new', 'New'], ['accepted', 'Accepted'], ['dismissed', 'Not now'], ['done', 'Done']]) { const b = el('button', '', `${n} (${count(id)})`); b.type = 'button'; b.setAttribute('aria-pressed', String(S.show === id)); b.onclick = () => { S.show = id; draw2(); }; seg.append(b); }
        for (const k of ['', 'Tool', 'Hook', 'Instruction', 'Tests', 'Workflow']) { const b = el('button', '', k || 'All kinds'); b.type = 'button'; b.setAttribute('aria-pressed', String(S.kind === k)); b.onclick = () => { S.kind = k; draw2(); }; seg.append(b); }
        box.append(seg);
        const l = items.filter((x) => x.state === S.show && (!S.kind || x.kind === S.kind)), g = el('div', 'halves');
        if (!l.length) box.append(el('p', 'sub', S.show === 'new' ? 'No new suggestions here. To get more from Claude, type /foreman:suggest in a session.' : 'None here.'));
        const tone = (v) => (/worse/.test(v) ? 'bad' : /no change/.test(v) ? '' : 'good');
        for (const s of l) {
          const c = card(s.title), t = el('div', 'meta'); t.append(el('span', 'tag', s.kind)); if (s.effort) t.append(el('span', 'tag', s.effort)); if (s.risk) t.append(el('span', `tag ${s.risk === 'low' ? 'good' : 'warn'}`, `Risk: ${s.risk}`)); c.append(t, el('p', '', s.change));
          const two = el('div', 'two'); for (const [h, x] of [['How it helps', s.helps], ['How it could slow you down', s.slows]]) { const d = el('div'); d.append(el('h3', '', h), el('p', '', x)); two.append(d); } c.append(two);
          const ef = el('div', 'effects'); for (const [h, v] of [['Time', s.time], ['Tokens', s.tokens], ['Computer load', s.mac]]) { const d = el('div'); d.append(el('small', '', h), el('span', `tag ${tone(v)}`, v)); ef.append(d); } c.append(ef);
          if (s.text) c.append(el('h3', '', 'New text'), el('div', 'text', s.text));
          const dl = el('dl'); for (const [k, v] of [['Evidence', s.evidence], ['Where it comes from', s.from], ['Computer and time', `${s.computer}, ${new Date(s.at).toLocaleString()}`], ['Suggested by', s.by]]) { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); dl.append(d); } c.append(dl);
          const set = (state, msg) => async () => { await send('suggestion', { id: s.id, state }); s.state = state; say(msg); draw2(); }, b = el('div', 'btns');
          if (s.state !== 'accepted' && s.state !== 'done') b.append(btn('Accept', set('accepted', 'Accepted. Claude can build it: press "Copy for Claude" under Accepted.'), true));
          if (s.state === 'accepted') b.append(btn('Copy for Claude', () => copy(`Build this accepted Foreman suggestion in the kit: "${s.title}". ${s.change}${s.text ? ` New text: ${s.text}` : ''} Follow the kit's rules and run its gate. Then run: node kit/foreman.mjs done ${s.id}`, 'Copied. Paste it in a Claude session in the kit folder.'), true), btn('Mark as done', set('done', 'Done.')));
          if (s.state === 'new') b.append(btn('Not now', set('dismissed', 'Moved to "Not now".'))); if (s.state === 'dismissed') b.append(btn('Back to new', set('new', 'It is new again.')));
          if (s.rule) b.append(btn(`Open rule ${s.rule}`, () => openRule(s.rule))); c.append(b); g.append(c);
        }
        box.append(g);
      }; draw2();
    });
  },

  flow(m) {
    m.append(title('Workflow', 'The stages of a task by size, and who each step waits for. Change a step by changing its rule.'));
    const g = el('div', 'halves');
    for (const s of st.workflow.stages) {
      const c = card(s.size, el('p', 'sub', s.for)), ol = el('ol', 'steps'), you = s.steps.filter((x) => x.who === 'You').length;
      for (const x of s.steps) { const li = el('li'), d = el('div'); d.append(el('div', '', x.name)); const r = L.entries.find((e) => e.type === 'Rule' && e.key === x.rule); if (r) { const b = el('button', '', `Rule ${x.rule}`); b.type = 'button'; b.onclick = () => openRule(x.rule); d.append(b); } li.append(el('span', `tag ${x.who === 'You' ? 'warn' : x.who === 'Script' ? 'good' : ''}`, x.who), d); ol.append(li); }
      c.append(el('p', '', `${you} ${you === 1 ? 'step waits' : 'steps wait'} for you. ${s.steps.filter((x) => x.who === 'Script').length} run as scripts, without tokens.`), ol); g.append(c);
    }
    m.append(g);
    const c = card('Where the time goes'); m.append(el('p'), c); wait(c, get('insights'), (i) => c.append(el('p', 'sub', `Measured on this computer in the last ${i.days} days.`), bars([{ kind: 'Waiting for your answers', min: i.questions.hours * 60 }, ...i.runs.slice(0, 7)], (x) => x.kind, (x) => x.min, (x) => hours(x.min))));
  },

  use(m, only) {
    const box = el('div'); m.append(box);
    wait(box, get('insights'), (i) => {
      const g = el('div', 'halves');
      g.append(card('Time by kind of run', el('p', 'sub', `Last ${i.days} days. Runs in the background are not counted.`), bars(i.runs, (x) => `${x.kind} (${num(x.n)})`, (x) => x.min, (x) => hours(x.min))),
        card('Waiting for you', line(`${num(i.questions.n)} questions, ${num(i.questions.hours)} hours`, `Half were answered within ${i.questions.median} minutes. ${i.questions.long} waited over 10 minutes. Nights count too.`), ...i.questions.kinds.map((k) => line(({ ask: 'Yours to decide', merge: 'Merges', look: 'Looks', small: 'Small limits', other: 'Other choices' })[k.kind], ['merge', 'look', 'small'].includes(k.kind) ? 'An approval or rule may already cover these.' : '', el('span', 'tag', `${num(k.n)}, ${num(k.hours)} h`)))),
        card('Tokens written per day', bars(i.tokens.days, (x) => x.name, (x) => x.out, (x) => num(x.out))),
        card('Tokens by project', el('p', 'sub', 'The ten busiest, by tokens written.'), bars(i.tokens.projects, (x) => x.name, (x) => x.out, (x) => num(x.out))),
        card('What the guard stopped', ...(i.blocks.length ? i.blocks.slice(0, 12).map((b) => line(b.why, `${b.projects} project(s)`, el('span', 'tag', `${num(b.n)} times`))) : [el('p', 'sub', 'Nothing.')])));
      const h = card('Last test runs'); wait(h, get('runs'), ({ runs }) => { if (!runs.length) h.append(el('p', 'sub', 'None yet. Runs through the kit show up here.')); for (const r of runs.slice(0, 12)) h.append(line(`${r.kind}: ${r.project}`, `${r.what}, ${new Date(r.at).toLocaleString()}`, el('span', `tag ${r.ok ? 'good' : 'bad'}`, `${r.ok ? 'Passed' : 'Failed'}, ${r.secs} s`))); });
      const now = card('This computer now'), out = el('div'), s = st.scripts.find((x) => x.id === 'health'); if (s) now.append(script(s, out), out);
      g.append(h, now); box.append(g);
      const keep = { 'Time and tokens': ['Time by kind of run', 'Waiting for you', 'Tokens written per day', 'Tokens by project'], Guard: ['What the guard stopped'], 'Test runs': ['Last test runs'], 'This computer': ['This computer now'] }[only];
      if (keep) for (const c of [...g.children]) if (!keep.includes(c.querySelector('h2')?.textContent)) c.remove();
    });
  },

  tools(m) {
    m.append(title('Scripts and tools', S.proj ? `Project scripts run in ${S.proj}.` : 'Pick a project at the top to run its scripts.'));
    const g = el('div', 'halves'), out = card('Result', el('p', 'sub', 'Run a script to see its result here.')), box = el('div'); out.append(box);
    const a = card('This project'), b = card('This computer'); for (const s of st.scripts) if (s.group === 'project') a.append(script(s, box)); else if (s.group === 'computer' || s.group === 'upkeep') b.append(script(s, box));
    const c = card('Tools'), t = st.scripts.find((x) => x.id === 'tools'); if (t) c.append(script(t, box));
    wait(c, get('tools'), (d) => { for (const x of d.tools) { const off = d.off.includes(x.id), miss = new RegExp(`missing ${x.id}(@|\\s|$)`, 'm').test(d.out), sk = d.out.includes(`${x.id} (`); c.append(line(x.id, /^\d/.test(x.version) ? `Version ${x.version}` : '', el('span', `tag ${off || sk ? '' : miss ? 'warn' : 'good'}`, off ? 'Off here' : sk ? 'Not for this computer' : miss ? 'Missing' : 'Ready'), btn(off ? 'Turn on' : 'Turn off here', async () => { await send('tool', { id: x.id, off: !off }); say(off ? 'On again. Press "Install missing tools" if it is missing.' : 'Off on this computer. The program itself stays installed.'); draw(); }))); } });
    const l = el('div', 'stack'), r = el('div', 'stack'); l.append(a, b); r.append(out, c); g.append(l, r); m.append(g);
  },

  clean(m) {
    m.append(title('Clean up', S.proj ? `What can go in ${S.proj}, and old kit files.` : 'Pick a project at the top. Nothing is ticked for you.'));
    { const oh = L.entries.filter((e) => e.type === 'Old handoff' && (!S.proj || e.project === S.proj)), np = new Set(oh.map((e) => e.project)).size;
      if (oh.length) m.append(card('Old handoff files', line(S.proj ? plural(oh.length, 'file') : `${plural(np, 'project')}, ${plural(oh.length, 'file')}`, 'HANDOFF, STATE and pending_work files. Each project can fold them into one short STATUS.md.', btn('Look', () => { S.proj = S.proj || ''; open('type', 'Old handoff'); }))), el('p')); }
    if (!S.proj) { m.append(card('Pick a project first', el('p', 'sub', 'Cleanup works on one project at a time, so you always know what you remove. The Work screen lists the projects that need it.'), el('div', 'btns', ''))); m.lastChild.lastChild.append(btn('Open Projects', () => { S.proj = ''; S.tab = 'projects'; S.wfs = ['clean']; draw(); }, true)); return; }
    const box = el('div', 'halves'); m.append(box);
    wait(box, get('clean', { p: S.proj }), (d) => {
      const a = card('Can go'), b = card('Stays until you decide'), on = new Set();
      if (!d.items.length) a.append(el('p', 'sub', 'Nothing to clean up.'));
      for (const x of d.items) { const l = el('label', 'ck'), i = el('input'), s = el('span'); i.type = 'checkbox'; i.onchange = () => (i.checked ? on.add(x) : on.delete(x)); s.append(el('b', '', `${x.kind}: ${x.name}`), el('span', 'path', `${x.place.split('#')[0]}${x.bytes ? `, ${(x.bytes / 1e9).toFixed(2)} GB` : ''}`)); l.append(i, s); const w = el('div', 'line'); w.append(l); a.append(w); }
      const ask = el('div'); if (d.items.length) a.append(btn('Remove ticked', () => { if (!on.size) return say('Tick at least one item first.'); ask.replaceChildren(el('h3', '', 'Remove these? They cannot come back.'), ...[...on].map((x) => el('p', 'path', `${x.kind}: ${x.name}`)), btn(`Yes, remove ${on.size}`, async () => { const r = await send('clean', { project: S.proj, ids: [...on].map((x) => x.id) }); const bad = r.done.filter((x) => !x.ok); say(bad.length ? `${r.done.length - bad.length} removed. Kept: ${bad.map((x) => `${x.name} (${x.why})`).join('; ')}` : `${r.done.length} removed.`, 12000); draw(); }, true), btn('Cancel', () => ask.replaceChildren())); }, true), ask);
      if (!d.keep.length) b.append(el('p', 'sub', 'Nothing open.')); for (const k of d.keep) b.append(line(k, '')); box.append(a, b);
    });
  },
};


// skills, plugins and MCP servers that do not come from the kit
function outsiders() {
  const c = card('Not from the kit'); c.append(el('p', 'sub', 'Skills, plugins and MCP servers that something else installed. Claude may read them in every session.'));
  wait(c, get('outsiders'), (d) => {
    if (!d.items.length) return c.append(el('p', 'sub', 'Nothing. Everything here comes from the kit.'));
    const on = new Set(), g = el('div', 'two');
    for (const k of ['Skill', 'Plugin', 'MCP server']) { const l = d.items.filter((x) => x.kind === k); if (!l.length) continue; const col = el('div'); col.append(el('h3', '', `${k === 'MCP server' ? 'MCP servers' : `${k}s`} (${l.length})`)); for (const x of l) { const [lb, i] = check(x.name, false, `${x.where}${x.how ? `. ${x.how}` : ''}`); i.onchange = () => (i.checked ? on.add(x) : on.delete(x)); col.append(lb); } g.append(col); }
    const ask = el('div'); c.append(g, btn('Remove ticked', () => { if (!on.size) return say('Tick at least one first.'); ask.replaceChildren(el('h3', '', `Remove ${on.size}? A copy of each is kept in ${d.copies}.`), ...[...on].map((x) => el('p', 'path', `${x.kind}: ${x.name}. ${x.back}`)), el('div', 'btns', '')); ask.lastChild.append(btn(`Yes, remove ${on.size}`, async () => { const r = await send('outsiders', { ids: [...on].map((x) => x.id) }); const bad = r.done.filter((x) => !x.ok); say(bad.length ? `${r.done.length - bad.length} removed. Kept: ${bad.map((x) => `${x.name} (${x.why})`).join('; ')}` : `${r.done.length} removed. Restart Claude Code to load the change.`, 12000); draw(); }, true), btn('Cancel', () => ask.replaceChildren())); return undefined; }, true), ask);
    return undefined;
  });
  return c;
}

// ---------- shared by the screens ----------
const when = (p) => Math.max(Date.parse(p.last?.at || 0) || 0, ...p.sessions.map((x) => Date.parse(x.at)));
const drive = (p) => p.path.match(/^\/(?:Volumes|media\/[^/]+|run\/media\/[^/]+|mnt)\/([^/]+)/)?.[1] || (/^[A-Z]:/i.test(p.path) ? p.path.slice(0, 2) : 'Internal');
const hint = (...k) => { const d = el('p', 'sub keys'); for (const [key, what] of k) { const x = el('span'); x.append(el('kbd', '', key), document.createTextNode(` ${what}`)); d.append(x); } return d; };
// a view used inside another screen loses its own title
const part = (box, view) => { view(box); box.firstElementChild?.querySelector?.('h1') && box.firstElementChild.remove(); };
const work = () => (WK && !S.wfresh ? Promise.resolve(WK) : get('work', S.wfresh ? { fresh: 1 } : {}).then((d) => { S.wfresh = 0; WK = d; return d; }));
async function mark(kind, path, on) { await send('mark', { kind, path, on }); const list = kind === 'pin' ? S.pins : S.hidden, i = list.indexOf(path); if (on && i < 0) list.push(path); else if (!on && i >= 0) list.splice(i, 1); }
function openProject(name, tab = 'Overview') { closeSheet(); Object.assign(S, { tab: 'projects', proj: name, ptab: tab, mode: '', sel: null, at: '', src: 'project', by: 'type', sp: name, ...F0 }); draw(); scrollTo(0, 0); }
function tags(p) {
  const h = el('div', 'meta'), need = p.programs.some((g) => g.waiting.length || g.questions) || p.ask.length;
  if (need) h.append(el('span', 'tag bad', 'Waits for you'));
  h.append(el('span', 'tag', p.stack), el('span', `tag ${p.kit ? 'good' : ''}`, p.kit ? 'Kit' : 'No kit'), el('span', `tag ${/^(main|master)$/.test(p.branch) ? '' : 'warn'}`, `Branch ${p.branch}`));
  for (const [n, a, b] of [[p.changed, 'changed file'], [p.unpushed, 'commit not pushed', 'commits not pushed'], [p.stashes, 'stash', 'stashes'], [p.worktrees.length, 'worktree'], [p.unmerged.length, 'unmerged branch', 'unmerged branches']]) if (n) h.append(el('span', 'tag warn', plural(n, a, b)));
  if (p.noRemote) h.append(el('span', 'tag', 'No remote'));
  return h;
}
const review = (slug) => window.open(`/review?s=${encodeURIComponent(slug)}`, '_blank', 'noopener');
function overview(m, p) {
  const now = card('Now and next'); for (const [k, x] of [['Now', p.now], ['Next', p.next]]) { now.append(el('h3', '', k)); const u = el('ul', 'small-list'); for (const t of x.slice(0, 5)) u.append(el('li', '', t)); if (x.length > 5) u.append(el('li', 'sub', `and ${x.length - 5} more in STATUS.md`)); now.append(x.length ? u : el('p', 'sub', 'Nothing in STATUS.md.')); }
  const wait2 = card('Waits for you'); for (const t of p.ask.slice(0, 5)) wait2.append(line(t, 'STATUS.md'));
  for (const g of p.programs) wait2.append(line(`Program ${g.slug}`, `${g.waiting.length ? `Waits for your approval: ${g.waiting.join(', ')}` : 'No approval waits'}. ${plural(g.questions, 'open question')}.`, btn('Review', () => review(g.slug), !!g.waiting.length)));
  if (wait2.children.length === 1) wait2.append(el('p', 'sub', 'Nothing.'));
  const br = card('Branch and work'); br.append(tags(p), el('p', 'sub', p.last ? `Last commit ${ago(p.last.at)}: ${p.last.subject}` : 'No commits yet'));
  if (p.cleanup.n) br.append(line('Can go', p.cleanup.what, btn('Clean up', () => { S.ptab = 'Clean up'; draw(); })));
  const checks = card('Checks'), out = el('div'); if (p.inRoot) { for (const id of ['gate', 'findings']) { const x = st.scripts.find((y) => y.id === id); if (x) checks.append(script(x, out)); } checks.append(out); } else checks.append(el('p', 'sub', 'This project is outside your coding folders. Add its folder to run scripts here.'));
  const g = el('div', 'halves'); g.append(now, wait2, br, checks); m.append(g);
}
function projectPage(m) {
  const head = el('div', 'bar'), h = el('div'), b = el('div', 'btns'); h.append(el('h1', '', S.proj)); head.append(h, b); m.append(head);
  const seg = el('div', 'seg'); for (const t of PTABS) { const x = el('button', '', t); x.type = 'button'; x.setAttribute('aria-pressed', String(S.ptab === t)); x.onclick = () => { S.ptab = t; S.sel = null; S.mode = ''; draw(); }; seg.append(x); }
  const box = el('div', 'stack'); m.append(seg, box);
  wait(box, work(), (d) => {
    const p = d.projects.find((x) => x.name === S.proj), known = st.projects.includes(S.proj);
    if (!p) return box.append(el('p', 'sub', 'This project is not there now. Is its drive plugged in?'));
    const pinned = S.pins.includes(p.path);
    h.append(el('p', 'sub', `${p.stack} · ${drive(p)} · ${p.place}`));
    b.append(btn(pinned ? 'Unpin (P)' : 'Pin (P)', async () => { await mark('pin', p.path, !pinned); draw(); }), btn('Open folder', () => send('openProject', { path: p.path })));
    if (known) b.append(btn('Run gate', () => { S.ptab = 'Scripts'; draw().then(() => setTimeout(() => [...document.querySelectorAll('#main .line')].find((l) => l.querySelector('b')?.textContent === 'Run the gate')?.querySelector('button')?.click(), 300)); }, true));
    const needs = { Instructions: 1, 'Claude reads': 1, Scripts: 1, 'Clean up': 1 };
    if (needs[S.ptab] && !known) return box.append(el('p', 'sub', 'This project is outside your coding folders. Add its folder in Settings to see this.'));
    if (S.ptab === 'Overview') overview(box, p);
    else if (S.ptab === 'Instructions') part(box, V.list);
    else if (S.ptab === 'Claude reads') part(box, V.reads);
    else if (S.ptab === 'Scripts') part(box, V.tools);
    else if (S.ptab === 'Numbers') part(box, V.stats);
    else if (S.ptab === 'Clean up') part(box, V.clean);
    else { const c = card('Recent Claude sessions'); for (const x of p.sessions) c.append(line(x.title || 'Session without a title', `${x.prompt ? `Last: "${x.prompt}". ` : ''}${ago(x.at)}`)); if (!p.sessions.length) c.append(el('p', 'sub', 'No session in the last 14 days.')); box.append(c); }
    return undefined;
  });
  m.append(hint(['[ ]', 'tabs'], ['Esc', 'back']));
}
// the Inbox: what waits, then what is broken, then ideas and fixes
async function inboxItems() {
  const [d, sug, runs, les, fol] = await Promise.all([work(), get('suggestions'), get('runs'), get('lessons').catch(() => ({ items: [] })), get('folders')]);
  const out = [], add = (kind, title2, where, detail, verb, act, later, project, bulk) => out.push({ kind, title: title2, where, detail, verb, act, later, project, bulk });
  for (const p of d.projects) {
    for (const g of p.programs) { if (g.waiting.length) add('Approvals', `Approve ${g.waiting.join(', ')}`, `${g.slug} · ${p.name}`, 'Read the packs on the review page, then approve.', 'Review', () => review(g.slug), null, p.name); if (g.questions) add('Questions', `${plural(g.questions, 'open question')} in ${g.slug}`, p.name, 'A session waits for your answer.', 'Answer', () => review(g.slug), null, p.name); }
    for (const t of p.ask.slice(0, 3)) add('Questions', t, `${p.name} · STATUS.md`, '', 'Open', () => openProject(p.name), null, p.name);
  }
  const seen = new Set();
  for (const r of runs.runs) { if (r.kind !== 'Full gate' || seen.has(r.project)) continue; seen.add(r.project); if (!r.ok) { const p = d.projects.find((x) => x.name.split('/').pop() === r.project); add('Broken', 'Full gate failed', `${r.project} · ${new Date(r.at).toLocaleString()}`, r.what, p ? 'Open the project' : 'See test runs', () => (p ? openProject(p.name, 'Scripts') : Object.assign(S, { tab: 'numbers', ntab: 'Test runs' }) && draw()), null, null); } }
  for (const f of fol.folders.filter((x) => !x.there)) add('Broken', 'Folder not there', `${f.path} · is the drive plugged in?`, 'It stays in the list until you remove it.', 'Remove', async () => { await send('removeFolder', { path: f.path }); WK = null; draw(); }, null, null, () => send('removeFolder', { path: f.path }));
  const setSug = (x, state) => async () => { await send('suggestion', { id: x.id, state }); say(state === 'accepted' ? 'Accepted. Suggestions, Accepted: copy it for Claude.' : 'Not now.'); draw(); };
  for (const x of sug.items.filter((y) => y.state === 'new')) add('Ideas', x.title, x.from, `${x.change}\n\nHelps: ${x.helps}\nCould slow you: ${x.slows}`, 'Accept', setSug(x, 'accepted'), setSug(x, 'dismissed'), null, () => send('suggestion', { id: x.id, state: 'accepted' }));
  for (const x of les.items.filter((y) => y.kind !== 'Keep' && y.kind !== 'Path rule').slice(0, 5)) add('Lessons', `Lesson ${x.id}: ${x.kind === 'Retire' ? 'retire it' : 'make it a check'}`, `looked up ${x.uses} times`, `${x.text}\n\n${x.why}`, 'See all lessons', () => open('type', 'Lesson'), null, null);
  const kinds = {}; for (const x of P.items) (kinds[x.kind] ||= []).push(x);
  for (const [k, l] of Object.entries(kinds)) add('Fixes', `${k}: ${plural(l.length, 'place')}`, 'Instructions', l.slice(0, 6).map((x) => x.text).join('\n'), 'See them', () => open('problem', k), null, null);
  const order = ['Approvals', 'Questions', 'Broken', 'Ideas', 'Lessons', 'Fixes'];
  return out.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
}
// ---------- Settings: one sheet over the screen ----------
const SET = {
  Folders: (b) => b.append(foldersCard()),
  'AI and models': (b) => part(b, V.ai),
  Tools: (b) => { const out = card('Result', el('p', 'sub', 'Run something to see its result here.')), box = el('div'), c = card('Developer tools'); out.append(box); const t = st.scripts.find((x) => x.id === 'tools'); if (t) c.append(script(t, box)); wait(c, get('tools'), (d) => { for (const x of d.tools) { const off = d.off.includes(x.id), miss = new RegExp(`missing ${x.id}(@|\\s|$)`, 'm').test(d.out), sk = d.out.includes(`${x.id} (`); c.append(line(x.id, /^\d/.test(x.version) ? `Version ${x.version}` : '', el('span', `tag ${off || sk ? '' : miss ? 'warn' : 'good'}`, off ? 'Off here' : sk ? 'Not for this computer' : miss ? 'Missing' : 'Ready'), btn(off ? 'Turn on' : 'Turn off here', async () => { await send('tool', { id: x.id, off: !off }); say(off ? 'On again. Press "Install missing tools" if it is missing.' : 'Off on this computer. The program itself stays installed.'); draw(); }))); } }); b.append(c, out); },
  Extensions: (b) => b.append(outsiders()),
  'Kit and upkeep': (b) => { const out = card('Result', el('p', 'sub', 'Run something to see its result here.')), box = el('div'); out.append(box); const a = card(`This kit: Foreman ${st.version}`), c = card('Checks and old kits'); for (const s2 of st.scripts) if (s2.group === 'upkeep') a.append(script(s2, box)); else if (s2.group === 'computer') c.append(script(s2, box)); b.append(a, c, out); },
  App: (b) => appSettings(b),
  Workflow: (b) => part(b, V.flow),
  Shortcuts: (b) => { const c = card('Keyboard shortcuts'); for (const [k, what] of KEYS) c.append(line(what, '', el('kbd', '', k))); b.append(c); },
};
// only inside the desktop app: its own settings, through the app's bridge
function appSettings(b) {
  const inv = window.__TAURI__?.core?.invoke;
  if (!st.app || !inv) return b.append(el('p', 'sub', 'These settings are in the desktop app.'));
  const c = card('Window and tray'), u = card('Updates and log'); b.append(c, u);
  wait(c, inv('app_settings'), (a) => {
    for (const [key, label, sub] of [['tray', 'Tray icon with the number that waits', 'In the menu bar or system tray'], ['keep_running', 'Keep running when the window closes', 'Needs the tray icon; Quit is in its menu']]) { const [l, i] = check(label, a[key], sub); i.onchange = () => inv('app_set', { key, on: i.checked }).catch((e) => say(String(e))); c.append(l); }
    u.append(line(`Foreman app ${a.version}`, 'Signed updates only', btn('Check for updates', () => inv('app_check_update'))), line('Log', 'For problems', btn('Show log', () => inv('app_show_log'))));
  });
  return undefined;
}
function sheetBody() {
  const box = $('sheet'); if (!box || !S.sheet) return;
  const side = box.querySelector('.side'), body = box.querySelector('.body');
  side.replaceChildren(...SETTINGS.filter((n) => n !== 'App' || st.app).map((n) => { const x = el('button', '', n); x.type = 'button'; if (S.sheet === n) x.setAttribute('aria-current', 'page'); x.onclick = () => openSheet(n); return x; }));
  box.querySelector('h2').textContent = `Settings: ${S.sheet}`;
  body.replaceChildren(); box.querySelector('input[type=search]').value = ''; SET[S.sheet](body);
}
function findSetting(q) {
  const want = q.trim().toLowerCase();
  // the page that has it, when the open one does not
  const page = want && SETTINGS.find((n) => n.toLowerCase().includes(want));
  if (page && page !== S.sheet) { openSheet(page); return; }
  for (const x of $('sheet').querySelectorAll('.body .line, .body .route, .body label.ck')) x.hidden = !!want && !x.textContent.toLowerCase().includes(want);
}
function openSheet(name) {
  if (!st) return;
  S.sheet = SETTINGS.includes(name) ? name : S.sheet || 'Folders';
  if (!$('sheet')) {
    const m = el('div', 'modal'); m.id = 'sheet'; const box = el('div', 'sheet'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Settings');
    const top = el('div', 'sheettop'), f = el('input', 'field'), tools = el('div', 'btns'); f.type = 'search'; f.placeholder = 'Find a setting  ( / )'; f.setAttribute('aria-label', 'Find a setting'); f.oninput = () => findSetting(f.value);
    tools.append(f, btn('Close (Esc)', () => closeSheet())); top.append(el('h2'), tools);
    box.append(top, el('div', 'side'), el('div', 'body')); m.append(box); m.onclick = (e) => { if (e.target === m) closeSheet(); }; document.body.append(m);
  }
  sheetBody(); $('sheet').querySelector('.side [aria-current]')?.focus();
  history.replaceState(null, '', `#settings/${encodeURIComponent(S.sheet)}`);
}
function closeSheet() { if (!$('sheet')) return false; $('sheet').remove(); S.sheet = ''; frame(); return true; }

// ---------- Instructions, Read: whole sets for a person, one row each ----------
const viewBar = () => { const s = el('div', 'seg'); s.setAttribute('aria-label', 'View'); for (const [n, on, f] of [['Read', S.view === 'read', () => { S.view = 'read'; }], ['Edit and fix', S.view === 'edit', () => { S.view = 'edit'; }], ['What Claude reads here', false, () => { S.tab = 'reads'; }]]) { const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', String(on)); b.onclick = () => { f(); draw(); }; s.append(b); } return s; };
const SHOW = { Everything: () => true, 'Not checked yet': (s) => s.state === 'not', 'Changed since I checked': (s) => s.state === 'changed', 'Claude only, no program': (s) => s.checked < s.items.length && ['always', 'work'].includes(s.group), 'Over the word limit': (s) => s.items.some((i) => i.long) };
const day = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
// text with `code` drawn as code and the searched word marked
function rich(tag, text, q) {
  const n = el(tag), low = q.toLowerCase();
  const put = (to, s) => { let i = 0, j; while (low && (j = s.toLowerCase().indexOf(low, i)) >= 0) { to.append(s.slice(i, j), el('mark', '', s.slice(j, j + low.length))); i = j + low.length; } to.append(s.slice(i)); };
  for (const part of String(text).split(/(`[^`]+`)/)) { if (/^`[^`]+`$/.test(part)) { const c = el('code'); put(c, part.slice(1, -1)); n.append(c); } else put(n, part); }
  return n;
}
// where a set is changed: the Edit and fix view at the same place
const editSet = (s) => { const [k, id] = s.id.split(':'); return k === 'rules' ? open('cat', s.name) : open('type', k === 'lessons' ? 'Lesson' : id === 'settings' ? 'Permission' : k === 'program' ? 'Hook' : { skills: 'Skill', commands: 'Command', agents: 'Agent', patterns: 'Recipe', templates: 'Template' }[id]); };
function readView(m) {
  m.append(title('Instructions', 'Every instruction of the kit, one set per row. Open a set to read it.'), viewBar());
  const bar = el('div', 'filters noprint'), q = el('input', 'field find'), show = choose('Show', Object.keys(SHOW), S.rshow), box = el('div', 'stack');
  q.type = 'search'; q.placeholder = 'Find a word in any instruction'; q.setAttribute('aria-label', q.placeholder); q.value = S.rq;
  m.append(bar, box);
  const load1 = () => wait(box, get('sets'), (d) => {
    const hit = (s) => { const w = S.rq.trim().toLowerCase(); return !w || [s.name, s.purpose, ...s.items.flatMap((i) => [i.key, i.title, ...i.bullets, i.why])].some((x) => x.toLowerCase().includes(w)); };
    const isOpen = (s) => S.ropen.has(s.id) || !!S.rq.trim();
    const paint = () => {
      const list = d.sets.filter((s) => s.error || (SHOW[S.rshow](s) && hit(s))); box.replaceChildren();
      if (!list.length) box.append(card('', el('p', 'sub', 'Nothing matches.'), btn('Clear', () => { S.rq = ''; S.rshow = 'Everything'; draw(); })));
      for (const g of d.groups) {
        const ss = list.filter((s) => s.group === g.id); if (!ss.length) continue;
        const c = card(g.name), t = el('table', 'sets'), h = el('tr'); c.append(el('p', 'sub', `${cap(g.about)}. ${plural(ss.length, 'set')}, ${plural(ss.reduce((n, s) => n + s.items.length, 0), 'item')}.`));
        for (const x of ['Set', 'What it is for', 'Who makes sure', 'Items', 'You checked it']) { const th = el('th', '', x); th.scope = 'col'; h.append(th); } t.append(h);
        for (const s of ss) t.append(...setRows(s, isOpen(s), S.rq.trim(), (id) => { S.ropen.has(id) ? S.ropen.delete(id) : S.ropen.add(id); paint(); box.querySelector(`[data-set="${CSS.escape(id)}"]`)?.focus(); }, again));
        c.append(t); box.append(c);
      }
    };
    const again = async (id) => { const y = scrollY; d = await get('sets'); paint(); scrollTo(0, y); box.querySelector(`[data-set="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); };
    q.oninput = () => { S.rq = q.value; paint(); }; show.addEventListener('change', () => { S.rshow = show.value; paint(); });
    const all = btn('Open all', () => { const any = d.sets.some((s) => !S.ropen.has(s.id)); S.ropen = new Set(any ? d.sets.map((s) => s.id) : []); all.textContent = any ? 'Close all' : 'Open all'; paint(); }); if (d.sets.every((s) => S.ropen.has(s.id))) all.textContent = 'Close all';
    bar.replaceChildren(q, show, all, btn('Print or save', () => { if (!d.sets.some(isOpen)) { S.ropen = new Set(d.sets.map((s) => s.id)); all.textContent = 'Close all'; paint(); } window.print(); }));
    paint();
  });
  load1();
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function setRows(s, on, q, toggle, again) {
  const r = el('tr'), td = (label, ...k) => { const c = el('td'); c.dataset.label = label; c.append(...k); r.append(c); };
  if (s.error) { const c = el('td'); c.colSpan = 5; c.append(line(s.name, `${s.file}: ${s.error}`, el('span', 'tag bad', 'Cannot be read'))); r.append(c); return [r]; }
  const b = el('button', 'setname'), id = `set-${s.id.replace(/\W/g, '-')}`; b.type = 'button'; b.dataset.set = s.id; b.setAttribute('aria-expanded', String(on)); b.append(rich('span', s.name, q)); b.onclick = () => toggle(s.id);
  const n = s.items.length, who = s.group === 'lesson' || s.group === 'helper' ? 'Claude only' : s.checked === n ? 'A program: all' : s.checked ? `A program: ${s.checked} of ${n}` : 'Claude only';
  td('Set', b); td('What it is for', rich('span', s.purpose, q)); td('Who makes sure', who); td('Items', num(n));
  td('You checked it', s.state === 'checked' ? el('span', 'tag good', day(s.at)) : s.state === 'changed' ? el('span', 'tag warn', `Changed since ${day(s.at)}`) : 'Not yet');
  if (!on) return [r];
  b.setAttribute('aria-controls', id);
  const o = el('tr', 'setopen'), c = el('td'), box = el('div', 'setbody'); o.id = id; c.colSpan = 5; c.append(box); o.append(c);
  for (const i of s.items) {
    const x = el('section', 'instr'), h = el('h3'); h.append(rich('span', i.title, q)); if (/^[A-Z]+\d+$/.test(i.key)) h.append(el('span', 'num', i.key)); if (i.long) h.append(el('span', 'tag warn', 'Over the word limit')); x.append(h);
    if (i.bullets.length) { const u = el('ul'); for (const y of i.bullets) u.append(rich('li', y, q)); x.append(u); }
    for (const [k, v] of [['Why', i.why], ['Who makes sure', i.by || (s.id.startsWith('rules:') ? 'Claude only, no program checks it' : '')]]) if (v) { const p = rich('p', v, q); p.className = 'instrnote'; p.prepend(el('b', '', `${k}: `)); x.append(p); }
    box.append(x);
  }
  const was = el('div'), acts = el('div', 'btns noprint');
  acts.append(btn(s.state === 'checked' ? 'Remove my mark' : 'I checked this set', async () => { await send('checkSet', { id: s.id, on: s.state !== 'checked', base: s.hash }); await again(s.id); }, s.state !== 'checked'));
  if (s.diff?.length) acts.append(btn('Show what changed', () => { was.replaceChildren(...(was.childElementCount ? [] : s.diff.flatMap((x) => { const w = el('div', 'doc'); if (x.old) w.append(el('div', 'del', x.old)); w.append(el('div', 'add', x.now || '(removed)')); return [el('h3', '', x.key), w]; }))); }));
  if (s.id === 'program:guard') acts.append(btn('Try a command', () => open('type', 'Hook')));
  acts.append(btn('Edit', () => editSet(s))); box.append(acts, was);
  return [r, o];
}

// ---------- a view per type of instruction ----------
const table = (head, rows) => { const t = el('table', 'grid'), h = el('tr'); for (const x of head) h.append(el('th', '', x)); t.append(h); for (const r of rows) { const tr = el('tr'); for (const c of r) { const td = el('td'); td.append(c instanceof Node ? c : document.createTextNode(String(c ?? ''))); tr.append(td); } t.append(tr); } const w = el('div', 'tablewrap'); w.append(t); return w; };
const TYPEVIEW = {
  Hook: (w) => hooksView(w), Permission: (w) => hooksView(w), Lesson: (w) => lessonsView(w),
  Skill: (w, rows) => toolsView(w, rows, 'skill'), Command: (w, rows) => toolsView(w, rows, 'cmd'), Agent: (w, rows) => toolsView(w, rows, 'agent'), 'MCP server': (w, rows) => toolsView(w, rows, 'mcp'),
};
const since30 = (t) => !t || Date.now() - Date.parse(t) > 2592e6;
// skills, commands, agents, MCP servers: what loads them, how often they were used, and remove for those from outside
function toolsView(w, rows, k) {
  const c = card(`${S.at}: use in the last 30 days`); w.append(c);
  wait(c, Promise.all([get('usage', { days: 30 }), get('outsiders')]), ([u, o]) => {
    const base = (e) => e.name.replace(/^\/foreman:/, '').replace(/ \(.*\)$/, '').replace(/\.md$/, '').replace(/^.*: /, ''), key = (e) => (k === 'skill' && e.source === 'kit' ? `foreman:${base(e)}` : base(e));
    const out = (e) => o.items.find((x) => (x.kind === 'Skill' && k === 'skill' && x.name === base(e)) || (x.kind === 'MCP server' && k === 'mcp' && x.name === base(e)));
    c.append(el('p', 'sub', `Counted from your session records since ${u.since || 'the index started'}. Unused for 30 days is marked: a candidate to remove.`));
    const list = rows.map((e) => ({ e, n: u[k][key(e)] || 0, last: u.last[`${k}:${key(e)}`] })).sort((a, b) => b.n - a.n);
    c.append(table(['Name', 'Where', 'Used', 'Last used', ''], list.slice(0, 300).map(({ e, n, last }) => { const x = out(e), b = el('div', 'btns'); if (since30(last)) b.append(el('span', 'tag warn', 'Unused 30 days')); if (x) b.append(btn('Remove', async () => { const r = await send('outsiders', { ids: [x.id] }); say(r.done[0]?.ok ? `Removed. A copy is kept. ${x.back}` : r.done[0]?.why || 'Kept.', 9000); await load(true); draw(); })); return [base(e), e.place, num(n), last ? ago(last) : 'never', b]; })));
    if (k === 'mcp') { const pl = o.items.filter((x) => x.kind === 'Plugin'); if (pl.length) w.append(card('Plugins from outside the kit', table(['Plugin', 'From', ''], pl.map((x) => [x.name, x.where, btn('Remove', async () => { const r = await send('outsiders', { ids: [x.id] }); say(r.done[0]?.ok ? 'Removed. Restart Claude Code.' : r.done[0]?.why, 9000); draw(); })])))); }
  });
}
// lessons: a proposal for each, with how often it was looked up
function lessonsView(w) {
  const c = card('Lessons: a proposal to sort them'); w.append(c);
  wait(c, get('lessons'), (d) => {
    const n = (k) => d.items.filter((x) => x.kind === k).length;
    c.append(el('p', 'sub', `Use counts: how often a session looked a lesson up${d.since ? `, since ${d.since}` : ''}. A lesson is proposed for retirement only after 60 days of records. Nothing changes until you accept; ids stay.`), el('p', '', `${n('Path rule')} to path rules, ${n('Check')} to checks, ${n('Retire')} to retire, ${n('Keep')} to keep.`));
    const seg = el('div', 'seg'); for (const k of ['Path rule', 'Check', 'Retire', 'Keep']) { const b = el('button', '', `${k} (${n(k)})`); b.type = 'button'; b.setAttribute('aria-pressed', String((S.lk || 'Path rule') === k)); b.onclick = () => { S.lk = k; draw(); }; seg.append(b); } c.append(seg);
    const act = { 'Path rule': 'path', Check: 'check', Retire: 'retire' }[S.lk || 'Path rule'];
    c.append(table(['Lesson', 'Looked up', 'Why', ''], d.items.filter((x) => x.kind === (S.lk || 'Path rule')).map((x) => [`${x.id} ${x.text.slice(0, 140)}${x.text.length > 140 ? '…' : ''}`, num(x.uses), x.why, act && d.source ? btn('Accept', async () => { const r = await send('lesson', { id: x.id, action: act }); say(r.message, 9000); if (act === 'retire') { await load(true); draw(); } }, true) : ''])));
  });
}
// near copies of one memory in several projects
function memdups(box) {
  const c = card('Near copies of one memory'); box.append(c);
  wait(c, get('memdups'), ({ groups }) => {
    if (!groups.length) { c.append(el('p', 'sub', 'None found.')); return; }
    c.append(el('p', 'sub', 'The same fact in several projects. Keep one and remove the others; copies are kept and one undo works. If every project needs it, put it in the coding folder CLAUDE.md instead.'));
    for (const g of groups.slice(0, 12)) { const k = [...g].sort((a, b) => b.mtime - a.mtime)[0]; c.append(line(`${g[0].name} (${g.length} copies)`, g.map((x) => x.place).join(' · '), btn('Keep the newest', async () => { const r = await send('keepMemory', { keep: k.id, drop: g.filter((x) => x.id !== k.id).map((x) => x.id) }); say(`${r.message}. You can undo it.`, 9000); await load(true); draw(); }))); }
  });
}
function hooksView(w) {
  const t = card('Try a command'), i = el('input', 'field'), out = el('div'); i.placeholder = 'For example: bench --site erp.example.com migrate'; i.setAttribute('aria-label', 'A command to try');
  const go = async () => { const r = await send('tryCommand', { command: i.value, project: S.proj }); const tone = /^Blocked/.test(r.answer) ? 'bad' : /^Asks/.test(r.answer) ? 'warn' : 'good'; out.replaceChildren(line(r.answer, `${r.by}${r.why ? `: ${r.why}` : ''}`, el('span', `tag ${tone}`, r.answer), ...(r.rule ? [btn(`Open ${r.rule}`, () => openRule(r.rule))] : []))); for (const x of r.settings.filter((y) => !r.by.includes(y.rule))) out.append(line(`Also matches ${x.k}: ${x.rule}`, x.from)); };
  i.onkeydown = (e) => { if (e.key === 'Enter') go().catch((x) => say(x.message)); };
  t.append(el('p', 'sub', `Nothing runs. Uses the kit guard's own decision${S.proj ? ` in ${S.proj}` : ''} and the permission rules in your settings files.`), i, el('p'), btn('Check', go, true), out);
  const p = card('Problems in hooks and blockers'); w.append(t, p);
  wait(p, get('blockers'), (d) => {
    p.append(el('p', 'sub', d.logged ? `From your settings, plugins and the guard's log of the last 14 days (${plural(d.logged, 'ask or block', 'asks and blocks')}).` : 'From your settings and plugins. The guard has just started its log of asks and blocks; numbers about them come in the next days.'));
    if (!d.items.length) p.append(el('p', '', 'No problem found.'));
    for (const x of d.items) p.append(line(`${x.kind}: ${x.title}`, `${x.text}${x.where ? ` (${x.where})` : ''}`, ...(x.rule ? [btn(`Open ${x.rule}`, () => openRule(x.rule))] : [])));
    w.append(card('Hooks that run', table(['When', 'For', 'What', 'From'], d.hooks.map((h) => [h.event, h.matcher || 'everything', h.script, h.from]))));
  });
}

// a fix: first what changes, then save with a copy and one undo
const FIXABLE = new Set(['Repeat', 'Outdated', 'Conflict']);
async function fixPreview(box, req) {
  box.replaceChildren(el('p', 'sub', 'Working on it…'));
  let r; try { r = await send('fix', req); } catch (e) { box.replaceChildren(el('p', 'sub', e.message)); return; }
  const c = card(`What changes: ${plural(r.lines, 'line')}`);
  for (const f of r.preview.slice(0, 30)) { c.append(el('p', 'path', f.place)); const d = el('div', 'doc'); for (const x of f.change) { d.append(el('div', 'del', `${x.line}: ${x.old}`)); if (x.new) d.append(el('div', 'add', `${x.line}: ${x.new}`)); } c.append(d); }
  if (r.preview.length > 30) c.append(el('p', 'sub', `and ${r.preview.length - 30} more files`));
  const b = el('div', 'btns'); b.append(btn('Save', async () => { const x = await send('fix', { ...req, apply: true }); box.replaceChildren(); await load(true); await draw(); say(`${x.message}. You can undo it.`, 9000); }, true), btn('Cancel', () => box.replaceChildren()));
  c.append(el('p', 'sub', 'A copy of every file is kept. One undo.'), b); box.replaceChildren(c); c.scrollIntoView({ block: 'nearest' });
}

// ---------- one instruction: read, edit, move, retire ----------
function detail(d, grp) {
  const e = S.sel && L.entries.find((x) => x.id === S.sel), back = btn('Cancel', () => { S.mode = ''; draw(); });
  const saved = async (r) => { S.mode = ''; await load(true); await draw(); say(`${r.message}. You can undo it.`, 9000); };
  const undo = () => { if (st.undo) d.append(el('p'), line('Last change', st.undo, btn('Undo', async () => { const r = await send('undo'); await load(true); await draw(); say(r.message); }))); };
  if (S.mode === 'add' && grp) { editor(d, grp, null, null, saved, back); return; }
  if (S.mode === 'rename' && grp) { const [l, i] = field('Name of this category', grp.title); d.append(el('h2', '', 'Rename category'), l, btn('Save', async () => { const t = i.value.trim(); const r = await send('rule', { action: 'rename', group: grp.id, title: t }); S.at = t; await saved(r); }, true), back); return; }
  if (!e) { d.append(el('h2', '', S.at || 'Instructions'), el('p', 'sub', 'Pick one to see where it is, when Claude reads it, and what you can do with it.')); undo(); return; }
  d.append(el('h2', '', e.name)); const body = el('div'); d.append(body);
  wait(body, get('text', { id: e.id }), (t) => {
    if (S.mode === 'edit' && e.type === 'Rule') return editor(body, L.groups.find((g) => g.title === e.cat), e, t, saved, back);
    if (S.mode === 'edit') { const [l, a] = field('Text', t.text, 20, true), info = el('p', 'sub'); const c = () => { info.textContent = `${num(wc(a.value))} words, before ${num(wc(t.text))}.`; }; a.oninput = c; c(); body.append(el('p', 'path', e.place), l, info, btn('Save', async () => { if (a.value === t.text) return say('Nothing changed.'); await saved(await send('file', { action: 'save', id: e.id, base: t.base, text: a.value })); }, true), back, el('p', 'sub', 'A copy of the old text is kept. Nothing is committed.')); return undefined; }
    if (S.mode === 'move') { body.append(el('p', 'sub', 'Pick the new category.')); const sf = safety(body, e); for (const [h, l] of [['Read in every session', L.groups.filter((g) => !g.skill)], ['Read for one kind of work', L.groups.filter((g) => g.skill)]]) { const b = el('div', 'btns'); for (const g of l) if (g.title !== e.cat) b.append(btn(g.title, async () => { const r = await send('rule', { action: 'move', id: e.id, base: t.base, group: g.id, confirm: sf() }); S.at = g.title; S.sel = null; await saved(r); })); body.append(el('h3', '', h), b); } body.append(el('p'), back); return undefined; }
    if (S.mode === 'retire') { const [l, i] = field('Why does it go?', ''); body.append(el('p', 'sub', `${e.key} leaves the rules. Its number stays reserved.`), l); const sf = safety(body, e); body.append(btn('Retire it', async () => { const r = await send('rule', { action: 'retire', id: e.id, base: t.base, reason: i.value, confirm: sf() }); S.sel = null; await saved(r); }, true), back); return undefined; }
    if (S.mode === 'remove') { body.append(el('p', 'sub', `Remove ${e.place}? A copy is kept, and you can undo it.`), btn('Yes, remove it', async () => { const r = await send('file', { action: 'remove', id: e.id, base: t.base }); S.sel = null; await saved(r); }, true), back); return undefined; }
    const hits = new Set(P.items.filter((x) => x.id === e.id && x.line).map((x) => x.line));
    if (t.text && hits.size) { const doc = el('div', 'doc text'); t.text.slice(0, 60000).split('\n').forEach((l, i) => doc.append(el('div', hits.has(i + 1) ? 'hit' : '', l || ' '))); body.append(doc); } else if (t.text) body.append(el('div', 'text', t.text.slice(0, 60000)));
    if (e.note) body.append(el('p', 'sub', e.note));
    if (e.type === 'Path rule') { const gt = el('div'), gi = el('input', 'field'), go = async () => { const r = await get('globs', { id: e.id, glob: gi.value }); gt.replaceChildren(el('p', '', `${r.tried.join(', ') || '(no paths: read in every session)'} matches ${plural(r.n, 'tracked file')}`), ...r.files.map((f) => el('p', 'path', f))); }; gi.setAttribute('aria-label', 'A glob to try'); gi.placeholder = 'Try another glob, e.g. **/doctype/**/*.json'; gi.onkeydown = (x) => { if (x.key === 'Enter') go(); }; body.append(el('h3', '', 'Which files load it'), gi, el('p'), btn('Try', go), gt); go(); }
    const fx = el('div');
    for (const p of P.items.filter((x) => x.id === e.id)) { const w = line(`${p.kind}${p.line ? `, line ${p.line}` : ''}`, `${p.text}${p.quote ? `: "${p.quote}"` : ''}${p.save ? `. About ${num(p.save)} words less` : ''}`);
      if (e.edit && FIXABLE.has(p.kind)) w.append(btn('Fix', () => fixPreview(fx, { id: e.id, line: p.line, kind: p.kind, base: t.base }), true));
      if (p.kind === 'Too long') w.append(btn('Copy for Claude', () => copy(`Shorten ${e.place} to about ${p.kind === 'Too long' && e.type === 'Status' ? '30 lines' : '600 words'}. Keep project facts, decisions and every safety, secret, production or approval line. Cut what repeats a kit rule or describes finished work. Show me the diff before you save.`, 'Copied. Paste it in a Claude session.')));
      if (p.rule) w.append(btn(`Open ${p.rule}`, () => openRule(p.rule))); body.append(w); }
    body.append(fx);
    const dl = el('dl'), add = (k, v, c) => { const z = el('div'); z.append(el('dt', '', k), el('dd', c || '', v)); dl.append(z); };
    add('Exact place', e.place + (e.line ? `, line ${e.line}` : ''), 'path'); add('When Claude reads it', WHEN[e.when]); if (e.copy) add('Claude reads the installed copy in', e.copy, 'path'); add('Type', e.type); if (e.topics.length) add('About', e.topics.join(', ')); if (e.project) add('Project', e.project); if (e.why) add('Why it exists', e.why); if (e.by) add('Checked by', e.by);
    const b = el('div', 'btns'), mode = (x) => () => { S.mode = x; draw(); };
    if (e.key === 'account' && t.text) b.append(btn('Copy lines', () => copy(t.text, 'Lines copied. Paste them on that page.'), true));
    if (e.edit) { b.append(btn('Edit', mode('edit'), true)); if (e.type === 'Rule') b.append(btn('Move', mode('move')), btn('Retire', mode('retire'))); else if (!/^(foreman|mithtech-kit)$/.test(e.project)) b.append(btn('Remove', mode('remove'))); }
    if (e.file !== undefined || !/^Claude app/.test(e.place)) b.append(btn('Open file', () => send('open', { id: e.id })), btn('Open folder', () => send('open', { id: e.id, folder: true }))); b.append(btn('Copy path', () => copy(e.place, 'Path copied.')), btn('Ask Claude', () => copy(`Look at ${e.type.toLowerCase()} "${e.name}" (${e.place}${e.line ? `, line ${e.line}` : ''}). Tell me what it does, whether it repeats or contradicts a kit rule, and how to make it shorter. Show me the diff before you change anything.`, 'Copied. Paste it in a Claude session.')));
    body.append(dl, b); undo(); return undefined;
  });
}
function safety(d, e) { if (!SAFE.test(e.key)) return () => ''; const [l, i] = field(`This is a safety rule. Type ${e.key} to change it`, ''); d.append(l); return () => i.value.trim(); }
function editor(d, g, e, t, saved, back) {
  if (!e) d.append(el('h2', '', `New rule in ${g.title}`));
  const [l1, text] = field('Rule', t?.text, 9), [l2, why] = field('Why it exists', e?.why, 3), [l3, by] = field('Checked by (optional: a hook or script of the kit)', e?.by, 2), info = el('p', 'sub');
  const count = () => { const n = wc(text.value), all = L.global + n - (e ? e.words : 0) + (e ? 0 : 1); info.textContent = g.skill ? `${n} words. Read only with the skill ${g.skill}.` : `${n} words. All global rules: ${all} of ${L.limit}.${all > L.limit ? ` Cut ${all - L.limit} to save.` : ''}`; return g.skill || all <= L.limit; };
  text.oninput = count; count(); d.append(l1, info, l2, l3); const sf = e ? safety(d, e) : () => '', rev = el('div');
  d.append(btn('Review', () => {
    if (!text.value.trim()) return say('Write the rule first.'); if (!count()) return say('Too long for the global rules. Shorten it, or use a category for one kind of work.');
    const ch = [['Rule', t?.text || '', text.value.trim()], ['Why', e?.why || '', why.value.trim()], ['Checked by', e?.by || '', by.value.trim()]].filter(([, a, b]) => a !== b); if (!ch.length) return say('Nothing changed.');
    rev.replaceChildren(el('h3', '', 'What changes'), ...ch.flatMap(([k, a, b]) => [el('b', '', k), ...(a ? [el('p', 'old', a)] : []), el('p', '', b || '(removed)')]), btn('Save', async () => saved(await send('rule', { action: e ? 'edit' : 'add', id: e?.id, base: t?.base, group: g.id, text: text.value, why: why.value.trim(), check: by.value.trim(), confirm: sf() })), true), el('p', 'sub', 'Saves the rule and the files made from it. Other computers get it with the next kit release.')); rev.scrollIntoView({ block: 'nearest' }); return undefined;
  }, true), back, rev);
}

// ---------- frame ----------
function frame() {
  const go = (id) => () => { Object.assign(S, { tab: id, mode: '', proj: id === 'projects' ? '' : S.tab === 'projects' ? '' : S.proj }); draw(); scrollTo(0, 0); };
  const items = MAIN.map(([id, n], i) => { const b = el('button', ''); b.type = 'button'; b.append(el('span', '', n)); if (id === 'inbox' && COUNT.inbox) b.append(el('span', 'badge', num(COUNT.inbox))); else b.append(el('kbd', '', String(i + 1))); if (S.tab === id) b.setAttribute('aria-current', 'page'); b.onclick = go(id); return b; });
  const pins = (WK?.projects || []).filter((p) => S.pins.includes(p.path));
  if (pins.length) items.push(el('h3', '', 'Pinned'), ...pins.map((p) => { const b = el('button', '', `★ ${p.name}`); b.type = 'button'; if (S.tab === 'projects' && S.proj === p.name) b.setAttribute('aria-current', 'page'); b.onclick = () => openProject(p.name); return b; }));
  const set = el('button', 'last'); set.type = 'button'; set.append(el('span', '', '⚙ Settings'), el('kbd', '', ',')); set.onclick = () => openSheet(); items.push(set);
  $('tabs').replaceChildren(...items);
  const name = Object.fromEntries(TABS)[S.tab];
  $('crumb').textContent = S.tab === 'projects' && S.proj ? `Projects › ${S.proj} › ${S.ptab}` : name;
  // each screen has its own address, so Back and a saved link work
  const h = `#${S.tab}${S.proj ? `/${encodeURIComponent(S.proj)}` : ''}`; if (!S.sheet && location.hash !== h) history[location.hash ? 'pushState' : 'replaceState'](null, '', h);
}
function counts() {
  get('work').then((d) => { WK = d; frame(); return inboxItems(); }, () => inboxItems()).then((l) => { COUNT.inbox = l.length; frame(); }, () => {});
}
const fromHash = () => { const [t, p] = location.hash.slice(1).split('/'); if (t === 'settings') { openSheet(p && decodeURIComponent(p)); return; } if (TABS.some(([id]) => id === t)) S.tab = t; S.proj = p ? decodeURIComponent(p) : ''; if (S.tab === 'projects' && S.proj) { S.src = 'project'; S.sp = S.proj; } };
window.addEventListener('popstate', () => { closeSheet(); fromHash(); S.mode = ''; draw(); });
async function draw() { frame(); const y = document.querySelector('.places')?.scrollTop, m = $('main'), n = el('div'); m.replaceChildren(n); V[S.tab](n); const p = document.querySelector('.places'); if (p && y) p.scrollTop = y; sheetBody(); }
// ---------- Go to: one box for screens, projects and instructions ----------
let qT, QP = { items: [], at: 0 };
const goSearch = async (q) => { S.hits = new Set((await get('search', { q })).ids); S.tab = 'list'; S.view = 'edit'; S.at = ''; S.sel = null; S.mode = ''; closeQ(); draw(); };
const closeQ = () => { $('qp').hidden = true; $('q').setAttribute('aria-expanded', 'false'); $('q').removeAttribute('aria-activedescendant'); };
function showQ() {
  const ul = $('qp'); ul.replaceChildren(); let last = '';
  QP.items.forEach((x, i) => { if (x.group !== last) { const h = el('li', 'qh', x.group); h.setAttribute('role', 'presentation'); ul.append(h); last = x.group; } const li = el('li', 'qi'); li.id = `qp${i}`; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', String(i === QP.at)); li.append(el('b', '', x.name)); if (x.sub) li.append(el('small', '', x.sub)); li.onpointerdown = (e) => { e.preventDefault(); x.go(); }; ul.append(li); });
  ul.hidden = !QP.items.length; $('q').setAttribute('aria-expanded', String(!ul.hidden)); if (QP.items.length) $('q').setAttribute('aria-activedescendant', `qp${QP.at}`);
  ul.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
}
async function fillQ() {
  const q = $('q').value.trim(), lq = q.toLowerCase(), has = (t) => t.toLowerCase().includes(lq), out = [];
  const run = (f) => () => { $('q').value = ''; closeQ(); $('q').blur(); f(); };
  for (const [id, n] of TABS) if (!q || has(n)) out.push({ group: 'Screens', name: n, go: run(() => { closeSheet(); Object.assign(S, { tab: id, mode: '', proj: '' }); draw(); }) });
  for (const n of SETTINGS.filter((x) => x !== 'App' || st?.app)) if (q ? has(`settings ${n}`) : false) out.push({ group: 'Settings', name: n, go: run(() => openSheet(n)) });
  for (const [n, f] of [['Scan this computer', () => { openSheet('Folders'); }], ['Add coding folders', () => openSheet('Folders')], ['Check the kit', () => openSheet('Kit and upkeep')], ['Add a rule', () => open('cat', L.groups[0]?.title)], ['Refresh', () => $('fresh').click()], ['Settings', () => openSheet()], ['Keyboard shortcuts', () => openSheet('Shortcuts')]]) if (q && has(n)) out.push({ group: 'Commands', name: n, go: run(f) });
  if (q) {
    const projects = [...new Set([...(st?.projects || []), ...(WK?.projects.map((p) => p.name) || [])])].filter(has).slice(0, 8);
    for (const p of projects) out.push({ group: 'Projects', name: p, sub: 'Open its work', go: run(() => openProject(p)) });
    try { const ids = (await get('search', { q })).ids; if ($('q').value.trim() !== q) return; for (const id of ids.slice(0, 8)) { const e = L.entries.find((x) => x.id === id); if (e) out.push({ group: 'Instructions', name: e.name, sub: `${e.type}, ${e.place}`, go: () => { $('q').value = ''; closeQ(); open('type', e.type, e.id); } }); }
      if (ids.length) out.push({ group: 'Instructions', name: `Show all ${num(ids.length)} instructions with "${q}"`, go: () => goSearch(q) }); } catch { /* the list still shows screens and projects */ }
  }
  QP = { items: out, at: 0 }; showQ();
}
$('q').oninput = () => { clearTimeout(qT); qT = setTimeout(fillQ, 150); };
$('q').onfocus = () => fillQ();
$('q').onblur = () => setTimeout(closeQ, 100);
$('q').onkeydown = (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if ($('qp').hidden) return fillQ(); QP.at = (QP.at + (e.key === 'ArrowDown' ? 1 : QP.items.length - 1)) % Math.max(1, QP.items.length); showQ(); }
  else if (e.key === 'Enter') { e.preventDefault(); const x = QP.items[QP.at]; if (x) x.go(); else if ($('q').value.trim()) goSearch($('q').value.trim()); }
  else if (e.key === 'Escape') { closeQ(); $('q').blur(); }
};
// ---------- keyboard ----------
$('back').onclick = () => { if (!closeSheet()) history.back(); };
$('keys').onclick = () => openSheet('Shortcuts');
const cycle = (list, now, d) => list[(list.indexOf(now) + d + list.length) % list.length];
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); closeSheet(); $('q').focus(); $('q').select(); return; }
  const typing = e.target.matches?.('input:not([type=checkbox]), textarea, select, [role=combobox], [role=listbox], .td-select-trigger');
  if (e.key === 'Escape') { if (typing) { e.target.blur(); return; } if (!closeSheet()) history.back(); return; }
  if (typing || e.metaKey || e.ctrlKey || e.altKey || !st) return;
  const k = e.key.toLowerCase(), scope = $('sheet') || $('main'), rows = [...scope.querySelectorAll('.rows .row')], at = rows.indexOf(document.activeElement);
  if (k === '?') openSheet('Shortcuts');
  else if (k === ',') openSheet();
  else if (k === '/' && $('sheet')) { e.preventDefault(); $('sheet').querySelector('input[type=search]').focus(); }
  else if (k === 'arrowdown' || k === 'j' || k === 'arrowup' || k === 'k') {
    if (!rows.length) return;
    e.preventDefault();
    const n = Math.max(0, Math.min(rows.length - 1, at < 0 ? 0 : at + (k === 'arrowdown' || k === 'j' ? 1 : -1)));
    // in the Inbox the arrows also choose the item shown beside the list
    if (!$('sheet') && S.tab === 'inbox') { S.ix = n; draw().then(() => setTimeout(() => document.querySelectorAll('#main .rows .row')[n]?.focus(), 0)); } else rows[n].focus();
  } else if ($('sheet')) return;
  else if (MAIN[Number(k) - 1]) { const id = MAIN[Number(k) - 1][0]; Object.assign(S, { tab: id, mode: '', proj: id === 'projects' ? '' : S.tab === 'projects' ? '' : S.proj }); draw(); }
  else if (k === '/') { const f = $('main').querySelector('input[type=search], input.find') || $('q'); e.preventDefault(); f.focus(); }
  else if (k === 'r') $('fresh').click();
  else if (k === 'z') { if (st.undo) send('undo').then(async (r) => { await load(true); await draw(); say(r.message); }, (x) => say(x.message)); else say('Nothing to undo.'); }
  else if ((k === 'a' || k === 'x') && S.tab === 'inbox') { const x = S.shown?.[S.ix]; const f = k === 'a' ? x?.act : x?.later; if (f) Promise.resolve(f()).catch((y) => say(y.message)); }
  else if (k === 'p' && S.tab === 'projects') { const path = S.proj ? WK?.projects.find((p) => p.name === S.proj)?.path : document.activeElement?.dataset.path; if (path) mark('pin', path, !S.pins.includes(path)).then(draw, (x) => say(x.message)); }
  else if (k === 'e' && S.tab === 'list' && S.sel) { S.mode = 'edit'; draw(); }
  else if (k === '[' || k === ']') { const d = k === ']' ? 1 : -1; if (S.tab === 'projects' && S.proj) S.ptab = cycle(PTABS, S.ptab, d); else if (S.tab === 'numbers') S.ntab = cycle(NTABS, S.ntab, d); else return; S.sel = null; draw(); }
});
$('fresh').onclick = async () => { $('fresh').disabled = true; S.wfresh = 1; try { await load(true); await draw(); say('Read again.'); } catch (e) { say(e.message); } $('fresh').disabled = false; };
if (!DEMO && location.search) history.replaceState(null, '', `/${location.hash}`);
load().then(() => { const start = location.hash; if (!start.startsWith('#settings')) fromHash(); counts(); return draw().then(() => { if (start.startsWith('#settings')) openSheet(decodeURIComponent(start.split('/')[1] || '')); }); }, (e) => { $('main').replaceChildren(el('p', 'sub', e.message)); });
