import { describe, it, expect } from 'vitest'
import { bwUnitOf, bwConverts, bwView, bwStore, bwPointsView, profileUnitOf } from './bw-unit.js'

describe('body weight in its own unit (fork)', () => {
  it('bwUnitOf: S.bwUnit when valid, else the profile unit, else kg', () => {
    expect(bwUnitOf({ unit: 'lb', bwUnit: 'kg' })).toBe('kg')
    expect(bwUnitOf({ unit: 'kg', bwUnit: 'lb' })).toBe('lb')
    expect(bwUnitOf({ unit: 'lb' })).toBe('lb')
    expect(bwUnitOf({ unit: 'lb', bwUnit: 'stone' })).toBe('lb')
    expect(bwUnitOf({})).toBe('kg')
    expect(bwUnitOf(null)).toBe('kg')
    expect(profileUnitOf({ unit: 'lb', bwUnit: 'kg' })).toBe('lb')
  })

  it('does nothing when the units match', () => {
    const S = { unit: 'lb', bwUnit: 'lb' }
    expect(bwConverts(S)).toBe(false)
    expect(bwView(177.5, S)).toBe(177.5)
    expect(bwStore(177.5, S)).toBe(177.5)
    const pts = [{ y: 1 }]
    expect(bwPointsView(pts, S)).toBe(pts)
  })

  it('typed kg on an lb profile reads back exactly as typed', () => {
    const S = { unit: 'lb', bwUnit: 'kg' }
    for (const kg of [80.6, 81.3, 80.2, 70, 55.5, 120.1]) {
      const stored = bwStore(kg, S)
      expect(stored).toBeGreaterThan(kg * 2.2)
      expect(bwView(stored, S)).toBe(kg)
    }
  })

  it('typed lb on a kg profile reads back exactly as typed', () => {
    const S = { unit: 'kg', bwUnit: 'lb' }
    for (const lb of [177.7, 150, 199.9]) expect(bwView(bwStore(lb, S), S)).toBe(lb)
  })

  it('converts differences and chart points', () => {
    const S = { unit: 'lb', bwUnit: 'kg' }
    expect(bwView(bwStore(81.3, S) - bwStore(80.6, S), S)).toBe(0.7)
    expect(bwPointsView([{ t: 1, y: bwStore(80, S) }], S)).toEqual([{ t: 1, y: 80 }])
  })

  it('shows a weigh-in upstream rounded to 0.1 lb as typed', () => {
    const S = { unit: 'lb', bwUnit: 'kg' }
    expect(bwView(175.3, S)).toBe(79.5)
    expect(bwView(0.44, S, 2)).toBe(0.2)
  })

  it('leaves non-numbers alone', () => {
    const S = { unit: 'lb', bwUnit: 'kg' }
    expect(bwView(null, S)).toBe(null)
    expect(bwStore('', S)).toBe('')
  })
})

import { dualUnit } from './bw-unit.js'
describe('dualUnit (fork)', () => {
  it('gives the other unit to one decimal', () => {
    expect(dualUnit(135, 'lb')).toBe('~61.2 kg')
    expect(dualUnit(60, 'kg')).toBe('~132.3 lb')
  })
  it('is empty for nothing to show', () => {
    expect(dualUnit(0, 'lb')).toBe('')
    expect(dualUnit(null, 'kg')).toBe('')
    expect(dualUnit(50, 'stone')).toBe('')
  })
})
