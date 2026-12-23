// sites.mjs against a fake bench, and what the guard does with recorded sites (rules F22, F26, F29, E08).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { KIT } from '../lib/common.mjs';

export function sitesTests(t, tmp, env, hook) {
  const T = path.join(tmp, 'sites'), claude = env.CLAUDE_CONFIG_DIR, B = path.join(T, 'bench');
  const put = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
  const lc = path.join(claude, 'foreman.local.json'), before = fs.existsSync(lc) ? fs.readFileSync(lc, 'utf8') : null;
  if (!before) put(lc, JSON.stringify({ protectedSites: ['real-data.localhost'], minFreeGB: 0 }));
  const read = () => JSON.parse(fs.readFileSync(lc, 'utf8'));
  put(path.join(B, 'sites', 'apps.txt'), 'frappe\nerpnext\n');
  for (const a of ['frappe', 'erpnext']) put(path.join(B, 'apps', a, 'x'), '');
  put(path.join(B, 'sites', 'old.localhost', 'x'), '');
  const calls = path.join(T, 'calls.log'), fake = path.join(T, 'bench.mjs');
  put(fake, `import fs from 'node:fs';
const a = process.argv.slice(2), at = (f) => a[a.indexOf(f) + 1];
fs.appendFileSync(${JSON.stringify(calls)}, a.join(' ') + '\\n');
if (a[0] === 'new-site') fs.mkdirSync('sites/' + a[1], { recursive: true });
if (a[0] === 'new-site' && a[1] === 'bad.localhost') { console.log('Installing erpnext\\nboom'); process.exit(1); }
if (a[0] === 'drop-site') { fs.mkdirSync('archived/sites', { recursive: true }); fs.renameSync('sites/' + a[1], 'archived/sites/' + a[1]); }
if (a.includes('backup')) fs.writeFileSync(at('--backup-path-db'), 'dump');
if (a.includes('list-apps') && a[1] === 'lost.localhost') { const f = process.env.CLAUDE_CONFIG_DIR + '/foreman.local.json'; const c = JSON.parse(fs.readFileSync(f)); delete c.sites; fs.writeFileSync(f, JSON.stringify(c)); }
if (a.includes('list-apps')) console.log('frappe 16 version-16\\nerpnext 16 version-16');
`);
  const e = { ...env, FOREMAN_BENCH_BIN: fake, FOREMAN_DB_ROOT_PASSWORD: '' };
  const run = (...a) => spawnSync(process.execPath, [path.join(KIT, 'scripts', 'sites.mjs'), ...a, '--bench', B], { env: e, encoding: 'utf8' });
  const log = () => fs.readFileSync(calls, 'utf8');
  const site = (n) => fs.existsSync(path.join(B, 'sites', n));

  let r = run('new', 'one.localhost', '--apps', 'erpnext', '--owner', 'p1', '--user', 'a@example.com:Sales User');
  t('sites: the first site is a full install that leaves a prepared database', r.status === 0 && /full install/.test(r.stdout) && /--install-app erpnext/.test(log()) && fs.readdirSync(path.join(claude, 'foreman', 'dbs')).length === 1, r.stdout + r.stderr);
  t('sites: a new site is taken out of the bench maintenance mode', /one\.localhost set-config maintenance_mode 0/.test(log()));
  t('sites: the test user gets its role, and no password is printed', /add-user a@example\.com .*--add-role Sales User/.test(log()) && !/123qwe456/.test(r.stdout));
  r = run('new', 'two.localhost', '--apps', 'erpnext', '--owner', 'p1');
  t('sites: the next site of the same apps loads the prepared database', r.status === 0 && /prepared database/.test(r.stdout) && /new-site two\.localhost .*--source-sql/.test(log()), r.stdout + r.stderr);
  r = run('spare', '--apps', 'erpnext');
  fs.writeFileSync(calls, '');
  r = run('new', 'three.localhost', '--apps', 'erpnext', '--owner', 'p2');
  t('sites: a ready spare is renamed instead of built', r.status === 0 && /\(spare\)/.test(r.stdout) && !/new-site/.test(log()) && site('three.localhost') && !Object.values(read().sites).some((x) => x.kind === 'spare'), r.stdout + r.stderr);
  r = run('new', 'old.localhost', '--apps', 'erpnext');
  t('sites: an existing site is never taken over', r.status !== 0 && !read().sites['old.localhost']);
  r = run('new', 'pool.localhost', '--apps', 'erpnext', '--pool');
  t('sites: a pool site is written to testSites with its apps', read().testSites?.some((s) => s.site === 'pool.localhost' && s.apps.includes('erpnext')), r.stdout + r.stderr);
  r = run('new', 'bad.localhost', '--apps', 'erpnext');
  t('sites: a failed new site is dropped and unrecorded, and the app is named', r.status !== 0 && !site('bad.localhost') && !read().sites['bad.localhost'] && /Installing erpnext/.test(r.stderr), r.stderr);
  r = run('delete', 'old.localhost');
  t('sites: a site sites.mjs did not make is kept', r.status === 1 && /kept old\.localhost/.test(r.stdout) && site('old.localhost'));
  run('adopt', 'two.localhost', '--kind', 'keep');
  r = run('delete', '--owner', 'p1');
  t('sites: an owner clean-up deletes its scratch sites and their archive, not a kept one', !site('one.localhost') && site('two.localhost') && !fs.existsSync(path.join(B, 'archived', 'sites', 'one.localhost')), r.stdout + r.stderr);
  run('adopt', 'old.localhost', '--kind', 'client');
  r = run('list');
  t('sites: list shows each kind and the protected list is left alone', /old\.localhost \| client/.test(r.stdout) && /two\.localhost \| keep/.test(r.stdout), r.stdout);

  // the guard reads the same records
  const bash = (command) => hook('guard.mjs', { tool_name: 'Bash', tool_input: { command }, cwd: B, permission_mode: 'bypassPermissions' });
  const asks = (x) => x.code === 2 || /"ask"/.test(x.out);
  const dbs = path.join(claude, 'foreman', 'dbs', 'a-b.sql.gz').replace(/\\/g, '/');
  t('guard: a scratch site is dropped without a prompt', !asks(bash('bench drop-site three.localhost --no-backup')));
  t('guard: a scratch site is reinstalled and loaded from a prepared database without a prompt', !asks(bash('bench --site three.localhost reinstall')) && !asks(bash(`bench --site three.localhost restore ${dbs}`)));
  t('guard: dropping or restoring a kept or client site asks, an unrecorded dev site does not', asks(bash('bench drop-site two.localhost')) && asks(bash('bench --site two.localhost restore /tmp/a.sql.gz')) && asks(bash('bench drop-site old.localhost')) && !asks(bash('bench drop-site nobody.localhost')) && asks(bash('bench drop-site $S')));
  t('guard: migrate on a kept dev site does not ask, plain or nested', !asks(bash('bench --site two.localhost migrate')) && !asks(bash('bash -c "bench --site two.localhost migrate"')));
  t('guard: a scratch drop chained with another drop asks', asks(bash('bench drop-site three.localhost && bench drop-site two.localhost')));
  t('guard: migrate on a client copy asks, on a scratch site it does not', asks(bash('bench --site old.localhost migrate')) && !asks(bash('bench --site three.localhost migrate')));
  t('guard: tests on a client copy ask', asks(bash('bench --site old.localhost run-tests --app erpnext')));
  t('guard: bench update asks', asks(bash('bench update')) && asks(bash('bench --verbose update --patch')));
  const connector = (name) => hook('guard.mjs', { tool_name: name, tool_input: {}, cwd: B, permission_mode: 'bypassPermissions' });
  t('guard: a connector write to a Frappe site asks, a connector read does not', asks(connector('mcp__abc__update_document')) && asks(connector('mcp__abc__call_method')) && !asks(connector('mcp__abc__get_document')));

  // the session start says when the installed Frappe release is old
  const app = path.join(B, 'apps', 'frappe'), g = (args, when) => spawnSync('git', ['-C', app, ...args], { encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when } });
  g(['init', '-q']); g(['add', '-A']); g(['-c', 'user.name=T', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'old'], '2020-01-01T00:00:00Z');
  r = hook('session-start.mjs', { cwd: B, source: 'startup' });
  t('session start: an old Frappe release is reported', /monthly update is due/.test(r.out), r.out);

  // audit S1: a spare is handed out only when it is finished
  const save = (fn) => { const c = read(); fn(c); fs.writeFileSync(lc, JSON.stringify(c)); }, spare = () => Object.entries(read().sites).find(([, x]) => x.kind === 'spare');
  run('spare', '--apps', 'erpnext');
  const [half] = spare(); t('sites: a finished spare is marked ready', spare()[1].ready === true && !!spare()[1].id);
  save((c) => { c.sites[half].ready = false; });
  r = run('new', 'four.localhost', '--apps', 'erpnext', '--owner', 'p4');
  t('sites: a half-built spare is not handed out', r.status === 0 && !/\(spare\)/.test(r.stdout) && site(half), r.stdout + r.stderr);
  r = run('spare', '--apps', 'erpnext');
  t('sites: a spare that a dead run left half-built is replaced', r.status === 0 && !site(half) && spare()[0] !== half && spare()[1].ready === true, r.stdout + r.stderr);

  // audit S2: a name alone never proves that a site was made here
  const B2 = path.join(T, 'bench2'), run2 = (...a) => spawnSync(process.execPath, [path.join(KIT, 'scripts', 'sites.mjs'), ...a, '--bench', B2], { env: e, encoding: 'utf8' });
  put(path.join(B2, 'sites', 'apps.txt'), 'frappe\nerpnext\n'); put(path.join(B2, 'sites', 'four.localhost', 'x'), ''); for (const a of ['frappe', 'erpnext']) put(path.join(B2, 'apps', a, 'x'), '');
  r = run2('delete', 'four.localhost'); const own2 = run2('delete', '--owner', 'p4');
  t('sites: a hand-made site of the same name in another bench is kept, and so is the record', r.status === 1 && own2.status === 0 && fs.existsSync(path.join(B2, 'sites', 'four.localhost')) && !!read().sites['four.localhost'], r.stdout + own2.stderr);
  r = run2('new', 'one-four.localhost', '--apps', 'erpnext'); const taken = (fs.rmSync(path.join(B2, 'sites', 'four.localhost'), { recursive: true }), run2('new', 'four.localhost', '--apps', 'erpnext'));
  t('sites: a name recorded for another bench is not taken over', r.status === 0 && taken.status === 1 && /another bench/.test(taken.stderr), r.stderr + taken.stderr);
  fs.rmSync(path.join(B, 'sites', 'four.localhost'), { recursive: true }); put(path.join(B, 'sites', 'four.localhost', 'x'), '');
  r = run('delete', 'four.localhost');
  t('sites: a hand-made site that took a recorded name is kept', r.status === 1 && /not the site/.test(r.stdout) && site('four.localhost'), r.stdout);
  save((c) => { c.sites['four.localhost'] = { kind: 'scratch', made: true, date: '2020-01-01' }; });
  t('sites: an old record does not cover a newer folder', run('delete', 'four.localhost').status === 1 && site('four.localhost'));

  // audit S3: archives of an earlier site with the same name stay
  put(path.join(B, 'archived', 'sites', 'five.localhost', 'db.sql.gz'), 'mine');
  put(fake, fs.readFileSync(fake, 'utf8').replace("fs.renameSync('sites/' + a[1], 'archived/sites/' + a[1])", "let n = 0; while (fs.existsSync('archived/sites/' + a[1] + (n || ''))) n++; fs.renameSync('sites/' + a[1], 'archived/sites/' + a[1] + (n || ''))"));
  run('new', 'five.localhost', '--apps', 'erpnext'); r = run('delete', 'five.localhost');
  t('sites: delete removes its own archive and keeps an older one', r.status === 0 && !site('five.localhost') && fs.readdirSync(path.join(B, 'archived', 'sites')).filter((f) => /^five/.test(f)).join() === 'five.localhost' && fs.existsSync(path.join(B, 'archived', 'sites', 'five.localhost', 'db.sql.gz')), r.stdout + r.stderr);

  // audit S5: a local config that cannot be read is never overwritten, and its loss is said
  const whole = fs.readFileSync(lc, 'utf8'), torn = whole.slice(0, whole.length / 2);
  fs.writeFileSync(lc, torn);
  r = run('adopt', 'two.localhost', '--kind', 'dev');
  const start = hook('session-start.mjs', { cwd: B, source: 'startup' }), g1 = bash('bench --site real-data.localhost migrate');
  const inst = spawnSync(process.execPath, [path.join(KIT, 'install.mjs'), '--dry-run'], { env: e, encoding: 'utf8' });
  t('local config: a torn file stays as it is and the command fails', r.status !== 0 && fs.readFileSync(lc, 'utf8') === torn && /not valid JSON/.test(r.stderr), r.stdout + r.stderr);
  t('local config: the session start and the guard say that it cannot be read', /foreman\.local\.json is not valid JSON/.test(start.out) && asks(g1) && /protected sites are unknown/.test(g1.out + g1.err), start.out + g1.out);
  t('local config: the installer stops on a torn file', inst.status === 1 && /not valid JSON/.test(inst.stderr) && fs.readFileSync(lc, 'utf8') === torn, inst.stdout + inst.stderr);
  fs.writeFileSync(lc, whole);

  // last: it drops every record, as an older installer does
  r = run('new', 'lost.localhost', '--apps', 'erpnext', '--owner', 'p3');
  t('sites: a record dropped by another writer is written again', r.status === 0 && read().sites['lost.localhost']?.kind === 'scratch' && read().sites['lost.localhost'].made, r.stdout + r.stderr);
  const hooks = JSON.parse(fs.readFileSync(path.join(KIT, 'hooks', 'hooks.json'), 'utf8')).hooks.PreToolUse.map((h) => new RegExp(`^(${h.matcher})$`));
  t('hooks: the connector calls reach the guard', hooks.some((m) => m.test('mcp__abc__call_document_method')));
  if (before) fs.writeFileSync(lc, before); else fs.rmSync(lc, { force: true });
}
