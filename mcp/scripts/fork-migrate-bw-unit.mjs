#!/usr/bin/env node
// Fork (furittsu-desu/openGym), one-time: weigh-ins stored in S.bwUnit -> stored in S.unit.
//
// Until the v1.4.5 merge the fork stored body weight in its own unit (S.bwUnit, e.g. kg weigh-ins
// on an lb profile). Upstream reads body weight as S.unit in many places (pull-up load, calories,
// strength level, the Coach, exports), so the fork now stores it in S.unit like upstream and only
// shows it in S.bwUnit (frontend/src/lib/bw-unit.js). This converts the stored values once:
// every weigh-in (and each timed reading), targetW, and a session's `bw`. Each weigh-in gets a new
// edit stamp `t`, so a device that still holds the old numbers loses the sync merge to this copy.
// It writes through the api (PUT /api/data with baseRev), like the MCP's write tools.
//
// Same env as the MCP: OPENGYM_DATA (+ OPENGYM_URL) or OPENGYM_URL + OPENGYM_TOKEN.
// Dry run by default; pass --write to save. Safe to run twice: it stops when nothing is left
// to convert (S.bwStoredIn === S.unit).
import { apiConfig, apiFetch, profilePaths } from '../src/api-client.js'
import { convertExact, EXACT_STORE } from '../../frontend/src/lib/units.js'

const write = process.argv.includes('--write')
const cfg = apiConfig(process.env)
const paths = profilePaths(cfg)
const got = await apiFetch(cfg, paths.data)
const doc = got.body?.state
if (!doc || typeof doc !== 'object') { console.error('no synced state on the server'); process.exit(1) }
const S = structuredClone(doc)
const unit = S.unit === 'lb' ? 'lb' : 'kg'
const from = S.bwUnit === 'kg' || S.bwUnit === 'lb' ? S.bwUnit : unit
if (S.bwStoredIn === unit || from === unit) {
  console.log(JSON.stringify({ converted: false, reason: 'already stored in the profile unit', unit, bwUnit: S.bwUnit ?? null, rev: got.body.rev }))
  process.exit(0)
}
const c = w => (Number.isFinite(Number(w)) && w !== null && w !== '' ? convertExact(Number(w), from, unit, EXACT_STORE) : w)
const now = Date.now()
let n = 0, readings = 0, sessions = 0
S.bodyweight = (S.bodyweight || []).map((b, i) => {
  if (!b || typeof b !== 'object') return b
  const out = { ...b, w: c(b.w), t: now + i }
  if (Array.isArray(b.ins)) out.ins = b.ins.map(r => (r && typeof r === 'object' ? (readings++, { ...r, w: c(r.w), ...(r.t ? { t: now + i } : {}) }) : r))
  n++
  return out
})
if (S.targetW != null) S.targetW = c(S.targetW)
for (const list of [S.workouts, S.active ? [S.active] : []]) {
  for (const w of list || []) if (w && w.bw != null) { w.bw = c(w.bw); sessions++ }
}
S.bwStoredIn = unit
const sample = (S.bodyweight || []).slice(-3).map(b => ({ d: b.d, w: b.w }))
const summary = { from, to: unit, weighIns: n, readings, sessions, targetW: S.targetW ?? null, sample, rev: got.body.rev }
if (!write) { console.log(JSON.stringify({ dry_run: true, ...summary })); process.exit(0) }
const put = await apiFetch(cfg, paths.data, {
  method: 'PUT',
  body: { state: S, baseRev: got.body.rev ?? 0, ...(typeof got.body.wid === 'string' ? { baseWid: got.body.wid } : typeof doc._wid === 'string' ? { baseWid: doc._wid } : {}) },
})
if (put.status === 409) { console.error('409: the profile changed in between; nothing saved, run it again'); process.exit(2) }
console.log(JSON.stringify({ saved: true, ...summary, newRev: put.body?.rev ?? null }))
