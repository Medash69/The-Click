import { Check, Clock, Database, GitCompareArrows, Sparkles } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { eras, goals, products, rooms, years, type Product, type TimelineEntry, type Year } from '../../data/museum'
import { Art } from '../components/Eco'
import { Action, Back, Out, PageTitle, RoomIcon, Speaker } from '../components/UI'
import { compareEras } from '../lib/eraCompare'
import { analyzeScenario } from '../lib/detective'
import { grant, hasReward, roomReward } from '../lib/passport'
import { usePassport } from '../state'
import { EraControl, useEra } from './Museum'

const statusLabels: Record<TimelineEntry['factualStatus'], string> = {
  'HISTORICAL FACT': 'Fait historique', 'CURRENT TECHNOLOGY': 'Technologie actuelle', 'ANNOUNCED PROJECT': 'Projet annoncé',
  'SCIENTIFIC PROJECTION': 'Projection scientifique', 'IMAGINED FUTURE': 'Fiction 2046',
}
const referenceKwh = new Intl.NumberFormat('fr-FR').format(analyzeScenario('clean').before)

export function SourcesList({ sources }: { sources: TimelineEntry['sources'] }) {
  return sources.length === 0 ? <p>Concept fictif de l’exposition.</p> : <ul className="source-list">{sources.map((source) => <li key={`${source.url}-${source.supportedClaim}`}>
    <Out href={source.url}>{source.title}</Out><p>{source.publisher} · {source.publicationDate ?? 'sans date de publication'} · consulté le {source.accessDate}</p><p>{source.supportedClaim}</p>
  </li>)}</ul>
}

function EntrySummary({ entry }: { entry: TimelineEntry }) {
  return <><span className="status-tag">{statusLabels[entry.factualStatus]}</span><h2>{entry.title}</h2><p className="summary-text">{entry.summary}</p><p>{entry.description}</p></>
}

