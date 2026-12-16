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

const TABS = [['home', 'Home'], ['work', 'Work'], ['list', 'Instructions'], ['reads', 'What Claude reads here'], ['sug', 'Suggestions'], ['flow', 'Workflow'], ['ai', 'AI and models'], ['stats', 'Analytics'], ['use', 'Time and tokens'], ['tools', 'Scripts and tools'], ['clean', 'Clean up']];
// the menu, in groups; a number beside a screen says how much waits there
const MENU = [['Overview', ['home', 'work']], ['Instructions', ['list', 'reads', 'sug', 'flow']], ['AI', ['ai']], ['Numbers', ['stats', 'use']], ['Upkeep', ['tools', 'clean']]];
const COUNT = {}; let WK = null;
const WHEN = { start: 'Every session', project: 'In that project', needed: 'When needed', machine: 'Enforced, not read', state: 'Work notes' };
const GROUPS = [['type', 'Type'], ['cat', 'Category'], ['topic', 'Topic'], ['project', 'Project'], ['problem', 'Problem']];
const SOURCES = [['kit', 'Kit'], ['computer', 'This computer'], ['project', 'Projects']];
const F0 = { fw: 'Any time', fprob: false, frecent: false, fplans: false };
const SAFE = /^(E07|E08|E09|E10|E28|E35|F16|F17|F22|B0[1-4])$/;
const S = { wfs: [], src: 'project', fw: 'Any time', fprob: false, frecent: false, fplans: false, tab: 'home', proj: '', by: 'type', at: 'Rule', sel: null, mode: '', max: 60, hits: null, kind: '', show: 'new', site: '', wf: 'all' };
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
async function load(fresh) { if (!TDS) TDS = await import('/td/select.mjs').catch(() => null); [st, L, P] = await Promise.all([get('state'), get('list', fresh ? { fresh: 1 } : {}), get('problems')]); }
const open = (by, at, id) => { const e = id && L.entries.find((x) => x.id === id), k = by === 'problem' && P.items.find((p) => p.kind === at); Object.assign(S, F0, { tab: 'list', by, at, sel: id || null, mode: '', max: 60, hits: null, fprob: by === 'problem', fplans: e?.type === 'Plan or brief' }); if (e) S.src = e.source; else if (k) S.src = L.entries.find((x) => x.id === k.id)?.source || S.src; else { const c = {}; for (const x of L.entries) if ((by === 'type' && x.type === at) || (by === 'cat' && x.cat === at)) c[x.source] = (c[x.source] || 0) + 1; S.src = Object.keys(c).sort((a, b) => c[b] - c[a])[0] || S.src; } $('q').value = ''; return draw(); };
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
  l.append(btn('Run', () => { if (ask === 'site') S.site = a.value.trim(); return runner(s.id, ask ? { [ask]: a.value.trim() } : {}, box); })); return l;
}

