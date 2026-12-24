// Decision logic for the PreToolUse guard hook. Pure function of the hook input, plus git and files.
import fs from 'node:fs';
import path from 'node:path';
import { KIT, readJSON, readText, globToRegex, findUp, git, localConfig, localConfigBroken, HOME } from './common.mjs';
import { protectedSites, isDevSite, isClientSite, siteRecord } from './site.mjs';

const R = readJSON(path.join(KIT, 'hooks', 'guard-rules.json'), {});
const rx = (s) => new RegExp(s, 'i');
const norm = (p) => p.replace(/\\/g, '/');

// ---------- secrets: matched against file paths only, never against command text ----------
const SECRET = (R.secretPaths || []).map((r) => ({ re: rx(r.re), why: r.why }));
const SECRET_OK = R.secretPathAllow ? rx(R.secretPathAllow) : null;
export function secretWhy(p) {
  const s = norm(String(p || ''));
  if (!s || (SECRET_OK && SECRET_OK.test(s))) return null;
  const hit = SECRET.find((r) => r.re.test(s));
  return hit ? hit.why : null;
}

// ---------- protected sites: real data; no command may touch them ----------
const protectedIn = (text, cfg) => protectedSites(cfg).find((s) => new RegExp(`(^|[/\\s'"=])${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[/\\s'"])`, 'i').test(text));

export function decide(input) {
  const tool = input.tool_name || '';
  const ti = input.tool_input || {};
  const cwd = input.cwd || process.cwd();
  const cfg = localConfig();
  // a connector signed in to a Frappe site: these calls can change its data
  if (/^mcp__.+__(create_document|update_document|delete_document|call_method|call_document_method)$/.test(tool)) return ask('this connector call can change a live Frappe site (rule E08)');
  if (tool === 'Bash') return bash(String(ti.command || ''), cwd, cfg);
  const file = ti.file_path || ti.notebook_path || ti.path || '';
  if (['Read', 'Grep', 'Glob', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool)) {
    const abs = norm(path.resolve(cwd, file || '.'));
    const why = secretWhy(abs) || (tool === 'Glob' && secretWhy(norm(String(ti.pattern || ti.glob || '')))) || (tool === 'Grep' && secretWhy(norm(String(ti.glob || '')).replace(/[.*?]+$/, '')));
    if (why) return deny(why);
    if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool) && file) {
      const site = protectedSites(cfg).find((s) => abs.toLowerCase().includes(`/sites/${s.toLowerCase()}/`));
      if (site) return deny(`${site} is a protected site (real data); its files are never edited (rule E28)`);
      return edit(abs, cwd);
    }
  }
  return null;
}

