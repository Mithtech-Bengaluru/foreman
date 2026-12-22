// Tests for the rules-audit guard changes (RA-02, RA-03, RA-05). Temp dirs only.
// `hook(file, input)` runs a hook and returns { code, out, err }; the caller passes run.mjs's own hook().
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KIT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export function guardAuditTests(t, tmp, hook) {
  const T = path.join(tmp, 'guard-audit');
  fs.mkdirSync(T, { recursive: true });
  const git = (cwd, ...a) => spawnSync('git', a, { cwd, encoding: 'utf8' });
  const write = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
  const repo = path.join(T, 'repo');
  git(T, 'init', '-q', '-b', 'main', repo);
  for (const [k, v] of [['user.name', 'T'], ['user.email', 't@example.com'], ['commit.gpgsign', 'false']]) git(repo, 'config', k, v);
  write(path.join(repo, 'a.txt'), '1\n'); write(path.join(repo, 'b.txt'), '1\n');
  git(repo, 'add', '-A'); git(repo, 'commit', '-q', '-m', 'init');
  const bash = (command, cwd = repo) => hook('guard.mjs', { tool_name: 'Bash', tool_input: { command }, cwd, permission_mode: 'bypassPermissions' });
  const asks = (r) => r.code === 2 || /"ask"/.test(r.out);

  // RA-02: checkout asks only when a named path has uncommitted changes
  t('guard: checkout -- of a clean path runs unasked', !asks(bash('git checkout -- a.txt')));
  t('guard: checkout . on a clean tree runs unasked', !asks(bash('git checkout .')));
  write(path.join(repo, 'a.txt'), 'changed\n');
  t('guard: checkout -- of a dirty path asks', asks(bash('git checkout -- a.txt')));
  t('guard: checkout . with changes asks', asks(bash('git checkout .')));
  t('guard: checkout HEAD -- of a clean path runs unasked', !asks(bash('git checkout HEAD -- b.txt')));
  t('guard: checkout HEAD -- of a dirty path asks', asks(bash('git checkout HEAD -- a.txt')));
  t('guard: checkout -f still asks', asks(bash('git checkout -f')));
  git(repo, 'checkout', '-q', '--', 'a.txt');

  // RA-02: worktree remove --force asks only when dirty or unpushed
  const bare = path.join(T, 'remote.git');
  git(T, 'init', '-q', '--bare', bare); git(repo, 'remote', 'add', 'origin', bare); git(repo, 'push', '-q', 'origin', 'main');
  const wt = (name) => { const p = path.join(T, name); git(repo, 'worktree', 'add', '-q', '-b', name, p, 'main'); return p; };
  const clean = wt('wt-clean');
  t('guard: worktree remove --force of a clean pushed worktree runs unasked', !asks(bash(`git worktree remove --force ${clean}`)));
  const dirty = wt('wt-dirty'); write(path.join(dirty, 'x.txt'), 'x\n');
  t('guard: worktree remove --force of a dirty worktree asks', asks(bash(`git worktree remove --force ${dirty}`)));
  const ahead = wt('wt-ahead'); write(path.join(ahead, 'y.txt'), 'y\n'); git(ahead, 'add', '-A'); git(ahead, 'commit', '-q', '-m', 'y');
  t('guard: worktree remove --force with unpushed commits asks', asks(bash(`git worktree remove --force ${ahead}`)));

  // RA-02: rm -r $VAR expands a variable set on the same command line
  const junk = path.join(T, 'proj', 'node_modules', 'x'); fs.mkdirSync(junk, { recursive: true });
  t('guard: rm -r $VAR with VAR set to a rebuildable folder runs unasked', !asks(bash(`D=${junk}; rm -r $D`)));
  t('guard: rm -r ${VAR}/sub expands too', !asks(bash(`D=${path.join(T, 'proj')}; rm -r \${D}/node_modules/x`)));
  t('guard: rm -r $VAR set to an unsafe folder asks', asks(bash('D=/Users/nobody/zz; rm -r $D/src', '/Users/nobody/p')));
  t('guard: rm -r $VAR with VAR unknown asks', asks(bash('rm -r $UNKNOWN/src', '/Users/nobody/p')));
  t('guard: rm -r $VAR with VAR set from a command asks', asks(bash('D=$(pwd); rm -r $D/src', '/Users/nobody/p')));

  // RA-03: every ask ends with the E20 text
  const e20 = /If this block is wrong, tell the user and wait; do not work around it\./;
  const r = bash('git reset --hard');
  const reason = (x) => { try { return JSON.parse(x.out).hookSpecificOutput.permissionDecisionReason; } catch { return x.err; } };
  t('guard: an ask carries the E20 text', asks(r) && e20.test(reason(r) + r.err), r.out + r.err);

  // RA-05: route guard applies a later set_session_effort / set_session_model on "self"
  const SS = 'mcp__ccd_session__start_session';
  const tr = (name, ...recs) => { const p = path.join(T, `tr-${name}.jsonl`); fs.writeFileSync(p, recs.map((x) => JSON.stringify(x)).join('\n') + '\n'); return p; };
  const asst = (model, effort, content = []) => ({ type: 'assistant', message: { model, content }, effort });
  const call = (name, input, id) => ({ type: 'tool_use', id, name, input: { session_id: 'self', ...input } });
  const res = (id, is_error = false) => ({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, is_error }] } });
  const start = (transcript_path, extra) => hook('route-guard.mjs', { tool_name: SS, transcript_path, cwd: tmp, tool_input: { initiation: 'user_asked', title: 'Unit', context: 'fresh', background: 'x'.repeat(90), ...extra } });
  const ask = { prompt: 'do it', model: 'claude-sonnet-5-6', effort: 'high' };
  const base = tr('base', asst('claude-sonnet-5-6', 'medium'));
  const warns = (r) => r.code === 0 && /WARNING/.test(r.out), quiet = (r) => r.code === 0 && !/WARNING/.test(r.out);
  t('route guard: a start above the caller effort warns, not blocks', warns(start(base, ask)));
  const raised = tr('raised', asst('claude-sonnet-5-6', 'medium', [call('mcp__ccd_session_mgmt__set_session_effort', { effort: 'high' }, 'u1')]), res('u1'));
  t('route guard: a later set_session_effort raises the caller effort', quiet(start(raised, ask)), JSON.stringify(start(raised, ask)));
  const declined = tr('declined', asst('claude-sonnet-5-6', 'medium', [call('mcp__ccd_session_mgmt__set_session_effort', { effort: 'high' }, 'u2')]), res('u2', true));
  t('route guard: a refused set_session_effort changes nothing', warns(start(declined, ask)));
  const opusAsk = { prompt: 'do it', model: 'claude-opus-5-6', effort: 'medium' };
  const model = tr('model', asst('claude-sonnet-5-6', 'medium', [call('mcp__ccd_session_mgmt__set_session_model', { model: 'opus' }, 'u3')]), res('u3'));
  t('route guard: a start above the caller model warns, not blocks', warns(start(base, opusAsk)));
  t('route guard: a later set_session_model raises the caller model', quiet(start(model, opusAsk)));
  const other = tr('other', asst('claude-sonnet-5-6', 'medium', [{ type: 'tool_use', id: 'u4', name: 'mcp__ccd_session_mgmt__set_session_effort', input: { session_id: 'local_x', effort: 'high' } }]), res('u4'));
  t('route guard: a set on another session is ignored', warns(start(other, ask)));

  // Hooks audit, pass 2
  // xargs that runs only echo or printf is data; xargs that runs anything else still reads the text
  t('guard: xargs echo of force-push text runs unasked', !asks(bash('echo "git push --force" | xargs echo')) && bash('echo "git push --force" | xargs -n1 printf %s').code !== 2);
  t('guard: xargs git push --force is still blocked', bash('echo origin | xargs git push --force').code === 2);
  t('guard: xargs sh -c with a force-push is still blocked', bash('echo x | xargs sh -c "git push --force"').code === 2);
  t('guard: xargs echo then a real force-push is still blocked', bash('echo x | xargs echo; git push -f').code === 2);
  // secret readers beyond cat
  for (const c of ['tac .env', 'rev .env.local', 'paste ~/.ssh/id_rsa', 'column .env', 'comm .env a.txt']) t(`guard: ${c} is blocked (rule E10)`, bash(c).code === 2 && /E10/.test(bash(c).err));
  t('guard: the secret message says read or edited', /never read or edited/.test(bash('cat .env').err));
  // DROP DATABASE inside quoted SQL
  for (const c of ['psql -c "DROP DATABASE prod"', "mysql -e 'drop database x'", 'mariadb -e "drop schema x"']) { const r = bash(c); t(`guard: ${c} asks (rule E28)`, asks(r) && /E28/.test(reason(r)), r.out + r.err); }
  t('guard: a commit message naming drop database runs unasked', !asks(bash('git commit --allow-empty -m "docs: drop database section"')));
  t('guard: a publish ask names rule E07', /E07/.test(reason(bash('npm publish'))));
  // E07: a pull request merge and a remote delete ask (owner, 2026-12-20); a plain push and reading stay silent
  for (const c of ['gh pr merge 12 --squash', 'gh -R a/b pr merge 12', 'git push origin --delete old', 'git push -d origin old', 'git push origin :old', 'git -C /x push origin --delete old']) { const r = bash(c); t(`guard: ${c} asks (rule E07)`, asks(r) && /E07/.test(reason(r)), r.out + r.err); }
  for (const c of ['gh pr view 12', 'gh pr list --state merged', 'git push origin main', 'git push origin HEAD:main', 'git push --dry-run origin main', 'git commit --allow-empty -m "docs: gh pr merge and git push --delete"']) t(`guard: ${c} runs unasked`, !asks(bash(c)));
  // message ids are current: no hook or guard text names a retired rule
  const retired = new Set([...fs.readFileSync(path.join(KIT_DIR, 'rules', 'RETIRED.md'), 'utf8').matchAll(/^- ([A-Z]{1,2}\d+):/gm)].map((m) => m[1]));
  const files = ['hooks/guard.mjs', 'hooks/route-guard.mjs', 'hooks/session-start.mjs', 'hooks/ui-hint.mjs', 'hooks/guard-rules.json', 'lib/guard.mjs'];
  const named = files.flatMap((f) => [...fs.readFileSync(path.join(KIT_DIR, f), 'utf8').matchAll(/\b(?:rule )?([A-Z]{1,2}\d{2})\b/g)].map((m) => `${f}:${m[1]}`));
  t('hooks: no hook or guard message names a retired rule id', !named.some((x) => retired.has(x.split(':')[1])), named.filter((x) => retired.has(x.split(':')[1])).join(' '));
  // ui-hint (E26): once per session, only for screen tools, JSON the app reads; matcher covers the same tools
  const cfg = path.join(T, 'uihint-cfg'); fs.mkdirSync(cfg, { recursive: true });
  const ui = (tool, sid = 's1') => spawnSync(process.execPath, [path.join(KIT_DIR, 'hooks', 'ui-hint.mjs')], { input: JSON.stringify({ tool_name: tool, session_id: sid }), env: { ...process.env, CLAUDE_CONFIG_DIR: cfg }, encoding: 'utf8' });
  const first = ui('mcp__computer-use__screenshot');
  let ctx = ''; try { ctx = JSON.parse(first.stdout).hookSpecificOutput; } catch { /* checked below */ }
  t('ui-hint: the first screen tool call gets one E26 line as additionalContext', first.status === 0 && ctx.hookEventName === 'PreToolUse' && /E26/.test(ctx.additionalContext) && !('permissionDecision' in ctx), first.stdout);
  t('ui-hint: a later call in the same session is silent', ui('mcp__claude-in-chrome__navigate').stdout === '');
  t('ui-hint: a non-screen tool is silent', ui('mcp__ccd_session__start_session', 's2').stdout === '' && ui('Bash', 's2').stdout === '');
  t('ui-hint: a new session hears it again, also for the remote computer tool', /E26/.test(ui('mcp__remote-devices__computer_screenshot', 's3').stdout));
  t('ui-hint: broken input never blocks', spawnSync(process.execPath, [path.join(KIT_DIR, 'hooks', 'ui-hint.mjs')], { input: 'not json', env: { ...process.env, CLAUDE_CONFIG_DIR: cfg } }).status === 0);
  const m = JSON.parse(fs.readFileSync(path.join(KIT_DIR, 'hooks', 'hooks.json'), 'utf8')).hooks.PreToolUse.find((g) => g.hooks.some((h) => /ui-hint/.test(h.command))).matcher;
  t('ui-hint: hooks.json matcher covers computer-use, Chrome and the remote computer tools, not the built-in browser', ['mcp__computer-use__app_click', 'mcp__claude-in-chrome__computer', 'mcp__remote-devices__computer_click'].every((n) => new RegExp(m).test(n)) && !new RegExp(m).test('mcp__Claude_Browser__computer'), m);
  t('hooks.json description names ui-hint', /ui-hint/.test(JSON.parse(fs.readFileSync(path.join(KIT_DIR, 'hooks', 'hooks.json'), 'utf8')).description));
}
