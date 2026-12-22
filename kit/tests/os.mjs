// Tests for what differs per operating system (kit/os, lib/os.mjs and its Rust port). Each system is simulated with
// FOREMAN_OS, on a kit copy whose files hold markers, so text of another system can never pass unseen.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { KIT } from '../lib/common.mjs';

export function osTests(t, tmp, baseEnv, bin) {
  const T = path.join(tmp, 'os'), kit = path.join(T, 'kit'), cwd = path.join(T, 'work'), tools = path.join(T, 'tools');
  for (const d of [cwd, tools, path.join(kit, 'os')]) fs.mkdirSync(d, { recursive: true });
  for (const d of ['hooks', 'lib', 'registry']) fs.cpSync(path.join(KIT, d), path.join(kit, d), { recursive: true });
  for (const f of ['VERSION', 'routing.json']) fs.copyFileSync(path.join(KIT, f), path.join(kit, f));
  const OS = ['macos', 'linux', 'windows'], put = (n, x) => fs.writeFileSync(path.join(kit, 'os', `${n}.json`), JSON.stringify(x));
  for (const n of [...OS, 'common']) put(n, { lines: [{ text: `line-${n}` }], env: [`env_${n}=1`] });

  const sides = [['Node', process.execPath, (k) => [path.join(k, 'hooks', 'session-start.mjs')]], ...(bin ? [['foreman-hook', bin, () => ['session-start']]] : [])];
  let n = 0;
  for (const [who, cmd, args] of sides) {
    const run = (os, { k = kit, seed, env = {}, again } = {}) => {
      const file = path.join(T, `env-${n++}`); if (seed !== undefined) fs.writeFileSync(file, seed);
      const e = { ...baseEnv, CLAUDE_CONFIG_DIR: path.join(T, 'claude'), CLAUDE_PLUGIN_ROOT: k, CLAUDE_ENV_FILE: file, FOREMAN_OS: os, ...env };
      let r; for (let i = 0; i <= (again ? 1 : 0); i++) r = spawnSync(cmd, args(k), { input: JSON.stringify({ cwd }), env: e, encoding: 'utf8' });
      return { code: r.status, out: r.stdout, env: fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '' };
    };
    for (const os of OS) {
      const r = run(os), others = OS.filter((o) => o !== os);
      t(`${who} on ${os}: its own text and setting, and the common ones`, r.out.includes(`shell: line-${os} line-common\n`) && r.env === `env_${os}=1\nenv_common=1\n`, r.out + r.env);
      t(`${who} on ${os}: nothing of ${others.join(' or ')}`, !others.some((o) => (r.out + r.env).includes(`line-${o}`) || (r.out + r.env).includes(`env_${o}`)), r.out + r.env);
    }
    const un = run('plan9'); t(`${who} on an unknown system: only the common ones`, un.code === 0 && un.out.includes('shell: line-common\n') && un.env === 'env_common=1\n', un.out + un.env);
    t(`${who}: a second start adds nothing, and lines of other hooks stay`, run('linux', { seed: 'export A=1', again: true }).env === 'export A=1\nenv_linux=1\nenv_common=1\n');
    const no = run('linux', { env: { CLAUDE_ENV_FILE: path.join(T, 'none', 'x') } }), off = run('linux', { env: { CLAUDE_ENV_FILE: '' } });
    t(`${who}: no env file, or one it cannot write, never stops the start`, [no, off].every((r) => r.code === 0 && /project: /.test(r.out)));
    // the kit's real files: Pillow advice only where uv exists, and macOS advice only on macOS
    fs.writeFileSync(path.join(tools, 'uv'), ''); fs.writeFileSync(path.join(tools, 'uv.exe'), '');
    const git = path.dirname(spawnSync('git', ['--exec-path'], { encoding: 'utf8' }).stdout.trim() + path.sep), real = (os, PATH) => run(os, { k: KIT, env: { PATH } }).out;
    t(`${who}: Pillow advice only where uv is installed`, OS.every((os) => /--with pillow/.test(real(os, [tools, git].join(path.delimiter))) && !/--with pillow/.test(real(os, git))));
    t(`${who}: the sed advice is for macOS only`, OS.every((os) => /sed -i/.test(real(os, git)) === (os === 'macos')));
    t(`${who}: Windows gets no shell setting`, run('windows', { k: KIT }).env === '');
  }

  // the files are data with three known keys, so one cannot load another; only the loader names them
  const files = fs.readdirSync(path.join(KIT, 'os')).sort();
  t('kit/os holds one data file per system and the common one', files.join() === 'common.json,linux.json,macos.json,windows.json' && files.every((f) => Object.keys(JSON.parse(fs.readFileSync(path.join(KIT, 'os', f), 'utf8'))).join() === '_doc,lines,env'), files.join());

  // the real setting in real shells: an unmatched wildcard reaches the program, as in bash
  const setting = JSON.parse(fs.readFileSync(path.join(KIT, 'os', 'macos.json'), 'utf8')).env.join('\n');
  for (const sh of ['zsh', 'bash']) {
    const go = (pre) => spawnSync(sh, [...(sh === 'zsh' ? ['-f'] : ['--norc', '--noprofile']), '-c', `${pre}\necho --include=*.nothing`], { cwd, encoding: 'utf8' });
    if (go('').error) continue;
    const r = go(setting); t(`the wildcard setting works in ${sh}`, r.status === 0 && r.stdout === '--include=*.nothing\n' && !r.stderr && (sh === 'bash' || go('').status !== 0), r.stdout + r.stderr);
  }
}
