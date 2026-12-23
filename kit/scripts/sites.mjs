#!/usr/bin/env node
// Bench test sites: make them, list them and delete them without asking anyone (rule F26).
//   node kit/scripts/sites.mjs new <name>.localhost --apps a,b [--user mail:Role,Role] [--owner x] [--purpose y] [--pool] [--socket <path>] [--bench <path>]
//   node kit/scripts/sites.mjs spare --apps a,b          build one ready site for this app set
//   node kit/scripts/sites.mjs list
//   node kit/scripts/sites.mjs adopt <site> --kind keep|dev|pool|client [--apps a,b] [--owner x] [--purpose y]
//   node kit/scripts/sites.mjs delete <site>... | --owner <x> [--background]
// A new site is a renamed spare (seconds), else loaded from a prepared empty database, else installed in full.
// Only a site this script made is ever deleted. Records live under `sites` in the local config.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CLAUDE_DIR, exists, findUp, git, localConfig, saveLocalConfig, today } from '../lib/common.mjs';
import { protectedSites, siteRecord } from '../lib/site.mjs';
import { acquire, holders, release, diskCheck } from '../lib/slots.mjs';

const PASSWORD = '123qwe456'; // rule E35: local test logins only
const KINDS = ['keep', 'dev', 'pool', 'client'];
const DBS = path.join(CLAUDE_DIR, 'foreman', 'dbs');
const SELF = fileURLToPath(import.meta.url);

const [cmd, ...args] = process.argv.slice(2);
const VALUED = ['--apps', '--user', '--owner', '--purpose', '--kind', '--socket', '--bench'];
const vals = (f) => args.filter((_, i) => args[i - 1] === f);
const val = (f) => vals(f)[0];
const has = (f) => args.includes(f);
const names = args.filter((a, i) => !a.startsWith('--') && !VALUED.includes(args[i - 1]));
const die = (m, code = 1) => { console.error(`sites: ${m}`); process.exit(code); };

const isBench = (d) => !!d && exists(path.join(d, 'sites', 'apps.txt'));
function benchDir() {
  const found = findUp(process.cwd(), 'sites/apps.txt');
  const dir = val('--bench') || (found && path.dirname(path.dirname(found))) || localConfig().benchPath;
  if (!isBench(dir)) die('no bench here: run it inside a bench, or give --bench <path>', 2);
  return path.resolve(dir);
}
const siteDir = (bench, name) => path.join(bench, 'sites', name);

// ---------- records, one writer at a time ----------
async function update(fn) {
  const lock = await acquire('sites-config', { n: 1, pollMs: 100, label: 'sites' });
  try { const cfg = localConfig(); cfg.sites ||= {}; const out = fn(cfg); saveLocalConfig(cfg); return out; } finally { release(lock); }
}
// A name is not proof: another bench, or a later hand-made site, can have it. A site made here holds a mark with an id
// that its record holds too. Records from before 3.5.2 have none: there the folder must not be newer than the record.
const markFile = (dir, name) => path.join(siteDir(dir, name), '.foreman-site');
const readMark = (dir, name) => { try { return fs.readFileSync(markFile(dir, name), 'utf8').trim(); } catch { return ''; } };
const real = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
const elsewhere = (r, dir) => !!r?.bench && r.bench !== real(dir);
function sameSite(r, dir, name) {
  if (!exists(siteDir(dir, name))) return true;
  if (r.id) return readMark(dir, name) === r.id || (r.ready === false && !readMark(dir, name));
  const born = fs.statSync(siteDir(dir, name)).birthtime, day = `${born.getFullYear()}-${String(born.getMonth() + 1).padStart(2, '0')}-${String(born.getDate()).padStart(2, '0')}`;
  return !r.date || day <= r.date;
}
const dropPool = (cfg, name) => { if (cfg.testSites) cfg.testSites = cfg.testSites.filter((s) => (typeof s === 'string' ? s : s.site) !== name); };

