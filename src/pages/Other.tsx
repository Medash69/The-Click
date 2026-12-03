import { ArrowRight, Award, Check, Database, Gauge, Leaf, Link2, LockKeyhole, Printer, ScrollText, ShieldCheck, Waypoints } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { products, rooms } from '../../data/museum'
import { Art, floor } from '../components/Eco'
import { Action, AvatarPicker, Back, MeterBar, Out, PageTitle } from '../components/UI'
import { hasReward, levelFor, setEco, totalXp } from '../lib/passport'
import { usePassport } from '../state'
import { SourcesList } from './Product'

const roomBadges = rooms.map((room) => ({ id: room.id, title: room.badgeName }))

export function PassportPage({ settings = false }: { settings?: boolean }) {
  const { passport, update, reset, storageFailed } = usePassport()
  const [resetting, setResetting] = useState(false)
  const [name, setName] = useState(passport.name)
  const xp = totalXp(passport)
  const level = levelFor(xp)
  const fragments = passport.rewards.filter(({ type }) => type === 'product').map(({ id }) => id)
  const visited = passport.rewards.filter(({ type }) => type === 'visit').length
  const badges = [
    ...roomBadges.map((badge) => ({ ...badge, earned: hasReward(passport, 'room', badge.id) })),
    { id: 'detective', title: 'Data Detective', earned: hasReward(passport, 'detective', 'solar') },
    { id: 'eco', title: 'Eco Explorer', earned: hasReward(passport, 'eco', 'enabled') },
    { id: 'game', title: 'Game Master', earned: ['green-city', 'timeline-quiz', 'data-detective'].every((id) => hasReward(passport, 'game', id)) },
    { id: 'architect', title: 'Future Architect', earned: rooms.every(({ id }) => hasReward(passport, 'room', id)) },
  ]
  return <div className="wrap inner"><PageTitle kicker="MEMORY PASSPORT" title={settings ? 'Votre profil.' : 'Passeport temporel.'}><p>Vos découvertes et votre profil sont enregistrés sur cet appareil.</p></PageTitle>
    {storageFailed && <p role="status">Le navigateur a bloqué le stockage. Le passeport reste disponible durant cette visite.</p>}
    <div className="passport-summary tile"><img src={`/avatars/${passport.avatar}.svg`} width="86" height="86" alt="" /><div><h2>{passport.name}</h2><p>Niveau {level.level} · {level.name}</p></div><strong>{xp} XP</strong></div>
    {settings ? <div className="tile mission"><form onSubmit={(event) => { event.preventDefault(); update((p) => ({ ...p, name: name.trim() || 'Explorateur' })) }}><label>Pseudonyme<input autoComplete="nickname" value={name} maxLength={30} onChange={(event) => setName(event.target.value)} /></label><AvatarPicker passport={passport} change={(avatar) => update((p) => ({ ...p, avatar }))} />
      <div className="setting-options"><label><input type="checkbox" checked={passport.sound} onChange={(event) => update((p) => ({ ...p, sound: event.target.checked }))} /> Son du portail</label><label><input type="checkbox" checked={passport.eco} onChange={(event) => update((p) => setEco(p, event.target.checked))} /> Mode Éco</label></div><button type="submit" className="button primary">Enregistrer le pseudonyme</button></form>
      <section className="content-details"><h2>Réinitialisation</h2>{resetting ? <><p>Effacer le profil, les fragments, les réglages et l’historique des décisions sur cet appareil ?</p><div className="actions"><button type="button" className="button primary" onClick={() => { reset(); setName('Explorateur'); setResetting(false); try { window.localStorage.removeItem('the-click-audit-v1') } catch { /* Storage already unavailable. */ } }}>Effacer les données</button><button type="button" className="button subtle" onClick={() => setResetting(false)}>Annuler</button></div></> : <button type="button" className="button subtle" onClick={() => setResetting(true)}>Réinitialiser le passeport</button>}</section>
    </div> : <><section className="tile mission"><div className="section-heading"><div><h2>{fragments.length} / 18 fragments</h2><p>{visited} / 6 salles visitées · {fragments.length} produits découverts</p></div><Action to="/profile" subtle>Modifier le profil</Action></div><MeterBar value={fragments.length} max={18} label="Progression globale" />
      <ul className="compact-list">{products.filter(({ slug }) => fragments.includes(slug)).map(({ slug, title }) => <li key={slug}><Link to={`/product/${slug}`}>{title}</Link></li>)}</ul></section>
      <section className="tile mission"><h2>Badges</h2><ul className="badge-grid">{badges.map((badge) => <li key={badge.id} className={badge.earned ? '' : 'locked'}><img src={`/badges/${badge.id}.svg`} width="42" height="42" alt="" /><span>{badge.title}</span><small>{badge.earned ? 'Obtenu' : 'À débloquer'}</small></li>)}</ul></section>
    </>}
  </div>
}

