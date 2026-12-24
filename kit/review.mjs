#!/usr/bin/env node
// One review page for a program's gates (zero tokens). Serves on 127.0.0.1 only.
//   node kit/review.mjs <slug> [--port 4377]   (run from the project root)
// Shows plan.md (from templates/plan.md) and, per module, the packs that exist: G1 notes (Mermaid rendered), G2 wireframes
// and G3 plans, with Approve / Comment. A missing pack blocks only when plan.md lists it. Long files are only reported.
// Writes decisions to docs/programs/<slug>/approvals.md (gate, module, date, git hash) and
// comments to .claude/tasks/<slug>/questions.md. "Approve everything" approves all written packs at once; single
// approvals keep the order G1 -> G2 -> G3 per module.
import http from 'node:http';
import path from 'node:path';
import { exists, git } from './lib/common.mjs';
import { program } from './lib/approvals.mjs';

const args = process.argv.slice(2);
const slug = args.find((a) => !a.startsWith('--'));
const port = Number(args.includes('--port') ? args[args.indexOf('--port') + 1] : 4377);
const root = git(process.cwd(), 'rev-parse', '--show-toplevel').out || process.cwd();
const prog = path.join(root, 'docs', 'programs', slug || '');
if (!slug || !exists(prog)) { console.error(`usage: node kit/review.mjs <slug>  (no docs/programs/${slug || '<slug>'} here)`); process.exit(2); }
const A = program(root, slug);

const server = http.createServer((req, res) => {
  const host = (req.headers.host || '').split(':')[0];
  if (!['127.0.0.1', 'localhost'].includes(host)) { res.writeHead(403); return res.end('localhost only'); }
  if (req.method === 'GET' && req.url === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(A.page()); }
  const fm = req.url.match(/^\/file\/([^/]+)\/(G2\.html)$/);
  if (req.method === 'GET' && fm) {
    const t = A.file(decodeURIComponent(fm[1]));
    if (t === null) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(t);
  }
  if (req.method === 'POST' && req.url === '/api/decide' && req.headers['x-review'] === '1') {
    let b = ''; req.on('data', (c) => { b += c; if (b.length > 1e5) req.destroy(); });
    return req.on('end', () => { try { const j = JSON.parse(b); A.decide({ ...j, sha: String(j.sha ?? '') }); res.writeHead(200); res.end('ok'); } catch (e) { res.writeHead(400); res.end(e.message); } });
  }
  res.writeHead(404); res.end();
});
server.listen(port, '127.0.0.1', () => console.log(`review page: http://127.0.0.1:${port}/  (Ctrl-C to stop)${A.notes().map((n) => `\nnote: ${n}`).join('')}`));
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `port ${port} is busy; use --port <n>` : e.message); process.exit(1); });