// ---------- bench ----------
function db() {
  const cfg = localConfig().benchDb || {};
  const socket = val('--socket') || cfg.socket || (exists('/tmp/mysql.sock') ? '/tmp/mysql.sock' : null);
  if (!socket) return { socket: null, root: [] };
  // over a local socket MariaDB knows the OS user, so no real password is needed
  return { socket, root: ['--db-root-username', cfg.rootUser || os.userInfo().username, '--db-root-password', process.env.FOREMAN_DB_ROOT_PASSWORD || 'unused'] };
}
function bench(dir, a) {
  const bin = process.env.FOREMAN_BENCH_BIN || 'bench';
  const r = spawnSync(bin.endsWith('.mjs') ? process.execPath : bin, bin.endsWith('.mjs') ? [bin, ...a] : a, { cwd: dir, encoding: 'utf8', maxBuffer: 64e6 });
  return { ok: r.status === 0, out: `${r.stdout || ''}${r.stderr || ''}` };
}
// never print the arguments: they hold passwords
const tail = (out) => {
  const l = out.split('\n').filter((x) => x.trim() && !/password/i.test(x));
  return [l.filter((x) => /^Installing /.test(x)).pop(), ...l.slice(-8)].filter(Boolean).join('\n');
};
function must(dir, a, what) { const r = bench(dir, a); if (!r.ok) throw new Error(`${what} failed:\n${tail(r.out)}`); return r.out; }
const installed = (dir, name) => must(dir, ['--site', name, 'list-apps'], 'list-apps').split('\n').map((l) => l.trim().split(/\s+/)[0]).filter((a) => a && exists(path.join(dir, 'apps', a)));

// ---------- app sets ----------
function appSet(dir) {
  const apps = [...new Set((val('--apps') || '').split(',').map((a) => a.trim()).filter((a) => a && a !== 'frappe'))];
  const list = fs.readFileSync(path.join(dir, 'sites', 'apps.txt'), 'utf8').split('\n').map((l) => l.trim());
  const missing = apps.filter((a) => !list.includes(a));
  if (missing.length) die(`not in sites/apps.txt: ${missing.join(', ')}`, 2);
  const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 10);
  const set = hash(`${dir} ${db().socket} ${apps.join(',')}`);
  const heads = ['frappe', ...apps].map((a) => git(path.join(dir, 'apps', a), 'rev-parse', 'HEAD').out).join(' ');
  return { apps, set, key: `${set}-${hash(heads)}` };
}
const dumpOf = (key) => path.join(DBS, `${key}.sql.gz`);

// drop-site moves the folder into an archive; a site made here needs no copy
function drop(dir, name) {
  const same = new RegExp(`^${name.replace(/\./g, '\\.')}\\d*$`);
  const archives = () => ['archived/sites', 'archived_sites'].map((x) => path.join(dir, x)).filter(exists).flatMap((a) => fs.readdirSync(a).filter((f) => same.test(f)).map((f) => path.join(a, f)));
  const older = new Set(archives()); // backups of an earlier site with this name are not ours to remove
  const { socket, root } = db();
  if (socket) bench(dir, ['--site', name, 'set-config', 'db_socket', socket]);
  const r = bench(dir, ['drop-site', name, '--no-backup', ...root]);
  if (!r.ok) return r;
  for (const f of archives()) if (!older.has(f)) fs.rmSync(f, { recursive: true, force: true });
  return r;
}

// ---------- create ----------
async function makeSite(dir, name, set, record) {
  const lock = await acquire('site-new', { n: 1, pollMs: 2000, label: name }); // bench allows one new-site at a time
  try {
    if (exists(siteDir(dir, name))) throw new Error(`${name} exists`);
    const id = crypto.randomUUID();
    await update((c) => { c.sites[name] = { ...record, made: true, ready: false, id, bench: real(dir), date: today(), key: set.key, set: set.set }; });
    const { socket, root } = db();
    const dump = dumpOf(set.key), ready = exists(dump);
    const a = ['new-site', name, ...root, ...(socket ? ['--db-socket', socket] : []), '--admin-password', PASSWORD,
      ...(ready ? ['--source-sql', dump] : set.apps.flatMap((x) => ['--install-app', x]))];
    let r = bench(dir, a);
    for (let i = 0; i < 30 && !r.ok && /bench_new_site|filelock|LockTimeout/i.test(r.out); i++) { await new Promise((s) => setTimeout(s, 10000)); r = bench(dir, a); }
    if (exists(siteDir(dir, name))) fs.writeFileSync(markFile(dir, name), `${id}\n`);
    if (!r.ok) {
      // the folder did not exist before, so what is there now is ours to remove
      const gone = !exists(siteDir(dir, name)) || drop(dir, name).ok;
      if (gone) await update((c) => { delete c.sites[name]; });
      throw new Error(`new-site failed${gone ? '' : `; the half-made ${name} stays recorded: delete it`}:\n${tail(r.out)}`);
    }
    if (socket) must(dir, ['--site', name, 'set-config', 'db_socket', socket], 'set-config');
    if (!ready) {
      fs.mkdirSync(DBS, { recursive: true });
      const part = path.join(DBS, `part-${process.pid}.sql.gz`);
      if (bench(dir, ['--site', name, 'backup', '--backup-path-db', part]).ok && exists(part)) {
        for (const f of fs.readdirSync(DBS)) if (f.startsWith(`${set.set}-`)) fs.rmSync(path.join(DBS, f), { force: true });
        fs.renameSync(part, dump);
      }
    }
    must(dir, ['--site', name, 'set-config', 'allow_tests', '1', '--parse'], 'set-config');
    // a failed bench update leaves maintenance mode on for the whole bench, and then nobody can log in
    must(dir, ['--site', name, 'set-config', 'maintenance_mode', '0', '--parse'], 'set-config');
    await update((c) => { if (c.sites[name]) c.sites[name].ready = true; }); // only now can a spare be handed out
    return ready ? 'prepared database' : 'full install';
  } finally { release(lock); }
}

