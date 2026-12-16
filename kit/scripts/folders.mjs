#!/usr/bin/env node
// The coding folders of this computer. Zero tokens.
//   node kit/scripts/folders.mjs list | scan | add <folder>... | remove <folder> | auto | pick
// scan lists what it finds on every local drive and changes nothing. auto adds new projects, at most once a day,
// only after a scan was used (autoScan in foreman.local.json).
import { codingRoots, addFolders, removeFolder, scan, autoAdd, pickFolders } from '../lib/folders.mjs';

const [cmd = 'list', ...rest] = process.argv.slice(2);
try {
  if (cmd === 'list') console.log(codingRoots().join('\n') || 'no coding folder set');
  else if (cmd === 'scan') console.log(JSON.stringify(scan()));
  else if (cmd === 'add' && rest.length) { addFolders(rest); console.log('added'); }
  else if (cmd === 'remove' && rest.length === 1) { removeFolder(rest[0]); console.log('removed'); }
  else if (cmd === 'auto') console.log(autoAdd().join('\n') || 'nothing new');
  else if (cmd === 'pick') console.log(JSON.stringify(pickFolders()));
  else { console.error('usage: folders.mjs list | scan | add <folder>... | remove <folder> | auto | pick'); process.exit(2); }
} catch (e) { console.error(`folders: ${e.message}`); process.exit(1); }
