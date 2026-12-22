#!/usr/bin/env node
// PreToolUse routing guard for start_session and Agent (Task).
// Fills in a missing model or effort from the routing table (PreToolUse updatedInput; the whole input is
// passed back with the new fields). A session with no route gets sonnet/medium, and a session gets at least Sonnet
// unless its route is light or intake. Blocks only a call that sets a value below a named floor, an unknown model or
// effort, or a Route: line the call contradicts. A session start above the caller's own model or effort is allowed with a
// warning (the Claude app may start it lower; owner decision 2026-12-21: warn, never block). A fork inherits and is allowed.
// Exit 2 + stderr blocks the call in every permission mode. Any internal error fails open (exit 0).
// The prompt or brief names its route and floor with lines:  Route: <route-id | model/effort | inherit>
//                                                           Floor: money|permissions|production|contracts
//                                                           Program: <slug>
import fs from 'node:fs';
import path from 'node:path';
import { KIT, readStdin, readText } from '../lib/common.mjs';
import { loadRouting, resolve, matches, toAlias, belowFloors, floorIds, pickRoute, agentRoute, logRoute, remapAlias, idOf, MODEL_ORDER } from '../lib/route.mjs';

// The setting of the session that makes the call: the newest assistant entry in the last 512 KiB of its transcript.
// The Claude app starts a session at most at the caller's model and effort, and lowers a higher one without a word.
const TAIL = 524288;
function callerOf(routing, file) {
  if (typeof file !== 'string' || !file) return null;
  let text;
  try {
    const fd = fs.openSync(file, 'r');
    try {
      const size = fs.fstatSync(fd).size, n = Math.min(size, TAIL), buf = Buffer.alloc(n);
      fs.readSync(fd, buf, 0, n, size - n);
      text = buf.toString('utf8');
      if (n < size) text = text.slice(text.indexOf('\n') + 1);
    } finally { fs.closeSync(fd); }
  } catch { return null; }
  const lines = text.split('\n');
  // set_session_model / set_session_effort on "self" in or after the newest assistant record change the setting;
  // a call whose result is an error (the user said no) does not
  const sets = [], failed = new Set();
  for (let i = lines.length - 1; i >= 0; i--) {
    let o; try { o = JSON.parse(lines[i]); } catch { continue; }
    if (!o || typeof o !== 'object') continue;
    const parts = Array.isArray(o.message?.content) ? o.message.content : [];
    if (o.type === 'user') { for (const p of parts) if (p?.type === 'tool_result' && p.is_error && p.tool_use_id) failed.add(p.tool_use_id); continue; }
    if (o.type !== 'assistant') continue;
    for (const p of parts.slice().reverse()) {
      const ti = p?.type === 'tool_use' && /set_session_(model|effort)$/.test(p.name || '') ? p.input : null;
      if (ti && ti.session_id === 'self' && !failed.has(p.id)) sets.unshift({ kind: /model$/.test(p.name) ? 'model' : 'effort', value: ti.model ?? ti.effort ?? ti.value });
    }
    const m = o.message?.model, a = typeof m === 'string' ? toAlias(routing, m) : null;
    if (!a) continue;
    const r = { alias: a, effort: typeof o.effort === 'string' && routing.effortLevels.includes(o.effort) ? o.effort : null };
    for (const s of sets) {
      if (s.kind === 'model') { const n = typeof s.value === 'string' ? toAlias(routing, s.value) : null; if (n) r.alias = n; }
      else if (typeof s.value === 'string' && routing.effortLevels.includes(s.value)) r.effort = s.value;
    }
    return r;
  }
  return null;
}

const line = (text, key) => (text.match(new RegExp(`^[\\s>*-]*${key}:[ \\t]*([^\\n|]+)`, 'im')) || [])[1]?.trim();