// ---------- screens ----------
// Work: where the projects are. Folders are picked with the system's dialog, or found by a scan of every local drive.
function foldersCard() {
  const c = card('Coding folders'), list = el('div'), found = el('div', 'stack'), bar = el('div', 'btns');
  const again = () => { S.wfresh = 1; load(true).then(draw, (e) => say(e.message)); };
  const add = async (paths, scanned, ignore) => { if (!paths.length && !ignore?.length) return; await send('addFolders', { paths, scanned, ignore }); say(`Added ${plural(paths.length, 'folder')}.`); again(); };
  get('folders').then(({ folders, auto }) => {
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
  home(m) {
    const all = L.entries.filter(mine), pr = P.items.filter((p) => all.some((e) => e.id === p.id));
    m.append(title(S.proj || 'This computer', S.proj ? 'Everything Claude reads and runs in this project.' : `${st.computer}. Pick a project at the top to see only that one.`));
    const a = card('Needs you'), b = card('What Claude reads at the start'), c = card('Do now'), out = el('div');
    wait(a, get('suggestions'), ({ items }) => { const n = items.filter((s) => s.state === 'new').length; if (n) a.append(line(`${n} suggestions`, 'Faster work, better hooks, new tools', btn('Look', () => { S.tab = 'sug'; draw(); }, true))); if (pr.length) a.append(line(`${pr.length} problems in instructions`, 'Repeats, conflicts, out-of-date copies or long files', btn('Look', () => open('problem', pr[0].kind)))); if (a.children.length === 1) a.append(el('p', 'sub', 'Nothing. All clear.')); });
    if (S.proj) wait(a, get('project', { p: S.proj }), (g) => a.append(line(`Branch ${g.branch}`, `${g.changed} changed files, ${g.unpushed} commits not pushed. ${g.gate ? `Last gate: ${g.gate.ok ? 'passed' : 'failed'}, ${new Date(g.gate.at).toLocaleString()}` : 'No gate run recorded yet'}`)));
    b.append(line('Global rules', `${num(L.global)} words, limit ${L.limit}`, btn('Open', () => open('cat', L.groups[0]?.title || 'Session'))));
    for (const e of all.filter((x) => x.words && ((x.when === 'start' && x.type !== 'Rule' && x.type !== 'Generated copy') || (S.proj && x.type === 'Project file' && x.when === 'project')))) b.append(line(e.name, `${e.place}, ${num(e.words)} words`, btn('Open', () => open('type', e.type, e.id))));
    for (const id of S.proj ? ['gate', 'changed', 'findings'] : ['doctor', 'health', 'pending']) { const s = st.scripts.find((x) => x.id === id); if (s) c.append(script(s, out)); }
    c.append(out); const g = el('div', 'halves'), r = el('div', 'stack'); r.append(b); const l = el('div', 'stack'); l.append(a, c); g.append(l, r); m.append(g);
  },

  work(m) {
    m.append(title('Work', 'What is going on and what waits in every project, with the kit or without it. Newest first.'));
    const box = el('div', 'stack'), both = el('div', 'stack'); both.append(foldersCard(), box); m.append(both);
    wait(box, get('work', S.wfresh ? { fresh: 1 } : {}), (d) => {
      S.wfresh = 0;
      const work = (p) => p.changed + p.unpushed + p.stashes + p.worktrees.length + p.unmerged.length, when = (p) => Math.max(Date.parse(p.last?.at || 0) || 0, ...p.sessions.map((x) => Date.parse(x.at)));
      const SORTS = { 'Newest first': (a, b) => when(b) - when(a), 'Most open work': (a, b) => work(b) - work(a), 'Waits for you first': (a, b) => Number(need(b)) - Number(need(a)) || when(b) - when(a), 'Name': (a, b) => a.name.localeCompare(b.name) };
      const P2 = d.projects, need = (p) => p.programs.some((g) => g.waiting.length || g.questions) || p.ask.length, open = (p) => p.changed || p.unpushed || p.stashes, dirty = (p) => p.cleanup.n > 0;
      const quiet = (p) => !open(p) && !need(p) && !dirty(p) && !p.worktrees.length && Date.now() - Math.max(Date.parse(p.last?.at || 0) || 0, ...p.sessions.map((x) => Date.parse(x.at))) > 2592e6;
      const F = [['all', 'All', () => true], ['need', 'Waits for you', need], ['open', 'Not committed or pushed', open], ['clean', 'Needs cleanup', dirty], ['kit', 'Kit projects', (p) => p.kit], ['other', 'Other projects', (p) => !p.kit]];
      const draw2 = () => {
        box.replaceChildren();
        const sum = el('div', 'effects four'); for (const [h, v, f] of [['Active this week', plural(P2.filter((p) => Date.now() - new Date(p.last?.at || 0) < 6048e5).length, 'project'), 'all'], ['Wait for you', plural(P2.filter(need).length, 'project'), 'need'], ['Not committed or pushed', plural(P2.filter(open).length, 'project'), 'open'], ['Need cleanup', `${plural(P2.filter(dirty).length, 'project')}, ${plural(P2.reduce((n, p) => n + p.worktrees.length, 0), 'worktree')}`, 'clean']]) { const b = el('button', 'stat'); b.type = 'button'; b.append(el('small', '', h), el('b', '', v)); b.onclick = () => { S.wfs = f === 'all' ? [] : [f]; draw2(); }; sum.append(b); }
        const seg = el('div', 'seg'); for (const [id, n, f] of F) { const b = el('button', '', `${n} (${P2.filter(f).length})`); b.type = 'button'; b.setAttribute('aria-pressed', String(id === 'all' ? !S.wfs.length : S.wfs.includes(id))); b.onclick = () => { S.wfs = id === 'all' ? [] : S.wfs.includes(id) ? S.wfs.filter((x) => x !== id) : [...S.wfs.filter((x) => !(x === 'kit' && id === 'other') && !(x === 'other' && id === 'kit')), id]; draw2(); }; seg.append(b); }
        const fq = el('input', 'field find'); fq.type = 'search'; fq.placeholder = 'Find a project'; fq.setAttribute('aria-label', 'Find a project'); fq.value = S.wq || ''; fq.oninput = () => { S.wq = fq.value; clearTimeout(fq.t); fq.t = setTimeout(() => { draw2(); const n = box.querySelector('.find'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200); };
        const named = (p) => !S.wq || `${p.name} ${p.place}`.toLowerCase().includes(S.wq.trim().toLowerCase());
        const vw = el('div', 'seg'); for (const [id, n] of [['list', 'List'], ['cards', 'Cards']]) { const x = el('button', '', n); x.type = 'button'; x.setAttribute('aria-pressed', String((S.wview || 'list') === id)); x.onclick = () => { S.wview = id; draw2(); }; vw.append(x); }
        const so = choose('Sort projects', Object.keys(SORTS), S.wsort || 'Newest first'); so.addEventListener('change', () => { S.wsort = so.value; draw2(); });
        const bar = el('div', 'bar'), left = el('div', 'btns'); left.append(fq, so); bar.append(left, vw);
        if (S.proj) { const n = line(`Only ${S.proj}`, 'The project picked at the top.', btn('Show every project', () => { S.proj = ''; draw(); })); box.append(n); }
        box.append(sum, seg, bar); const g = el('div', S.wview === 'cards' ? 'halves' : 'card rows'), all = P2.filter((p) => S.wfs.every((id) => F.find((x) => x[0] === id)[2](p)) && (!S.proj || p.name === S.proj)).filter(named).sort(SORTS[S.wsort || 'Newest first']), still = all.filter(quiet), l = S.quiet || S.wq ? all : all.filter((p) => !quiet(p));
        if (!l.length) box.append(el('p', 'sub', 'No project here.'));
        for (const p of l) {
          const c = el('div'), h = el('div', 'meta'), open = S.wview === 'cards' || S.wopen === p.path;
          h.append(el('span', `tag ${p.kit ? 'good' : ''}`, p.kit ? 'Kit' : 'No kit'), el('span', `tag ${/^(main|master)$/.test(p.branch) ? '' : 'warn'}`, `Branch ${p.branch}`));
          for (const [n, a, b] of [[p.changed, 'changed file'], [p.unpushed, 'commit not pushed', 'commits not pushed'], [p.stashes, 'stash', 'stashes'], [p.worktrees.length, 'worktree'], [p.unmerged.length, 'unmerged branch', 'unmerged branches']]) if (n) h.append(el('span', 'tag warn', plural(n, a, b)));
          if (p.noRemote) h.append(el('span', 'tag', 'No remote'));
          const lastP = el('p', 'sub tight', p.last ? `Last commit ${ago(p.last.at)}: ${p.last.subject}` : 'No commits yet');
          if (need(p)) h.prepend(el('span', 'tag bad', 'Waits for you'));
          for (const [k, x] of [['Now', p.now], ['Next', p.next]]) if (x.length) { const u = el('ul', 'small-list'); for (const t of x.slice(0, 3)) u.append(el('li', '', t)); if (x.length > 3) u.append(el('li', 'sub', `and ${x.length - 3} more in STATUS.md`)); c.append(el('h3', '', k), u); }
          if (p.ask.length) { const u = el('ul', 'small-list'); for (const t of p.ask.slice(0, 3)) u.append(el('li', '', t)); c.append(el('h3', '', 'Waits for you (STATUS.md)'), u); }
          for (const pr of p.programs) c.append(line(`Program ${pr.slug}`, `${pr.waiting.length ? `Waits for your approval: ${pr.waiting.join(', ')}` : 'No approval waits'}. ${plural(pr.questions, 'open question')}.`, btn('Review', () => { window.open(`/review?s=${encodeURIComponent(pr.slug)}`, '_blank', 'noopener'); }, !!pr.waiting.length)));
          if (p.sessions.length) { c.append(el('h3', '', 'Recent Claude sessions')); for (const x of p.sessions.slice(0, 3)) c.append(line(x.title || 'Session without a title', `${x.prompt ? `Last: "${x.prompt}". ` : ''}${ago(x.at)}`)); }
          if (p.cleanup.n) c.append(el('p', '', `Can go: ${p.cleanup.what}.`));
          const b = el('div', 'btns'); b.append(btn('Open folder', () => send('openProject', { path: p.path })));
          if (p.inRoot) b.append(btn('Its instructions', () => { S.proj = p.name; S.tab = 'home'; draw(); }));
          if (p.cleanup.n && p.inRoot) b.append(btn('Clean up', () => { S.proj = p.name; S.tab = 'clean'; draw(); }, true));
          c.append(b);
          if (S.wview === 'cards') { const k = el('section', 'card'); k.append(el('h2', '', p.name), el('span', 'path', p.place), h, lastP, c); g.append(k); continue; }
          // list: one row per project; a click opens its details under it
          const w = el('div', 'wrow'), r = el('button', 'row'); r.type = 'button'; r.setAttribute('aria-expanded', String(open));
          const top = el('span', 'wtop'); top.append(el('b', '', p.name), el('span', 'num', p.last ? ago(p.last.at) : '')); r.append(top, el('span', 'path', p.place), h);
          r.onclick = () => { S.wopen = open ? '' : p.path; draw2(); }; w.append(r); if (open) { c.className = 'wdetail'; c.prepend(lastP); w.append(c); } g.append(w);
        }
        box.append(g);
        if (still.length && !S.quiet && !S.wq) box.append(btn(`Show ${plural(still.length, 'quiet project')}: nothing open, no work for 30 days`, () => { S.quiet = true; draw2(); }));
        if (d.outside) box.append(el('p', 'sub', `${plural(d.outside, 'project')} outside your coding folder came from Claude's session records.`));
      }; draw2();
    });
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
    const f = el('div', 'filters'), pj = choose('Project', st.projects.length ? st.projects : ['(none)'], S.proj || st.projects.find((p) => /mithtech-kit$/.test(p)) || st.projects[0]), tk = choose('Task', ['Frappe feature (DocType change)', 'Screen change', 'Bug fix', 'Money, permissions or data', 'Push to main'], S.task || 'Bug fix');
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
    const all = seen(), g = el('div', 'three'), pl = el('div', 'card places'), n = new Map();
    for (const e of all) for (const k of keys(e)) n.set(k, (n.get(k) || 0) + 1);
    if (!n.has(S.at)) { S.at = [...n.keys()][0] || ''; }
    m.append(title(S.hits ? `Search: ${$('q').value.trim()}` : 'Instructions', 'Three sources, never mixed. The filters combine; plans and briefs stay hidden unless you ask for them.'));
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

  use(m) {
    m.append(title('Time and tokens', 'What your sessions spent, from the records Claude Code keeps on this computer. Nothing is sent anywhere.'));
    const box = el('div'); m.append(box);
    wait(box, get('insights'), (i) => {
      const g = el('div', 'halves');
      g.append(card('Time by kind of run', el('p', 'sub', `Last ${i.days} days. Runs in the background are not counted.`), bars(i.runs, (x) => `${x.kind} (${num(x.n)})`, (x) => x.min, (x) => hours(x.min))),
        card('Waiting for you', line(`${num(i.questions.n)} questions, ${num(i.questions.hours)} hours`, `Half were answered within ${i.questions.median} minutes. ${i.questions.long} waited over 10 minutes. Nights count too.`)),
        card('Tokens written per day', bars(i.tokens.days, (x) => x.name, (x) => x.out, (x) => num(x.out))),
        card('Tokens by project', el('p', 'sub', 'The ten busiest, by tokens written.'), bars(i.tokens.projects, (x) => x.name, (x) => x.out, (x) => num(x.out))),
        card('What the guard stopped', ...(i.blocks.length ? i.blocks.slice(0, 12).map((b) => line(b.why, `${b.projects} project(s)`, el('span', 'tag', `${num(b.n)} times`))) : [el('p', 'sub', 'Nothing.')])));
      const h = card('Last test runs'); wait(h, get('runs'), ({ runs }) => { if (!runs.length) h.append(el('p', 'sub', 'None yet. Runs through the kit show up here.')); for (const r of runs.slice(0, 12)) h.append(line(`${r.kind}: ${r.project}`, `${r.what}, ${new Date(r.at).toLocaleString()}`, el('span', `tag ${r.ok ? 'good' : 'bad'}`, `${r.ok ? 'Passed' : 'Failed'}, ${r.secs} s`))); });
      const now = card('This computer now'), out = el('div'), s = st.scripts.find((x) => x.id === 'health'); if (s) now.append(script(s, out), out);
      g.append(h, now); box.append(g);
    });
  },

  tools(m) {
    m.append(title('Scripts and tools', S.proj ? `Project scripts run in ${S.proj}.` : 'Pick a project at the top to run its scripts.'));
    const g = el('div', 'halves'), out = card('Result', el('p', 'sub', 'Run a script to see its result here.')), box = el('div'); out.append(box);
    const a = card('This project'), b = card('This computer'); for (const s of st.scripts) if (s.group === 'project') a.append(script(s, box)); else if (s.group === 'computer') b.append(script(s, box));
    const c = card('Tools'), t = st.scripts.find((x) => x.id === 'tools'); if (t) c.append(script(t, box));
    wait(c, get('tools'), (d) => { for (const x of d.tools) { const off = d.off.includes(x.id), miss = new RegExp(`missing ${x.id}(@|\\s|$)`, 'm').test(d.out), sk = d.out.includes(`${x.id} (`); c.append(line(x.id, /^\d/.test(x.version) ? `Version ${x.version}` : '', el('span', `tag ${off || sk ? '' : miss ? 'warn' : 'good'}`, off ? 'Off here' : sk ? 'Not for this computer' : miss ? 'Missing' : 'Ready'), btn(off ? 'Turn on' : 'Turn off here', async () => { await send('tool', { id: x.id, off: !off }); say(off ? 'On again. Press "Install missing tools" if it is missing.' : 'Off on this computer. The program itself stays installed.'); draw(); }))); } });
    const l = el('div', 'stack'), r = el('div', 'stack'); l.append(a, b); r.append(out, c); g.append(l, r); m.append(g);
  },

  clean(m) {
    m.append(title('Clean up', S.proj ? `What can go in ${S.proj}, and old kit files.` : 'Pick a project at the top. Nothing is ticked for you.'));
    m.append(outsiders(), el('p'));
    { const oh = L.entries.filter((e) => e.type === 'Old handoff' && (!S.proj || e.project === S.proj)), np = new Set(oh.map((e) => e.project)).size;
      if (oh.length) m.append(card('Old handoff files', line(S.proj ? plural(oh.length, 'file') : `${plural(np, 'project')}, ${plural(oh.length, 'file')}`, 'HANDOFF, STATE and pending_work files. Each project can fold them into one short STATUS.md.', btn('Look', () => open('type', 'Old handoff')))), el('p')); }
    if (!S.proj) { m.append(card('Pick a project first', el('p', 'sub', 'Cleanup works on one project at a time, so you always know what you remove. The Work screen lists the projects that need it.'), el('div', 'btns', ''))); m.lastChild.lastChild.append(btn('Choose a project', () => pick(true), true), btn('Open Work', () => { S.tab = 'work'; S.wfs = ['clean']; draw(); })); return; }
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
    if (e.edit) { b.append(btn('Edit', mode('edit'), true)); if (e.type === 'Rule') b.append(btn('Move', mode('move')), btn('Retire', mode('retire'))); else if (e.project !== 'mithtech-kit') b.append(btn('Remove', mode('remove'))); }
    if (e.file !== undefined || !/^Claude app/.test(e.place)) b.append(btn('Open file', () => send('open', { id: e.id })), btn('Open folder', () => send('open', { id: e.id, folder: true }))); b.append(btn('Copy path', () => copy(e.place, 'Path copied.')));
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
  const name = Object.fromEntries(TABS), go = (id) => () => { S.tab = id; S.mode = ''; draw(); scrollTo(0, 0); };
  $('tabs').replaceChildren(...MENU.flatMap(([h, ids]) => [el('h3', '', h), ...ids.map((id) => { const b = el('button', '', name[id]); b.type = 'button'; if (COUNT[id]) b.append(el('span', 'badge', num(COUNT[id]))); if (S.tab === id) b.setAttribute('aria-current', 'page'); b.onclick = go(id); return b; })]));
  $('proj').textContent = `${S.proj || 'All projects'} ▾`;
  // each screen has its own address, so Back and a saved link work
  const h = `#${S.tab}${S.proj ? `/${encodeURIComponent(S.proj)}` : ''}`; if (location.hash !== h) history[location.hash ? 'pushState' : 'replaceState'](null, '', h);
}
function counts() {
  COUNT.list = P.items.length;
  get('suggestions').then(({ items }) => { COUNT.sug = items.filter((x) => x.state === 'new').length; frame(); }, () => {});
  get('work').then((d) => { WK = d; COUNT.work = d.projects.filter((p) => p.ask.length || p.programs.some((g) => g.waiting.length || g.questions)).length; frame(); }, () => {});
}
const fromHash = () => { const [t, p] = location.hash.slice(1).split('/'); if (TABS.some(([id]) => id === t)) S.tab = t; S.proj = p && st?.projects.includes(decodeURIComponent(p)) ? decodeURIComponent(p) : (p ? S.proj : ''); };
window.addEventListener('popstate', () => { fromHash(); S.mode = ''; draw(); });
async function draw() { frame(); const y = document.querySelector('.places')?.scrollTop, m = $('main'), n = el('div'); m.replaceChildren(n); V[S.tab](n); const p = document.querySelector('.places'); if (p && y) p.scrollTop = y; }
function choices() { const q = $('pf').value.trim().toLowerCase(), l = ['', ...st.projects].filter((p) => !q || p.toLowerCase().includes(q)); $('pl').replaceChildren(...l.map((p) => { const i = el('li'), b = el('button', '', p || 'All projects'); b.type = 'button'; b.onclick = () => { S.proj = p; S.sel = null; S.mode = ''; pick(false); draw(); }; i.append(b); return i; })); if (!l.length) $('pl').append(el('li', 'sub', 'No project with that name.')); }
function pick(v) { $('pop').hidden = !v; $('proj').setAttribute('aria-expanded', String(v)); if (v) { $('pf').value = ''; choices(); $('pf').focus(); } }
$('proj').onclick = (e) => { e.stopPropagation(); pick($('pop').hidden); }; $('pf').oninput = choices;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') pick(false); });
document.addEventListener('click', (e) => { if (!e.target.closest('.pick') && !e.target.closest('main')) pick(false); });
// ---------- Go to: one box for screens, projects and instructions ----------
let qT, QP = { items: [], at: 0 };
const goSearch = async (q) => { S.hits = new Set((await get('search', { q })).ids); S.tab = 'list'; S.at = ''; S.sel = null; S.mode = ''; closeQ(); draw(); };
const closeQ = () => { $('qp').hidden = true; $('q').setAttribute('aria-expanded', 'false'); $('q').removeAttribute('aria-activedescendant'); };
function showQ() {
  const ul = $('qp'); ul.replaceChildren(); let last = '';
  QP.items.forEach((x, i) => { if (x.group !== last) { const h = el('li', 'qh', x.group); h.setAttribute('role', 'presentation'); ul.append(h); last = x.group; } const li = el('li', 'qi'); li.id = `qp${i}`; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', String(i === QP.at)); li.append(el('b', '', x.name)); if (x.sub) li.append(el('small', '', x.sub)); li.onpointerdown = (e) => { e.preventDefault(); x.go(); }; ul.append(li); });
  ul.hidden = !QP.items.length; $('q').setAttribute('aria-expanded', String(!ul.hidden)); if (QP.items.length) $('q').setAttribute('aria-activedescendant', `qp${QP.at}`);
  ul.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
}
async function fillQ() {
  const q = $('q').value.trim(), lq = q.toLowerCase(), has = (t) => t.toLowerCase().includes(lq), out = [];
  for (const [id, n] of TABS) if (!q || has(n)) out.push({ group: 'Screens', name: n, go: () => { S.tab = id; S.mode = ''; $('q').value = ''; closeQ(); draw(); } });
  if (q) {
    const projects = [...new Set([...(st?.projects || []), ...(WK?.projects.map((p) => p.name) || [])])].filter(has).slice(0, 8);
    for (const p of projects) out.push({ group: 'Projects', name: p, sub: 'Open its work', go: () => { S.proj = st.projects.includes(p) ? p : ''; S.wq = S.proj ? '' : p; S.tab = 'work'; $('q').value = ''; closeQ(); draw(); } });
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
document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('q').focus(); $('q').select(); } });
$('fresh').onclick = async () => { $('fresh').disabled = true; S.wfresh = 1; try { await load(true); await draw(); say('Read again.'); } catch (e) { say(e.message); } $('fresh').disabled = false; };
if (!DEMO && location.search) history.replaceState(null, '', `/${location.hash}`);
load().then(() => { fromHash(); counts(); return draw(); }, (e) => { $('main').replaceChildren(el('p', 'sub', e.message)); });
