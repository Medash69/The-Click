import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { requestAccount, type Discovery, type Member } from './lib/account'
import { initialPassport, parsePassport, passportKey, type Passport } from './lib/passport'

const memberHint = 'the-click-account-session'
type Credentials = { email: string; password: string }
type PassportState = {
  passport: Passport
  update: (fn: (current: Passport) => Passport) => void
  reset: () => Promise<boolean>
  storageFailed: boolean
  member: Member | null
  restoringSession: boolean
  syncError: string
  retrySync: () => void
  trackDiscovery: (discovery: Discovery) => void
  signIn: (credentials: Credentials, registration?: { name: string; importGuest: boolean }) => Promise<string | undefined>
  signOut: () => Promise<string | undefined>
}
const PassportContext = createContext<PassportState | null>(null)
const sameDiscovery = (a: Discovery, b: Discovery) => a.slug === b.slug && a.year === b.year

function rememberSession(active: boolean) {
  try {
    if (active) window.localStorage.setItem(memberHint, '1')
    else window.localStorage.removeItem(memberHint)
  } catch { /* The browser cookie remains the authority. */ }
}

export function PassportProvider({ children }: { children: ReactNode }) {
  const [guest, setGuest] = useState(() => {
    try { return parsePassport(window.localStorage.getItem(passportKey)) } catch { return initialPassport() }
  })
  const [member, setMember] = useState<Member | null>(null)
  const [restoringSession, setRestoringSession] = useState(() => {
    try { return window.localStorage.getItem(memberHint) === '1' } catch { return false }
  })
  const [draft, setDraft] = useState<Passport | null>(null)
  const [pending, setPending] = useState<Discovery[]>([])
  const [storageFailed, setStorageFailed] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [syncError, setSyncError] = useState('')
  const [exclusive, setExclusive] = useState(false)
  const operation = useRef<Promise<void> | null>(null)
  const blockWrites = useRef(false)
  const restore = useRef<AbortController | null>(null)

  useEffect(() => {
    try { window.localStorage.setItem(passportKey, JSON.stringify(guest)) } catch { setStorageFailed(true) }
  }, [guest])

  useEffect(() => {
    try { if (window.localStorage.getItem(memberHint) !== '1') return } catch { return }
    const controller = new AbortController()
    restore.current = controller
    void requestAccount('session', 'GET', undefined, controller.signal).then((result) => {
      if (controller.signal.aborted) return
      setRestoringSession(false)
      if ('error' in result) return
      setMember(result.member)
      rememberSession(Boolean(result.member))
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!member || exclusive || syncing || syncError || (!draft && !pending.length)) return
    const timer = window.setTimeout(() => {
      if (blockWrites.current) return
      setSyncing(true)
      operation.current = requestAccount('progress', 'PUT', { passport: draft ?? member.passport, discoveries: pending })
        .then((result) => {
          if ('error' in result || !result.member) {
            setSyncError(result.error ?? 'Reconnectez-vous pour enregistrer le passeport.')
            return
          }
          setMember(result.member)
          setDraft((value) => value === draft ? null : value)
          setPending((values) => values.filter((value) => !pending.some((sent) => sameDiscovery(value, sent))))
        })
        .finally(() => { operation.current = null; setSyncing(false) })
    }, 180)
    return () => window.clearTimeout(timer)
  }, [member, draft, pending, syncing, syncError, exclusive])

  const update = useCallback((fn: (current: Passport) => Passport) => {
    if (!member) { setGuest(fn); return }
    setDraft((value) => {
      const previous = value ?? member.passport
      const next = fn(previous)
      return next === previous ? value : next
    })
  }, [member])

  const trackDiscovery = useCallback((value: Discovery) => {
    if (!member || member.history.some((entry) => sameDiscovery(entry, value))) return
    setPending((values) => values.some((entry) => sameDiscovery(entry, value)) ? values : [...values, value])
  }, [member])

  async function signIn(credentials: Credentials, registration?: { name: string; importGuest: boolean }) {
    restore.current?.abort()
    setRestoringSession(false)
    const result = await requestAccount(registration ? 'register' : 'login', 'POST', {
      ...credentials, ...(registration && { name: registration.name, ...(registration.importGuest && { passport: guest }) }),
    })
    if ('error' in result || !result.member) return result.error ?? 'Connexion impossible.'
    setMember(result.member)
    rememberSession(true)
  }

  async function memberAction(action: 'logout' | 'progress') {
    blockWrites.current = true
    setExclusive(true)
    try {
      await operation.current
      if (action === 'logout' && member && (draft || pending.length)) {
        const saved = await requestAccount('progress', 'PUT', { passport: draft ?? member.passport, discoveries: pending })
        if ('error' in saved && saved.status !== 401) return saved.error
      }
      const result = await requestAccount(action, action === 'logout' ? 'POST' : 'DELETE')
      if ('error' in result) return result.error
      setMember(result.member)
      setDraft(null)
      setPending([])
      setSyncError('')
      if (action === 'logout') rememberSession(false)
    } finally {
      blockWrites.current = false
      setExclusive(false)
    }
  }

  async function reset() {
    if (!member) { setGuest(initialPassport()); return true }
    const error = await memberAction('progress')
    if (error) setSyncError(error)
    return !error
  }

  return <PassportContext.Provider value={{
    passport: draft ?? member?.passport ?? guest, update, reset, storageFailed, member, restoringSession, syncError,
    retrySync: () => setSyncError(''), trackDiscovery, signIn, signOut: () => memberAction('logout'),
  }}>{children}</PassportContext.Provider>
}

export function usePassport() {
  const context = useContext(PassportContext)
  if (!context) throw new Error('Passeport indisponible')
  return context
}
