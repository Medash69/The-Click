import type { IncomingMessage, ServerResponse } from 'node:http'
import { z } from 'zod'
import { products, roomIds, years } from '../data/museum'
import { initialPassport, parsePassport, passportSchema } from '../src/lib/passport'
import { sessionLifetimeSeconds, type AccountStore } from './accounts'
import { json, readJsonBody } from './http-json'

const maxBodyBytes = 32 * 1024
const productSlugs = new Set(products.map(({ slug }) => slug))
const gameIds = new Set(['green-city', 'timeline-quiz', 'data-detective'])
const knownRoomIds = new Set<string>(roomIds)
const accountPassport = passportSchema.strict().refine(({ rewards }) => rewards.every(({ type, id }) => {
  if (type === 'product' || type === 'quiz') return productSlugs.has(id)
  if (type === 'read') {
    const [slug, year, extra] = id.split(':')
    return !extra && productSlugs.has(slug) && years.some((value) => String(value) === year)
  }
  if (type === 'visit' || type === 'room' || type === 'mission') return knownRoomIds.has(id)
  if (type === 'game') return gameIds.has(id)
  return type === 'detective' ? id === 'solar' : id === 'enabled'
}), 'Récompense inconnue')

const credentials = z.strictObject({
  email: z.string().max(254).trim().toLowerCase().pipe(z.email()),
  password: z.string().min(10).max(128),
})
const registration = credentials.extend({
  name: z.string().max(30).trim().min(1).optional(),
  passport: accountPassport.optional(),
})
const update = z.strictObject({
  passport: accountPassport,
  discoveries: z.array(z.strictObject({
    slug: z.string().max(64).refine((slug) => productSlugs.has(slug)),
    year: z.literal(years),
  })).max(products.length * years.length).default([]),
})

const guestSession = { user: null }
const bodyErrors = {
  400: 'Le contenu JSON est invalide.',
  413: 'Le contenu dépasse 32 Kio.',
  415: 'Le type de contenu doit être application/json.',
}
const routes = {
  '/api/account/session': ['GET'],
  '/api/account/register': ['POST'],
  '/api/account/login': ['POST'],
  '/api/account/logout': ['POST'],
  '/api/account/progress': ['PUT', 'DELETE'],
} satisfies Record<string, string[]>

function isAccountRoute(pathname: string): pathname is keyof typeof routes {
  return Object.hasOwn(routes, pathname)
}

function createAuthLimiter() {
  const windows = new Map<string, { count: number; expires: number }>()
  let cleanupAt = 0
  let active = 0

  return async <T>(address: string, email: string, run: () => Promise<T>) => {
    const now = Date.now()
    const interval = 60_000
    if (now >= cleanupAt) {
      for (const [key, entry] of windows) if (entry.expires <= now) windows.delete(key)
      cleanupAt = now + interval
    }
    const ipKey = `ip:${address}`
    const accountKey = `email:${email}`
    const ip = windows.get(ipKey)
    const account = windows.get(accountKey)
    if (active >= 4 || windows.size >= 8_000 || (ip && ip.expires > now && ip.count >= 60) || (account && account.expires > now && account.count >= 12)) {
      return { limited: true } as const
    }
    for (const [key, entry] of [[ipKey, ip], [accountKey, account]] as const) {
      const next = entry && entry.expires > now ? { ...entry, count: entry.count + 1 } : { count: 1, expires: now + interval }
      windows.set(key, next)
    }
    active++
    try {
      return { limited: false, result: await run() } as const
    } finally {
      active--
    }
  }
}

