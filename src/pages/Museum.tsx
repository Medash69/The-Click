import { ArrowRight, AudioLines, Check, Clock, Gamepad2, LockKeyhole } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import { Link, useParams } from 'react-router-dom'
import { eras, products, rooms, years, type Year } from '../../data/museum'
import { Art } from '../components/Eco'
import { MuseumCarousel } from '../components/MuseumCarousel'
import ThreeDCardDemo from '../components/3d-card-demo'
import { Action, Back, MeterBar, PageTitle, RoomIcon, Speaker } from '../components/UI'
import { grant, hasReward, readingProgress, roomReward } from '../lib/passport'
import { usePassport } from '../state'

export function RoomGrid({ limit = rooms.length }: { limit?: number }) {
  const { passport } = usePassport()
  return <div className="room-grid">{rooms.slice(0, limit).map((room) => {
    const count = products.filter((product) => product.roomId === room.id && hasReward(passport, 'product', product.slug)).length
    return <Link className="room-card" to={`/museum/${room.id}`} key={room.id} style={{ '--accent': room.color } as CSSProperties}>
      <Art className="card-art" src={room.image} alt="" batch={limit + 1} />
      <div className="card-gradient" />
      <div className="card-top"><span className="room-icon"><RoomIcon id={room.id} /></span><span className="card-arrow"><ArrowRight size={18} aria-hidden /></span></div>
      <div className="card-content"><h3>{room.title}</h3><p>{room.shortDescription}</p><span>{count} / 3 fragments</span></div>
    </Link>
  })}</div>
}

export function Hall() {
  const { passport } = usePassport()
  const reading = readingProgress(passport, products)
  return <div className="wrap inner hall">
    <div className="hall-title"><PageTitle kicker="MUSÉE DES RÉUSSITES HUMAINES" title="Le Grand Hall."><p>Ouvrez une porte et retrouvez les innovations qui ont façonné 2046.</p></PageTitle><Action to="/timeline" subtle>Machine temporelle</Action></div>
    <RoomGrid />
    <MuseumCarousel />
    <div className="split hall-doors"><Link className="feature-link tile" to="/games"><Gamepad2 /><div><h2>Games Room</h2><p>Trois missions pour mettre vos connaissances à l’épreuve.</p></div><ArrowRight /></Link>
      <Link className="feature-link tile" to="/earth-2046"><LockKeyhole /><div><h2>Terre 2046</h2><p>{reading.complete ? 'Votre exposition finale est déverrouillée.' : `${reading.count} / ${reading.total} cartels lus`}</p></div><ArrowRight /></Link></div>
  </div>
}

const roomMissions = {
  energy: { question: 'Comment utiliser en soirée une partie du surplus solaire produit à midi ?', options: ['Déplacer la production au lendemain', 'Stocker le surplus ou décaler certains usages', 'Ignorer la demande du quartier'], correct: 1 },
  mobility: { question: 'Un quartier mal desservi compte des habitants sans voiture. Quel choix améliore leur mobilité ?', options: ['Réserver les navettes aux automobilistes', 'Allonger le trajet des bus sans revoir les arrêts', 'Relier des arrêts accessibles aux lignes régulières'], correct: 2 },
  agriculture: { question: 'Le sol est humide après la pluie. Comment adapter l’irrigation ?', options: ['Vérifier l’humidité et ajuster l’arrosage au besoin réel', 'Garder le même débit sur toutes les parcelles', 'Arroser davantage avant de vérifier les cultures'], correct: 0 },
  habitat: { question: 'Un logement perd beaucoup de chaleur. Quelle action réduit son besoin de chauffage ?', options: ['Programmer l’éclairage', 'Améliorer l’isolation en maintenant une ventilation adaptée', 'Augmenter la consigne de chauffage'], correct: 1 },
  technology: { question: 'Un agent propose une action coûteuse et difficile à annuler. Qui doit donner le feu vert ?', options: ['L’agent, dans tous les cas', 'Le fabricant de l’appareil à distance', 'Une personne responsable, avec les éléments pour décider'], correct: 2 },
  humanity: { question: 'Quel choix facilite l’accès à un outil de prévention connecté ?', options: ['Prévoir un accompagnement et une alternative accessible', 'Exiger le smartphone le plus récent', 'Ne diffuser que les alertes automatiques'], correct: 0 },
}

