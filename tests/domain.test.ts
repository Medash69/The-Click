import { describe, expect, it } from 'vitest'
import { analyzeScenario, createDecision } from '../src/lib/detective'
import { initialPassport, grant, levelFor, parsePassport, roomReward, totalXp } from '../src/lib/passport'
import { evaluateCity } from '../src/lib/city'
import { bytesFor, getBudget, measureEntries } from '../src/lib/eroom'

describe('Data Detective', () => {
  it.each([['duplicate', 5200], ['missing', 4400], ['negative', 3800], ['inconsistent', 6400], ['clean', 4800]] as const)('simulates %s and preserves source rows', (id, before) => {
    const result = analyzeScenario(id)
    expect(result.before).toBe(before)
    expect(result.after).toBe(4800)
    expect(result.proposed).toHaveLength(12)
    expect(result.anomalies.length).toBe(id === 'clean' ? 0 : 1)
  })

  it('requires a reason and records full snapshots without mutating them', () => {
    const result = analyzeScenario('duplicate')
    expect(() => createDecision(result, 'accepted', ' ')).toThrow()
    const entry = createDecision(result, 'review', 'Contrôler le capteur')
    expect(entry).toMatchObject({ decision: 'review', before: 5200, after: 4800 })
    expect(entry.original).not.toBe(result.original)
    expect(entry.original).toHaveLength(13)
    expect(() => createDecision(analyzeScenario('clean'), 'accepted', 'Contrôler le capteur')).toThrow()
  })
})

describe('Memory Passport', () => {
  it('awards actions only once and derives badges and levels', () => {
    const visit = grant(initialPassport(), 'visit', 'energy')
    expect(totalXp(grant(visit, 'visit', 'energy'))).toBe(20)
    const explored = ['solar', 'grid', 'battery'].reduce((passport, slug) => grant(passport, 'product', slug), visit)
    expect(totalXp(explored)).toBe(110)
    expect(roomReward(explored, 'energy', ['solar', 'grid', 'battery'])).toBe(explored)
    const mission = grant(explored, 'mission', 'energy')
    const completed = roomReward(mission, 'energy', ['solar', 'grid', 'battery'])
    expect(totalXp(completed)).toBe(220)
    expect(levelFor(totalXp(completed)).name).toBe('Explorer')
    expect(parsePassport(JSON.stringify(completed))).toEqual(completed)
    expect(parsePassport('{bad')).toEqual(initialPassport())
    expect(parsePassport('{"version":2}')).toEqual(initialPassport())
    expect(levelFor(1500).name).toBe('Humanity Legend')
  })
})

describe('Green city', () => {
  it('adds independent simulated environmental and social effects within the budget', () => {
    expect(evaluateCity([])).toMatchObject({ budget: 100, water: 100, energy: 100, valid: true })
    expect(evaluateCity(['solar', 'solar', 'access'])).toMatchObject({ budget: 61, eco: 22, social: 28, valid: true })
    expect(evaluateCity(['solar', 'storage', 'transit', 'water', 'recycle', 'buildings', 'access']).valid).toBe(false)
  })
})

describe('EROOM', () => {
  it('enforces the exact two-thirds rule with an adjustable floor', () => {
    expect(getBudget(null, 40)).toBeNull()
    expect(getBudget(600, 40)).toBe(400)
    expect(getBudget(400, 40)).toBe(266)
    expect(getBudget(40, 40)).toBe(40)
  })

  it('distinguishes cache, transferred data and unavailable resource timing', () => {
    expect(bytesFor({ transferSize: 0, decodedBodySize: 200, encodedBodySize: 120 })).toEqual({ transferred: 0, decoded: 200, encoded: 120, cache: true, known: true })
    expect(bytesFor({ transferSize: 0, decodedBodySize: 0, encodedBodySize: 0, deliveryType: 'cache' }).known).toBe(true)
    expect(measureEntries([{ transferSize: 0, decodedBodySize: 0, encodedBodySize: 0 }, { transferSize: 800, decodedBodySize: 1200, encodedBodySize: 500 }])).toEqual({ transferred: 800, decoded: 1200, encoded: 500, cache: 0, unknown: 1 })
  })
})