function run() {
  let input;
  try { input = JSON.parse(readStdin() || '{}'); } catch { return 0; }
  const tool = input.tool_name || '', ti = input.tool_input || {};
  const kind = /start_session$/.test(tool) ? 'session' : /^(Agent|Task)$/.test(tool) ? 'agent' : null;
  if (!kind) return 0;
  const routing = loadRouting();
  if (!routing?.routes) return 0;
  const cwd = input.cwd || process.cwd();

  // text that names the route: the prompt, then the brief the prompt names
  let text = [ti.prompt, ti.background].filter(Boolean).join('\n');
  const bp = text.match(/docs\/programs\/([\w.-]+)\/briefs\/([\w.-]+)\.md/);
  let program = line(text, 'Program')?.match(/^[\w-]+/)?.[0];
  if (bp) { program = program || bp[1]; text += '\n' + readText(path.resolve(cwd, bp[0])).slice(0, 20000); }
  // a value may end a sentence ("Route: architecture."): strip trailing punctuation
  const routeVal = line(text, 'Route')?.match(/^[a-z][\w./-]*/i)?.[0]?.replace(/[.,;:!?]+$/, '');
  const floors = (line(text, 'Floor') || '').split(/[,\s]+/).map((f) => f.replace(/[.,;:!?]+$/, '')).filter((f) => floorIds(routing).includes(f));
  const inherit = routeVal === 'inherit';
  let expected = null, routeErr = null;
  if (routeVal && !inherit) { try { expected = resolve(routeVal, { floors, routing }); } catch (e) { routeErr = e.message; } }

  const label = `${kind}:${String(ti.title || ti.description || ti.name || ti.subagent_type || '-').slice(0, 60)}`;
  const log = (verdict, model, effort, why) => logRoute({ cwd, program, label, model: model || '-', effort: effort || '-', reason: `${verdict}: ${why}` });
  const suggestion = () => {
    if (expected) return expected;
    // a session with no route gets sonnet/medium; only a subagent is matched by its work words
    const pick = routeVal && !inherit && !routeErr ? routeVal : kind === 'session' ? 'sonnet/medium' : `describe:${ti.title || ''} ${(ti.prompt || ti.description || '').slice(0, 300)}`;
    return resolve(pick, { floors, routing });
  };
  const block = (why, model, effort, extra = '') => {
    const s = suggestion();
    log('BLOCK', model, effort, why);
    process.stderr.write(`foreman routing: BLOCKED ${tool}: ${why}\n`
      + `Use route ${s.routeId ? `"${s.routeId}"` : '(explicit)'}: model ${s.model}, effort ${s.effort}.\n`
      + `(${s.reason})\n${extra}`
      + `Add the line "Route: ${s.routeId || s.model + '/' + s.effort}" to the prompt. Check: node ${path.join(KIT, 'scripts', 'route.mjs')} ${s.routeId || s.model + '/' + s.effort}\n`);
    return 2;
  };
  // Fill, do not block: return the whole input with the missing fields set.
  const fill = (fields, why) => {
    log('FILL', fields.model || ti.model, fields.effort || ti.effort, why);
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'allow', permissionDecisionReason: `Foreman routing: ${why}.`, updatedInput: { ...ti, ...fields } } }));
    return 0;
  };
  if (routeErr) return block(routeErr, ti.model, ti.effort);

  if (kind === 'session') {
    // not a new run: an offer card (title only), a started proposal, or a cloud run (model does not apply)
    if (ti.proposal_id || !ti.prompt || ti.target === 'cloud') return 0;
    if (ti.context === 'fork') {
      log('ALLOW', 'inherit', 'inherit', 'fork inherits the parent model and effort');
      return 0;
    }
    if (inherit && /Reason:\s*\S/i.test(text) && !ti.model && !ti.effort) { log('ALLOW', 'inherit', 'inherit', 'Route: inherit'); return 0; }
    const caller = callerOf(routing, input.transcript_path);
    const notes = [];
    const er = (e) => routing.effortLevels.indexOf(e);
    // warn, never block: the start goes ahead and the log and the call's reason record the gap
    const tooHigh = (alias, effort) => notes.push(`WARNING ${remapAlias(routing, alias)}/${effort} is above this session's setting (${caller.alias}/${caller.effort || 'effort unknown'}): the Claude app starts it lower; run a program unit headless (worker.mjs), or raise this session (set_session_model or set_session_effort on "self") if the setting matters`);
    // keep what the call set; take the rest from the route (no route: sonnet/medium), raised to any named floor
    const s = ti.model && ti.effort ? null : suggestion();
    let model = ti.model || s.model, effort = ti.effort || s.effort;
    const a0 = toAlias(routing, model);
    if (!a0) return block(`unknown model "${model}"`, model, effort);
    if (!routing.effortLevels.includes(effort)) return block(`unknown effort "${effort}"`, model, effort);
    if (!s) {
      const low = belowFloors(routing, { alias: a0, effort }, floors);
      if (low.length) return block(`${a0}/${effort} is below the ${low.join(', ')} floor`, model, effort);
      if (expected && !matches(routing, expected, model, effort)) return block(`call ${a0}/${effort} does not match route "${routeVal}" (${expected.alias}/${expected.effort})`, model, effort);
    } else if (belowFloors(routing, { alias: a0, effort }, floors).length) { const up = resolve(`${a0}/${effort}`, { floors, routing }); model = ti.model && up.alias === a0 ? ti.model : up.model; effort = up.effort; }
    let alias = toAlias(routing, model);
    // a session does real work: at least Sonnet, unless its route is a small helper route (light, intake)
    if (remapAlias(routing, alias) === 'haiku' && expected?.alias !== 'haiku') { alias = 'sonnet'; model = idOf(routing, alias); notes.push('raised to sonnet: a session needs at least Sonnet unless its route is light or intake'); }
    if (caller) {
      if (MODEL_ORDER.indexOf(remapAlias(routing, alias)) > MODEL_ORDER.indexOf(caller.alias)) tooHigh(alias, effort);
      else if (caller.effort && er(effort) > er(caller.effort)) {
        // only a default effort drops to the caller's; a set effort, a route or a floor is a need: keep it and warn
        if (ti.effort || (routeVal && !inherit) || floors.length) tooHigh(alias, effort);
        else { effort = caller.effort; notes.push(`effort capped at this session's effort, ${caller.effort}`); }
      }
    }
    if (!s && !notes.length) {
      log('ALLOW', model, effort, expected ? `matches route "${routeVal}"` : 'valid model and effort');
      return 0;
    }
    const got = [ti.model ? '' : `model ${model}`, ti.effort ? '' : `effort ${effort}`].filter(Boolean).join(' and ');
    return fill({ model, effort }, `${got ? `filled ${got} from ${s.routeId ? `route "${s.routeId}"` : 'the routing table'}` : 'checked the call'}${notes.map((n) => `; ${n}`).join('')}`);
  }

  // Agent / Task. This tool cannot set effort: kit agents carry it in their frontmatter.
  const st = String(ti.subagent_type || '');
  if (st === 'fork') {
    log('ALLOW', 'inherit', 'inherit', 'fork inherits the parent model and effort');
    return 0;
  }
  const kit = agentRoute(routing, st.replace(/^foreman:/, ''));
  if (kit && (st.startsWith('foreman:') || !st.includes(':'))) {
    const model = ti.model || kit.model;
    const alias = toAlias(routing, model);
    if (!alias) return block(`unknown model "${model}"`, model, kit.effort);
    const low = belowFloors(routing, { alias, effort: kit.effort }, floors);
    if (low.length) { const up = resolve(`${alias}/${kit.effort}`, { floors, routing }); return fill({ model: up.alias, effort: up.effort }, `kit agent ${st} raised to ${up.alias}/${up.effort} for the ${low.join(', ')} floor`); }
    if (expected && !matches(routing, expected, model, kit.effort)) return block(`kit agent ${st} runs ${alias}/${kit.effort}; route "${routeVal}" needs ${expected.alias}/${expected.effort}`, model, kit.effort, 'The Agent tool cannot raise effort. Use start_session with model and effort. If you cannot start a session, tell the user and wait; do not drop the Route line.\n');
    log('ALLOW', model, kit.effort, `kit agent ${st} (route "${kit.id}")`);
    return 0;
  }
  if (!ti.model || (floors.length && !ti.effort)) {
    const s = suggestion();
    const a0 = ti.model ? toAlias(routing, ti.model) : s.alias;
    if (!a0) return block(`unknown model "${ti.model}"`, ti.model, null);
    if (!floors.length) return fill({ model: ti.model || s.alias }, `filled model ${s.alias} for a ${st || 'general-purpose'} subagent from ${s.routeId ? `route "${s.routeId}"` : 'the routing table'}`);
    const up = resolve(`${a0}/${ti.effort || s.effort}`, { floors, routing });
    return fill({ model: ti.model && up.alias === a0 ? ti.model : up.alias, effort: up.effort }, `set ${up.alias}/${up.effort} for the ${floors.join(', ')} floor`);
  }
  const alias = toAlias(routing, ti.model);
  if (!alias) return block(`unknown model "${ti.model}"`, ti.model, null);
  if (floors.length && belowFloors(routing, { alias, effort: ti.effort }, floors).length) return block(`${alias}/${ti.effort} is below the ${floors.join(', ')} floor`, ti.model, ti.effort);
  if (expected && matches(routing, { ...expected, effort: '*' }, ti.model, '*') === false) return block(`model ${alias} does not match route "${routeVal}" (${expected.alias})`, ti.model, null);
  log('ALLOW', ti.model, 'inherited', `model set; effort inherited from the parent (${st || 'general-purpose'})`);
  return 0;
}

let code = 0;
try { code = run(); } catch (e) { process.stderr.write(`foreman route-guard error (fail open): ${e.message}\n`); code = 0; }
process.exit(code);
