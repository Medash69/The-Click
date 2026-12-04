import { ArrowRight, Check, CircleHelp, Clock, Database, Droplets, Gamepad2, House, Zap } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { products, years, type Year } from '../../data/museum'
import { Action, Back, PageTitle } from '../components/UI'
import { Art } from '../components/Eco'
import { evaluateCity, projects } from '../lib/city'
import { analyzeScenario, createDecision, decisionSchema, monthName, scenarios, type AuditDecision, type ScenarioId } from '../lib/detective'
import { grant, hasReward } from '../lib/passport'
import { usePassport } from '../state'

const games = [
  { slug: 'green-city', title: 'Build Your Green City', description: 'Construisez une ville durable avec 100 crédits.', kind: 'Simulation', image: '/images/habitat.webp', Icon: House },
  { slug: 'timeline-quiz', title: 'Time Machine Quiz', description: 'Reliez cinq innovations à la bonne époque.', kind: '5 questions', image: '/images/mobility.webp', Icon: Clock },
  { slug: 'data-detective', title: 'Data Detective Mission', description: 'Retrouvez une anomalie dans un relevé solaire et tracez votre décision.', kind: 'Enquête', image: '/images/energy.webp', Icon: Database },
]

export function Games() {
  const { passport } = usePassport()
  const completed = games.filter(({ slug }) => hasReward(passport, 'game', slug)).length
  return <div className="wrap inner games-landing"><Back to="/museum">Le Grand Hall</Back><div className="games-heading"><PageTitle kicker="JEUX DU MUSÉE" title="Games Room."><p>Expérimente les choix du musée et gagne des XP.</p></PageTitle><p><Gamepad2 aria-hidden /> {completed} / {games.length} missions terminées</p></div>
    <div className="games-grid">{games.map(({ slug, title, description, kind, image, Icon }) => <Link key={slug} to={`/games/${slug}`} className="game-cover"><Art src={image} alt="" className="card-art" batch={3} /><div className="card-gradient" /><span className="room-icon"><Icon /></span><div><p className="game-kind">{kind}</p><h2>{title}</h2><p>{description}</p><span className="product-open">{hasReward(passport, 'game', slug) ? 'Rejouer' : 'Lancer le jeu'}<ArrowRight size={18} aria-hidden /></span></div></Link>)}</div>
  </div>
}

export function City() {
  const [selected, setSelected] = useState<string[]>([])
  const [submitted, setSubmitted] = useState(false)
  const { update } = usePassport()
  const result = evaluateCity(selected)
  return <div className="wrap inner"><Back to="/games">Games Room</Back><PageTitle title="Build Your Green City"><p>Investissez jusqu’à 100 crédits. Atteignez 30 points environnementaux et 30 points sociaux pour valider la ville.</p></PageTitle>
    <div className="game-layout"><fieldset className="tile game-options"><legend>Technologies à financer</legend>{projects.map((project) => {
      const chosen = selected.includes(project.id)
      return <label key={project.id} className="project-item"><input type="checkbox" checked={chosen} disabled={!chosen && project.cost > result.budget} onChange={() => { setSelected(chosen ? selected.filter((value) => value !== project.id) : [...selected, project.id]); setSubmitted(false) }} /><span><strong>{project.name}</strong><small>{project.note}</small></span><b>{project.cost} crédits</b></label>
    })}</fieldset><div className="tile score-panel"><h2>Votre ville</h2><p>Tous les indicateurs sont des valeurs de jeu. Énergie et eau démarrent à 100.</p><dl aria-live="polite"><dt>Budget restant</dt><dd>{result.budget}</dd><dt>Environnement</dt><dd>{result.eco}</dd><dt>Social</dt><dd>{result.social}</dd><dt><Zap size={15} /> Énergie</dt><dd>{result.energy}</dd><dt><Droplets size={15} /> Eau</dt><dd>{result.water}</dd></dl>
      <div className="actions"><button className="button primary" type="button" disabled={!selected.length} onClick={() => { setSubmitted(true); if (result.successful) update((p) => grant(p, 'game', 'green-city')) }}>Évaluer la ville</button><button className="button subtle" type="button" onClick={() => { setSelected([]); setSubmitted(false) }}>Recommencer</button></div>
      {submitted && <p role="status" className={result.successful ? 'success' : ''}>{result.successful ? 'Ville validée. Récompense de 100 XP enregistrée dans le passeport.' : 'Ajustez vos investissements pour atteindre les deux seuils.'}</p>}
      <Link to="/games/data-detective" className="back"><Database size={15} /> Vérifier le relevé solaire de référence</Link>
    </div></div>
  </div>
}

