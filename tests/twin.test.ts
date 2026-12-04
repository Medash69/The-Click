import { expect, it } from 'vitest'
import { moistureLimit, twinReading } from '../src/lib/twin'
import { grant, initialPassport, readingProgress, totalXp } from '../src/lib/passport'

it('simulates a smooth baseline, an immediate threshold and gradual drainage', () => {
  const normal = Array.from({ length: 100 }, (_, tick) => twinReading(tick))
  expect(normal.every(({ moisture }) => moisture < moistureLimit)).toBe(true)
  expect(normal.slice(1).every(({ moisture }, index) => Math.abs(moisture - normal[index].moisture) < 2)).toBe(true)
  expect(twinReading(23, 23).alert).toBe(true)
  expect(twinReading(24, 23).moisture).toBeLessThan(twinReading(23, 23).moisture)
  expect(twinReading(100, 23).alert).toBe(false)
})

it('counts distinct confirmed editions, including when they are read twice', () => {
  const products = [{ slug: 'solar', timeline: [{ year: 2006 }, { year: 2046 }] }]
  const first = grant(initialPassport(), 'read', 'solar:2006')
  expect(readingProgress(grant(first, 'read', 'solar:2006'), products)).toEqual({ count: 1, total: 2, complete: false })
  const complete = grant(first, 'read', 'solar:2046')
  expect(readingProgress(complete, products).complete).toBe(true)
  expect(totalXp(complete)).toBe(10)
})
