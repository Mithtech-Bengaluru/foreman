// The Frappe site a test run uses: one run per site at a time, and any free site from the pool.
// Pool: `testSites` in ~/.claude/foreman.local.json, each "name" or { "site": "name", "apps": ["app"] }.
import { localConfig } from './common.mjs';
import { isDevSite } from './site.mjs';
import { tryAcquire } from './slots.mjs';

export const poolSites = (app, cfg = localConfig()) => (cfg.testSites || []).map((s) => (typeof s === 'string' ? { site: s } : s))
  .filter((s) => s?.site && (!s.apps?.length || s.apps.includes(app)) && isDevSite(s.site, cfg)).map((s) => s.site);

// { site, lock, waited }: the first free site; waits while every one is in use. A lock whose process is gone is freed.
export async function takeSite(sites, { label = '', pollMs = 2000, onWait } = {}) {
  const t0 = Date.now(); let told = false;
  for (;;) {
    for (const site of sites) { const lock = tryAcquire(`site-${site}`, { label, n: 1 }); if (lock) return { site, lock, waited: Math.round((Date.now() - t0) / 1000) }; }
    if (!told) { onWait?.(sites); told = true; }
    await new Promise((r) => setTimeout(r, pollMs));
  }
}
