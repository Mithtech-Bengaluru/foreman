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

const TABS = [['home', 'Home'], ['list', 'Instructions'], ['sug', 'Suggestions'], ['flow', 'Workflow'], ['use', 'Time and tokens'], ['tools', 'Scripts and tools'], ['clean', 'Clean up']];
const WHEN = { start: 'Every session', project: 'In that project', needed: 'When needed', machine: 'Enforced, not read', state: 'Work notes' };
const GROUPS = [['type', 'Type'], ['cat', 'Category'], ['when', 'When Claude reads it'], ['topic', 'Topic'], ['project', 'Project'], ['problem', 'Problems']];
const SAFE = /^(E07|E08|E09|E10|E28|E35|F16|F17|F22|B0[1-4])$/;
const S = { tab: 'home', proj: '', by: 'type', at: 'Rule', sel: null, mode: '', max: 60, hits: null, kind: '', show: 'new', site: '' };
let st = null, L = null, P = null;

const mine = (e) => !S.proj || e.project === S.proj || (e.when === 'start' && !e.project) || (e.type === 'Rule' && e.when === 'start');
const keys = (e) => (S.by === 'type' ? [e.type] : S.by === 'when' ? [WHEN[e.when]] : S.by === 'topic' ? (e.topics.length ? e.topics : ['No clear topic']) : S.by === 'project' ? [e.project || 'This computer'] : S.by === 'cat' ? (e.cat ? [e.cat] : []) : [...new Set(P.items.filter((p) => p.id === e.id).map((p) => p.kind))]);
const seen = () => L.entries.filter((e) => mine(e) && (!S.hits || S.hits.has(e.id)));
async function load(fresh) { [st, L, P] = await Promise.all([get('state'), get('list', fresh ? { fresh: 1 } : {}), get('problems')]); }
const open = (by, at, id) => { S.tab = 'list'; S.by = by; S.at = at; S.sel = id || null; S.mode = ''; S.max = 60; S.hits = null; $('q').value = ''; return draw(); };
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
const V = {
  home(m) {
    const all = L.entries.filter(mine), pr = P.items.filter((p) => all.some((e) => e.id === p.id)), old = all.filter((e) => e.type === 'Old handoff').length;
    m.append(title(S.proj || 'This computer', S.proj ? 'Everything Claude reads and runs in this project.' : `${st.computer}. Pick a project at the top to see only that one.`));
    const a = card('Needs you'), b = card('What Claude reads at the start'), c = card('Do now'), out = el('div');
    wait(a, get('suggestions'), ({ items }) => { const n = items.filter((s) => s.state === 'new').length; if (n) a.append(line(`${n} suggestions`, 'Faster work, better hooks, new tools', btn('Look', () => { S.tab = 'sug'; draw(); }, true))); if (pr.length) a.append(line(`${pr.length} problems in instructions`, 'Repeats, conflicts, outdated or long files', btn('Look', () => open('problem', pr[0].kind)))); if (old) a.append(line(`${old} old handoff files`, 'They can become one short STATUS.md per project', btn('Look', () => open('type', 'Old handoff')))); if (a.children.length === 1) a.append(el('p', 'sub', 'Nothing. All clear.')); });
    if (S.proj) wait(a, get('project', { p: S.proj }), (g) => a.append(line(`Branch ${g.branch}`, `${g.changed} changed files, ${g.unpushed} commits not pushed. ${g.gate ? `Last gate: ${g.gate.ok ? 'passed' : 'failed'}, ${new Date(g.gate.at).toLocaleString()}` : 'No gate run recorded yet'}`)));
    b.append(line('Global rules', `${num(L.global)} words, limit ${L.limit}`, btn('Open', () => open('cat', L.groups[0]?.title || 'Session'))));
    for (const e of all.filter((x) => x.words && ((x.when === 'start' && x.type !== 'Rule') || (S.proj && x.type === 'Project file' && x.when === 'project')))) b.append(line(e.name, `${e.place}, ${num(e.words)} words`, btn('Open', () => open('type', e.type, e.id))));
    for (const id of S.proj ? ['gate', 'changed', 'findings'] : ['doctor', 'health', 'pending']) { const s = st.scripts.find((x) => x.id === id); if (s) c.append(script(s, out)); }
    c.append(out); const g = el('div', 'halves'), r = el('div', 'stack'); r.append(b); const l = el('div', 'stack'); l.append(a, c); g.append(l, r); m.append(g);
  },

  list(m) {
    const all = seen(), g = el('div', 'three'), pl = el('div', 'card places'), n = new Map();
    for (const e of all) for (const k of keys(e)) n.set(k, (n.get(k) || 0) + 1);
    if (!n.has(S.at)) { S.at = [...n.keys()][0] || ''; }
    m.append(title(S.hits ? `Search: ${$('q').value.trim()}` : 'Instructions', `${num(all.length)} ${S.proj ? `for ${S.proj}, with those every session reads` : 'on this computer'}. Sort them the way you look for them.`));
    const seg = el('div', 'seg'); for (const [id, x] of GROUPS) { const b = el('button', '', id === 'problem' ? `${x} (${num(P.items.filter((p) => all.some((e) => e.id === p.id)).length)})` : x); b.type = 'button'; b.setAttribute('aria-pressed', String(S.by === id)); b.onclick = () => { S.by = id; S.at = ''; S.sel = null; S.mode = ''; draw(); }; seg.append(b); } m.append(seg);
    const place = (k) => { const b = el('button'); b.type = 'button'; b.append(el('span', '', k), el('span', 'num', num(n.get(k)))); b.setAttribute('aria-pressed', String(S.at === k)); b.onclick = () => { S.at = k; S.sel = null; S.mode = ''; S.max = 60; draw(); }; return b; };
    if (S.by === 'cat') { const cats = L.groups.filter((c) => n.has(c.title)), rest = [...n.keys()].filter((k) => !cats.some((c) => c.title === k)); for (const [h, l] of [['Global rules', cats.filter((c) => !c.skill).map((c) => c.title)], ['Rules for one kind of work', cats.filter((c) => c.skill).map((c) => c.title)], ['Lessons', rest]]) if (l.length) pl.append(el('h3', '', h), ...l.map(place)); } else pl.append(...[...n.keys()].sort((a, b) => (S.by === 'when' ? 0 : S.by === 'project' ? a.localeCompare(b) : n.get(b) - n.get(a))).map(place));
    if (S.by === 'topic') pl.append(el('p', 'sub', 'Topics are guessed from the words.'));
    const rows = all.filter((e) => keys(e).includes(S.at)), r = el('div', 'card rows'), grp = S.by === 'cat' && L.groups.find((c) => c.title === S.at);
    if (grp) { const h = line(grp.title, `${rows.length} rules, ${num(rows.reduce((s, e) => s + e.words, 0))} words. ${grp.skill ? `Read with the skill ${grp.skill}` : 'Read in every session'}. kit/rules/${grp.file}`); h.style.padding = '12px'; if (st.source) h.append(btn('Add a rule', () => { S.sel = null; S.mode = 'add'; draw(); }, true), btn('Rename', () => { S.sel = null; S.mode = 'rename'; draw(); })); r.append(h); }
    if (!rows.length) r.append(el('p', 'sub', 'Nothing matches. Clear the search or pick another project.'));
    for (const e of rows.slice(0, S.max)) {
      const b = el('button', 'row'), t = el('span', 'meta'); b.type = 'button'; b.setAttribute('aria-pressed', String(S.sel === e.id));
      t.append(el('span', 'tag', e.type), el('span', 'tag', WHEN[e.when])); if (e.words) t.append(el('span', 'tag', `${num(e.words)} words`)); if (e.by) t.append(el('span', 'tag good', 'Checked by a program'));
      for (const p of P.items.filter((x) => x.id === e.id).slice(0, 2)) t.append(el('span', 'tag warn', p.kind));
      b.append(el('b', '', e.name), el('span', 'path', e.place + (e.line ? `, line ${e.line}` : '')), t); b.onclick = () => { S.sel = e.id; S.mode = ''; draw(); }; r.append(b);
    }
    if (rows.length > S.max) r.append(btn(`Show ${num(rows.length - S.max)} more`, () => { S.max += 300; draw(); }));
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
        if (!l.length) box.append(el('p', 'sub', S.show === 'new' ? 'No new suggestions here. To get more from Claude, type /mithtech:suggest in a session.' : 'None here.'));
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
    if (!S.proj) { m.append(card('Pick a project first', el('p', 'sub', 'Cleanup works on one project at a time, so you always know what you remove.'), btn('Choose a project', () => pick(true), true))); return; }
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
    if (t.text) body.append(el('div', 'text', t.text.slice(0, 60000))); if (e.note) body.append(el('p', 'sub', e.note));
    for (const p of P.items.filter((x) => x.id === e.id)) { const w = line(`${p.kind}${p.line ? `, line ${p.line}` : ''}`, `${p.text}${p.quote ? `: "${p.quote}"` : ''}${p.save ? `. About ${num(p.save)} words less` : ''}`); if (p.rule) w.append(btn(`Open ${p.rule}`, () => openRule(p.rule))); body.append(w); }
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
function frame() { $('tabs').replaceChildren(...TABS.map(([id, n]) => { const b = el('button', '', n); b.type = 'button'; if (S.tab === id) b.setAttribute('aria-current', 'page'); b.onclick = () => { S.tab = id; S.mode = ''; draw(); scrollTo(0, 0); }; return b; })); $('proj').textContent = `${S.proj || 'All projects'} ▾`; }
async function draw() { frame(); const y = document.querySelector('.places')?.scrollTop, m = $('main'), n = el('div'); m.replaceChildren(n); V[S.tab](n); const p = document.querySelector('.places'); if (p && y) p.scrollTop = y; }
function choices() { const q = $('pf').value.trim().toLowerCase(), l = ['', ...st.projects].filter((p) => !q || p.toLowerCase().includes(q)); $('pl').replaceChildren(...l.map((p) => { const i = el('li'), b = el('button', '', p || 'All projects'); b.type = 'button'; b.onclick = () => { S.proj = p; S.sel = null; S.mode = ''; pick(false); draw(); }; i.append(b); return i; })); if (!l.length) $('pl').append(el('li', 'sub', 'No project with that name.')); }
function pick(v) { $('pop').hidden = !v; $('proj').setAttribute('aria-expanded', String(v)); if (v) { $('pf').value = ''; choices(); $('pf').focus(); } }
$('proj').onclick = (e) => { e.stopPropagation(); pick($('pop').hidden); }; $('pf').oninput = choices;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') pick(false); });
document.addEventListener('click', (e) => { if (!e.target.closest('.pick') && !e.target.closest('main')) pick(false); });
let qT; $('q').oninput = () => { clearTimeout(qT); qT = setTimeout(async () => { const q = $('q').value.trim(); try { S.hits = q ? new Set((await get('search', { q })).ids) : null; } catch (e) { return say(e.message); } if (q) { S.tab = 'list'; S.at = ''; } S.sel = null; S.mode = ''; return draw(); }, 250); };
$('fresh').onclick = async () => { $('fresh').disabled = true; try { await load(true); await draw(); say('Read again.'); } catch (e) { say(e.message); } $('fresh').disabled = false; };
if (!DEMO && location.search) history.replaceState(null, '', '/');
load().then(draw, (e) => { $('main').replaceChildren(el('p', 'sub', e.message)); });
