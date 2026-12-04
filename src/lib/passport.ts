import { z } from 'zod'

const weights = { visit: 20, product: 30, quiz: 10, room: 100, mission: 10, detective: 50, game: 100, eco: 0, read: 5 } as const
const rewardKinds = ['visit', 'product', 'quiz', 'room', 'mission', 'detective', 'game', 'eco', 'read'] as const
const rewardSchema = z.object({ type: z.enum(rewardKinds), id: z.string().regex(/^[a-z0-9:-]{1,64}$/) })
export const passportSchema = z.object({
  version: z.literal(1), name: z.string().trim().min(1).max(30), avatar: z.enum(['solar', 'scientist', 'robot', 'traveler', 'architect', 'nature']),
  eco: z.boolean(), sound: z.boolean(), rewards: z.array(rewardSchema).max(250),
})

export type Passport = z.infer<typeof passportSchema>
export type Reward = z.infer<typeof rewardSchema>['type']
export const passportKey = 'the-click-passport-v1'
export const avatars = [
  { id: 'solar', name: 'Solar Engineer', xp: 0 }, { id: 'scientist', name: 'Eco Scientist', xp: 0 },
  { id: 'robot', name: 'Green Robot', xp: 0 }, { id: 'traveler', name: 'Time Traveler', xp: 100 },
  { id: 'nature', name: 'Nature Guardian', xp: 300 }, { id: 'architect', name: 'Future Architect', xp: 1000 },
] as const
export const levels = [
  { name: 'Time Traveler', xp: 0 }, { name: 'Explorer', xp: 100 }, { name: 'Innovator', xp: 300 },
  { name: 'Planet Guardian', xp: 600 }, { name: 'Future Architect', xp: 1000 }, { name: 'Humanity Legend', xp: 1500 },
] as const

export function initialPassport(): Passport {
  return { version: 1, name: 'Explorateur', avatar: 'solar', eco: false, sound: false, rewards: [] }
}

export function parsePassport(raw: string | null): Passport {
  try {
    const result = passportSchema.parse(JSON.parse(raw ?? 'null'))
    result.rewards = [...new Map(result.rewards.map((reward) => [`${reward.type}:${reward.id}`, reward])).values()]
    if (!avatars.some(({ id, xp }) => id === result.avatar && totalXp(result) >= xp)) result.avatar = 'solar'
    return result
  } catch {
    return initialPassport()
  }
}

export function hasReward(passport: Passport, type: Reward, id: string) {
  return passport.rewards.some((reward) => reward.type === type && reward.id === id)
}

export function readingProgress(passport: Passport, products: readonly { slug: string; timeline: readonly { year: number }[] }[]) {
  const confirmed = new Set(passport.rewards.filter(({ type }) => type === 'read').map(({ id }) => id))
  const all = products.flatMap(({ slug, timeline }) => timeline.map(({ year }) => `${slug}:${year}`))
  const count = all.filter((id) => confirmed.has(id)).length
  return { count, total: all.length, complete: all.length > 0 && count === all.length }
}

export function grant(passport: Passport, type: Reward, id: string): Passport {
  if (hasReward(passport, type, id)) return passport
  return { ...passport, rewards: [...passport.rewards, rewardSchema.parse({ type, id })] }
}

export function roomReward(passport: Passport, id: string, productIds: string[]) {
  return hasReward(passport, 'mission', id) && productIds.every((productId) => hasReward(passport, 'product', productId))
    ? grant(passport, 'room', id) : passport
}

export function totalXp(passport: Passport) {
  return passport.rewards.reduce((total, reward) => total + weights[reward.type], 0)
}

export function setEco(passport: Passport, active: boolean) {
  const next = { ...passport, eco: active }
  return active ? grant(next, 'eco', 'enabled') : next
}

export function levelFor(xp: number) {
  const index = levels.findLastIndex((level) => xp >= level.xp)
  return { ...levels[Math.max(0, index)], level: Math.max(0, index) + 1 }
}