export function Earth() {
  const [search] = useSearchParams()
  const { passport } = usePassport()
  const unlocked = rooms.every(({ id }) => hasReward(passport, 'room', id))
  const education = search.get('lecture') === '1'
  return <div className="wrap inner earth"><Back to="/museum">Le Grand Hall</Back><PageTitle title="Terre 2046."><p>Le futur n’est pas une destination. C’est une construction collective.</p></PageTitle>
    {unlocked || education ? <><div className="earth-art"><Art src="/images/portal.webp" className="card-art" alt="Ville solarpunk imaginaire où les innovations de 2046 cohabitent" /><div className="card-gradient" /><h2>La ville en 2046</h2></div><div className="grid-list">{products.map((product) => <Link key={product.slug} className="feature-link tile" to={`/product/${product.slug}?year=2046`}><Award size={16} /><span>{product.timeline.find(({ year }) => year === 2046)?.title}</span><ArrowRight size={17} /></Link>)}</div>
      {unlocked && <section className="certificate tile"><img src={`/avatars/${passport.avatar}.svg`} alt="" width="72" height="72" /><h2>Certificat Future Architect</h2><p>Délivré à <strong>{passport.name}</strong></p><p>{totalXp(passport)} XP · 6 salles terminées · 18 fragments retrouvés</p><TheMemories /><button role="button" type="button" className="button primary" onClick={() => window.print()}><Printer size={17} /> Imprimer le certificat</button></section>}
    </> : <div className="tile mission"><LockKeyhole size={28} /><h2>Les portes de l’exposition sont fermées</h2><p>Récupérez les six badges du musée pour déverrouiller votre exposition personnelle et le certificat.</p><div className="actions"><Action to="/museum">Explorer les salles</Action><Action to="/earth-2046?lecture=1" subtle>Visite éducative libre</Action></div></div>}
  </div>
}

function TheMemories() { return <p>Les six collections explorées · {rooms.map(({ title }) => title).join(' · ')}</p> }

const challenges = [
  { id: 'greenskill', title: 'GreenSkill', company: 'Salvia Développement', Icon: Leaf, description: 'Repérer et corriger les dépenses de ressources dans le code du musée.', url: 'https://www.nuitdelinfo.com/defis/01a21f23-42c9-7c60-89c8-11ec0c8b6ee4' },
  { id: 'data-detective', title: 'Data Detective', company: 'BGH Experts & Conseils', Icon: Database, description: 'Rejouer une incohérence et garder la trace de la décision.', url: 'https://www.nuitdelinfo.com/defis/01a22d88-5efb-7525-a26f-c1dae37cd544' },
  { id: 'mcp', title: 'IA qu’à demander', company: 'Cyberg', Icon: Waypoints, description: 'Connecter un client MCP au catalogue et créer un parcours persistant.', url: 'https://www.nuitdelinfo.com/defis/01a21d6c-59ac-7989-829e-9b1e89e6bf0b' },
  { id: 'eroom', title: 'EROOM', company: 'Numérique Essentiel', Icon: Gauge, description: 'Réduire les octets réseau au fil de la visite.', url: 'https://www.nuitdelinfo.com/defis/01a21de4-098c-77c2-af32-483d7b169aa9' },
  { id: 'quality', title: 'Toyota TPS', company: 'Toyota Motor Manufacturing France', Icon: ShieldCheck, description: 'Bloquer l’intégration si les contrôles détectent un défaut.', url: 'https://github.com/Haingue/nuitdelinfo2026' },
]

