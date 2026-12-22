// The Frappe site a test run uses: one run per site at a time, and any free site from the pool.
// Pool: `testSites` in ~/.claude/foreman.local.json, each "name" or { "site": "name", "apps": ["app"] }.
import { localConfig } from './common.mjs';
import { isDevSite } from './site.mjs';
import { tryAcquire, holders } from './slots.mjs';

export const poolSites = (app, cfg = localConfig()) => (cfg.testSites || []).map((s) => (typeof s === 'string' ? { site: s } : s))
  .filter((s) => s?.site && (!s.apps?.length || s.apps.includes(app)) && isDevSite(s.site, cfg)).map((s) => s.site);

export const sitePool = (site) => `site-${site}`; // the lock name; slot.mjs --site uses the same one
export const WAIT_MIN = 10;
export const busy = (sites) => sites.map((s) => { const h = holders(sitePool(s))[0]; return `${s}: ${h ? `${h.label || 'unnamed run'}, process ${h.pid}, since ${h.since}` : 'free now'}`; });
// { site, lock, waited }: the first free site. Waits while every one is in use, then stops and names the holders.
// A lock whose process is gone is freed.
export async function takeSite(sites, { label = '', pollMs = 2000, waitMs = WAIT_MIN * 6e4, onWait } = {}) {
  const t0 = Date.now(); let told = false;
  for (;;) {
    for (const site of sites) { const lock = tryAcquire(sitePool(site), { label, n: 1 }); if (lock) return { site, lock, waited: Math.round((Date.now() - t0) / 1000) }; }
    if (Date.now() - t0 >= waitMs) throw new Error(`no test site came free in ${Math.round(waitMs / 6e4)} min. In use:\n${busy(sites).map((x) => `  - ${x}`).join('\n')}\n  Wait and run it again, or name another site with --site. Do not stop another session's run.`);
    if (!told) { onWait?.(sites); told = true; }
    await new Promise((r) => setTimeout(r, pollMs));
  }
}
