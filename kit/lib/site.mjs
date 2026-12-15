// The Frappe bench and dev site a script may use. Scripts run bench themselves, so they apply the guard's site rules here.
import fs from 'node:fs';
import path from 'node:path';
import { KIT, git, exists, readJSON, localConfig, findUp } from './common.mjs';

// the app of a repo: the folder that holds hooks.py, or null
export const appOf = (top) => git(top, 'ls-files', '--', ':(glob)*/hooks.py').out.split('\n')[0].split('/')[0] || null;
// { bench, site } or throws with a message a person can act on
export function devBench(top, app, given, cfg = localConfig()) {
  const R = readJSON(path.join(KIT, 'hooks', 'guard-rules.json'), {}), dev = cfg.devSites || [];
  const apps = findUp(top, 'sites/apps.txt'), bench = apps && path.dirname(path.dirname(apps));
  const own = bench && exists(path.join(bench, 'apps', app)) && fs.realpathSync(path.join(bench, 'apps', app)) === fs.realpathSync(top);
  if (!own) throw new Error(`bench would test apps/${app}, not this checkout (${top}). Run it in the bench's own checkout.`);
  const site = given || (dev.length === 1 ? dev[0] : null);
  if (!site) throw new Error('name a dev site: --site <site>');
  if ([...(R.protectedSites || []), ...(cfg.protectedSites || [])].includes(site)) throw new Error(`${site} is a protected site (real data)`);
  if (!new RegExp(R.devSitePattern, 'i').test(site) && !dev.includes(site)) throw new Error(`${site} is not a dev site`);
  return { bench, site };
}
