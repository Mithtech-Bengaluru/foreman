// Which sites hold real data and which are dev sites: one owner for the guard, the session start and the scripts.
// Also the Frappe bench and dev site a script may use (scripts run bench themselves).
import fs from 'node:fs';
import path from 'node:path';
import { KIT, git, exists, readJSON, localConfig, findUp } from './common.mjs';

const R = readJSON(path.join(KIT, 'hooks', 'guard-rules.json'), {});
// protected sites: real data; no command may touch them
export const protectedSites = (cfg = localConfig()) => [...new Set([...(R.protectedSites || []), ...(cfg.protectedSites || [])])];
// what sites.mjs recorded about a site, or null
export const siteRecord = (site, cfg = localConfig()) => (site && cfg.sites && Object.hasOwn(cfg.sites, site) ? cfg.sites[site] : null);
// a copy of client data: never a dev site, and every write asks
export const isClientSite = (site, cfg = localConfig()) => siteRecord(site, cfg)?.kind === 'client';
// a site sites.mjs made for one task: it may be dropped, reinstalled or restored from a prepared database unasked
export const isScratchSite = (site, cfg = localConfig()) => { const r = siteRecord(site, cfg); return !!r?.made && ['scratch', 'spare'].includes(r.kind) && !protectedSites(cfg).includes(site); };
export const isDevSite = (site, cfg = localConfig()) => !!site && !protectedSites(cfg).includes(site) && !isClientSite(site, cfg) && (new RegExp(R.devSitePattern, 'i').test(site) || (cfg.devSites || []).includes(site));

// the app of a repo: the folder that holds hooks.py, or null
export const appOf = (top) => git(top, 'ls-files', '--', ':(glob)*/hooks.py').out.split('\n')[0].split('/')[0] || null;
// { bench, site } or throws with a message a person can act on
export function devBench(top, app, given, cfg = localConfig()) {
  const dev = cfg.devSites || [];
  const apps = findUp(top, 'sites/apps.txt'), bench = apps && path.dirname(path.dirname(apps));
  const own = bench && exists(path.join(bench, 'apps', app)) && fs.realpathSync(path.join(bench, 'apps', app)) === fs.realpathSync(top);
  if (!own) throw new Error(`bench would test apps/${app}, not this checkout (${top}). Run it in the bench's own checkout.`);
  const site = given || (dev.length === 1 ? dev[0] : null);
  if (!site) throw new Error('name a dev site: --site <site>');
  if (protectedSites(cfg).includes(site)) throw new Error(`${site} is a protected site (real data)`);
  if (!isDevSite(site, cfg)) throw new Error(`${site} is not a dev site`);
  return { bench, site };
}
