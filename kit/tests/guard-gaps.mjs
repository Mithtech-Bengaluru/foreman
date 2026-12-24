// Tests for the guard audit of 2026-12-23: commands that hid from the guard, and harmless ones it stopped.
// Nothing here runs: each command is only shown to the guard. Every case goes through both guards (hook in run.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export const CASES = {
  deny: [
    // comments, escapes, continued lines and here-docs
    'git push \\\n --force', "# don't\ngit push --force # it's", "echo \\' ; git push --force; echo \\'", 'c\\at .env',
    'cat <<EOF > x && git push --force\nhi\nEOF', 'cat <<EOF\n$(cat .env)\nEOF',
    // keywords and wrappers with options
    'if true; then git push --force; fi', 'for f in a b; do cat .env; done', 'sudo -u bob git push --force', 'timeout 60 git push --force', 'timeout -k 5 60 git push -f',
    'lockf -t 5 /tmp/l git push --all', 'env -u X git push -f', 'timeout 5 cat .env',
    // text that a shell runs
    'bash -c "git push --force"', "bash <<'EOF'\ngit push --force\nEOF", 'bash -c "env"', 'echo "a $(git push --force) b"', 'echo "a `cat .env` b"', 'X=${Y:-$(cat .env)}',
    // protected site: any case, wildcards, redirects
    'cp /tmp/x.sql sites/real-data.localhost/private/backups/', 'cp a b sites/real-data.localhost', 'cp -l sites/real-data.localhost/a /tmp/a', 'cp -t sites/real-data.localhost a b', 'cp sites/real-data.localhost/a "$Z"/',
    'cp /tmp/a /tmp/b > sites/real-data.localhost/a', 'rsync -a /tmp/x/ sites/real-data.localhost/', 'rsync -a --remove-source-files sites/real-data.localhost/a /tmp/', 'mv sites/real-data.localhost/a /tmp/', 'cp /tmp/a sites/real-data.localhost/a 2>/dev/null',
    'cp -p sites/real-data.localhost/a /tmp/x && rm sites/real-data.localhost/a', 'D=sites/real-data.localhost; cp /tmp/a "$D"/a', 'cp /tmp/a sites/*',
    'bench --site REAL-DATA.localhost migrate', 'rm -rf sites/*', 'rm -rf sites', 'cd sites && rm -rf real*', 'find sites/real-data.localhost -delete', 'echo x > sites/real-data.localhost/a',
    'echo x | tee sites/real-data.localhost/a', 'sed -i s/a/b/ sites/real-data.localhost/x',
    // bench in a container
    'bash -c "bench --site erp.example.com migrate"', 'docker exec b bench --site prod.example.com migrate', 'docker exec b bash -c "bench --site prod.example.com migrate"',
    // other ways to read a secret
    'cat .env*', 'cat .env.*', 'git show HEAD:.env', 'cat ~/.netrc',
  ],
  ask: [
    'bash -c "bench update"', 'bash -c "git reset --hard"', "sh -c 'dropdb x'", 'bash -lc "npm publish"', "bash -c \"cd /x && bash -c 'git reset --hard'\"",
    'bash -c "bench --site Kept.localhost drop-site x.example.com"', 'bench drop-site kept.localhost', 'bench drop-site cli.localhost', 'docker exec b bench --site prod.example.com drop-site prod.example.com',
    'kubectl -n prod delete pod x', 'helm --kube-context p uninstall w', 'terraform -chdir=x apply', 'gh -R a/b release create v', 'pnpm -r publish', 'gh api -X DELETE repos/a/b',
    'timeout 5 git reset --hard', '! git reset --hard', 'nice -n 5 git clean -fd', 'git switch -f main', 'git checkout -B main x', 'echo a | xargs git branch -D',
    'docker-compose down -v', 'docker volume prune', 'mariadb x < d.sql', 'redis-cli -h db.example.com flushall', 'rm -rf "/opt/$(cat x)"',
  ],
  silent: [
    'cp -p sites/real-data.localhost/private/backups/2026* /tmp/keep/', 'S=sites/real-data.localhost/private/backups; D=/tmp/keep; mkdir -p "$D" && cp -p "$S"/2026* "$D"/ 2>/dev/null', 'rsync -a sites/real-data.localhost/private/backups/ /tmp/keep/',
    'echo ${env}', "# don't do it\nls", "grep -n '\\.env' a.txt", "find . -name '*.x' -exec grep a {} \\;", 'echo "it\'s fine"', "printf '%s\\n' \"${A:-x y}\"", "awk '{print $1}' a",
    "git commit -m \"$(cat <<'EOF'\nfix: don't \"git push --force\" `x` (it's bad)\ncat .env\nEOF\n)\"", "cat <<'EOF' > n.md\ncat .env\ndon't\nEOF",
    'bench drop-site box.localhost', 'bash -c "bench drop-site box.localhost"', 'rm -rf node_modules', 'D=node_modules; rm -rf "${D}"', 'rm -rf src/sites', 'ls sites/*',
    'cat .env.local.example', 'cat src/credentials/index.ts', 'kubectl -n prod get pods', 'mysql x < /dev/null', 'echo $((1<<2)) $((16#ff))', 'case x in a) ls;; esac',
    'docker exec b ls', 'redis-cli -p 17411 flushall', 'bench --site box.localhost mariadb -N < t.sql', 'docker run frappe/bench ls', 'command -v git', 'timeout 5 ls', 'git switch -c new',
  ],
  allow: ['bench --site box.localhost migrate', 'timeout 60 bench --site box.localhost run-tests', 'bench --site box.localhost backup'],
};
// must end quickly whatever the nesting
export const DEEP = ['$('.repeat(3000), '"$('.repeat(2000), '${'.repeat(3000), 'a\'"'.repeat(3000), '`"'.repeat(3000)];

export function gapBench(dir) {
  const bench = path.join(dir, 'bench'), cfg = path.join(dir, 'cfg');
  for (const d of [cfg, path.join(bench, 'sites', 'real-data.localhost'), path.join(bench, 'sites', 'box.localhost')]) fs.mkdirSync(d, { recursive: true });
  spawnSync('git', ['init', '-q', bench]);
  fs.writeFileSync(path.join(cfg, 'foreman.local.json'), JSON.stringify({ protectedSites: ['real-data.localhost'], sites: { 'Kept.localhost': { kind: 'keep' }, 'cli.localhost': { kind: 'client' } } }));
  return { bench, cfg };
}
export function guardGapTests(t, tmp, hook, env) {
  const { bench, cfg } = gapBench(path.join(tmp, 'guard-gaps')), e = { ...env, CLAUDE_CONFIG_DIR: cfg };
  const run = (command) => hook('guard.mjs', { tool_name: 'Bash', tool_input: { command }, cwd: bench }, e);
  const got = (r) => (r.code === 2 ? 'deny' : /"ask"/.test(r.out) ? 'ask' : /"allow"/.test(r.out) ? 'allow' : 'silent');
  for (const [want, list] of Object.entries(CASES)) for (const c of list) { const r = run(c); t(`guard gap: ${JSON.stringify(c)} is ${want}`, got(r) === want, got(r) + r.err); }
  const at = Date.now(); DEEP.forEach(run);
  t('guard gap: deep nesting ends quickly', Date.now() - at < 20000, `${Date.now() - at} ms`);
  const grep = hook('guard.mjs', { tool_name: 'Grep', tool_input: { pattern: 'KEY', glob: '.env*' }, cwd: bench }, e);
  t('guard gap: Grep with an .env glob is denied', grep.code === 2);
}