function Exhibit({ product, initial }: { product: Product; initial: Year }) {
  const { year, change, active, toggle, canPlay } = useEra(initial)
  const { passport, update, trackDiscovery, restoringSession } = usePassport()
  useEffect(() => {
    if (restoringSession) return
    update((current) => grant(current, 'read', `${product.slug}:${year}`))
    trackDiscovery({ slug: product.slug, year })
  }, [update, trackDiscovery, product.slug, year, restoringSession])
  const [compare, setCompare] = useState(false)
  const [target, setTarget] = useState<Year>(2046)
  const [attempt, setAttempt] = useState<{ year: Year; index: number }>()
  const [verify, setVerify] = useState(false)
  const room = rooms.find(({ id }) => id === product.roomId)!
  const era = eras.find((item) => item.year === year)!
  const entry = product.timeline.find((item) => item.year === year)!
  const pair = compare ? compareEras(product, year, target) : undefined
  const hasFragment = hasReward(passport, 'product', product.slug)
  const readId = `${product.slug}:${year}`
  const isRead = hasReward(passport, 'read', readId)
  const readCount = product.timeline.filter((item) => hasReward(passport, 'read', `${product.slug}:${item.year}`)).length
  const nextUnread = product.timeline.find((item) => !hasReward(passport, 'read', `${product.slug}:${item.year}`))
  const correct = attempt?.year === year && attempt.index === entry.quiz.correctIndex
  const tried = attempt?.year === year
  const destination = room.id === 'energy' && product.slug === 'solar-energy'
  const seen = (answer: number) => {
    setAttempt({ year, index: answer })
    if (answer === entry.quiz.correctIndex) update((current) => grant(current, 'quiz', product.slug))
  }
  const collect = () => update((current) => roomReward(grant(current, 'product', product.slug), room.id, products.filter((item) => item.roomId === room.id).map(({ slug }) => slug)))
  return <div className="wrap inner exhibit" style={{ '--accent': era.color } as CSSProperties}>
    <Back to={`/museum/${room.id}`}>{room.title}</Back>
    <PageTitle kicker={`${room.title} · COLLECTION`} title={product.title}><p>{product.shortDescription}</p></PageTitle>
    <EraControl year={year} change={change} />
    <div className="actions timeline-actions"><button className="button subtle" type="button" aria-expanded={compare} onClick={() => setCompare(!compare)}><GitCompareArrows size={17} /> Comparer</button>{canPlay && <button className="button subtle" type="button" onClick={toggle}><Clock size={16} /> {active ? 'Arrêter la lecture automatique' : 'Lecture automatique'}</button>}</div>
    {compare && <section className="tile compare-panel"><label>Année à comparer <select value={target} onChange={(event) => setTarget(Number(event.target.value) as Year)}>{years.map((value) => <option key={value}>{value}</option>)}</select></label><div className="split">{pair?.map((item, index) => <article key={index}><p className="kicker"><span />{item.year}</p><Art src={item.image} alt={item.imageAlt} className="comparison-art" batch={5} /><EntrySummary entry={item} /><dl><dt>Avantages</dt><dd>{item.advantages.join(' ')}</dd><dt>Limites</dt><dd>{item.limitations.join(' ')}</dd></dl></article>)}</div></section>}
    <article className={`exhibit-card tile era-${year}`}>
      <div className="exhibit-art era-art" key={year}><Art src={entry.image} alt={entry.imageAlt} className="card-art product-art" batch={5} /><div className="card-gradient" /><div className="art-year"><RoomIcon id={room.id} size={23} /> {year}</div></div>
      <div className="exhibit-body"><EntrySummary entry={entry} /><Speaker key={year} text={entry.audioText} />
        <div className="split impact-grid"><section><h3>Avantages</h3><ul>{entry.advantages.map((text) => <li key={text}>{text}</li>)}</ul></section><section><h3>Limites et risques</h3><ul>{entry.limitations.map((text) => <li key={text}>{text}</li>)}</ul></section></div>
        <details className="content-details"><summary>En savoir plus</summary><dl><dt>Contributions humaines</dt><dd>{entry.story}</dd><dt>Problème traité</dt><dd>{entry.problem}</dd><dt>Fonctionnement et nouveauté</dt><dd>{entry.innovation}</dd><dt>Impact environnemental</dt><dd>{entry.environmentalImpact}</dd><dt>Impact social</dt><dd>{entry.socialImpact}</dd></dl></details>
        <div className="sdgs" aria-label="Objectifs de développement durable">{entry.sdgs.map((id) => { const goal = goals.find((value) => value.id === id); return goal && <Out key={id} href={goal.url}>ODD {id} · {goal.title}</Out> })}</div>
        <div className="actions"><button type="button" className="button subtle" aria-expanded={verify} onClick={() => setVerify(!verify)}><Database size={17} /> Vérifier les données</button></div>
        {verify && <section className="sources-panel"><h3>Références pour {year}</h3><SourcesList sources={entry.sources} /></section>}
      </div>
    </article>
    <section className="tile mission reading-actions"><div><h2>Carnet de visite</h2><p>{readCount} / {years.length} époques découvertes · 5 XP à la première consultation.</p></div><div className="actions">{isRead && <span className="success"><Check size={17} aria-hidden /> Époque découverte</span>}{nextUnread && <button type="button" className="button subtle" onClick={() => { change(nextUnread.year); document.querySelector('.era-control input')?.scrollIntoView({ block: 'center' }) }}>Voir {nextUnread.year}</button>}<Link className="button subtle" to={`/guide?q=${encodeURIComponent(`${product.title} ${year}`)}`}>Demander au guide</Link></div></section>
    {destination && <section className="tile mission solar-result"><Database /><div><h2>Production annuelle simulée</h2><p><strong>{referenceKwh} kWh</strong> · Relevé pédagogique de référence</p><Link className="back" to="/games/data-detective">Ouvrir Data Detective <GitCompareArrows size={16} /></Link></div></section>}
    <section className="tile mission"><h2>Testez votre mémoire</h2><p>{entry.quiz.question}</p><div className="answer-grid">{entry.quiz.options.map((answer, index) => <button key={answer} type="button" className="button subtle" aria-pressed={tried && attempt?.index === index} onClick={() => seen(index)}>{answer}</button>)}</div>
      <div aria-live="polite">{tried && <p className={correct ? 'success' : ''}>{correct ? 'Bien vu. ' : 'Essayez encore. '}{correct && entry.quiz.explanation}</p>}</div>
      {hasFragment ? <p className="success"><Check size={18} /> Fragment dans le passeport</p> : <button className="button primary" disabled={!correct} type="button" onClick={collect}><Sparkles size={18} /> Collecter le fragment</button>}
    </section>
  </div>
}

export function ProductPage() {
  const { slug } = useParams()
  const [search] = useSearchParams()
  const product = products.find((value) => value.slug === slug)
  const requested = Number(search.get('year'))
  const initial = years.find((year) => year === requested) ?? 2026
  return product ? <Exhibit key={`${slug}-${initial}`} product={product} initial={initial} /> : <div className="wrap inner"><PageTitle title="Innovation introuvable" /><Action to="/museum">Retour au musée</Action></div>
}