// Commands that run text again (sh -c, eval, ssh …) are checked on the raw text, conservatively.
// Tested on the command structure, so a word in quoted text, a here-doc or a file name (17-parallel.md) is not one.
const REEVAL = /\b(sh|bash|zsh|dash|fish)\s+(-\w+\s+)*-\w*c\b|(^|[\s;&|(`/])(eval|ssh|source|watch|parallel)(?=\s)|(^|[\s;&|(`/])xargs(?=\s)(?!\s+(-\S+\s+)*(echo|printf)(\s|$))|(^|[\s;&|])\.\s/;
// a here-doc that feeds a shell or ssh is code
const SHELL_DOC = /(^|[\s;&|(`/])(sh|bash|zsh|dash|fish|ssh)\b[^\n;&|]*<</;
// commands that run the command after them: their one-letter options that take a value, then how many plain words come first
const WRAPPERS = { sudo: 'ugphCDRrtTU', doas: 'uC', env: 'uC', command: '', builtin: '', noglob: '', time: '', nohup: '', setsid: '', exec: 'a', nice: 'n', ionice: 'cnp', stdbuf: 'ioe', timeout: 'sk', gtimeout: 'sk', lockf: 't', flock: 'wE', caffeinate: 'tw', xargs: 'nIPLsEdJRS' };
const OPERANDS = { timeout: 1, gtimeout: 1, lockf: 1, flock: 1 };
const LONG_VALUE = new Set(['--user', '--group', '--unset', '--chdir', '--signal', '--kill-after', '--adjustment', '--max-args', '--max-procs']);
const KEYWORDS = new Set(['then', 'do', 'else', 'elif', 'if', 'while', 'until', '!']);
const SPLIT = /&&|\|\||[;&|\n()`{}]|\$\(/;
// text just before a string or a here-doc that a shell will run
const SHELL_ARG = /(^|[\s;&|({/])(sh|bash|zsh|dash|fish)\s+(-\w+\s+)*-\w*c\s+$|(^|[\s;&|({])eval\s+$/;
const SHELL_IN = /(^|[\s;&|({/])(sh|bash|zsh|dash|fish)(\s+-\S+)*\s*$/;
const MARK = '\u0001';

// Reads shell text the way a shell does. Quoted text, comments and here-doc bodies are data, not commands: multi-word
// strings become '', one-word ones stay words. parts: the text, then each $(command) in it (its place reads $_).
// nested: strings and here-docs that a shell runs (bash -c, eval); their place holds MARK and their number.
function scan(cmd) {
  const subs = [], nested = [];
  const word = (v, run, out) => {
    if (SHELL_ARG.test(out.slice(-200))) { nested.push(run); return MARK + (nested.length - 1); }
    // a one-word string stays a word, but its ; | & ( ) are text, not operators ("(a|env)")
    return v && !/\s/.test(v) ? v.replace(/[;&|()`{}]/g, '_') : "''";
  };
  // $(…), `…` and ${…} at s[i]: [replacement, next index], or null when there is none
  const dollar = (s, i, depth) => {
    if (s[i] === '$' && s[i + 1] === '(') { const [o, j] = code(s, i + 2, true, depth + 1); subs.push(o); return ['$_', j]; }
    if (s[i] === '`') {
      let j = i + 1;
      while (j < s.length && s[j] !== '`') j += s[j] === '\\' ? 2 : 1;
      if (j >= s.length) return null;
      subs.push(code(s.slice(i + 1, j).replace(/\\`/g, '`'), 0, false, depth + 1)[0]);
      return ['$_', j + 1];
    }
    if (s[i] === '$' && s[i + 1] === '{') {
      let j = i + 2;
      while (j < s.length && /\w/.test(s[j])) j++;
      if (j > i + 2 && s[j] === '}') return ['$' + s.slice(i + 2, j), j + 1];
      if (depth > 20) { subs.push(s.slice(j)); return ['$_', s.length]; }
      while (j < s.length && s[j] !== '}') { const d = s[j] === '\\' ? ['', j + 2] : dollar(s, j, depth + 1); j = d ? d[1] : j + 1; }
      if (j >= s.length) subs.push(s.slice(i + 2)); // never closed: read it as commands
      return ['$_', j + 1];
    }
    return null;
  };
  // text in double quotes, or (close false) the body of an unquoted here-doc: [text, next index], or null when never closed
  const quoted = (s, i, close, depth) => {
    let v = '';
    while (i < s.length) {
      if (s[i] === '\\') { if (s[i + 1] !== '\n') v += s.slice(i, i + 2); i += 2; continue; }
      if (close && s[i] === '"') return [v, i + 1];
      const d = dollar(s, i, depth);
      if (d) { v += d[0]; i = d[1]; } else v += s[i++];
    }
    return close ? null : [v, i];
  };
  // commands, up to the ) that ends a $( when sub is true: [text, next index]
  const code = (s, i, sub, depth) => {
    if (depth > 20) return [s.slice(i), s.length];
    let out = '', open = 0, docs = [];
    while (i < s.length) {
      const c = s[i];
      if (c === '\\') {
        const d = s[i + 1];
        if (d !== undefined && d !== '\n') out += /[\s;&|()`{}<>'"#]/.test(d) ? '_' : d;
        i += 2;
      } else if (c === '#' && (!out || /[\s;&|()]/.test(out[out.length - 1]))) {
        while (i < s.length && s[i] !== '\n') i++;
      } else if (c === "'" || (c === '$' && s[i + 1] === "'")) {
        const from = c === '$' ? i + 2 : i + 1;
        let j = from;
        while (j < s.length && s[j] !== "'") j += c === '$' && s[j] === '\\' ? 2 : 1;
        if (j >= s.length) { out += s.slice(i); i = s.length; continue; } // never closed: read the rest as commands
        const v = c === '$' ? s.slice(from, j).replace(/\\([\s\S])/g, (m, x) => (x === 'n' || x === 't' ? ' ' : x)) : s.slice(from, j);
        out += word(v, v, out); i = j + 1;
      } else if (c === '"') {
        const q = quoted(s, i + 1, true, depth);
        if (!q) { out += s.slice(i); i = s.length; continue; }
        out += word(q[0], s.slice(i + 1, q[1] - 1).replace(/\\([\\"$`\n])/g, (m, x) => (x === '\n' ? '' : x)), out); i = q[1];
      } else if (c === '<' && s[i + 1] === '<') {
        if (s[i + 2] === '<') { out += '<<<'; i += 3; continue; }
        let j = i + 2, tag = '';
        const strip = s[j] === '-';
        if (strip) j++;
        while (s[j] === ' ' || s[j] === '\t') j++;
        const q = s[j] === "'" || s[j] === '"' ? s[j] : '', plain = !q && s[j] !== '\\';
        if (!plain) j++;
        while (j < s.length && s[j] !== '\n' && (q ? s[j] !== q : /[\w.-]/.test(s[j]))) tag += s[j++];
        if (!tag) { out += '<<'; i += 2; continue; }
        const doc = { tag, strip, plain, at: -1 };
        if (SHELL_IN.test(out.slice(-200))) { doc.at = nested.length; nested.push(''); out += ' ' + MARK + doc.at; }
        docs.push(doc); out += ' '; i = q ? j + 1 : j;
      } else if (c === '\n' && docs.length) {
        out += '\n'; i++;
        for (const d of docs) {
          let j = i, end = -1;
          while (j <= s.length && end < 0) {
            const k = s.indexOf('\n', j), stop = k < 0 ? s.length : k;
            const line = s.slice(j, stop).replace(/\r$/, '');
            if ((d.strip ? line.replace(/^\t+/, '') : line) === d.tag) { end = j; j = stop; } else j = stop + 1;
          }
          if (d.at >= 0) nested[d.at] = end < 0 ? s.slice(i) : s.slice(i, end);
          if (end < 0) break; // never closed: read the rest as commands
          if (d.plain) quoted(s.slice(i, end), 0, false, depth + 1); // its $(…) do run
          i = j;
        }
        docs = [];
      } else {
        const d = dollar(s, i, depth);
        if (d) { out += d[0]; i = d[1]; continue; }
        if (sub && c === '(') open++;
        if (sub && c === ')') { if (!open) return [out, i + 1]; open--; }
        out += c; i++;
      }
    }
    return [out, i];
  };
  const main = code(cmd.split(MARK).join(''), 0, false, 0)[0];
  return { parts: [main, ...subs], nested };
}
// The command line as one text without its quoted text, for the checks that use a pattern.
const structural = (cmd) => scan(cmd).parts.join('\n').replace(/\u0001\d+/g, "''");

// Drops NAME=value, shell keywords and wrappers (sudo -u x, timeout 5, xargs -n 1) before a command.
function unwrap(w, set) {
  while (w.length) {
    const m = w[0].match(/^(\w+)=(.*)$/), name = base(w[0]);
    if (m) { set[m[1]] = m[2] && !/[$`*?~\\]/.test(m[2]) && m[2] !== "''" ? m[2] : null; w.shift(); continue; }
    if (KEYWORDS.has(w[0])) { w.shift(); continue; }
    if (!Object.hasOwn(WRAPPERS, name) || (name === 'command' && /^-[vV]$/.test(w[1] || ''))) return;
    w.shift();
    while (w.length && w[0].startsWith('-')) {
      const o = w.shift();
      if (o === '--') break;
      if (LONG_VALUE.has(o) || (o.length === 2 && WRAPPERS[name].includes(o[1]))) w.shift();
    }
    for (let k = OPERANDS[name] || 0; k > 0; k--) w.shift();
  }
}
// Split into simple commands; follow `cd DIR` so later git calls use the right repo.
function commands(cmd, cwd, known = {}) {
  const out = [], { parts, nested } = scan(cmd);
  let dir = cwd;
  const vars = { ...known }; // NAME=value set earlier on the same command line (plain values only)
  parts.forEach((part, n) => {
    const start = dir;
    for (const seg of part.split(SPLIT)) {
      const w = seg.trim().split(/\s+/).filter(Boolean), set = {};
      if (w[0] === 'export' && /^\w+=/.test(w[1] || '')) w.shift();
      unwrap(w, set);
      // a shell keeps NAME=value only when no command follows it on the same segment
      if (!w.length) { for (const [k, v] of Object.entries(set)) if (v === null) delete vars[k]; else vars[k] = v; continue; }
      if (w[0] === 'cd' && w[1]) { dir = path.resolve(dir, w[1].replace(/^~(?=\/|$)/, HOME)); continue; }
      const runs = [];
      const words = w.map((x) => x.replace(/\u0001(\d+)/g, (m, k) => { runs.push(nested[k]); return "''"; }));
      out.push({ w: words, dir, vars: { ...vars }, runs });
    }
    if (n) dir = start; // a cd inside $(…) ends with it
  });
  return out;
}
const base = (w0) => w0.split('/').pop();
const subVars = (x, vars) => x.replace(/\$\{(\w+)\}|\$(\w+)/g, (m, a, b) => vars?.[a || b] ?? m);
// commands that run the rest of their words in a container or on another computer
const CONTAINERS = new Set(['docker', 'docker-compose', 'podman', 'kubectl', 'offload']);
const expand = (p, dir) => norm(path.resolve(dir, p.replace(/^~(?=\/|$)/, HOME)));

// git: skip global options; returns { sub, args, dir } or null.
function gitCall({ w, dir }) {
  if (base(w[0]) !== 'git') return null;
  let i = 1, d = dir;
  while (i < w.length && w[i].startsWith('-')) {
    if (w[i] === '-C' && w[i + 1]) { d = path.resolve(d, w[i + 1]); i += 2; }
    else if (['-c', '--git-dir', '--work-tree', '--namespace'].includes(w[i])) i += 2;
    else i++;
  }
  return { sub: w[i], args: w.slice(i + 1), dir: d };
}
// Force-push and --all/--mirror are blocked (rule E07). Plain pushes to main are allowed (owner, 2026-11-18).
function gitPush(c) {
  const g = gitCall(c);
  if (!g || g.sub !== 'push') return null;
  if (g.args.some((a) => /^--force(-with-lease|-if-includes)?(=|$)/.test(a) || /^-[a-zA-Z]*f[a-zA-Z]*$/.test(a) || /^\+/.test(a))) return deny('force-push is blocked (rule E07)');
  if (g.args.some((a) => a === '--all' || a === '--mirror')) return deny('push --all/--mirror is blocked (rule E07)');
  return null;
}
// Syncthing conflict copies (*.sync-conflict-*) never go into git: block git add/commit that would stage one.
function syncConflict(c) {
  const g = gitCall(c);
  if (!g || (g.sub !== 'add' && g.sub !== 'commit')) return null;
  const { sub, args, dir: d } = g;
  const why = 'a *.sync-conflict-* file would be committed; merge it by hand and delete it first';
  if (args.some((a) => /sync-conflict/i.test(a))) return deny(why);
  const broad = sub === 'add' ? args.some((a) => ['-A', '--all', '.', '-u', '--update', ':/'].includes(a) || /\*/.test(a))
    : args.some((a) => /^-[a-zA-Z]*a[a-zA-Z]*$/.test(a) || a === '--all');
  const staged = git(d, 'diff', '--cached', '--name-only').out;
  if (sub === 'commit' && /sync-conflict/i.test(staged)) return deny(why);
  if (broad && /sync-conflict/i.test(git(d, 'status', '--porcelain', '--untracked-files=all').out)) return deny(why);
  return null;
}
// Commands that can destroy uncommitted or unpushed work always ask first.
function destructive(c) {
  const g = gitCall(c);
  if (g) {
    const a = g.args;
    const flag = (re) => a.some((x) => re.test(x));
    if (g.sub === 'reset' && a.includes('--hard')) return ask('git reset --hard discards uncommitted work');
    if (g.sub === 'clean' && !flag(/^(-[a-zA-Z]*n[a-zA-Z]*|--dry-run)$/)) return ask('git clean deletes untracked files');
    if (g.sub === 'stash' && ['drop', 'clear'].includes(a[0])) return ask(`git stash ${a[0]} deletes stashed work`);
    if (g.sub === 'branch' && (flag(/^-[a-zA-Z]*D[a-zA-Z]*$/) || (flag(/^(-d|--delete)$/) && flag(/^(-f|--force)$/)))) return ask('git branch -D deletes an unmerged branch');
    if (g.sub === 'checkout' && (a.includes('--') || a.includes('.') || flag(/^(-f|--force)$/))) {
      // `-- <paths>` / `<ref> -- <paths>` / `.`: ask only when a named path has uncommitted changes
      const k = a.indexOf('--');
      const paths = k >= 0 ? a.slice(k + 1) : a.includes('.') && !flag(/^(-f|--force)$/) ? ['.'] : null;
      if (paths && paths.length && !paths.some((x) => x.startsWith('-') || x === ':/' || /[$`]/.test(x))) {
        const st = git(g.dir, 'status', '--porcelain', '--untracked-files=no', '--', ...paths);
        if (st.code === 0 && !st.out) return null;
      }
      return ask('git checkout over files discards uncommitted work');
    }
    if (g.sub === 'checkout' && flag(/^-B$/)) return ask('git checkout -B moves an existing branch and can lose its commits');
    if (g.sub === 'switch' && flag(/^(-f|--force|--discard-changes|-C|--force-create)$/)) return ask('git switch with this option discards uncommitted work or moves a branch');
    if (g.sub === 'restore' && !(a.includes('--staged') && !a.includes('--worktree'))) return ask('git restore discards uncommitted work');
    if (g.sub === 'worktree' && a[0] === 'remove' && flag(/^(-f|--force)$/)) {
      // ask only when the worktree is dirty or its branch has commits no remote has
      const wt = a.slice(1).find((x) => !x.startsWith('-'));
      const dir = wt ? path.resolve(g.dir, wt.replace(/^~(?=\/|$)/, HOME)) : null;
      if (dir && fs.existsSync(dir) && !/[$`]/.test(wt)) {
        const st = git(dir, 'status', '--porcelain', '--untracked-files=all');
        const un = git(dir, 'rev-list', '--count', 'HEAD', '--not', '--remotes');
        if (st.code === 0 && !st.out && un.code === 0 && un.out === '0') return null;
      }
      return ask('git worktree remove --force discards uncommitted work');
    }
    return null;
  }
  if (base(c.w[0]) === 'rm' && c.w.slice(1).some((x) => /^-[a-zA-Z]*[rR][a-zA-Z]*$/.test(x) || x === '--recursive')) {
    const safe = R.rmSafeTargets ? rx(R.rmSafeTargets) : null;
    const sub = (x) => x.replace(/\$\{(\w+)\}|\$(\w+)/g, (m, n1, n2) => c.vars?.[n1 || n2] ?? m);
    const risky = c.w.slice(1).filter((x) => !x.startsWith('-')).map(sub).find((t) => {
      if (/^(\.|\.\.|\*|~|\/)$/.test(t) || /(^|\/)\.\.(\/|$)/.test(t) || /(^|\/)\.git(\/|$)/.test(t)) return true;
      const abs = expand(t, c.dir);
      if (safe && safe.test(abs)) return false;
      return /\$/.test(t) || !abs.startsWith(norm(c.dir) + '/');
    });
    if (risky) return ask(`rm -r of ${risky} is outside the working folder or a rebuildable folder`);
  }
  return null;
}
// Reading a secret file: the files a command reads are checked, not its text (a search for ".env" is fine).
const READERS = new Set(['cat', 'less', 'more', 'head', 'tail', 'bat', 'nl', 'strings', 'xxd', 'od', 'grep', 'egrep', 'fgrep', 'rg', 'ag', 'awk', 'sed', 'cp', 'scp', 'rsync', 'source', '.', 'base64', 'open', 'code', 'jq', 'yq', 'cut', 'sort', 'diff', 'vi', 'vim', 'nano', 'tac', 'rev', 'paste', 'column', 'fold', 'comm', 'join']);
const PATTERN_FIRST = new Set(['grep', 'egrep', 'fgrep', 'rg', 'ag', 'awk', 'sed', 'jq', 'yq']);
function secretRead({ w, dir }) {
  const files = [];
  // input redirects count for every command
  w.forEach((x, k) => {
    if (x === '<' && w[k + 1]) files.push(w[k + 1]);
    else if (/^<[^<(]/.test(x)) files.push(x.slice(1));
  });
  const cmd = base(w[0]);
  if (READERS.has(cmd)) {
    let skipPattern = PATTERN_FIRST.has(cmd);
    for (let k = 1; k < w.length; k++) {
      const x = w[k];
      if (x === '<' ) { k++; continue; }
      if (['-e', '--regexp', '-f', '--file', '-g', '--glob', '-t', '--type', '-A', '-B', '-C', '-m', '-n', '-c'].includes(x) && PATTERN_FIRST.has(cmd) && cmd !== 'sed') { if (x === '-e' || x === '--regexp') skipPattern = false; if (['-e', '--regexp', '-f', '--file', '-g', '--glob', '-t', '--type', '-A', '-B', '-C', '-m'].includes(x)) k++; continue; }
      if (cmd === 'sed' && (x === '-e' || x === '-f')) { skipPattern = false; k++; continue; }
      if (x.startsWith('-') || x.startsWith('<')) continue;
      if (skipPattern) { skipPattern = false; continue; }
      files.push(x);
    }
  }
  // git show REF:FILE prints that file
  const g = gitCall({ w, dir });
  if (g && ['show', 'cat-file'].includes(g.sub)) for (const x of g.args) if (x.includes(':')) files.push(x.slice(x.indexOf(':') + 1));
  for (const f of files) {
    // .env* and .env.* read .env files too
    const why = secretWhy(expand(f, dir)) || (/[*?]$/.test(f) && secretWhy(expand(f.replace(/[.*?]+$/, ''), dir)));
    if (why) return deny(why);
  }
  return null;
}
// Dumping the whole environment prints every secret in it. A named variable (printenv HOME) is fine.
function envDump(cmd) {
  for (const seg of structural(cmd).split(SPLIT)) {
    if (/^(printenv|env|set|export\s+-p|declare\s+-x)$/.test(seg.trim())) return deny('dumping the whole environment is blocked; it may contain secrets (rule E10)');
  }
  return null;
}

// bench site commands. Protected sites: nothing but a backup (which asks). Migrate: dev sites only, and
// pre-approved without a backup (owner, 2026-12-15: dev sites hold no real data). Dev-site backup and run-tests too.
const SITE_WRITES = new Set(['execute', 'console', 'mariadb', 'postgres', 'set-config', 'set-admin-password', 'install-app', 'uninstall-app', 'remove-from-installed-apps', 'run-patch', 'import-doc', 'data-import', 'clear-cache', 'clear-website-cache', 'reload-doc', 'reload-doctype', 'partial-restore', 'trim-database', 'trim-tables', 'run-tests', 'run-ui-tests', 'migrate', 'reinstall', 'restore', 'drop-site']);
function benchSite({ w, vars }, cfg) {
  const inside = CONTAINERS.has(base(w[0])) && w.some((x) => ['exec', 'run', '--'].includes(x));
  if (inside) w = w.slice(Math.max(0, w.findLastIndex((x) => base(x) === 'bench')));
  if (base(w[0]) !== 'bench') return null;
  w = w.map((x) => subVars(x, vars)).flatMap((x) => (x.startsWith('--site=') ? ['--site', x.slice(7)] : [x]));
  if (localConfigBroken()) return ask('foreman.local.json is not valid JSON, so the protected sites are unknown; repair it first (rule E28)');
  const prot = protectedSites(cfg);
  const si = w.indexOf('--site');
  const site = si >= 0 ? w[si + 1] : null;
  const sub = w.filter((x, k) => !x.startsWith('-') && k > 0 && k !== si + 1)[0];
  const hit = w.find((x) => prot.some((p) => p.toLowerCase() === x.toLowerCase()));
  if (hit) return sub === 'backup' ? ask(`backup of the protected site ${hit} (rule E28)`) : deny(`${hit} is a protected site (real data); no bench command may touch it (rule E28)`);
  if (site === 'all' && prot.length && sub !== 'backup') return deny(`--site all includes the protected site ${prot[0]}; name the site (rule E28)`);
  const isDev = isDevSite(site, cfg);
  if (sub === 'migrate') {
    if (!site) return ask('bench migrate without --site runs on the default site or every site; name the site');
    if (/[$%]/.test(site)) return deny(`write the site name in the command itself; the guard cannot see what ${site} holds`);
    if (isClientSite(site, cfg)) return ask(`${site} holds client data; a migrate needs your yes (rules E28, F22)`);
    if (!isDev) return deny(`migrate on non-dev site ${site} is blocked (rule F22)`);
    return inside ? null : { decision: 'allow', reason: `Foreman: migrate on dev site ${site}.` };
  }
  if (isDev && !inside && ['backup', 'run-tests'].includes(sub)) return { decision: 'allow', reason: `Foreman: ${sub} on dev site ${site}.` };
  if (site && !isDev && SITE_WRITES.has(sub)) return ask(`bench ${sub} on non-dev site ${site}`);
  return null;
}
// Drop, restore, reinstall and a migrate inside a nested shell run unasked when every such bench call names a
// local dev site (owner, 2026-12-23). A remote or container shell still asks, and so does a site recorded as `keep`.
function devBenchOnly(cmd, verbs, cwd, cfg) {
  if (/(^|[\s;&|(])(ssh|docker|kubectl|offload)\s/.test(cmd)) return false;
  const named = (cmd.match(new RegExp(`(^|[\\s"'])(${verbs})(?=$|[\\s"';&|)])`, 'g')) || []).length;
  const verb = new RegExp(`^(${verbs})$`);
  let seen = 0;
  for (const c of commands(cmd.replace(/["']/g, ' '), cwd)) {
    const w = c.w.map((x) => subVars(x, c.vars)).flatMap((x) => (x.startsWith('--site=') ? ['--site', x.slice(7)] : [x]));
    const b = w.findIndex((x) => base(x) === 'bench');
    const k = b < 0 ? -1 : w.findIndex((x, i) => i > b && verb.test(x));
    if (k < 0) continue;
    const si = w.indexOf('--site');
    const site = w[k] === 'drop-site' ? w.slice(k + 1).find((x) => !x.startsWith('-')) : si >= 0 ? w[si + 1] : null;
    if (!site || /[$`%]/.test(site) || !isDevSite(site, cfg) || (verbs !== 'migrate' && siteRecord(site, cfg)?.kind === 'keep')) return false;
    seen++;
  }
  return seen > 0 && seen >= named;
}
// cp and rsync only read their sources, so a backup may be copied out of a protected site: [the target], or null when
// the command can change a source, or when the target cannot be told from the words.
function copyTarget(cmd, words) {
  if (!['cp', 'rsync'].includes(cmd)) return null;
  const w = words.slice(1).filter((x) => !/^(\d|&)?>(&\d|\/dev\/null)$/.test(x)), flags = w.filter((x) => /^-/.test(x)), to = w.filter((x) => !/^-/.test(x));
  if (to.length < 2 || w.some((x) => /[<>]/.test(x)) || /[$`]/.test(to.at(-1)) || /^-/.test(w.at(-1))) return null;
  if (flags.some((x) => (cmd === 'cp' ? /^-\w*[lst]|^--(link|symbolic|target|reflink)/ : /^--(remove-s|backup|write|log-file|partial-dir|temp-dir|only-write)|^-\w*[bT]/).test(x))) return null;
  return [to.at(-1)];
}
// Shell commands that change files under a protected site's folder.
const FILE_VERBS = new Set(['rm', 'mv', 'cp', 'truncate', 'chmod', 'chown', 'tar', 'rsync', 'mysql', 'mariadb', 'psql', 'mysqldump', 'tee', 'dd', 'ln', 'unlink', 'rmdir', 'shred']);
function protectedFiles({ w, dir, vars }, cfg) {
  const cmd = base(w[0]), prot = protectedSites(cfg);
  if (!prot.length) return null;
  const words = w.map((x) => subVars(x, vars));
  const writes = FILE_VERBS.has(cmd) || (cmd === 'find' && words.some((x) => /^-(delete|exec|execdir|ok)$/.test(x))) || (['sed', 'perl'].includes(cmd) && words.some((x) => /^-\w*i/.test(x) || x.startsWith('--in-place')));
  // a redirect writes its target whatever the command is
  const targets = [...words.join(' ').matchAll(/>\|?\s*([^\s<>]+)/g)].map((m) => m[1]);
  const files = copyTarget(cmd, words) || (writes ? words.slice(1) : targets);
  if (!files.length) return null;
  const hit = protectedIn(files.join(' '), cfg) || prot.find((s) => files.some((x) => coversSite(expand(x, dir), s)));
  return hit ? deny(`${hit} is a protected site (real data); this command changes its files (rule E28)`) : null;
}
// sites, sites/* or sites/real*: true when that bench folder really holds the site
function coversSite(abs, site) {
  const m = abs.match(/^(.*\/sites)(?:\/([^/]*))?(?:\/|$)/);
  if (!m || (m[2] && !/[*?[]/.test(m[2])) || !fs.existsSync(path.join(m[1], site))) return false;
  if (!m[2]) return true;
  return new RegExp('^' + m[2].replace(/\[[^\]]*\]/g, '?').replace(/[.+^$(){}|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i').test(site);
}

// Rule E08: a deploy runs unasked only with a key file in the project folder and a fresh gate pass.
// Key files are found by name; they are never opened.
export function deployReady(cwd) {
  const D = R.deploy || {};
  const top = git(cwd, 'rev-parse', '--show-toplevel').out;
  if (!top) return { ok: false, why: 'not inside a git repo' };
  const name = rx(D.keyName || '^$');
  const key = (D.keyDirs || ['']).some((d) => { try { return fs.readdirSync(path.join(top, d)).some((f) => name.test(f) && !/\.pub$/i.test(f)); } catch { return false; } });
  if (!key) return { ok: false, why: 'no SSH key file in the project folder' };
  const stamp = readJSON(path.join(git(cwd, 'rev-parse', '--absolute-git-dir').out, 'kit-gate-pass'), null);
  if (!stamp?.head) return { ok: false, why: 'no gate pass recorded; run node <kit>/scripts/gate.mjs' };
  if (stamp.head !== git(cwd, 'rev-parse', 'HEAD').out) return { ok: false, why: 'the gate passed on another commit; run it again' };
  if (stamp.derived) return { ok: false, why: 'this repo declares no gate of its own; write one with gate.mjs --init' };
  const limit = D.gateFreshMinutes ?? 120;
  if (Date.now() - Date.parse(stamp.at) > limit * 60e3) return { ok: false, why: `the gate pass is older than ${limit} minutes; run it again` };
  if (git(cwd, 'status', '--porcelain', '--untracked-files=no').out) return { ok: false, why: 'uncommitted changes since the gate passed' };
  return { ok: true };
}

// Local development runs unasked (owner, 2026-12-15). `s` is one simple command, `plain` the whole command line.
// Anything remote, shared, or that deletes stored data still asks.
function localDev(kind, s, plain, cwd, cfg) {
  if (kind === 'docker') {
    if (/\bDOCKER_(HOST|CONTEXT)=/.test(plain) || /^(tcp|ssh):/.test(process.env.DOCKER_HOST || '') || /\bdocker\s+(-H|--host|-c|--context)\b/.test(s)) return false;
    if (/\s(-[a-z]*v[a-z]*|--volumes)(=|\s|$)/.test(s.replace(/^.*?\b(stop|kill|rm|down)\b/, ''))) return false;
    return /\bdocker\s+(stop|kill|rm)\b/.test(s) || /\bdocker[\s-]compose\b.*\b(down|rm)\b/.test(s);
  }
  if (kind === 'offload') return !/--workspace\b/.test(s);
  if (kind === 'k8s') {
    const ns = (s.match(/(?:^|\s)(?:-n|--namespace)(?:=|\s+)(\S+)/) || [])[1];
    if (!ns || !(cfg.devNamespaces || []).includes(ns) || /\s(-A|--all-namespaces)\b/.test(s)) return false;
    // cluster-wide objects ignore the namespace; a volume claim holds data
    return !/\b(drain|cordon|uncordon)\b|[\s,](no|nodes?|ns|namespaces?|pv|persistentvolumes?|pvc|persistentvolumeclaims?|crds?|customresourcedefinitions?|clusterroles?|clusterrolebindings?|storageclass(es)?)([\s,/]|$)/i.test(s.replace(/(^|\s)(-n|--namespace)(=|\s+)\S+/, ' '));
  }
  if (kind === 'dev-dependency') {
    if (/\s(-g|--global)\b/.test(s)) return false;
    return /\b(npm|pnpm|yarn|bun)\b.*\s(-D|--save-dev|--dev)(\s|$)/.test(s) || /\bbun\s+add\b.*\s-d(\s|$)/.test(s) || /\b(cargo|uv)\s+add\b.*\s--dev(\s|$)/.test(s) || /\b(uv|poetry)\s+add\b.*\s--group(=|\s+)dev(\s|$)/.test(s);
  }
  if (kind === 'medusa') {
    const url = (plain.match(/\bDATABASE_URL=(\S+)/) || [])[1] || process.env.DATABASE_URL;
    if (url) return /^\w+:\/\/([^@/]*@)?(localhost|127\.0\.0\.1|\[::1\])([:/]|$)/.test(url);
    return (cfg.localDatabases || []).includes(path.basename(git(cwd, 'rev-parse', '--show-toplevel').out || cwd));
  }
  return false;
}

// depth and vars: for text that a nested shell runs; inside: that shell is in a container
function bash(cmd, cwd, cfg, depth = 0, vars = {}, inside = false) {
  if (depth > 4) return ask('too many shells inside each other to check');
  const raw = REEVAL.test(structural(cmd)) || SHELL_DOC.test(cmd);
  const dump = envDump(cmd);
  if (dump) return dump;
  if (raw) {
    for (const r of R.secretRaw || []) if (rx(r.re).test(cmd)) return deny(r.why);
    for (const r of R.gitPushRaw || []) if (rx(r.re).test(cmd)) return deny(r.why);
    const hit = protectedIn(cmd, cfg);
    if (hit && /\bbench\b/.test(cmd)) return deny(`${hit} is a protected site (real data); no bench command may touch it (rule E28)`);
  }
  let allow = null, wait = null;
  const cmds = commands(cmd, cwd, vars);
  for (const c of cmds) {
    let d = secretRead(c) || gitPush(c) || syncConflict(c) || benchSite(c, cfg) || protectedFiles(c, cfg) || (inside ? null : destructive(c));
    for (const text of c.runs) {
      if (d && d.decision === 'deny') break;
      const n = bash(text, c.dir, cfg, depth + 1, c.vars, inside || CONTAINERS.has(base(c.w[0])) || base(c.w[0]) === 'ssh');
      if (n && n.decision !== 'allow' && (n.decision === 'deny' || !d || d.decision === 'allow')) d = n;
    }
    if (d && d.decision === 'deny') return d;
    if (d && d.decision === 'ask') wait = wait || d;
    if (d && d.decision === 'allow') allow = allow || d;
  }
  if (wait) return wait;
  if (raw && /\bbench\b[^;&|\n]*\bmigrate\b/.test(cmd) && !devBenchOnly(cmd, 'migrate', cwd, cfg)) return ask('bench migrate inside a nested shell; check the site');
  if (/\b(psql|mysql|mariadb|mysqladmin)\b/.test(structural(cmd)) && /\bdrop\s+(database|schema)\b/i.test(cmd)) return ask('database drop needs your yes (rule E28)');
  if (/NODE_ENV=production[^;&|\n]*medusa\s+db:(migrate|sync)|medusa\s+db:(migrate|sync)[^;&|\n]*--production/.test(cmd)) return deny('production Medusa migrations are blocked (rule E28)');
  // a remote command is quoted text: for ssh, check the whole command, quotes included
  const plain = structural(cmd);
  const text = /(^|[\s;&|(])ssh\s/.test(plain) ? cmd : plain;
  const dep = R.deploy?.re && rx(R.deploy.re).test(text) ? deployReady(cwd) : null;
  // database, publish and infrastructure asks win over a ready deploy
  for (const r of R.bashAsk || []) {
    if (!rx(r.re).test(text) || (inside && r.local === 'dev-dependency')) continue;
    if (r.local === 'bench') {
      if (devBenchOnly(cmd, 'drop-site|restore|reinstall', cwd, cfg)) continue;
    } else if (r.local && !raw && text === plain) {
      const own = cmds.filter((c) => rx(r.re).test(c.w.join(' ')));
      if (own.length && own.every((c) => localDev(r.local, c.w.join(' '), plain, c.dir, cfg))) continue;
    }
    return ask(r.why);
  }
  if (dep && !dep.ok) return ask(`a deploy needs your yes here: ${dep.why} (rule E08)`);
  if (!dep) for (const p of cfg.prodPatterns || []) if (rx(p).test(cmd)) return ask(`touches a production target (${p})`);
  // pre-approve only a single plain command, never one chained with others
  return allow && cmds.length === 1 && !raw ? allow : null;
}

// After a worker run: files the unit changed or committed outside owns.txt, however they were written.
// The edit hook only sees Edit and Write; a Bash or python write reaches this check.
export function strayFiles(wt, base) {
  const owned = lines(path.join(wt, '.claude', 'owns.txt')).filter((l) => !l.startsWith('contract:'));
  const contracts = lines(path.join(wt, '.claude', 'owns.txt')).filter((l) => l.startsWith('contract:')).map((l) => l.slice(9).trim());
  const list = (...a) => git(wt, '-c', 'core.quotePath=false', ...a).out.split('\n').filter(Boolean);
  const changed = new Set([...list('diff', '--name-only', '--no-renames', base), ...list('ls-files', '--others', '--exclude-standard')]);
  return [...changed].filter((f) => f !== '.claude/owns.txt' && !f.startsWith('.claude/tasks/')
    && (contracts.some((c) => globToRegex(c).test(f)) || !owned.some((o) => globToRegex(o).test(f)))).sort();
}

function edit(abs, cwd) {
  const top = norm(git(path.dirname(abs), 'rev-parse', '--show-toplevel').out || cwd);
  const rel = abs.startsWith(top + '/') ? abs.slice(top.length + 1) : abs;
  for (const g of R.alwaysVendored || []) if (globToRegex(g).test(abs)) return deny(`${rel} is vendored/generated; never edit it (rule E09)`);
  const vend = findUp(path.dirname(abs), '.claude/vendored.txt');
  if (vend) {
    const root = norm(path.dirname(path.dirname(vend)));
    const r2 = abs.startsWith(root + '/') ? abs.slice(root.length + 1) : abs;
    for (const line of lines(vend)) if (globToRegex(line).test(r2)) return deny(`${r2} is vendored (${line}); never edit it (rule E09)`);
  }
  // worker sessions: owns.txt at the worktree root limits edits
  const owns = path.join(top, '.claude', 'owns.txt');
  if (fs.existsSync(owns)) {
    const L = lines(owns);
    const contracts = L.filter((l) => l.startsWith('contract:')).map((l) => l.slice(9).trim());
    const owned = L.filter((l) => !l.startsWith('contract:'));
    if (contracts.some((g) => globToRegex(g).test(rel))) return deny(`${rel} is a contract file; workers never edit contracts`);
    if (rel.startsWith('.claude/tasks/')) return null; // status and questions
    if (!owned.some((g) => globToRegex(g).test(rel))) return deny(`${rel} is outside this unit's owned files (.claude/owns.txt); write a question instead`);
  }
  return null;
}

const lines = (f) => readText(f).split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const deny = (why) => ({ decision: 'deny', reason: `Foreman: ${why}. If this block is wrong, tell the user and wait; do not work around it.` });
const ask = (why) => ({ decision: 'ask', reason: `Foreman: ${why}. If this block is wrong, tell the user and wait; do not work around it.` });
export const _home = HOME;
