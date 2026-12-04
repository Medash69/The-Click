import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import type { Server } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { openAccountStore } from '../backend/accounts'
import { createMuseumHttpServer } from '../backend/http-server'
import { openVisitPlanStore } from '../backend/visit-plans'
import { grant, initialPassport } from '../src/lib/passport'

const explorer = { email: 'explorer@example.com', password: 'Une longue phrase !', name: 'Camille' }
const product = { slug: 'smart-cars', year: 2006 }

function stop(server: Server) {
  return new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
}

describe('Museum accounts', () => {
  it('keeps opaque sessions, password hashes and separate histories across database reopen', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'click-accounts-'))
    const path = join(directory, 'museum.sqlite')
    const passport = { ...initialPassport(), name: explorer.name }
    const accounts = openAccountStore(path)
    const plans = openVisitPlanStore(path)
    try {
      const plan = plans.create({ title: 'Visite', rooms: [], products: [] })
      const first = await accounts.register(explorer.email, explorer.password, passport)
      const second = await accounts.register('autre@example.com', explorer.password, initialPassport())
      expect(first?.token).toMatch(/^[a-z0-9_-]{43}$/i)
      expect(second?.token).not.toBe(first?.token)
      const firstId = first!.progress.user.id
      accounts.saveProgress(firstId, grant(passport, 'product', product.slug), [{ ...product, year: 2006 }])
      const firstHistory = accounts.getSession(first!.token)?.history
      accounts.saveProgress(firstId, grant(passport, 'quiz', product.slug), [{ ...product, year: 2006 }])
      expect(accounts.getSession(first!.token)?.history).toEqual(firstHistory)

      const check = new DatabaseSync(path)
      try {
        const hashes = check.prepare('SELECT password_salt, password_hash FROM accounts').all()
        expect(hashes).toHaveLength(2)
        expect(hashes[0].password_salt).not.toBe(hashes[1].password_salt)
        expect(hashes[0].password_hash).not.toBe(hashes[1].password_hash)
        expect(JSON.stringify(hashes)).not.toContain(explorer.password)
        expect(JSON.stringify(check.prepare('SELECT token_hash FROM account_sessions').all())).not.toContain(first!.token)
      } finally {
        check.close()
      }

      const reopened = openAccountStore(path)
      try {
        expect(reopened.getSession(first!.token)).toMatchObject({
          passport: { rewards: [{ type: 'product', id: product.slug }, { type: 'quiz', id: product.slug }] },
          history: [{ ...product, discoveredAt: expect.any(String) }],
        })
        expect(reopened.getSession(second!.token)?.history).toEqual([])
        expect(plans.get(plan.id)).toEqual(plan)
        const denied = await reopened.login(explorer.email, 'Une réponse incorrecte')
        expect(denied).toBeUndefined()
        const login = await reopened.login(explorer.email, explorer.password, first!.token)
        expect(login?.progress.user.id).toBe(firstId)
        expect(reopened.getSession(first!.token)).toBeUndefined()
        expect(reopened.getSession(login!.token)?.history).toEqual(firstHistory)
        const clock = new DatabaseSync(path)
        try {
          clock.prepare('UPDATE account_sessions SET expires_at = ? WHERE account_id = ?').run(0, firstId)
          expect(reopened.getSession(login!.token)).toBeUndefined()
          expect(reopened.getSession(second!.token)?.history).toEqual([])
        } finally {
          clock.close()
        }
      } finally {
        reopened.close()
      }
    } finally {
      accounts.close()
      plans.close()
      await rm(directory, { recursive: true, force: true })
    }
  }, 15_000)

  it('registers, imports an opted-in passport, isolates progress and revokes a signed-out session over HTTP', async () => {
    const store = openVisitPlanStore(':memory:')
    const accounts = openAccountStore(':memory:')
    const app = createMuseumHttpServer({ store, accounts, publicBaseUrl: 'https://museum.test' })
    app.listen(0, '127.0.0.1')
    await once(app, 'listening')
    const address = app.address()
    if (!address || typeof address === 'string') throw new Error('Expected an HTTP port')
    const base = `http://127.0.0.1:${address.port}/api/account`
    const call = (path: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}) => fetch(base + path, {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })

    try {
      expect(await (await call('/session')).json()).toEqual({ user: null })
      expect((await call('/progress', 'PUT', { passport: initialPassport() })).status).toBe(401)
      expect((await call('/register', 'POST', explorer, { origin: 'https://different.test' })).status).toBe(403)
      expect((await call('/register', 'POST', { ...explorer, password: 'x'.repeat(32768) })).status).toBe(413)
      expect((await call('/register', 'POST', { ...explorer, password: 'short' })).status).toBe(400)

      const guestPassport = grant(initialPassport(), 'visit', 'mobility')
      const registered = await call('/register', 'POST', { ...explorer, email: 'Explorer@EXAMPLE.com', passport: guestPassport })
      expect(registered.status).toBe(201)
      expect(registered.headers.get('cache-control')).toBe('no-store')
      const sessionCookie = registered.headers.get('set-cookie') ?? ''
      expect(sessionCookie).toMatch(/^__Secure-click_session=[a-z\d_-]{43};/i)
      expect(sessionCookie).toContain('Secure')
      expect(sessionCookie).toContain('HttpOnly')
      expect(sessionCookie).toContain('SameSite=Strict')
      expect(sessionCookie).toContain('Path=/api/account')
      const cookie = sessionCookie.split(';')[0]
      const registeredPayload = await registered.json()
      expect(registeredPayload).toMatchObject({ user: { email: explorer.email }, passport: { name: explorer.name, rewards: guestPassport.rewards }, history: [] })
      expect((await call('/register', 'POST', explorer)).status).toBe(409)

      const progress = { passport: grant(guestPassport, 'product', product.slug), discoveries: [product, product] }
      expect((await call('/progress', 'PUT', progress, { cookie, 'sec-fetch-site': 'same-site' })).status).toBe(403)
      expect((await call('/progress', 'PUT', { ...progress, discoveries: [{ ...product, year: 2027 }] }, { cookie })).status).toBe(400)
      expect((await call('/progress', 'PUT', progress, { cookie })).status).toBe(200)
      const session = await (await call('/session', 'GET', undefined, { cookie })).json()
      expect(session).toMatchObject({ user: registeredPayload.user, history: [{ ...product, discoveredAt: expect.any(String) }] })

      const loggedOut = await call('/logout', 'POST', undefined, { cookie })
      expect(loggedOut.headers.get('set-cookie')).toContain('Max-Age=0')
      expect(await (await call('/session', 'GET', undefined, { cookie })).json()).toEqual({ user: null })
      expect((await call('/login', 'POST', { email: explorer.email, password: 'incorrect password' })).status).toBe(401)
      const loggedIn = await call('/login', 'POST', { email: explorer.email, password: explorer.password })
      const newCookie = loggedIn.headers.get('set-cookie')?.split(';')[0] ?? ''
      expect(newCookie).not.toBe(cookie)
      expect(await loggedIn.json()).toMatchObject({ history: session.history })
      const cleared = await call('/progress', 'DELETE', undefined, { cookie: newCookie })
      expect(await cleared.json()).toMatchObject({ user: registeredPayload.user, passport: { rewards: [] }, history: [] })
    } finally {
      await stop(app)
      accounts.close()
      store.close()
    }
  }, 30_000)
})
