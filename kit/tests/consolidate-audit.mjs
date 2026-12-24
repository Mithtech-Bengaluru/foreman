// Tests for consolidate.mjs stock (RA-14): two clones of one repo, a symlinked folder, a mirror and a dead remote,
// two branches that set one version. Temp repos only; HOME and the Claude folder point inside the temp folder.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { KIT } from '../lib/common.mjs';

export async function consolidateAuditTests(t, tmp, baseEnv) {
  const T = path.join(tmp, 'consaudit'), home = path.join(T, 'home'), cfg = path.join(T, 'claude');
  for (const d of [T, home, cfg]) fs.mkdirSync(d, { recursive: true });
  const git = (cwd, ...a) => { const r = spawnSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a], { cwd, encoding: 'utf8' }); return { code: r.status, out: (r.stdout || '').trim(), err: r.stderr || '' }; };
  const write = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
  const env = { ...baseEnv, HOME: home, USERPROFILE: home, CLAUDE_CONFIG_DIR: cfg, FOREMAN_NO_NOTIFY: '1', GIT_TERMINAL_PROMPT: '0' };
  const stock = (dir) => {
    const r = spawnSync(process.execPath, [path.join(KIT, 'scripts', 'consolidate.mjs'), 'stock', '--json', '--dir', dir], { encoding: 'utf8', env, timeout: 60000 });
    try { return { ...JSON.parse(r.stdout), status: r.status }; } catch { return { status: r.status, err: r.stderr, places: [], remotes: [], clashes: [], unmerged: [] }; }
  };

  // origin with main (VERSION 1.0.0), clone A (the checkout) and clone B (another clone on this computer)
  const seed = path.join(T, 'seed'); git(T, 'init', '-q', '-b', 'main', seed);
  write(path.join(seed, 'VERSION'), '1.0.0\n'); write(path.join(seed, 'a.txt'), 'a\n'); git(seed, 'add', '-A'); git(seed, 'commit', '-q', '-m', 'init');
  const origin = path.join(T, 'origin.git'); git(T, 'clone', '-q', '--bare', seed, origin);
  const A = path.join(home, 'proj'), B = path.join(home, 'proj-b');
  git(home, 'clone', '-q', origin, A); git(home, 'clone', '-q', origin, B);
  git(A, 'remote', 'set-head', 'origin', 'main');

  // 1. two clones of one repo: B is listed once, as a clone; a commit only B has gets a bring-in line
  write(path.join(B, 'b.txt'), 'b\n'); git(B, 'add', '-A'); git(B, 'commit', '-q', '-m', 'only in B');
  let s = stock(A);
  const clones = s.places.filter((p) => p.kind === 'clone');
  t('consolidate stock: runs and names the target and upstream', s.status === 0 && s.target === 'main' && s.upstream === 'origin', s.err);
  t('consolidate stock: another clone of the repo is listed once', clones.length === 1 && fs.realpathSync(clones[0].path) === fs.realpathSync(B));
  t('consolidate stock: a clone commit this checkout lacks gets a bring-in line', /git fetch .*proj-b/.test(clones[0]?.bringIn || ''));

  // audit S10: a clone's other branches count, and a clone may name its remote in any way
  git(B, 'checkout', '-q', '-b', 'side', 'origin/main'); write(path.join(B, 'side.txt'), 's\n'); git(B, 'add', '-A'); git(B, 'commit', '-q', '-m', 'side work'); git(B, 'checkout', '-q', 'main'); git(B, 'remote', 'rename', 'origin', 'forge');
  s = stock(A);
  t('consolidate stock: a clone branch that is not checked out gets a bring-in line', s.extra?.length === 1 && s.extra[0].branch === 'side' && /git fetch .*proj-b side/.test(s.extra[0].bringIn), JSON.stringify(s.extra));
  t('consolidate stock: a clone whose remote is not origin is still compared', s.places.find((p) => p.kind === 'clone')?.ahead === 1 && /git fetch .*proj-b main/.test(s.places.find((p) => p.kind === 'clone')?.bringIn || ''), JSON.stringify(s.places));

  // 2. a symlinked folder: the real path counts, so one clone stays one place, and --dir through the link finds this checkout
  let linked = false; try { fs.symlinkSync(B, path.join(home, 'link-b'), 'dir'); fs.symlinkSync(A, path.join(home, 'link-a'), 'dir'); linked = true; } catch { /* no symlinks here */ }
  if (linked) {
    s = stock(A);
    t('consolidate stock: a symlink to a clone adds no second place', s.places.filter((p) => p.kind === 'clone').length === 1);
    const viaLink = stock(path.join(home, 'link-a'));
    t('consolidate stock: --dir through a symlink gives the same checkout', viaLink.places.filter((p) => p.kind === 'checkout').length === 1 && fs.realpathSync(viaLink.places[0].path) === fs.realpathSync(A) && viaLink.places.filter((p) => p.kind === 'clone').length === 1);
  } else t('consolidate stock: symlink case skipped (no symlinks)', true);

  // 3. remotes: upstream, a live mirror and a dead one
  const mirror = path.join(T, 'mirror.git'); git(T, 'clone', '-q', '--bare', seed, mirror);
  git(A, 'remote', 'add', 'mirror', mirror); git(A, 'remote', 'add', 'dead', path.join(T, 'gone.git'));
  s = stock(A);
  const by = Object.fromEntries(s.remotes.map((m) => [m.name, m]));
  t('consolidate stock: origin is the upstream', by.origin?.role === 'upstream' && by.origin.alive === true);
  t('consolidate stock: a live mirror is a mirror, not pushed', by.mirror?.role === 'mirror' && by.mirror.alive === true);
  t('consolidate stock: a dead remote is reported dead', by.dead?.role === 'mirror' && by.dead.alive === false);

  // 4. version clashes: two branches set one version; a third goes below the target's
  for (const [b, v] of [['feat/one', '1.1.0'], ['feat/two', '1.1.0'], ['feat/old', '0.9.0']]) {
    git(A, 'checkout', '-q', '-b', b, 'main'); write(path.join(A, 'VERSION'), `${v}\n`); write(path.join(A, `${b.split('/')[1]}.txt`), b); git(A, 'add', '-A'); git(A, 'commit', '-q', '-m', b);
  }
  git(A, 'checkout', '-q', 'main');
  s = stock(A);
  t('consolidate stock: two branches that set one version clash', s.clashes.some((c) => /feat\/one and feat\/two: both set VERSION 1\.1\.0|feat\/two and feat\/one: both set VERSION 1\.1\.0/.test(c)), JSON.stringify(s.clashes));
  t('consolidate stock: a version at or below the target is a clash', s.clashes.some((c) => /feat\/old: VERSION 0\.9\.0, the target already has 1\.0\.0/.test(c)), JSON.stringify(s.clashes));
  t('consolidate stock: unmerged branches are listed', ['feat/one', 'feat/two', 'feat/old'].every((b) => s.unmerged.includes(b)));
  t('consolidate stock: exits 0 and writes nothing (read only)', s.status === 0 && git(A, 'status', '--porcelain').out === '');
}