const mcpTools = ['list_rooms', 'search_innovations', 'get_product_history', 'compare_eras', 'get_sdg_impact', 'create_visit_plan', 'validate_museum_data']

export function Jury() {
  const { challenge } = useParams()
  const selected = challenges.find(({ id }) => id === challenge)
  if (!selected) return <div className="wrap inner"><PageTitle kicker="NUIT DE L’INFO 2026" title="Espace jury."><p>Accédez aux démonstrations et aux preuves techniques.</p></PageTitle>
    <div className="grid-list jury-grid">{challenges.map(({ id, title, company, description, Icon }) => <Link key={id} className="tile feature-link" to={`/jury/${id}`}><Icon size={23} /><div><h2>{title}</h2><p>{company}</p><p>{description}</p></div><ArrowRight size={18} /></Link>)}</div>
    <section className="tile mission"><h2>Parcours de démonstration</h2><div className="actions"><Action to="/" subtle>Introduction</Action><Action to="/museum/energy" subtle>Smart Energy</Action><Action to="/product/solar-energy" subtle>Fiche solaire</Action><Action to="/games/green-city" subtle>Ville durable</Action></div></section>
  </div>
  return <div className="wrap inner slim"><Back to="/jury">Espace jury</Back><PageTitle kicker={selected.company} title={selected.title}><p>{selected.description}</p></PageTitle><Out href={selected.url}>Sujet officiel</Out>
    <section className="tile mission">
      {selected.id === 'greenskill' && <><h2>Comparer deux époques en un parcours</h2><p>Le rapport compare les deux recherches successives de l’implémentation initiale avec l’arrêt anticipé du code utilisé dans la fiche. Les lectures et les durées observées figurent dans les mesures.</p><Downloads files={[['Rapport', 'greenskill/report.md'], ['Mesures JSON', 'greenskill/measurements.json'], ['Diff de code', 'greenskill/comparison.diff'], ['Skill Markdown', 'greenskill/SKILL.md'], ['Audit statique', 'greenskill/audit.json']]} /></>}
      {selected.id === 'data-detective' && <><h2>Vérifier les 4&nbsp;800 kWh affichés</h2><p>Le module calcule un total à partir de douze relevés pédagogiques. Un doublon de juillet porte le total à 5&nbsp;200 kWh. La référence, le scénario rejoué et les décisions horodatées sont consultables depuis la démonstration.</p><Action to="/games/data-detective">Lancer la mission</Action></>}
      {selected.id === 'mcp' && <><h2>Sept outils sur le serveur du musée</h2><ul className="compact-list">{mcpTools.map((name) => <li key={name}><code>{name}</code></li>)}</ul><p>Exemple · « Compare les voitures de 2006 et 2046 », puis demandez un itinéraire. Le serveur renvoie une URL de visite après l’écriture SQLite autorisée.</p><p>Transport distant via <code>/mcp</code> sur l’instance Node. Pour un client local, lancez <code>npm run mcp</code>.</p><Downloads files={[["Configuration et commandes", 'mcp.md']]} /></>}
      {selected.id === 'eroom' && <><h2>Budget de navigation mesuré</h2><p>Le plafond est le maximum entre les deux tiers du transfert précédent et {floor / 1024} Kio. L’Eco Meter indique les octets réseau observés, les ressources en cache et les mesures inaccessibles.</p><Downloads files={[["Méthode de mesure", 'eroom.md'], ["Parcours Playwright", 'eroom-browser.json']]} /></>}
      {selected.id === 'quality' && <><h2>Contrôles de livraison</h2><p>GitHub Actions exécute ESLint, TypeScript strict, Vitest avec LCOV, l’audit npm, le build et Playwright. L’import SonarCloud, la protection de branche et le workflow Toyota dépendent du dépôt public et de l’inscription de l’équipe.</p><Downloads files={[["Dernière couverture locale", 'coverage-summary.json'], ["Contrôles locaux", 'quality.md']]} /></>}
    </section>
  </div>
}

