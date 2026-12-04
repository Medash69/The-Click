import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Leaf } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { getBudget, measureEntries } from '../lib/eroom'
import { usePassport } from '../state'

const configured = Number(import.meta.env.VITE_EROOM_FLOOR_BYTES)
export const floor = Number.isInteger(configured) && configured >= 16384 ? configured : 49152
const ArtBudget = createContext<number | null>(null)
const formatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })
const weight = (bytes: number | null) => bytes === null ? '—' : `${formatter.format(bytes / 1024)} Kio`

type Reading = ReturnType<typeof measureEntries> & { key: string; path: string; start: number; previous: number | null; budget: number | null; session: number }

export function EcoBoundary({ children }: { children: ReactNode }) {
  const { key, pathname } = useLocation()
  const [reading, setReading] = useState<Reading | null>(null)
  const [history, setHistory] = useState<Reading[]>([])
  const [snapshot, setSnapshot] = useState({ key, start: 0, previous: null as number | null, session: 0 })
  if (snapshot.key !== key) {
    setSnapshot({
      key, start: performance.now(),
      previous: reading?.key === snapshot.key && !reading.unknown ? reading.transferred : null,
      session: reading?.key === snapshot.key ? reading.session : snapshot.session,
    })
  }
  const budget = getBudget(snapshot.previous, floor)

  useEffect(() => {
    if (!globalThis.performance?.getEntriesByType) return
    performance.setResourceTimingBufferSize?.(1500)
    const capture = () => {
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
      const navigation = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
      const entries = resources.filter((entry) => entry.startTime >= snapshot.start)
      const sizes = measureEntries(snapshot.start === 0 ? [...navigation, ...entries] : entries)
      const result: Reading = { ...sizes, key, path: pathname, start: snapshot.start, previous: snapshot.previous, budget, session: snapshot.session + sizes.transferred }
      setReading(result)
      setHistory((rows) => {
        const last = rows.at(-1)
        if (last?.start === result.start && last.transferred === result.transferred && last.unknown === result.unknown && last.cache === result.cache) return rows
        return [...(last?.start === result.start ? rows.slice(0, -1) : rows).slice(-24), result]
      })
    }
    let timer = window.setTimeout(capture, 150)
    const observer = typeof PerformanceObserver === 'function' ? new PerformanceObserver(() => {
      clearTimeout(timer)
      timer = window.setTimeout(capture, 120)
    }) : null
    if (observer && PerformanceObserver.supportedEntryTypes?.includes('resource')) observer.observe({ type: 'resource', buffered: true })
    return () => { clearTimeout(timer); observer?.disconnect() }
  }, [budget, key, pathname, snapshot])

  const current = reading?.key === key ? reading : null
  const status = !current ? 'Mesure en cours' : current.unknown ? 'Mesure partielle' : current.budget === null ? (current.start === 0 ? 'Page de référence' : 'Référence précédente indisponible') : current.transferred <= current.budget ? 'Conforme' : 'Budget dépassé'
  const reduction = current && !current.unknown && current.previous ? formatter.format((1 - current.transferred / current.previous) * 100) + ' %' : '—'

  return <ArtBudget.Provider value={budget ?? (snapshot.start === 0 ? null : floor)}>
    {children}
    <details className="eco-meter" data-route={pathname} data-status={status} data-bytes={current?.transferred} data-budget={budget ?? undefined}>
      <summary><Leaf size={15} aria-hidden /> <strong>Eco Meter</strong><span>{current?.unknown ? 'Partiel' : weight(current?.transferred ?? null)}</span></summary>
      <div className="meter-content">
        <h2>Budget de navigation</h2>
        <p>{status}</p>
        <dl><dt>Transféré sur cette page</dt><dd>{weight(current?.transferred ?? null)}</dd><dt>Page précédente</dt><dd>{weight(snapshot.previous)}</dd><dt>Budget autorisé</dt><dd>{weight(budget)}</dd><dt>Réduction</dt><dd>{reduction}</dd><dt>Total observé</dt><dd>{weight(current?.session ?? null)}</dd><dt>Corps décodés</dt><dd>{weight(current?.decoded ?? null)}</dd><dt>Ressources en cache</dt><dd>{current?.cache ?? '—'}</dd><dt>Mesures indisponibles</dt><dd>{current?.unknown ?? '—'}</dd></dl>
        {history.length > 0 && <details><summary>Historique de la session</summary><ol>{history.map((row) => <li key={row.start}>{row.path} · {weight(row.transferred)}{row.unknown > 0 && ' observés (partiel)'}</li>)}</ol></details>}
      </div>
    </details>
  </ArtBudget.Provider>
}

export function useArtSource(src: string, batch = 1) {
  const { passport } = usePassport()
  const budget = useContext(ArtBudget)
  if (passport.eco) return null
  const max = budget === null ? Infinity : Math.max(0, budget - 4096) / batch
  const era = src.startsWith('/images/eras/')
  const fullLimit = era ? 8704 : src.includes('portal') || src.includes('hero-gallery') ? 114688 : 24576
  if (max < (era ? 4096 : 6144)) return null
  return src.endsWith('.webp') && max < fullLimit ? src.replace(/\.webp$/, '-low.webp') : src
}

export function Art({ src, alt, className, batch = 1 }: { src: string; alt: string; className?: string; batch?: number }) {
  const variant = useArtSource(src, batch)
  return variant && <img className={className} src={variant} alt={alt} decoding="async" />
}