const spares = (dir, set) => Object.entries(localConfig().sites || {}).filter(([, r]) => r.kind === 'spare' && r.made && r.set === set).map(([n, r]) => ({ name: n, key: r.key, ready: r.ready === true && exists(siteDir(dir, n)) }));

// a current spare becomes the asked-for site by renaming its folder
const claim = (dir, name, set, record) => update((c) => {
  const hit = Object.entries(c.sites).find(([n, r]) => r.kind === 'spare' && r.made && r.ready === true && r.key === set.key && exists(siteDir(dir, n)) && sameSite(r, dir, n));
  if (!hit) return false;
  fs.renameSync(siteDir(dir, hit[0]), siteDir(dir, name));
  c.sites[name] = { ...hit[1], ...record, date: today() };
  delete c.sites[hit[0]];
  return true;
});

const background = (a, dir) => {
  if (process.env.FOREMAN_NO_BACKGROUND) return;
  const log = path.join(CLAUDE_DIR, 'foreman', 'sites.log');
  fs.mkdirSync(path.dirname(log), { recursive: true });
  const fd = fs.openSync(log, 'a');
  spawn(process.execPath, [SELF, ...a, '--bench', dir], { detached: true, stdio: ['ignore', fd, fd] }).unref();
};

// ---------- delete: only what this script made ----------
function refusal(dir, name, cfg = localConfig()) {
  if (protectedSites(cfg).includes(name)) return 'it is a protected site';
  const r = siteRecord(name, cfg);
  if (!r?.made || !['scratch', 'spare', 'pool'].includes(r.kind)) return 'sites.mjs did not make it, or it is kept: ask the user, then run bench drop-site';
  if (elsewhere(r, dir)) return `its record is for another bench (${r.bench})`;
  if (!sameSite(r, dir, name)) return 'this folder is not the site that sites.mjs made: ask the user, then run bench drop-site';
  if (holders(`site-${name}`).length) return 'a test run holds it';
  return null;
}
async function remove(dir, name) {
  const why = refusal(dir, name);
  if (why) { console.log(`kept ${name}: ${why}`); return false; }
  if (exists(siteDir(dir, name))) {
    const r = drop(dir, name);
    if (!r.ok) { console.log(`kept ${name}: drop-site failed:\n${tail(r.out)}`); return false; }
  }
  await update((c) => { delete c.sites[name]; dropPool(c, name); });
  console.log(`deleted ${name}`);
  return true;
}