function Downloads({ files }: { files: [string, string][] }) {
  return <ul className="source-list">{files.map(([title, file]) => <li key={file}><a className="out" href={`/proofs/${file}`} download><ScrollText size={16} /> {title}</a></li>)}</ul>
}

export function About() {
  return <div className="wrap inner slim"><Back to="/museum">Le Grand Hall</Back><PageTitle title="À propos de THE CLICK"><p>One click. Forty years. One planet.</p></PageTitle><div className="tile mission"><h2>Un musée des réussites humaines</h2><p>Le visiteur se projette en 2046, puis reconstitue le parcours scientifique et collectif de dix-huit innovations. Les fiches historiques citent leurs sources. Les projections signalent leurs hypothèses. Les œuvres de 2046 sont des créations du musée.</p><p>Les illustrations sont des interprétations originales. Les quiz, les données de simulation et le passeport restent utilisables sans compte.</p><Action to="/sources" subtle>Consulter les sources</Action></div></div>
}

export function Sources() {
  const [filter, setFilter] = useState('')
  return <div className="wrap inner slim"><Back to="/museum">Le Grand Hall</Back><PageTitle title="Sources et crédits"><p>Les documents de référence sont rattachés aux affirmations des cartels.</p></PageTitle><label>Filtrer par innovation <input value={filter} onChange={(event) => setFilter(event.target.value)} /></label><div className="tile mission"><Out href="https://sdgs.un.org/goals">Objectifs de développement durable des Nations unies</Out><p>Illustrations originales de THE CLICK pour les salles, les époques, les avatars et les badges.</p>{products.filter(({ title }) => title.toLocaleLowerCase('fr').includes(filter.toLocaleLowerCase('fr').trim())).map((product) => <details className="content-details" key={product.slug}><summary>{product.title}</summary>{product.timeline.map((entry) => <section key={entry.year}><h3>{entry.year} · {entry.title}</h3><SourcesList sources={entry.sources} /></section>)}</details>)}</div></div>
}

const visitSchema = z.object({ title: z.string(), rooms: z.array(z.object({ id: z.string(), title: z.string() })), products: z.array(z.object({ slug: z.string(), title: z.string() })) })

export function Visit() {
  const { id } = useParams()
  const [status, setStatus] = useState<'loading' | 'error' | z.infer<typeof visitSchema>>('loading')
  useEffect(() => {
    const request = new AbortController()
    fetch(`/api/visit-plans/${encodeURIComponent(id ?? '')}`, { signal: request.signal })
      .then((response) => { if (!response.ok) throw new Error('Itinéraire indisponible'); return response.json() })
      .then((data) => setStatus(visitSchema.parse(data))).catch(() => { if (!request.signal.aborted) setStatus('error') })
    return () => request.abort()
  }, [id])
  return <div className="wrap inner slim"><Back to="/museum">Le Grand Hall</Back><PageTitle title={typeof status === 'string' ? 'Votre itinéraire' : status.title} />
    {status === 'loading' ? <p role="status">Chargement de l’itinéraire…</p> : status === 'error' ? <><p>Ce parcours est indisponible. Le musée reste accessible en visite libre.</p><Action to="/museum">Explorer les collections</Action></> : <div className="grid-list">{status.rooms.map(({ id, title }) => <Link className="tile feature-link" key={id} to={`/museum/${id}`}><Link2 size={18} />{title}<ArrowRight size={17} /></Link>)}{status.products.map(({ slug, title }) => <Link className="tile feature-link" key={slug} to={`/product/${slug}`}><Check size={18} />{title}<ArrowRight size={17} /></Link>)}</div>}
  </div>
}
