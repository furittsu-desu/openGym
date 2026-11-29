// Fork (furittsu-desu/openGym): body weight shown and typed in a unit of its own (S.bwUnit), e.g.
// lifts in lb and weigh-ins in kg. Storage follows upstream's rule: every weight in the profile,
// weigh-ins and targetW included, is in S.unit, so the many upstream readers (pull-up load,
// calories, strength level, the Coach, exports, sync) stay right. Only the body-weight card, the
// weigh-in sheets, the goal and the Stats weight chart convert, through the helpers below.
// Values are stored exactly (EXACT_STORE places), so 80.6 kg typed on an lb profile reads back
// as 80.6 kg.
import { convertExact, EXACT_STORE } from './units.js'

const unitOf = u => (u === 'lb' ? 'lb' : 'kg')
/** The profile's (storage) unit. */
export const profileUnitOf = S => unitOf(S?.unit)
/** The unit body weight is shown and typed in: S.bwUnit when set, else the profile's. */
export const bwUnitOf = S => (S?.bwUnit === 'kg' || S?.bwUnit === 'lb' ? S.bwUnit : profileUnitOf(S))
/** True when body weight is shown in a unit other than the profile's. */
export const bwConverts = S => bwUnitOf(S) !== profileUnitOf(S)

const num = v => v != null && v !== '' && Number.isFinite(Number(v))

/** A stored (profile-unit) body weight, or a difference of two, in the shown unit. One place by
 *  default, the precision a weigh-in is typed in: upstream keeps a weigh-in to 0.1 of the profile
 *  unit (175.3 lb for 79.5 kg), so a second place would show 79.51. The weekly rate asks for 2. */
export function bwView(w, S, places = 1) {
  if (!num(w) || !bwConverts(S)) return w
  const p = 10 ** places
  return Math.round(convertExact(Number(w), profileUnitOf(S), bwUnitOf(S), 6) * p) / p
}

/** A body weight typed in the shown unit, in the profile's unit for storage. */
export function bwStore(v, S) {
  if (!num(v) || !bwConverts(S)) return v
  return convertExact(Number(v), bwUnitOf(S), profileUnitOf(S), EXACT_STORE)
}

/** Chart points ({ y } in the profile unit) with y in the shown unit. */
export const bwPointsView = (points, S) => (bwConverts(S) ? points.map(p => ({ ...p, y: bwView(p.y, S) })) : points)

/** Fork: the other unit beside a lift's load in a workout, e.g. "~61.2 kg" for 135 lb. '' for none. */
export function dualUnit(value, unit) {
  if (!num(value) || !(Number(value) > 0) || (unit !== 'kg' && unit !== 'lb')) return ''
  const other = unit === 'lb' ? 'kg' : 'lb'
  return '~' + Math.round(convertExact(Number(value), unit, other, 6) * 10) / 10 + ' ' + other
}