const rounds = products.slice(0, 5).map((product, index) => ({ product, entry: product.timeline[index % 3] }))

export function TimelineQuiz() {
  const [round, setRound] = useState(0)
  const [score, setScore] = useState(0)
  const [answer, setAnswer] = useState<Year>()
  const { update } = usePassport()
  const current = rounds[round]
  const restart = () => { setRound(0); setScore(0); setAnswer(undefined) }
  return <div className="wrap inner slim"><Back to="/games">Games Room</Back><PageTitle title="Time Machine Quiz"><p>Associez chaque cartel du musée à son époque de référence.</p></PageTitle>
    {current ? <article className="tile mission"><p className="kicker"><span />QUESTION {round + 1} / {rounds.length}</p><h2>{current.product.title}</h2><p>{current.entry.summary}</p><div className="answer-grid">{years.slice(0, 3).map((year) => <button key={year} className="button subtle" disabled={answer !== undefined} aria-pressed={answer === year} type="button" onClick={() => { setAnswer(year); if (year === current.entry.year) setScore(score + 1) }}>{year}</button>)}</div>
      {answer !== undefined && <div aria-live="polite"><p>{answer === current.entry.year ? 'Bonne réponse.' : `Le cartel correspond à ${current.entry.year}.`} {current.entry.description}</p><Link className="back" to={`/product/${current.product.slug}?year=${current.entry.year}`}>Consulter le cartel et ses sources</Link><div className="actions"><button type="button" className="button primary" onClick={() => { if (round === rounds.length - 1) update((p) => grant(p, 'game', 'timeline-quiz')); setRound(round + 1); setAnswer(undefined) }}>{round === rounds.length - 1 ? 'Afficher mon score' : 'Question suivante'}</button></div></div>}
    </article> : <article className="tile mission"><h2>Score de votre voyage</h2><p role="status">{score} / {rounds.length} bonnes réponses. Parcours terminé.</p><button className="button primary" type="button" onClick={restart}>Rejouer</button></article>}
  </div>
}

const auditKey = 'the-click-audit-v1'
function loadAudits(): AuditDecision[] {
  try {
    const result = decisionSchema.array().max(100).safeParse(JSON.parse(localStorage.getItem(auditKey) ?? '[]'))
    return result.success ? result.data : []
  } catch { return [] }
}

const kwh = new Intl.NumberFormat('fr-FR')