export function createAccountHandler(store: AccountStore, publicBaseUrl?: string) {
  const publicUrl = publicBaseUrl ? new URL(publicBaseUrl) : undefined
  const secure = publicUrl?.protocol === 'https:'
  const cookieName = secure ? '__Secure-click_session' : 'click_session'
  const limitAuth = createAuthLimiter()

  function writeCookie(response: ServerResponse, token = '') {
    response.setHeader('set-cookie', `${cookieName}=${token}; Path=/api/account; HttpOnly; SameSite=Strict; Max-Age=${token ? sessionLifetimeSeconds : 0}${secure ? '; Secure' : ''}`)
  }

  function isSameOrigin(request: IncomingMessage) {
    const host = request.headers.host?.toLowerCase()
    if (!host) return false
    const isLoopback = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host)
    if (!isLoopback && host !== publicUrl?.host) return false
    const site = request.headers['sec-fetch-site']
    if (site && site !== 'same-origin' && site !== 'none') return false
    const origin = request.headers.origin
    return origin === undefined || (host === publicUrl?.host && origin === publicUrl.origin) || (isLoopback && origin === `http://${host}`)
  }

  return async (request: IncomingMessage, response: ServerResponse, pathname: string) => {
    if (!isAccountRoute(pathname)) {
      json(response, 404, { error: 'Ressource introuvable.' })
      return
    }
    if (!isSameOrigin(request)) {
      json(response, 403, { error: 'Cette origine ne peut pas accéder au compte.' })
      return
    }
    const method = request.method ?? ''
    if (!routes[pathname].includes(method)) {
      response.setHeader('allow', routes[pathname].join(', '))
      json(response, 405, { error: 'Méthode non autorisée.' })
      return
    }

    const token = request.headers.cookie?.split(';').map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1)
    if (pathname === '/api/account/session') {
      json(response, 200, store.getSession(token) ?? guestSession)
      return
    }

    const body = await readJsonBody(request, maxBodyBytes, pathname === '/api/account/logout' || method === 'DELETE')
    if (response.destroyed) return
    if (!body.valid) {
      if (body.status !== 400) response.setHeader('connection', 'close')
      json(response, body.status, { error: bodyErrors[body.status] })
      return
    }
    if (pathname === '/api/account/logout') {
      store.logout(token)
      writeCookie(response)
      json(response, 200, guestSession)
      return
    }

    if (method === 'DELETE') {
      const id = store.sessionAccountId(token)
      const nextProgress = id ? store.resetProgress(id) : undefined
      if (nextProgress) json(response, 200, nextProgress)
      else json(response, 401, { error: 'Connectez-vous pour modifier votre progression.' })
      return
    }

    if (pathname === '/api/account/progress') {
      const id = store.sessionAccountId(token)
      if (!id) {
        json(response, 401, { error: 'Connectez-vous pour modifier votre progression.' })
        return
      }
      const parsed = update.safeParse(body.value)
      if (!parsed.success) {
        json(response, 400, { error: 'Les données de progression sont invalides.' })
        return
      }
      json(response, 200, store.saveProgress(id, parsed.data.passport, parsed.data.discoveries))
      return
    }

    const register = pathname === '/api/account/register'
    const parsed = (register ? registration : credentials).safeParse(body.value)
    if (!parsed.success) {
      json(response, 400, { error: 'Vérifiez votre adresse e-mail, votre pseudonyme et votre mot de passe (10 à 128 caractères).' })
      return
    }
    const { email, password } = parsed.data
    const auth = await limitAuth(request.socket.remoteAddress ?? '', email, () => {
      if (!register) return store.login(email, password, token)
      const { name, passport } = parsed.data as z.infer<typeof registration>
      const selectedPassport = passport ? parsePassport(JSON.stringify(passport)) : initialPassport()
      return store.register(email, password, { ...selectedPassport, name: name ?? selectedPassport.name }, token)
    })
    if (auth.limited) {
      response.setHeader('retry-after', '60')
      json(response, 429, { error: 'Trop de tentatives. Réessayez dans une minute.' })
    } else if (!auth.result) {
      if (register) json(response, 409, { error: 'Cette adresse e-mail est déjà utilisée.' })
      else json(response, 401, { error: 'Adresse e-mail ou mot de passe incorrect.' })
    } else {
      writeCookie(response, auth.result.token)
      json(response, register ? 201 : 200, auth.result.progress)
    }
  }
}
