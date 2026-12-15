// Made-up data for preview.html. No real project, customer or computer.
'use strict';
(() => {
  const h = (n) => new Date(Date.now() - n * 36e5).toISOString();
  const P = (name, o) => ({ name, path: `/Users/you/Coding/${name}`, place: name, inRoot: true, kit: true, branch: 'main', changed: 0, unpushed: 0, stashes: 0, noRemote: false, worktrees: [], unmerged: [], last: { at: h(30), subject: 'status: update' }, now: [], next: [], ask: [], programs: [], sessions: [], cleanup: { n: 0, what: '' }, ...o });
  const projects = [
    P('shop-backend', { changed: 4, unpushed: 2, worktrees: [{ branch: 'mod-returns' }, { branch: 'mod-coupons' }], unmerged: ['mod-returns', 'mod-coupons'], last: { at: h(1), subject: 'returns: refund workflow with compensation' }, now: ['Returns module: G3 built, checker passed.', 'Coupons module: building in worker 2.'], next: ['Gift cards after coupons.'], ask: ['Owner: approve the coupon wireframe (G2).'], programs: [{ slug: 'commerce-v2', waiting: ['G2/coupons'], questions: 2 }], sessions: [{ title: 'Returns module', prompt: 'run the gate and commit', at: h(1) }, { title: 'Coupons wireframe', prompt: 'show me the wireframe', at: h(5) }], cleanup: { n: 3, what: '1 finished worktree, 2 merged branches' } }),
    P('billing-app', { branch: 'fix-tax-rounding', changed: 1, last: { at: h(6), subject: 'tax: round per line' }, now: ['Tax rounding fix, test added.'], sessions: [{ title: 'Tax rounding', prompt: 'add a regression test', at: h(6) }] }),
    P('website', { kit: false, stashes: 1, last: { at: h(80), subject: 'hero: new photo' }, sessions: [{ title: '', prompt: 'make the hero smaller on phones', at: h(80) }], cleanup: { n: 1, what: '1 stash older than 30 days' } }),
    P('mobile-app', { kit: false, noRemote: true, last: { at: h(400), subject: 'first screens' } }),
    P('mithtech-kit', { last: { at: h(2), subject: 'foreman: work screen' }, now: ['Foreman: seven screens work.'], next: ['Work and AI screens.', 'Settle the overlaps.'], sessions: [{ title: 'Foreman build', prompt: 'continue building Foreman', at: h(0.3) }] }),
    { ...P('notes', { kit: false, last: { at: h(200), subject: 'draft' } }), path: '/Users/you/notes', place: '~/notes', inRoot: false },
  ];
  const agents = {
    source: '/Users/you/Coding/mithtech-kit', cfg: '~/.claude/mithtech-kit.local.json', allowFable: false,
    models: { haiku: {}, sonnet: {}, opus: {}, fable: {} }, efforts: ['low', 'medium', 'high', 'xhigh', 'max'],
    routes: [['light', 'File search, cleanup, status lines, index refresh', 'haiku', 'low'], ['intake', 'Spec intake, reuse check, docs, boilerplate', 'haiku', 'medium'], ['orchestrator', 'Orchestrator, wireframes, simple fixes, Next.js/JS sites', 'sonnet', 'medium'], ['feature', 'Frappe and Medusa features, tests, checker', 'sonnet', 'medium'], ['feature-hard', 'Rust features, Medusa workflows, integrations', 'sonnet', 'high'], ['unfamiliar', 'Unfamiliar stacks: docs lookup first', 'sonnet', 'high'], ['architecture', 'Architecture, contracts, data model, migrations', 'opus', 'high'], ['critical', 'Ledgers, payments, tenancy, security, offline sync', 'opus', 'xhigh'], ['hardest', 'Hard bugs after escalation fails', 'opus', 'max']].map(([id, work, model, effort]) => ({ id, work, model, effort })),
    floors: [{ ids: ['money', 'permissions', 'production', 'contracts'], min: { model: 'sonnet', effort: 'high' } }],
    minimax: { ready: false, problem: 'minimax.envFile is not set', on: true, uses: [['copy', 'Copy and scripts', 'Ads, posts, landing pages, video scripts'], ['images', 'Images', 'Pictures and banners'], ['video', 'Video', 'Short clips'], ['music', 'Music', 'Background music'], ['seo', 'SEO and marketing checks', 'Keywords, page checks'], ['search', 'Web search and image reading', 'minimax-search tools']].map(([id, name, what], i) => ({ id, name, what, on: i !== 3 })) },
    others: [{ id: 'codex', name: 'Codex CLI', kind: 'program', where: '/opt/homebrew/bin/codex', found: true, on: true, use: 'Second opinion on a hard bug', model: 'gpt-5-codex' }, { id: 'ollama', name: 'Ollama', kind: 'program', where: '/usr/local/bin/ollama', found: true, on: false, use: '', model: '' }, { id: 'cursor', name: 'Cursor', kind: 'app', where: '/Applications/Cursor.app', found: true, on: false, use: '', model: '' }, ...['Gemini CLI', 'Aider', 'OpenCode', 'Goose', 'LM Studio', 'Windsurf'].map((name) => ({ id: name, name, found: false }))],
    line: 'agents: MiniMax on for copy, images, video, seo, search; off for music (Claude does that itself). Codex CLI: second opinion on a hard bug (model gpt-5-codex). Other AI helpers are off.',
  };
  const outsiders = { copies: '~/.claude/mithtech-kit/removed/', items: [
    { id: 's1', kind: 'Skill', name: 'brag', where: '~/.claude/skills/brag', back: 'Copy kept; put the folder back to restore it.' },
    { id: 's2', kind: 'Skill', name: 'cold-email', where: '~/.claude/skills/cold-email', how: 'Synced from your skills list', back: 'Also leaves your synced skills list, so other computers drop it too.' },
    { id: 'p1', kind: 'Plugin', name: 'brag', where: 'brag marketplace', back: 'Install it again with: claude plugin install brag@brag' },
    { id: 'p2', kind: 'Plugin', name: 'pyright-lsp', where: 'claude-plugins-official', back: 'Install it again with: claude plugin install pyright-lsp@claude-plugins-official' },
    { id: 'm1', kind: 'MCP server', name: 'infisical', where: 'Every project (~/.claude.json)', back: 'Its settings are copied; Foreman can add it back.' },
  ] };
  const entries = [{ id: 'r1', type: 'Rule', when: 'start', name: 'E17 Follow the session-start lines…', place: 'mithtech-kit/kit/rules/01-session.md', words: 30, topics: [], edit: true, project: 'mithtech-kit', cat: 'Session', key: 'E17', skill: '' }];
  window.FOREMAN_DEMO = async (method, name) => {
    await new Promise((ok) => setTimeout(ok, 250));
    if (method === 'POST') return { ok: true, message: 'Preview: nothing was saved.', done: [] };
    return ({
      state: { version: 'preview', computer: 'Your computer', projects: projects.filter((p) => p.inRoot).map((p) => p.name), root: '~/Coding', source: '~/Coding/mithtech-kit', undo: '', scripts: [{ id: 'minimax', name: 'Check MiniMax', what: '', group: 'computer' }], workflow: { stages: [] } },
      list: { entries, limit: 750, global: 728, groups: [{ file: '01-session.md', title: 'Session', id: 'session' }] }, problems: { items: [] },
      work: { projects, outside: 1 }, agents, outsiders,
      suggestions: { items: [] }, project: { branch: 'main', unpushed: 0, changed: 0, gate: null }, runs: { runs: [] },
      insights: { days: 14, runs: [], questions: { n: 0, hours: 0, median: 0, long: 0 }, tokens: { days: [], projects: [] }, blocks: [] },
      tools: { tools: [], off: [], out: '' }, clean: { items: [], keep: [] }, job: { out: 'Preview: scripts do not run here.', done: true, code: 0, secs: 0 },
    })[name] || {};
  };
})();
