# Rules audit: baseline (2026-12-20)

Read this before you audit. Do not run these checks again.

## Doctor
```
ok   kit v3.0.7; newest release on GitHub: v1.6.6
ok   hook and script tests: 529/529 tests passed
ok   skills match the master list
ok   plugin foreman@foreman installed
ok   plugin cache v3.0.7 matches kit v3.0.7
ok   claude CLI login: claude.ai
ok   models: haiku, sonnet, opus, fable; effort low..max; remap {"fable":"opus"}
ok   routing.json: every route, floor, ladder step and agent has a known model and effort
ok   gh login: suparikoli; push access to https://git.po5.in/mithtech/mithtech-claude-kit: no (lessons are saved locally until an account with access is active)
ok   git identity: Manoj <181...@users.noreply.github.com>
ok   RULES.md and skill rule blocks in sync
ok   global CLAUDE.md has the kit block
ok   hook command: foreman-hook
ok   git ship alias points at this kit
ok   no old kit jobs
instructions: 6 problems (Repeat 2, Too long 4); see Foreman, Instructions
conflicts: 0 found (report only; fix them in Foreman, Instructions)
```
## Wording (ste.mjs)
```
kit/rules/: 98 bullets, 21 sentence(s) to fix
  34 words (max 20): M (one feature): get one approval for a mini pack: every point of the request, scope in and out, placement, da
  passive: Build only what was approved.
  25 words (max 20): Put reusable changes in the generic app behind a setting with the user's pick as default, and the rest in that
  23 words (max 20): Edit only your files; never stash, reset or switch branch in a shared checkout; pull and read the other side b
  31 words (max 20): Deploy without asking only when the project's SSH key is in its folder and X has a fresh pass on this commit; 
  29 words (max 20), passive: Done means: the gate passes, every approved requirement is built and tested with no stub or mock in shipped co
  26 words (max 20): Write 3 or more points as ASD-STE100 bullets: one idea, active voice, one term per meaning, at most 20 words p
  24 words (max 20): Then build without more design questions: accessibility, light and dark, and mobile are your job, so check the
  30 words (max 20): Apply E03 with: only that customer's Custom Fields, Property Setters, print formats, workspaces, fixtures and 
  34 words (max 20): Apply E01 with these owners: Company, Customer, Supplier, Item, Item Group, UOM, Price List, Employee, Address
  passive: Create a DocType only when nothing can be extended.
  33 words (max 25): Before production, package the ones this task made in the owning app: fields in fixtures (F13) or install and 
  passive: Keep a generic app on a feature branch until every requirement ID in its approved spec is built and tested.
  31 words (max 20): Apply E03 in this order: the module or plugin that owns the domain, a generic mithusa- plugin, then the custom
  21 words (max 20): Extend core, never fork it: module links, workflow hooks and steps, subscribers, src/api routes, admin widgets
  21 words (max 20): Run release gates on a fresh private copy; the approved plan names that copy, and its approval is the E28 yes.
  24 words (max 20): Order of test runs: the worker tests its changed files, a merge gets the affected tests, and the whole batch g
  22 words (max 20): Workers commit early, run their tests in the foreground before ending a turn, and resume their own session aft
  26 words (max 20): Start parallel sessions only for large parts that share no files: at most 3 at once, each in its own worktree,
  21 words (max 20): At program start, send the TonalDepth session a table of every part the program needs, so it flags missing par
  28 words (max 20): Use MiniMax for every creative and marketing task except speech: copy, scripts, images, video, music, SEO and 
kit/skills/consolidate/SKILL.md: 8 bullets, 5 sentence(s) to fix
  27 words (max 25): It lists the target branch, this checkout, worktrees, other clones of the repo on this computer, sessions by r
  27 words (max 25): Finish: message each open session listed (X; match its folder to the table) to finish, commit and report; fini
  passive: A branch that fails and cannot be fixed stays unmerged, with its session and worktree.
  passive: STATUS.md: update Now and Next with what merged and what was left, and commit.
  26 words (max 25): It runs the gate, writes the gate line into the last commit, pushes the target to its upstream only, deletes m
kit/skills/creative/SKILL.md: 3 bullets, 0 sentence(s) to fix
kit/skills/enterprise-core/SKILL.md: 0 bullets, 0 sentence(s) to fix
kit/skills/frappe-dev/SKILL.md: 8 bullets, 1 sentence(s) to fix
  passive: Exit 4 means a full migrate is needed.
kit/skills/medusa-dev/SKILL.md: 7 bullets, 1 sentence(s) to fix
  21 words (max 20): Grep the catalogue for our plugins: X (reviews, wallet, GST, marketing, pages, social auth, payments, communic
kit/skills/nextjs-js/SKILL.md: 3 bullets, 0 sentence(s) to fix
kit/skills/orchestrate/SKILL.md: 34 bullets, 9 sentence(s) to fix
  22 words (max 20): Confirm the points first: list every point, then scope in and out, placement, assumptions and done when, and a
  27 words (max 25): The user approves the whole program once, on the review page: run X in the background from the project root an
  28 words (max 25): When the program stops to wait for the user's approval or answer, send one PushNotification (X), so a user awa
  30 words (max 20): Visible session: units on a X route (money, permissions, security, sync), units that hold user decisions, long
  34 words (max 20): Call X with the wave name, then send all visible units in one message, with X and a short prompt: the brief's 
  22 words (max 20): worker.mjs pauses a unit at 150% of its token estimate, unless X exists or the local config lists the repo in 
  24 words (max 20): For each finished unit: run X in its worktree, and the checker agent when P09 asks for it (a visible session f
  passive: After the last unit: run the full gate once and report in at most 3 lines what merged and what is left.
  30 words (max 20): Ask once, at the end: "Remove the merged units' worktrees, branches and sessions?" After a yes, delete the idl
kit/skills/other-stack/SKILL.md: 4 bullets, 0 sentence(s) to fix
kit/skills/rust-dev/SKILL.md: 4 bullets, 0 sentence(s) to fix
kit/skills/suggest/SKILL.md: 8 bullets, 0 sentence(s) to fix
kit/skills/tidy/SKILL.md: 12 bullets, 3 sentence(s) to fix
  passive: Do only what was approved, then run the script again and report what is left.
  30 words (max 25): After the yes, send the approved ids to X on standard input; the script removes only merged branches, clean wo
  passive: lessons: lessons waiting to be sent, and near-duplicates in the kit repo.
kit/skills/ui/SKILL.md: 0 bullets, 0 sentence(s) to fix
```
## Stale names (grep mithtech:, mithtech-kit, mithtech-claude-kit, ~/foreman; CHANGELOG excluded)
```
kit/scripts/clean-install.mjs:5:// Options: --dir <folder> (default ~/foreman), --repo <git address>, --no-tools (skip the developer tools).
kit/scripts/clean-install.mjs:19:const NAMES = ['mithtech-kit', 'foreman']; // marker and file prefixes, old and current
kit/scripts/clean-install.mjs:20:const PLUGINS = { 'mithtech@mithtech-kit': 'mithtech-kit', 'foreman@foreman': 'foreman' };
kit/scripts/clean-install.mjs:21:const LEFTOVERS = ['mithtech-livesync.lock', 'mithtech-livesync.state.json', 'mithtech-livesync.log', 'mithtech-livesync.err.log', 'mithtech-kit-stignore.log', 'foreman-stignore.log'];
kit/scripts/clean-install.mjs:84:  const known = [cfg.kitPath, path.join(HOME, 'mithtech-claude-kit'), path.join(HOME, 'mithtech-kit'), path.join(HOME, 'foreman')].filter(Boolean);
kit/scripts/clean-install.mjs:108:  const inKit = (s, sub) => { const c = fwd(s); return folders.some((f) => c.includes(`${f}/kit/${sub}`)) || new RegExp(`(mithtech-kit|mithtech-claude-kit|foreman)/kit/${sub}`).test(c); };
kit/scripts/clean-install.mjs:127:  p.cache = [['mithtech-kit', 'mithtech'], ['foreman', 'foreman']].flatMap(([m, n]) => ls(at('plugins', 'cache', m, n)).map((v) => at('plugins', 'cache', m, n, v)));
kit/foreman/app.js:233:    const f = el('div', 'filters'), pj = choose('Project', st.projects.length ? st.projects : ['(none)'], S.proj || st.projects.find((p) => /(^|\/)(foreman|mithtech-kit)$/.test(p)) || st.projects[0]), tk = choose('Task', ['Frappe feature (DocType change)', 'Screen change', 'Bug fix', 'Money, permissions or data', 'Push to main'], S.task || 'Bug fix');
kit/foreman/app.js:618:    if (e.edit) { b.append(btn('Edit', mode('edit'), true)); if (e.type === 'Rule') b.append(btn('Move', mode('move')), btn('Retire', mode('retire'))); else if (!/^(foreman|mithtech-kit)$/.test(e.project)) b.append(btn('Remove', mode('remove'))); }
kit/install.mjs:217:  text = text.replace(/<!-- mithtech-kit:(project|end)/g, '<!-- foreman:$1'); // blocks written before the rename
kit/install.mjs:473:  for (const d of [localConfig().kitPath, path.join(HOME, 'foreman'), path.join(HOME, 'mithtech-kit')]) { // ~/mithtech-kit: the folder's name before 3.0.3
kit/tests/run.mjs:289:  t('account step: macOS names the Claude app, Cmd+, and a ~ path', /Mac/.test(mac.place) && /Cmd\+,/.test(mac.place) && mac.lines[1].endsWith('node ~/foreman/kit/install.mjs'));
kit/tests/run.mjs:764:    put(cl, 'CLAUDE.md', '# Mine\n- my rule\n\n<!-- mithtech-kit:start -->\nold kit\n<!-- mithtech-kit:end -->\n- my last rule\n');
kit/tests/run.mjs:765:    put(cl, 'mithtech-kit.local.json', JSON.stringify({ devSites: ['a'], protectedSites: ['p.localhost'] }));
kit/tests/run.mjs:766:    put(cl, 'mithtech-kit.manifest.json', JSON.stringify({ backups: [], created: [], added: { allow: ['Bash(kit rule)'], ask: [], deny: [] } }));
kit/tests/run.mjs:767:    put(cl, 'mithtech-kit/programs.json', '{"programs":{}}'); put(cl, 'mithtech-kit-old/20260101-000000/x', '1');
kit/tests/run.mjs:770:    put(cl, 'plugins/installed_plugins.json', JSON.stringify({ plugins: { 'mithtech@mithtech-kit': [{ version: '2.6.1' }] } }));
kit/tests/run.mjs:771:    put(cl, 'plugins/known_marketplaces.json', '{"mithtech-kit":{}}');
kit/tests/run.mjs:772:    put(cl, 'plugins/cache/mithtech-kit/mithtech/2.6.1/x', '1');
kit/tests/run.mjs:774:    put(cl, 'settings.json', JSON.stringify({ model: 'x', enabledPlugins: { 'mithtech@mithtech-kit': true, 'other@x': true }, extraKnownMarketplaces: { 'mithtech-kit': {} }, statusLine: { type: 'command', command: 'node "' + hm + '/mithtech-claude-kit/kit/scripts/statusline.mjs"' }, hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'node "' + hm + '/mithtech-kit/kit/hooks/guard.mjs"' }, { type: 'command', command: 'mine' }] }] }, permissions: { allow: ['Bash(mine)', 'Bash(kit rule)', 'Bash(node ' + hm + '/mithtech-claude-kit/kit/x.mjs)'], deny: ['Read(mine)'] } }));
kit/tests/run.mjs:782:  t('rename: a dry run reports the move and changes nothing', /would move/.test(dry.stdout) && has(cl, 'mithtech-kit.local.json') && !has(cl, 'foreman.local.json') && !has(cl, 'foreman-old', 'x') && text(cl, 'CLAUDE.md').includes('mithtech-kit:start'), dry.stdout + dry.stderr);
kit/tests/run.mjs:784:  t('rename: config and data move to the new names, with a copy', cfg.protectedSites[0] === 'p.localhost' && cfg.devSites[0] === 'a' && has(cl, 'foreman', 'programs.json') && has(cl, 'foreman-old', '20260101-000000', 'x') && !has(cl, 'mithtech-kit') && !has(cl, 'mithtech-kit.local.json') && !has(cl, 'mithtech-kit-old') && fs.readdirSync(path.join(cl, 'foreman-old')).some((d) => has(cl, 'foreman-old', d, 'mithtech-kit.local.json')), r.stdout + r.stderr);
kit/tests/run.mjs:785:  t('rename: one new block, your own lines stay', md.split('<!-- foreman:start -->').length === 2 && !/mithtech-kit:|old kit/.test(md) && /my rule/.test(md) && /my last rule/.test(md), md);
kit/tests/run.mjs:786:  t('rename: the old plugin and marketplace go, other plugins stay', /plugin uninstall mithtech@mithtech-kit/.test(did) && /plugin marketplace remove mithtech-kit/.test(did) && !s.enabledPlugins['mithtech@mithtech-kit'] && s.enabledPlugins['other@x'] && !s.extraKnownMarketplaces?.['mithtech-kit'], did + JSON.stringify(s));
kit/tests/run.mjs:799:    for (const c of ['mithtech-claude-kit', 'used-kit']) spawnSync('git', ['clone', '-q', src, path.join(hm, c)]);
kit/tests/run.mjs:800:    put(hm, 'used-kit/notes.md', 'unsaved'); put(hm, 'mithtech-claude-kit/inbox/pending/l.json', '{}');
kit/tests/run.mjs:801:    const c = JSON.parse(text(cc, 'mithtech-kit.local.json')); put(cc, 'mithtech-kit.local.json', JSON.stringify({ ...c, kitPath: path.join(hm, 'used-kit') }));
kit/tests/run.mjs:808:  t('clean install: the list and "no" change nothing', list.status === 0 && /Nothing was changed/.test(list.stdout) && /plugin mithtech@mithtech-kit/.test(list.stdout) && /skills the kit installed \(1\): ours/.test(list.stdout) && no.status === 1 && snap() === before, list.stdout + list.stderr);
kit/tests/run.mjs:812:  t('clean install: a failed install puts the settings and skills back', fail.status === 1 && text(cc, 'CLAUDE.md').includes('old kit') && /statusline/.test(text(cc, 'settings.json')) && has(cc, 'skills', 'ours') && has(hm, 'mithtech-claude-kit'), fail.stdout + fail.stderr);
kit/tests/run.mjs:814:  t('clean install: old kit out, new kit in', ok.status === 0 && has(cc, 'installed') && has(hm, 'foreman', 'kit') && !has(hm, 'mithtech-claude-kit') && !cs.statusLine && !/old kit/.test(cm) && !has(cc, 'mithtech-livesync.log') && !has(cc, 'skills', 'ours') && !has(cc, 'mithtech-kit.manifest.json') && !cs.enabledPlugins['mithtech@mithtech-kit'] && !JSON.stringify(cs.hooks).includes('guard.mjs'), ok.stdout + ok.stderr);
kit/tests/run.mjs:815:  t('clean install: your own rules, hooks, settings, skills and memories stay', /my rule/.test(cm) && /my last rule/.test(cm) && cs.model === 'x' && cs.enabledPlugins['other@x'] && cs.hooks.PreToolUse[0].hooks[0].command === 'mine' && cs.permissions.allow.join() === 'Bash(mine)' && cs.permissions.deny.join() === 'Read(mine)' && has(cc, 'skills', 'theirs') && has(cc, 'projects', 'p', 'memory', 'm.md') && /devSites/.test(text(cc, 'mithtech-kit.local.json')), cm + JSON.stringify(cs));
kit/tests/run.mjs:816:  t('clean install: unsaved work, unsent lessons and copies are kept', has(hm, 'used-kit', 'notes.md') && has(hm, 'foreman', 'inbox', 'pending', 'l.json') && fs.readdirSync(path.join(cc, 'foreman-old')).some((d) => has(cc, 'foreman-old', d, 'mithtech-claude-kit', 'kit') && has(cc, 'foreman-old', d, 'skills', 'ours')), ok.stdout);
kit/tests/run.mjs:1219:  const clone = path.join(home, 'mithtech-kit'), stub = path.join(clone, 'kit', 'install.mjs');
kit/tests/run.mjs:1231:  t('from-app: a clone in ~/foreman wins over one in the old ~/mithtech-kit', r3.status === 0 && events(r3).at(-1)?.kit === fclone, r3.stdout + r3.stderr);
kit/tests/run.mjs:1236:  fs.mkdirSync(cc, { recursive: true }); fs.writeFileSync(path.join(cc, 'CLAUDE.md'), '- mine\n<!-- mithtech-kit:start -->\nold\n<!-- mithtech-kit:end -->\n');
kit/tests/run.mjs:1239:  t('from-app clean: the list names the old kit and changes nothing', cl?.type === 'clean-list' && cl.ok && /Will remove/.test(cl.text) && /Nothing was changed/.test(cl.text) && !/--apply/.test(cl.text) && /mithtech-kit:start/.test(fs.readFileSync(path.join(cc, 'CLAUDE.md'), 'utf8')) && !fs.existsSync(path.join(ch, 'foreman')), listed.stdout + listed.stderr);
kit/tests/run.mjs:1253:  t('from-app clean: without the download it fails and leaves the old setup', bad.status === 1 && be.some((x) => x.id === 'clean' && x.status === 'failed') && be.at(-1).ok === false && /mithtech-kit:start/.test(fs.readFileSync(path.join(cc, 'CLAUDE.md'), 'utf8')), bad.stdout + bad.stderr);
kit/scripts/tidy.mjs:55:  const before = path.join(CLAUDE_DIR, 'plugins', 'cache', 'mithtech-kit'); // the plugin under its old name
kit/scripts/tidy.mjs:56:  const stale = exists(before) && !readJSON(path.join(CLAUDE_DIR, 'plugins', 'installed_plugins.json'), {}).plugins?.['mithtech@mithtech-kit'] ? [before] : [];
kit/lib/common.mjs:65:  return readJSON(LOCAL_CFG, null) ?? readJSON(path.join(CLAUDE_DIR, 'mithtech-kit.local.json'), {});
kit/lib/migrate.mjs:8:export const OLD_MKT = 'mithtech-kit', OLD_PLUGIN = 'mithtech@mithtech-kit';
kit/lib/migrate.mjs:9:const FILES = [['mithtech-kit.local.json', 'foreman.local.json'], ['mithtech-kit.state.json', 'foreman.state.json'], ['mithtech-kit.manifest.json', 'foreman.manifest.json'], ['mithtech-kit-conflicts.log', 'foreman-conflicts.log'], ['mithtech-skills.local.json', 'foreman-skills.local.json'], ['mithtech-kit', 'foreman']];
kit/lib/migrate.mjs:28:  const oldCopies = exists(at('mithtech-kit-old'));
kit/lib/migrate.mjs:30:  const cache = path.join(HOME, '.cache', 'mithtech-kit'), hasCache = exists(cache);
kit/lib/migrate.mjs:35:  const block = readText(md).includes('<!-- mithtech-kit:start -->');
kit/lib/migrate.mjs:43:  if (oldCopies) move(at('mithtech-kit-old'), at('foreman-old'));
kit/lib/migrate.mjs:70:      ? cur.replace(/<!-- mithtech-kit:start -->[\s\S]*?<!-- mithtech-kit:end -->\n?/g, '')
kit/lib/migrate.mjs:71:      : cur.replace(/<!-- mithtech-kit:(start|end) -->/g, '<!-- foreman:$1 -->'));
kit/lib/migrate.mjs:80:  if (cur.includes('<!-- foreman:start -->')) { backup(md); fs.writeFileSync(md, cur.replace(/<!-- foreman:(start|end) -->/g, '<!-- mithtech-kit:$1 -->')); }
kit/lib/usage.mjs:29:  const b = bucket(ix, day, projectName(st.cwd, root)), c = d.message?.content, use = (k, raw) => { const n = raw.replace(/^mithtech:/, 'foreman:'); inc(b[k], n); const key = `${k}:${n}`; if (!ix.last[key] || ix.last[key] < t) ix.last[key] = t; };
kit/lib/reads.mjs:55:  for (const [n, v] of Object.entries(readJSON(path.join(CLAUDE_DIR, 'plugins', 'installed_plugins.json'), {}).plugins || {})) { const r = v[0]?.installPath; if (!r || /^(foreman@|mithtech@mithtech-kit$)/.test(n)) continue; try { for (const d of fs.readdirSync(path.join(r, 'skills'))) otherSk += words(desc(path.join(r, 'skills', d, 'SKILL.md'))); } catch { /* no skills */ } }
kit/lib/inventory.mjs:37:  for (const d of [cfg.kitSource, here !== inst && here, ...liveRoots(cfg).flatMap((r) => [path.join(r, 'foreman'), path.join(r, 'mithtech-kit')])]) if (ok(d)) return path.resolve(d);
kit/lib/inventory.mjs:58:  const KP = path.basename(repo); // the kit's own project: its folder name (foreman, or mithtech-kit before 3.0.3)
kit/lib/inventory.mjs:179:      if (/<!-- (mithtech-kit|foreman)(:start| |:project)/.test(l)) inKit = true; if (inKit) { if (/<!-- (mithtech-kit|foreman):end -->/.test(l)) inKit = false; return; }
docs/using-the-kit.md:4:In the commands, `<kit>` is the `kit` folder inside your clone, for example `~/foreman/kit`.
docs/using-the-kit.md:20:git clone https://git.po5.in/mithtech/foreman.git ~/foreman
docs/using-the-kit.md:24:node ~/foreman/kit/install.mjs
docs/using-the-kit.md:41:node ~/foreman/kit/install.mjs --doctor
docs/using-the-kit.md:47:node ~/foreman/kit/scripts/clean-install.mjs
docs/using-the-kit.md:53:node ~/foreman/kit/scripts/clean-install.mjs --apply
docs/using-the-kit.md:82:node ~/foreman/kit/foreman.mjs
docs/using-the-kit.md:93:node ~/foreman/kit/review.mjs <slug>
docs/using-the-kit.md:105:node ~/foreman/kit/scripts/programs.mjs pending
docs/using-the-kit.md:118:node ~/foreman/kit/scripts/tidy.mjs --apply
docs/using-the-kit.md:138:node ~/foreman/kit/index.mjs
docs/using-the-kit.md:145:node ~/foreman/kit/scripts/gate.mjs
docs/using-the-kit.md:153:node ~/foreman/kit/scripts/test-changed.mjs
docs/using-the-kit.md:257:git -C ~/foreman pull --ff-only
docs/using-the-kit.md:261:node ~/foreman/kit/install.mjs --update
docs/using-the-kit.md:268:node ~/foreman/kit/scripts/contribute.mjs flush
/Volumes/bay/Coding/CLAUDE.md:13:- Link a repo's secrets with `node ~/foreman/kit/scripts/secrets.mjs link`.
README.md:8:git clone https://git.po5.in/mithtech/foreman.git ~/foreman
README.md:9:node ~/foreman/kit/install.mjs
README.md:18:Check the install with `node ~/foreman/kit/install.mjs --doctor`. Remove it with `--uninstall`: it removes the plugin, the kit's permission rules and the kit block, and restores no older settings file.
README.md:26:If they are missing, ask me to run: node ~/foreman/kit/install.mjs
README.md:33:Replacing an older kit: `node ~/foreman/kit/scripts/clean-install.mjs` shows what it would remove and install; `--apply` does it (macOS, Linux, Windows).
README.md:35:Version 3.0.0 renamed the Mithtech kit to Foreman; 3.0.3 renamed the repo and folder to `foreman` (a clone in `~/mithtech-kit` still works). An install or update moves an old setup by itself and keeps the originals in `~/.claude/foreman-old`. For project `CLAUDE.md` blocks, run `node ~/foreman/kit/install.mjs --update-projects`.
```
## Guard log (/Users/mmbmini/.claude/foreman/guard.jsonl, decisions by reason)
```
308 entries, 2026-12-15 to 2026-12-20
156 ask | git checkout over files discards uncommitted work.
39 ask | git worktree remove --force discards uncommitted work.
11 ask | a new dependency that ships needs your yes; say what it is for and its licence (rule E01).
11 ask | rm -r of $S is outside the working folder or a rebuildable folder.
9 deny | site config files hold database passwords and are never read (rule E10).
5 ask | rm -r of $U/installed/Foreman.app is outside the working folder or a rebuildable folder.
5 ask | database drop/restore needs your yes.
5 ask | bench migrate inside a nested shell; check the site.
4 ask | git reset --hard discards uncommitted work.
4 ask | rm -r of $R is outside the working folder or a rebuildable folder.
3 ask | rm -r of $S/base is outside the working folder or a rebuildable folder.
2 deny | credential files are never read (rule E10).
2 deny | components/packages/core/src/screen/json-schema/index.mjs is outside this unit's owned fil
2 deny | dumping the whole environment is blocked; it may contain secrets (rule E10).
2 ask | git restore discards uncommitted work.
2 deny | production Medusa migrations are blocked.
2 deny | force-push is blocked (rule E07).
2 ask | rm -r of $S/clean is outside the working folder or a rebuildable folder.
2 ask | rm -r of $d is outside the working folder or a rebuildable folder.
2 ask | git branch -D deletes an unmerged branch.
2 ask | rm -r of $S/lab2 is outside the working folder or a rebuildable folder.
1 ask | rm -r of $S/tip is outside the working folder or a rebuildable folder.
1 ask | rm -r of $S/ex is outside the working folder or a rebuildable folder.
1 deny | components/packages/frappe/src/meta-adapter/index.mjs is outside this unit's owned files (
1 ask | rm -r of $T is outside the working folder or a rebuildable folder.
1 deny | /private/tmp/claude-501/-Volumes-bay-Coding-tonaldepth--claude-worktrees-screens-plan-4bd3
1 ask | rm -r of $S/icons is outside the working folder or a rebuildable folder.
1 ask | git stash drop deletes stashed work.
1 deny | registry.json is outside this unit's owned files (.claude/owns.txt); write a question inst
1 ask | rm -r of $S/before is outside the working folder or a rebuildable folder.
1 ask | rm -r of $S/pending-sample is outside the working folder or a rebuildable folder.
1 deny | tooling/qa/size-table.mjs is outside this unit's owned files (.claude/owns.txt); write a q
1 ask | rm -r of $V is outside the working folder or a rebuildable folder.
1 ask | rm -r of $S/caps is outside the working folder or a rebuildable folder.
1 ask | rm -r of $S/old is outside the working folder or a rebuildable folder.
1 ask | rm -r of $S/before-tree is outside the working folder or a rebuildable folder.
1 deny | /private/tmp/claude-501/scratch/size.sh is outside this unit's owned files (.claude/owns.t
1 ask | rm -r of $S/$1 is outside the working folder or a rebuildable folder.
1 ask | rm -r of $S/merged is outside the working folder or a rebuildable folder.
1 ask | rm -r of $SC/out-$fw is outside the working folder or a rebuildable folder.
1 deny | /private/tmp/claude-501/s/726398552774/scratchpad/tpbd-final.sh is outside this unit's own
1 ask | rm -r of $S/red is outside the working folder or a rebuildable folder.
1 ask | rm -r of $S/exp-1da6040c is outside the working folder or a rebuildable folder.
1 ask | rm -r of $M is outside the working folder or a rebuildable folder.
1 ask | rm -r of $S/mut-vue is outside the working folder or a rebuildable folder.
1 ask | rm -r of $S/pre is outside the working folder or a rebuildable folder.
1 deny | key files are never read (rule E10).
1 ask | rm -r of $S/dist-before is outside the working folder or a rebuildable folder.
1 ask | a new app, crate or project needs your yes; say where it goes and why (rule E03).
1 ask | rm -r of $S/lab3 is outside the working folder or a rebuildable folder.
1 ask | rm -r of $S/lab4 is outside the working folder or a rebuildable folder.
1 ask | rm -r of $S/cap-after is outside the working folder or a rebuildable folder.
1 ask | rm -r of $S/capE is outside the working folder or a rebuildable folder.
1 ask | rm -r of $S/capF is outside the working folder or a rebuildable folder.
1 deny | reading secrets inside a nested shell is blocked (rule E10).
1 ask | rm -r of $B is outside the working folder or a rebuildable folder.
1 ask | rm -r of $S/ccroot is outside the working folder or a rebuildable folder.
```
Note: usage, blockers and insights in kit/lib are modules with no CLI; read them through Foreman or import them.

## Words loaded (token cost baseline)
```
    1879 kit/skills/orchestrate/SKILL.md
     860 kit/skills/frappe-dev/SKILL.md
     749 kit/templates/global-CLAUDE.md
     478 kit/skills/consolidate/SKILL.md
     428 kit/skills/creative/SKILL.md
     376 kit/skills/medusa-dev/SKILL.md
     364 kit/skills/tidy/SKILL.md
     302 kit/skills/enterprise-core/SKILL.md
     228 kit/skills/ui/SKILL.md
     218 kit/skills/suggest/SKILL.md
     163 kit/skills/other-stack/SKILL.md
     159 kit/skills/rust-dev/SKILL.md
     149 kit/skills/nextjs-js/SKILL.md
```

## Signals to weigh
- 156 of 308 guard events ask on git checkout over files: check whether most are needless.
- rm -r inside the session scratchpad asks: likely needless.
- origin still points to the old repo name mithtech-claude-kit; doctor reports no push access.
