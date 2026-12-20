// Tests for the rules-audit guard changes (RA-02, RA-03, RA-05). Temp dirs only.
// `hook(file, input)` runs a hook and returns { code, out, err }; the caller passes run.mjs's own hook().
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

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
  const ask = { prompt: 'do it', model: 'claude-sonnet-5-5', effort: 'high' };
  const base = tr('base', asst('claude-sonnet-5-5', 'medium'));
  t('route guard: a start above the caller effort is blocked', start(base, ask).code === 2);
  const raised = tr('raised', asst('claude-sonnet-5-5', 'medium', [call('mcp__ccd_session_mgmt__set_session_effort', { effort: 'high' }, 'u1')]), res('u1'));
  t('route guard: a later set_session_effort raises the caller effort', start(raised, ask).code === 0, JSON.stringify(start(raised, ask)));
  const declined = tr('declined', asst('claude-sonnet-5-5', 'medium', [call('mcp__ccd_session_mgmt__set_session_effort', { effort: 'high' }, 'u2')]), res('u2', true));
  t('route guard: a refused set_session_effort changes nothing', start(declined, ask).code === 2);
  const opusAsk = { prompt: 'do it', model: 'claude-opus-5-5', effort: 'medium' };
  const model = tr('model', asst('claude-sonnet-5-5', 'medium', [call('mcp__ccd_session_mgmt__set_session_model', { model: 'opus' }, 'u3')]), res('u3'));
  t('route guard: a start above the caller model is blocked', start(base, opusAsk).code === 2);
  t('route guard: a later set_session_model raises the caller model', start(model, opusAsk).code === 0);
  const other = tr('other', asst('claude-sonnet-5-5', 'medium', [{ type: 'tool_use', id: 'u4', name: 'mcp__ccd_session_mgmt__set_session_effort', input: { session_id: 'local_x', effort: 'high' } }]), res('u4'));
  t('route guard: a set on another session is ignored', start(other, ask).code === 2);
}
