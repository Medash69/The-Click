import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import type { Year } from '../data/museum'
import { initialPassport, parsePassport, type Passport } from '../src/lib/passport'
import { openMuseumDatabase } from './database'

export const sessionLifetimeSeconds = 30 * 24 * 60 * 60
const tokenPattern = /^[\w-]{43}$/
const keyLength = 32
const scryptOptions = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
const dummySalt = randomBytes(16)
const dummyPasswordHash = randomBytes(keyLength)

type User = { id: string; email: string }
type Discovery = { slug: string; year: Year }
type AccountRow = User & { passport: string }
type CredentialRow = AccountRow & { password_hash: string; password_salt: string }

function hashPassword(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, scryptOptions, (error, key) => error ? reject(error) : resolve(key))
  })
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export function openAccountStore(path?: string) {
  const database = openMuseumDatabase(path)
  database.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      passport TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS account_sessions (
      token_hash TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS account_sessions_expiry ON account_sessions(expires_at);
    CREATE TABLE IF NOT EXISTS account_discoveries (
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      slug TEXT NOT NULL,
      year INTEGER NOT NULL,
      discovered_at TEXT NOT NULL,
      PRIMARY KEY (account_id, slug, year)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS museum_admins (
      account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE
    ) STRICT;
  `)

  const createAccount = database.prepare(`
    INSERT INTO accounts (id, email, password_salt, password_hash, passport)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT(email) DO NOTHING
  `)
  const accountById = database.prepare('SELECT id, email, passport FROM accounts WHERE id = ?')
  const credentialByEmail = database.prepare('SELECT id, email, password_salt, password_hash, passport FROM accounts WHERE email = ?')
  const sessionAccount = database.prepare(`
    SELECT accounts.id, accounts.email, accounts.passport FROM account_sessions
    JOIN accounts ON accounts.id = account_sessions.account_id WHERE token_hash = ? AND expires_at > ?
  `)
  const createSession = database.prepare('INSERT INTO account_sessions (token_hash, account_id, expires_at) VALUES (?, ?, ?)')
  const removeSession = database.prepare('DELETE FROM account_sessions WHERE token_hash = ?')
  const removeExpiredSessions = database.prepare('DELETE FROM account_sessions WHERE expires_at <= ?')
  const writePassport = database.prepare('UPDATE accounts SET passport = ? WHERE id = ?')
  const writeDiscovery = database.prepare(`
    INSERT INTO account_discoveries (account_id, slug, year, discovered_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(account_id, slug, year) DO NOTHING
  `)
  const readHistory = database.prepare(`
    SELECT slug, year, discovered_at AS discoveredAt FROM account_discoveries WHERE account_id = ?
    ORDER BY discovered_at DESC, slug ASC, year DESC
  `)
  const removeHistory = database.prepare('DELETE FROM account_discoveries WHERE account_id = ?')
  const findAdmin = database.prepare('SELECT account_id FROM museum_admins WHERE account_id = ?')
  const addAdmin = database.prepare('INSERT OR IGNORE INTO museum_admins(account_id) VALUES (?)')

  function transaction<T>(change: () => T) {
    database.exec('BEGIN IMMEDIATE')
    try {
      const result = change()
      database.exec('COMMIT')
      return result
    } catch (error) {
      database.exec('ROLLBACK')
      throw error
    }
  }

  function formatProgress({ id, email, passport }: AccountRow) {
    return {
      user: { id, email, role: findAdmin.get(id) ? 'admin' : 'visitor' },
      passport: parsePassport(passport),
      history: readHistory.all(id) as (Discovery & { discoveredAt: string })[],
    }
  }

  function lookupSession(token?: string) {
    if (!token || !tokenPattern.test(token)) return undefined
    return sessionAccount.get(hashToken(token), Date.now()) as AccountRow | undefined
  }

  function logout(token?: string) {
    if (token && tokenPattern.test(token)) removeSession.run(hashToken(token))
  }

  function issueSession(account: AccountRow, priorToken?: string) {
    const token = randomBytes(32).toString('base64url')
    const now = Date.now()
    removeExpiredSessions.run(now)
    logout(priorToken)
    createSession.run(hashToken(token), account.id, now + sessionLifetimeSeconds * 1000)
    return { token, progress: formatProgress(account) }
  }

  return {
    async seedAdmin(email: string, password: string, passport: Passport, discoveries: readonly Discovery[]) {
      const existing = credentialByEmail.get(email) as CredentialRow | undefined
      const salt = existing ? Buffer.from(existing.password_salt, 'hex') : randomBytes(16)
      const key = await hashPassword(password, salt)
      if (existing && !timingSafeEqual(key, Buffer.from(existing.password_hash, 'hex'))) return false
      return transaction(() => {
        const id = existing?.id ?? randomUUID()
        if (!existing && createAccount.run(id, email, salt.toString('hex'), key.toString('hex'), JSON.stringify(passport)).changes !== 1) return false
        writePassport.run(JSON.stringify(passport), id)
        addAdmin.run(id)
        const date = new Date().toISOString()
        for (const { slug, year } of discoveries) writeDiscovery.run(id, slug, year, date)
        return true
      })
    },
    async register(email: string, password: string, passport: Passport, priorToken?: string) {
      const salt = randomBytes(16)
      const key = await hashPassword(password, salt)
      const record = { id: randomUUID(), email, passport: JSON.stringify(passport) }
      return transaction(() => {
        const result = createAccount.run(record.id, email, salt.toString('hex'), key.toString('hex'), record.passport)
        if (result.changes === 0) return undefined
        return issueSession(record, priorToken)
      })
    },
    async login(email: string, password: string, priorToken?: string) {
      const record = credentialByEmail.get(email) as CredentialRow | undefined
      const salt = record ? Buffer.from(record.password_salt, 'hex') : dummySalt
      const expected = record ? Buffer.from(record.password_hash, 'hex') : dummyPasswordHash
      const key = await hashPassword(password, salt)
      if (!timingSafeEqual(key, expected) || !record) return undefined
      return transaction(() => {
        const account = accountById.get(record.id) as AccountRow | undefined
        return account ? issueSession(account, priorToken) : undefined
      })
    },
    logout,
    getSession(token?: string) {
      const account = lookupSession(token)
      return account ? formatProgress(account) : undefined
    },
    sessionAccountId(token?: string) {
      return lookupSession(token)?.id
    },
    saveProgress(id: string, passport: Passport, discoveries: readonly Discovery[]) {
      return transaction(() => {
        const record = accountById.get(id) as AccountRow | undefined
        if (!record) return undefined
        const priorRewards = parsePassport(record.passport).rewards
        const combinedRewards = [...new Map([...priorRewards, ...passport.rewards].map((reward) => [`${reward.type}:${reward.id}`, reward])).values()]
        const nextPassport = JSON.stringify(parsePassport(JSON.stringify({ ...passport, rewards: combinedRewards })))
        writePassport.run(nextPassport, id)
        const discoveredAt = new Date().toISOString()
        for (const { slug, year } of discoveries) writeDiscovery.run(id, slug, year, discoveredAt)
        return formatProgress({ ...record, passport: nextPassport })
      })
    },
    resetProgress(id: string) {
      return transaction(() => {
        const record = accountById.get(id) as AccountRow | undefined
        if (!record) return undefined
        if (findAdmin.get(id)) return formatProgress(record)
        const passport = JSON.stringify(initialPassport())
        writePassport.run(passport, id)
        removeHistory.run(id)
        return formatProgress({ ...record, passport })
      })
    },
    close() {
      database.close()
    },
  }
}

export type AccountStore = ReturnType<typeof openAccountStore>
