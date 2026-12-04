import { z } from 'zod'
import type { Year } from '../../data/museum'
import { passportSchema } from './passport'

export type Discovery = { slug: string; year: Year }
const sessionSchema = z.union([
  z.object({ user: z.null() }),
  z.object({
    user: z.object({ id: z.string(), email: z.email(), role: z.enum(['admin', 'visitor']).optional() }),
    passport: passportSchema,
    history: z.array(z.object({ slug: z.string(), year: z.literal([2006, 2016, 2026, 2036, 2046]), discoveredAt: z.string() })),
  }),
])

export type Member = Extract<z.infer<typeof sessionSchema>, { passport: unknown }>

export async function requestAccount(action: string, method = 'GET', data?: object, signal?: AbortSignal) {
  try {
    const response = await fetch(`/api/account/${action}`, {
      method, signal,
      headers: method === 'GET' ? undefined : { 'Content-Type': 'application/json' },
      body: data ? JSON.stringify(data) : undefined,
    })
    const json: unknown = await response.json()
    if (!response.ok) {
      const error = z.object({ error: z.string() }).safeParse(json)
      if (error.success && response.status < 500) return { error: error.data.error, status: response.status } as const
      throw new Error('Account service unavailable')
    }
    const result = sessionSchema.parse(json)
    return { member: result.user === null ? null : result } as const
  } catch {
    return { error: 'Le service de compte est indisponible. La visite libre reste accessible.', status: 503 } as const
  }
}