export function Detective() {
  const [scenario, setScenario] = useState<ScenarioId>('duplicate')
  const [identification, setIdentification] = useState('')
  const [feedback, setFeedback] = useState('')
  const [reason, setReason] = useState('')
  const [audits, setAudits] = useState(loadAudits)
  const [revealed, setRevealed] = useState(false)
  const [showAudit, setShowAudit] = useState(false)
  const result = analyzeScenario(scenario)
  const latest = audits.find((entry) => entry.id === scenario)
  const { update } = usePassport()
  function submit(decision: 'accepted' | 'review') {
    if (reason.trim().length < 3) { setFeedback('Indiquez un motif d’au moins trois caractères.'); return }
    const entry = createDecision(result, decision, reason)
    const history = [entry, ...audits].slice(0, 100)
    setAudits(history)
    setReason('')
    try { localStorage.setItem(auditKey, JSON.stringify(history)); setFeedback('Décision enregistrée dans l’historique local.') } catch { setFeedback('Décision visible durant cette visite. Le stockage local est indisponible.') }
    update((passport) => grant(grant(passport, 'detective', 'solar'), 'game', 'data-detective'))
  }
  return <div className="wrap inner"><Back to="/games">Games Room</Back><PageTitle title="Data Detective Mission"><p>Contrôlez le résultat affiché dans la fiche solaire et décidez du traitement de l’écart.</p></PageTitle>
    <div className="tile mission"><div className="section-heading"><div><p className="kicker"><span /> SMART ENERGY</p><h2>Relevé solaire annuel</h2></div><Action to="/product/solar-energy" subtle>Voir la fiche solaire</Action></div>
      <p>Le total additionne les valeurs mensuelles en kWh. Chaque mois doit apparaître une fois. La référence et les scénarios sont des données simulées. Les 12 relevés de référence valent chacun 400 kWh.</p>
      <label>Scénario à rejouer <select value={scenario} onChange={(event) => { setScenario(event.target.value as ScenarioId); setRevealed(false); setIdentification(''); setFeedback(''); setReason('') }}>{Object.entries(scenarios).map(([id, title]) => <option value={id} key={id}>{title}</option>)}</select></label>
      <p className="result-number">{kwh.format(result.before)} kWh <small>Total initial</small></p>
      {latest && <p className={latest.decision === 'accepted' ? 'success' : ''}>{latest.decision === 'accepted' ? `Total retenu après correction · ${kwh.format(result.after)} kWh` : `Total provisoire à vérifier · ${kwh.format(result.before)} kWh`}</p>}
      <details><summary>Consulter les données sources</summary><table><caption>Relevés calculés dans le scénario</caption><thead><tr><th scope="col">Ligne</th><th scope="col">Mois</th><th scope="col">Production (kWh)</th></tr></thead><tbody>{result.original.map((row) => <tr key={row.id}><th scope="row">{row.id}</th><td>{monthName(row.month)}</td><td>{row.kwh}</td></tr>)}</tbody></table></details>
      {scenario === 'clean' ? <p className="success"><Check size={17} /> Les douze relevés concordent.</p> : <div className="detective-controls"><label>Ligne concernée <select value={identification} onChange={(event) => { setIdentification(event.target.value); setFeedback('') }}><option value="">Choisir une ligne</option>{['M1', 'M5', 'M7', 'M7-bis', 'M12'].map((id) => <option key={id}>{id}</option>)}</select></label><button className="button subtle" type="button" onClick={() => { const good = identification === result.affectedId; setRevealed(good); setFeedback(good ? 'Anomalie identifiée.' : 'Examinez les relevés de juillet et la règle de calcul.') }}><CircleHelp size={17} /> Vérifier la ligne</button></div>}
      {revealed && <section className="decision-panel"><h3>Correction proposée</h3><p>{result.anomalies[0]}</p><p><strong>{kwh.format(result.before)} kWh → {kwh.format(result.after)} kWh</strong></p><label>Motif de la décision <textarea value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} rows={3} /></label><div className="actions"><button type="button" className="button primary" onClick={() => submit('accepted')}>Accepter la correction</button><button type="button" className="button subtle" onClick={() => submit('review')}>Laisser à vérifier</button></div></section>}
      <p role="status">{feedback}</p>
    </div>
    <section className="tile mission"><h2>Historique des décisions</h2><button className="button subtle" type="button" aria-expanded={showAudit} onClick={() => setShowAudit(!showAudit)}>{showAudit ? 'Masquer' : 'Consulter'} ({audits.length})</button>
      {showAudit && (audits.length ? <ul className="source-list">{audits.map((entry) => <li key={entry.auditId}><details><summary>{entry.label} · {entry.decision === 'accepted' ? 'Correction acceptée' : 'À vérifier'}</summary><p>{new Date(entry.date).toLocaleString('fr-FR')} · {entry.auditId}</p><p>{entry.reason}</p><p>{entry.anomalies.join(' ')} {entry.before} kWh → {entry.after} kWh</p><p>Original · {entry.original.map(({ id, kwh }) => `${id} ${kwh}`).join(', ')}</p><p>Proposé · {entry.proposed.map(({ id, kwh }) => `${id} ${kwh}`).join(', ')}</p></details></li>)}</ul> : <p>Aucune décision enregistrée.</p>)}
    </section>
  </div>
}
