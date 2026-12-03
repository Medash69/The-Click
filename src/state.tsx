import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { initialPassport, parsePassport, passportKey, type Passport } from './lib/passport'

const PassportContext = createContext<{ passport: Passport; update: (fn: (current: Passport) => Passport) => void; reset: () => void; storageFailed: boolean } | null>(null)

export function PassportProvider({ children }: { children: ReactNode }) {
  const [passport, update] = useState(() => {
    try { return parsePassport(window.localStorage.getItem(passportKey)) } catch { return initialPassport() }
  })
  const [storageFailed, setStorageFailed] = useState(false)
  useEffect(() => {
    try { window.localStorage.setItem(passportKey, JSON.stringify(passport)) } catch { setStorageFailed(true) }
  }, [passport])
  return <PassportContext.Provider value={{ passport, update, reset: () => update(initialPassport), storageFailed }}>{children}</PassportContext.Provider>
}

export function usePassport() {
  const context = useContext(PassportContext)
  if (!context) throw new Error('Passeport indisponible')
  return context
}