export function RoomPage() {
  const { roomId } = useParams()
  const room = rooms.find(({ id }) => id === roomId)
  const { passport, update } = usePassport()
  const exhibits = products.filter((product) => product.roomId === roomId)
  const ids = exhibits.map(({ slug }) => slug)
  const [missionAnswer, setMissionAnswer] = useState('')
  useEffect(() => {
    if (room) update((current) => grant(current, 'visit', room.id))
    setMissionAnswer('')
  }, [room, update])
  if (!room) return <div className="wrap inner"><PageTitle title="Salle introuvable" /><Action to="/museum">Voir les salles</Action></div>
  const count = ids.filter((id) => hasReward(passport, 'product', id)).length
  const mission = hasReward(passport, 'mission', room.id)
  const completed = hasReward(passport, 'room', room.id)
  const challenge = roomMissions[room.id]
  return <div className="wrap inner exhibit" style={{ '--accent': room.color } as CSSProperties}>
    <Back to="/museum">Le Grand Hall</Back>
    <div className="room-banner">
      <Art className="card-art" src={room.image} alt="Illustration de la salle en 2046" batch={4} />
      <div className="card-gradient" />
      <div><span className="room-icon"><RoomIcon id={room.id} size={26} /></span><PageTitle title={room.title}><p>{room.description}</p></PageTitle></div>
    </div>
    <div className="room-progress"><span>{count} / 3 fragments collectés</span><MeterBar value={count} max={3} label="Fragments collectés" color={room.color} /><span>{completed && <Check size={16} />} {room.badgeName}</span></div>
    {room.id === 'agriculture' && <p className="lab-room-link"><Action to="/laboratoire" subtle>Observer la balise Vigie 2046</Action></p>}
    <section className="room-exhibits"><h2>Les innovations</h2><div className="room-grid">{exhibits.map((product, index) => <ThreeDCardDemo key={product.slug} disableMotion={passport.eco}><Link className="tile product-tile exhibit-link" to={`/product/${product.slug}`}>
      <Art className="product-tile-art" src={product.image} alt="" batch={4} />
      <span className="room-icon"><RoomIcon id={room.id} /></span><span className="product-order">0{index + 1}</span><h3>{product.title}</h3><p>{product.shortDescription}</p><span className="product-open">{hasReward(passport, 'product', product.slug) ? 'Fragment collecté' : 'Ouvrir la fiche'}<ArrowRight size={16} /></span>
    </Link></ThreeDCardDemo>)}</div></section>
    <section className="tile mission"><h2>Mission de la salle</h2><p>{room.mission}</p><p>{challenge.question}</p>
      {!mission ? <div className="answer-grid">{challenge.options.map((answer, index) => <button className="button subtle" type="button" key={answer} onClick={() => { const correct = index === challenge.correct; setMissionAnswer(correct ? 'correct' : 'wrong'); if (correct) update((current) => roomReward(grant(current, 'mission', room.id), room.id, ids)) }}>{answer}</button>)}</div> : <p className="success"><Check size={18} /> Mission validée.</p>}
      {missionAnswer === 'wrong' && <p role="status">Relisez les cartels de la salle et essayez une autre réponse.</p>}
    </section>
  </div>
}

export function EraControl({ year, change }: { year: Year; change: (value: Year) => void }) {
  return <div className="era-control"><div role="group" aria-label="Époques" className="era-buttons">{eras.map((era) => <button type="button" onKeyDown={(event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    const index = years.indexOf(era.year) + (event.key === 'ArrowLeft' ? -1 : 1)
    const next = years[Math.min(years.length - 1, Math.max(0, index))]
    change(next)
    event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-year="${next}"]`)?.focus()
  }} key={era.year} data-year={era.year} onClick={() => change(era.year)} aria-pressed={year === era.year}>
    <strong>{era.year}</strong><span>{era.label}</span></button>)}</div>
    <input type="range" min="0" max={years.length - 1} step="1" value={years.indexOf(year)} aria-label="Année d’exposition" aria-valuetext={String(year)} onChange={(event) => change(years[Number(event.target.value)])} />
  </div>
}

export function useEra(initial: Year = 2026) {
  const [year, setYear] = useState<Year>(initial)
  const [playing, setPlaying] = useState(false)
  const { passport } = usePassport()
  const active = playing && !passport.eco
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => setYear((year) => years[(years.indexOf(year) + 1) % years.length]), 3800)
    return () => window.clearInterval(timer)
  }, [active])
  return { year, change: setYear, active, toggle: () => setPlaying(!playing), canPlay: !passport.eco }
}

export function Timeline() {
  const { year, change, active, toggle, canPlay } = useEra()
  const [comparison, setComparison] = useState<Year | null>(null)
  const era = eras.find((entry) => entry.year === year)!
  return <div className="wrap inner" style={{ '--accent': era.color } as CSSProperties}><Back to="/museum">Le Grand Hall</Back><PageTitle title="Machine temporelle"><p>Explorez les changements au fil des cinq époques.</p></PageTitle>
    <EraControl year={year} change={change} /><div className="actions">{canPlay && <button type="button" className="button subtle" onClick={toggle}><Clock size={17} /> {active ? 'Arrêter la lecture automatique' : 'Lecture automatique'}</button>}<button className="button subtle" type="button" aria-expanded={comparison !== null} onClick={() => setComparison(comparison === null ? 2046 : null)}>Comparer les époques</button></div>
    <section className="tile timeline-panel"><p className="kicker"><span />{year}</p><h2>{era.title}</h2><Speaker text={`${year}. ${era.title}. Retrouvez les dix-huit innovations du musée pour cette époque.`} /></section>
    {comparison !== null && <label>Époque de référence <select value={comparison} onChange={(event) => setComparison(Number(event.target.value) as Year)}>{years.map((value) => <option key={value}>{value}</option>)}</select></label>}
    <div className="grid-list">{products.map((product) => <Link key={product.slug} className="feature-link tile" to={`/product/${product.slug}?year=${year}`}><AudioLines size={16} /><span>{product.timeline.find((entry) => entry.year === year)?.title}{comparison !== null && <><br /><small>{comparison} · {product.timeline.find((entry) => entry.year === comparison)?.title}</small></>}</span><ArrowRight size={17} /></Link>)}</div>
  </div>
}
