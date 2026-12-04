import { ArrowRight, Award, Check, Link2, LockKeyhole, Printer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { products, rooms } from '../../data/museum'
import { Art } from '../components/Eco'
import { Action, AvatarPicker, Back, MeterBar, Out, PageTitle } from '../components/UI'
import { CometCard } from '../components/ui/comet-card'
import { hasReward, levelFor, readingProgress, setEco, totalXp } from '../lib/passport'
import { usePassport } from '../state'
import { SourcesList } from './Product'
import { FutureCinema } from '../components/FutureCinema'

const roomBadges = rooms.map((room) => ({ id: room.id, title: room.badgeName }))

export function PassportPage({ settings = false }: { settings?: boolean }) {
  const { passport, update, reset, storageFailed, member, syncError, retrySync, signOut } = usePassport()
  const [resetting, setResetting] = useState(false)
  const [name, setName] = useState(passport.name)
  const [accountError, setAccountError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => setName(passport.name), [passport.name])
  const xp = totalXp(passport)
  const level = levelFor(xp)
  const fragments = passport.rewards.filter(({ type }) => type === 'product').map(({ id }) => id)
  const visited = passport.rewards.filter(({ type }) => type === 'visit').length
  const reading = readingProgress(passport, products)
  const badges = [
    ...roomBadges.map((badge) => ({ ...badge, earned: hasReward(passport, 'room', badge.id) })),
    { id: 'detective', title: 'Data Detective', earned: hasReward(passport, 'detective', 'solar') },
    { id: 'eco', title: 'Eco Explorer', earned: hasReward(passport, 'eco', 'enabled') },
    { id: 'game', title: 'Game Master', earned: ['green-city', 'timeline-quiz', 'data-detective'].every((id) => hasReward(passport, 'game', id)) },
    { id: 'architect', title: 'Future Architect', earned: reading.complete },
  ]
  return <div className="wrap inner"><PageTitle kicker="MEMORY PASSPORT" title={settings ? 'Votre profil.' : 'Passeport temporel.'}><p>{member ? 'Votre passeport et votre historique sont associés à votre compte.' : 'Vos découvertes et votre profil sont enregistrés sur cet appareil.'}</p></PageTitle>
    {storageFailed && <p role="status">Le navigateur a bloqué le stockage. Le passeport reste disponible durant cette visite.</p>}
    {syncError && <p role="alert" className="account-error">{syncError} <button type="button" className="button subtle" onClick={retrySync}>Réessayer</button></p>}
    {accountError && <p role="alert" className="account-error">{accountError}</p>}
    <CometCard disableMotion={passport.eco}><div className="passport-summary tile"><img src={`/avatars/${passport.avatar}.svg`} width="86" height="86" alt="" /><div><h2>{passport.name}</h2><p>Niveau {level.level} · {level.name}{member?.user.role === 'admin' && ' · Administrateur'}</p></div><strong>{xp} XP</strong></div></CometCard>
    {member?.user.role === 'admin' && <div className="actions"><Action to="/earth-2046">Ouvrir directement Terre 2046</Action></div>}
    {settings ? <div className="tile mission"><form onSubmit={(event) => { event.preventDefault(); update((p) => ({ ...p, name: name.trim() || 'Explorateur' })) }}><label>Pseudonyme<input autoComplete="nickname" value={name} maxLength={30} onChange={(event) => setName(event.target.value)} /></label><AvatarPicker passport={passport} change={(avatar) => update((p) => ({ ...p, avatar }))} />
      <div className="setting-options"><label><input type="checkbox" checked={passport.sound} onChange={(event) => update((p) => ({ ...p, sound: event.target.checked }))} /> Son du portail</label><label><input type="checkbox" checked={passport.eco} onChange={(event) => update((p) => setEco(p, event.target.checked))} /> Mode Éco</label></div><button type="submit" className="button primary">Enregistrer le pseudonyme</button></form>
      <section className="content-details"><h2>Compte</h2>{member ? <><p>{member.user.email}</p><div className="actions"><button type="button" className="button subtle" disabled={busy} onClick={async () => { setBusy(true); setAccountError(await signOut() ?? ''); setBusy(false) }}>Se déconnecter</button></div></> : <Action to="/login" subtle>Se connecter ou créer un compte</Action>}</section>
      <section className="content-details"><h2>Réinitialisation</h2>{resetting ? <><p>{member ? 'Effacer le passeport et l’historique de visite de ce compte ?' : 'Effacer le profil, les fragments, les réglages et l’historique des décisions sur cet appareil ?'}</p><div className="actions"><button type="button" className="button primary" disabled={busy} onClick={async () => { setBusy(true); const done = await reset(); setBusy(false); if (!done) return; setResetting(false); if (!member) try { window.localStorage.removeItem('the-click-audit-v1') } catch { /* Storage already unavailable. */ } }}>Effacer les données</button><button type="button" className="button subtle" disabled={busy} onClick={() => setResetting(false)}>Annuler</button></div></> : <button type="button" className="button subtle" onClick={() => setResetting(true)}>Réinitialiser le passeport</button>}</section>
    </div> : <><section className="tile mission"><div className="section-heading"><div><h2>{fragments.length} / 18 fragments</h2><p>{visited} / 6 salles visitées · {fragments.length} produits découverts</p></div><Action to="/profile" subtle>Modifier le profil</Action></div><MeterBar value={fragments.length} max={18} label="Progression globale" />
      <ul className="compact-list">{products.filter(({ slug }) => fragments.includes(slug)).map(({ slug, title }) => <li key={slug}><Link to={`/product/${slug}`}>{title}</Link></li>)}</ul></section>
      <section className="tile mission"><h2>Badges</h2><ul className="badge-grid">{badges.map((badge) => <li key={badge.id} className={badge.earned ? '' : 'locked'}><img src={`/badges/${badge.id}.svg`} width="42" height="42" alt="" /><span>{badge.title}</span><small>{badge.earned ? 'Obtenu' : 'À débloquer'}</small></li>)}</ul></section>
      <section className="tile mission"><h2>Lecture du musée</h2><p>{reading.count} / {reading.total} cartels lus</p><MeterBar value={reading.count} max={reading.total} label="Cartels lus" /><div className="actions"><Action to="/earth-2046" subtle>Voir Terre 2046</Action></div></section>
      <section className="tile mission"><h2>Historique des visites</h2>{member ? (member.history.length ? <ul className="visit-history">{member.history.map(({ slug, year, discoveredAt }) => <li key={`${slug}-${year}`}><Link to={`/product/${slug}?year=${year}`}>{products.find((product) => product.slug === slug)?.title ?? slug} · {year}</Link><time dateTime={discoveredAt}>{new Date(discoveredAt).toLocaleDateString('fr-FR')}</time></li>)}</ul> : <p>Les prochaines fiches que vous ouvrez apparaîtront ici.</p>) : <Action to="/login" subtle>Se connecter pour retrouver ses visites</Action>}</section>
    </>}
  </div>
}

export function Earth() {
  const [search] = useSearchParams()
  const { passport } = usePassport()
  const reading = readingProgress(passport, products)
  const education = search.get('lecture') === '1'
  const next = products.find(({ slug, timeline }) => timeline.some(({ year }) => !hasReward(passport, 'read', `${slug}:${year}`)))
  const nextYear = next?.timeline.find(({ year }) => !hasReward(passport, 'read', `${next.slug}:${year}`))?.year
  return <div className="wrap inner earth"><Back to="/museum">Le Grand Hall</Back><PageTitle title="Terre 2046."><p>Le futur n’est pas une destination. C’est une construction collective.</p></PageTitle>
    {reading.complete || education ? <>{reading.complete ? <FutureCinema eco={passport.eco} /> : <div className="earth-art"><Art src="/images/portal.webp" className="card-art" alt="Ville solarpunk imaginaire où les innovations de 2046 cohabitent" /><div className="card-gradient" /><h2>La ville en 2046</h2></div>}<div className="grid-list">{products.map((product) => <Link key={product.slug} className="feature-link tile" to={`/product/${product.slug}?year=2046`}><Award size={16} /><span>{product.timeline.find(({ year }) => year === 2046)?.title}</span><ArrowRight size={17} /></Link>)}</div>
      {reading.complete && <section className="certificate tile"><img src={`/avatars/${passport.avatar}.svg`} alt="" width="72" height="72" /><h2>Certificat Future Architect</h2><p>Délivré à <strong>{passport.name}</strong></p><p>{totalXp(passport)} XP · 90 cartels lus · 18 innovations explorées</p><TheMemories /><button type="button" className="button primary" onClick={() => window.print()}><Printer size={17} /> Imprimer le certificat</button></section>}
    </> : <div className="tile mission"><LockKeyhole size={28} /><h2>Les portes de l’exposition sont fermées</h2><p>Confirmez la lecture des cinq époques de chaque innovation pour ouvrir la projection et obtenir le certificat.</p><MeterBar value={reading.count} max={reading.total} label="Cartels lus" /><p>{reading.count} / {reading.total} cartels lus</p><div className="actions">{next && <Action to={`/product/${next.slug}?year=${nextYear}`}>{reading.count ? 'Reprendre la lecture' : 'Commencer la lecture'}</Action>}<Action to="/timeline" subtle>Explorer la chronologie</Action><Action to="/earth-2046?lecture=1" subtle>Visite éducative libre</Action></div></div>}
  </div>
}

function TheMemories() { return <p>Les six collections explorées · {rooms.map(({ title }) => title).join(' · ')}</p> }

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
