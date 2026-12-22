// Machine health for parallel sessions (rule P12): free memory, swap, load per core and free disk.
// Levels: ok (0), hold (1: start no new session), pause (2: stop sessions in the P12 order).
// Thresholds come from `health` in the local config; free disk reuses `minFreeGB`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { localConfig, readText } from './common.mjs';
import { SLOT_DIR, freeGB, DEFAULTS as SLOT_DEFAULTS } from './slots.mjs';

export const DEFAULTS = { holdFreePct: 20, pauseFreePct: 10, resumeFreePct: 30, swapHoldMB: 0, swapGrowMB: 64, maxLoadPerCore: 2 };
export const LEVELS = ['ok', 'hold', 'pause'];
const STATE = () => path.join(SLOT_DIR(), '..', 'health.json');

const run = (cmd, args) => { const r = spawnSync(cmd, args, { encoding: 'utf8', timeout: 5000 }); return r.status === 0 ? r.stdout : ''; };
const mb = (v, unit) => Number(v) * ({ K: 1 / 1024, M: 1, G: 1024 }[unit] ?? 1);

// one reading of this machine; FOREMAN_HEALTH_SAMPLE (JSON) replaces it in tests
export function sample(dir = process.cwd()) {
  if (process.env.FOREMAN_HEALTH_SAMPLE) return JSON.parse(process.env.FOREMAN_HEALTH_SAMPLE);
  let freePct = Math.round((os.freemem() / os.totalmem()) * 100), swapMB = 0;
  if (process.platform === 'darwin') {
    const m = run('memory_pressure', []).match(/free percentage:\s*(\d+)%/);
    if (m) freePct = Number(m[1]); // counts reclaimable memory; os.freemem() does not
    const s = run('sysctl', ['-n', 'vm.swapusage']).match(/used = ([\d.]+)([KMG])/);
    if (s) swapMB = mb(s[1], s[2]);
  } else if (process.platform === 'linux') {
    const mi = readText('/proc/meminfo');
    const kb = (k) => Number(mi.match(new RegExp(`^${k}:\\s+(\\d+)`, 'm'))?.[1] || 0);
    if (kb('MemTotal')) freePct = Math.round((kb('MemAvailable') / kb('MemTotal')) * 100);
    swapMB = (kb('SwapTotal') - kb('SwapFree')) / 1024;
  }
  return { freePct, swapMB: Math.round(swapMB), load: os.loadavg()[0], cores: os.cpus().length || 1, diskGB: Math.floor(freeGB(dir)) };
}

// level of one reading; `prev` is the last reading (for swap growth and the resume level)
export function level(s, prev = null, cfg = localConfig()) {
  const c = { ...DEFAULTS, ...(cfg.health || {}) };
  const minFreeGB = Number(cfg.minFreeGB ?? SLOT_DEFAULTS.minFreeGB);
  const why = [];
  if (s.freePct < c.pauseFreePct) why.push(`free memory ${s.freePct}% < ${c.pauseFreePct}%`);
  if (prev && s.swapMB - prev.swapMB > c.swapGrowMB) why.push(`swap grew ${Math.round(s.swapMB - prev.swapMB)} MB`);
  if (why.length) return { level: 'pause', code: 2, why };
  if (s.freePct < c.holdFreePct) why.push(`free memory ${s.freePct}% < ${c.holdFreePct}%`);
  // macOS keeps old pages in swap long after memory is free again: swap alone is no reason to wait
  if (s.swapMB > c.swapHoldMB && s.freePct < c.resumeFreePct) why.push(`swap in use ${s.swapMB} MB with ${s.freePct}% memory free`);
  if (s.load > c.maxLoadPerCore * s.cores) why.push(`load ${s.load.toFixed(1)} > ${c.maxLoadPerCore * s.cores}`);
  if (minFreeGB > 0 && s.diskGB < minFreeGB) why.push(`disk ${s.diskGB} GB < ${minFreeGB} GB`);
  if (prev && prev.level !== 'ok' && s.freePct < c.resumeFreePct) why.push(`resume needs free memory ${c.resumeFreePct}%, now ${s.freePct}%`);
  return why.length ? { level: 'hold', code: 1, why } : { level: 'ok', code: 0, why: [] };
}

// the last reading; swap growth counts only against one of the last 10 minutes: growth since yesterday says nothing now
function lastReading(s) {
  try { const p = JSON.parse(fs.readFileSync(STATE(), 'utf8')); return Date.now() - Date.parse(p.at) < 6e5 ? p : { ...p, swapMB: s.swapMB }; } catch { return null; /* first reading */ }
}
// compare with the last reading and store nothing
export function peek(dir = process.cwd(), cfg = localConfig()) {
  const s = sample(dir);
  return { ...level(s, lastReading(s), cfg), sample: s };
}
// take a reading, compare it with the last one, store it; returns { level, code, why, sample }
export function check(dir = process.cwd(), cfg = localConfig()) {
  const s = sample(dir), r = level(s, lastReading(s), cfg);
  try { fs.mkdirSync(path.dirname(STATE()), { recursive: true }); fs.writeFileSync(STATE(), JSON.stringify({ ...s, level: r.level, at: new Date().toISOString() })); } catch { /* read-only home: still report */ }
  return { ...r, sample: s };
}