// ---------- commands ----------
if (cmd === 'new') {
  const dir = benchDir(), name = names[0];
  if (!/^[a-z0-9][a-z0-9-]*\.localhost$/.test(name || '')) die('usage: new <name>.localhost --apps a,b', 2);
  if (protectedSites().includes(name) || exists(siteDir(dir, name))) die(`${name} exists or is protected; pick another name`);
  { const was = siteRecord(name); if (elsewhere(was, dir) && exists(siteDir(was.bench, name))) die(`${name} is recorded for another bench (${was.bench}); pick another name`); }
  const users = vals('--user').map((u) => { const [mail, roles = ''] = u.split(':'); return { mail, roles: roles.split(',').filter(Boolean) }; });
  if (users.some((u) => !/^[^@\s]+@[^@\s]+$/.test(u.mail))) die('--user needs mail@domain:Role,Role', 2);
  const set = appSet(dir), t0 = Date.now();
  const record = { kind: has('--pool') ? 'pool' : 'scratch', owner: val('--owner') || '', purpose: val('--purpose') || '', apps: set.apps };
  try {
    const how = (await claim(dir, name, set, record)) ? 'spare' : await makeSite(dir, name, set, record);
    for (const u of users) must(dir, ['--site', name, 'add-user', u.mail, '--first-name', u.mail.split('@')[0], '--password', PASSWORD, ...u.roles.flatMap((r) => ['--add-role', r])], `add-user ${u.mail}`);
    const apps = installed(dir, name);
    // an older installer running beside this can drop the record; write it again, whole
    await update((c) => { c.sites[name] = { ...record, made: true, ready: true, id: readMark(dir, name), bench: real(dir), date: today(), key: set.key, set: set.set, ...c.sites[name], apps }; if (record.kind === 'pool') { dropPool(c, name); c.testSites = [...(c.testSites || []), { site: name, apps }]; } });
    console.log(`${name} ready in ${Math.round((Date.now() - t0) / 1000)}s (${how}). Apps: ${apps.join(', ')}. Log in as Administrator${users.length ? ` or ${users.map((u) => u.mail).join(', ')}` : ''} with the E35 test password.`);
  } catch (e) { die(e.message); }
  if (record.kind === 'scratch') background(['spare', '--apps', set.apps.join(',')], dir);
} else if (cmd === 'spare') {
  const dir = benchDir(), set = appSet(dir), mine = spares(dir, set.set);
  const current = mine.find((x) => x.key === set.key && x.ready), building = !!holders('site-new').length;
  // built from older code, or left half-built by a run that died; while a build runs, a half-built one may be that one
  for (const s of mine.filter((x) => (x.ready ? x.key !== set.key : !building))) await remove(dir, s.name);
  if (current) console.log('a current spare is ready');
  else if (building && mine.some((x) => x.key === set.key && !x.ready)) console.log('a spare is being built');
  else if (!diskCheck(dir).ok) console.log('no spare: the drive is under minFreeGB');
  else {
    const name = `spare-${set.set}-${crypto.randomBytes(2).toString('hex')}.localhost`;
    try { await makeSite(dir, name, set, { kind: 'spare', owner: '', purpose: 'ready spare', apps: set.apps }); console.log(`spare ${name} ready`); } catch (e) { die(e.message); }
  }
} else if (cmd === 'list') {
  const dir = benchDir(), cfg = localConfig(), rec = cfg.sites || {};
  const folders = fs.readdirSync(path.join(dir, 'sites'), { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== 'assets').map((d) => d.name);
  console.log('| Site | Kind | Made here | Owner | Date | Purpose |\n|---|---|---|---|---|---|');
  for (const n of [...new Set([...folders, ...Object.keys(rec)])].sort()) {
    const r = rec[n] || {};
    const kind = protectedSites(cfg).includes(n) ? 'protected' : r.kind || 'unrecorded';
    console.log(`| ${n}${folders.includes(n) ? '' : ' (no folder)'} | ${kind} | ${r.made ? 'yes' : 'no'} | ${r.owner || '-'} | ${r.date || '-'} | ${r.purpose || '-'} |`);
  }
} else if (cmd === 'adopt') {
  const dir = benchDir(), name = names[0], kind = val('--kind');
  if (!name || !KINDS.includes(kind)) die(`usage: adopt <site> --kind ${KINDS.join('|')}`, 2);
  if (protectedSites().includes(name)) die(`${name} is protected; it needs no record`);
  if (!exists(siteDir(dir, name))) die(`no site folder ${name}`);
  const apps = val('--apps') ? val('--apps').split(',') : kind === 'pool' ? installed(dir, name) : [];
  await update((c) => {
    const was = c.sites[name] || {};
    // a kept, dev or client site is never deleted by this script, even one it made
    c.sites[name] = { ...was, kind, made: kind === 'pool' && !!was.made, apps: apps.length ? apps : was.apps || [], owner: val('--owner') || was.owner || '', purpose: val('--purpose') || was.purpose || '', date: was.date || today() };
    dropPool(c, name);
    if (kind === 'pool') c.testSites = [...(c.testSites || []), { site: name, apps }];
  });
  console.log(`${name} recorded as ${kind}`);
} else if (cmd === 'delete') {
  const dir = benchDir(), owner = val('--owner');
  const targets = owner ? Object.entries(localConfig().sites || {}).filter(([, r]) => r.owner === owner && r.kind === 'scratch' && r.made && !elsewhere(r, dir)).map(([n]) => n) : names;
  if (!targets.length) die(owner ? `no scratch site of ${owner}` : 'usage: delete <site>... | --owner <x>', owner ? 0 : 2);
  if (has('--background')) { background(['delete', ...targets], dir); console.log(`deleting in the background: ${targets.join(', ')}`); }
  else { let ok = true; for (const n of targets) ok = (await remove(dir, n)) && ok; process.exit(ok ? 0 : 1); }
} else die('usage: new | spare | list | adopt | delete (see the top of this file)', 2);
