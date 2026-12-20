#!/usr/bin/env node
// Report-only: lists rule ids that no findings file mentions.
import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../../..');
const ids = new Set();
for (const f of fs.readdirSync(path.join(root, 'kit/rules')).filter(f => /^\d/.test(f)))
  for (const m of fs.readFileSync(path.join(root, 'kit/rules', f), 'utf8').matchAll(/^## ([A-Z]{1,2}\d{2})\b/gm)) ids.add(m[1]);
const dir = path.dirname(new URL(import.meta.url).pathname);
const text = fs.readdirSync(dir).filter(f => /^[ABC]\.md$/.test(f)).map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
const missing = [...ids].filter(id => !new RegExp(`\\b${id}\\b`).test(text));
console.log(`${ids.size} rules, ${ids.size - missing.length} covered${missing.length ? '; missing: ' + missing.join(' ') : ''}`);
process.exitCode = missing.length ? 1 : 0;
