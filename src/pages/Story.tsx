import { ArrowDown, ArrowRight, AudioLines, CircleAlert, Compass, Layers, Orbit, Scan, Sparkles, Zap } from 'lucide-react'
import { animate, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Art } from '../components/Eco'
import { Entrance } from '../components/Entrance'
import { Action, AvatarPicker, EcoLabel } from '../components/UI'
import { setEco } from '../lib/passport'
import { usePassport } from '../state'
import { RoomGrid } from './Museum'

function Tone() {
  if (!globalThis.AudioContext) return
  const context = new AudioContext()
  const oscillator = context.createOscillator()
  const volume = context.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(110, context.currentTime)
  oscillator.frequency.exponentialRampToValueAtTime(330, context.currentTime + 0.35)
  volume.gain.setValueAtTime(0.075, context.currentTime)
  volume.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.55)
  oscillator.connect(volume).connect(context.destination)
  oscillator.onended = () => { void context.close() }
  oscillator.start()
  oscillator.stop(context.currentTime + 0.56)
}

export function Story() {
  const { passport, update } = usePassport()
  const [scene, setScene] = useState(0)
  const [year, setYear] = useState(2026)
  const [travel, setTravel] = useState(false)
  const [name, setName] = useState(passport.name)
  const reduce = useReducedMotion()
  const sceneTitle = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (scene) sceneTitle.current?.focus() }, [scene])
  useEffect(() => {
    if (!travel) return
    const animation = animate(2026, 2046, { duration: 1.1, ease: 'easeInOut', onUpdate: (value) => setYear(Math.round(value)), onComplete: () => { setTravel(false); setScene(1) } })
    return () => animation.stop()
  }, [travel])
  const launch = () => {
    if (passport.sound) Tone()
    if (reduce || passport.eco) { setYear(2046); setScene(1) } else setTravel(true)
  }
  return <>
    <Entrance disabled={passport.eco || Boolean(reduce)} />
    <section className={`hero scene-${scene}${travel ? ' travelling' : ''}`}>
      <Art src="/images/hero-gallery.webp" alt="Illustration de 2046, une ville végétalisée au-delà des portes du musée" className="hero-art" />
      <div className="hero-shade" />
      <div className="wrap hero-inner">
        {scene === 0 && <div className="hero-copy">
          <p className="hero-tag"><Orbit size={15} aria-hidden /> NUIT DE L’INFO 2026</p>
          <h1>Le futur<br />se <em>construit.</em></h1>
          <p className="hero-question">À quoi ressemblera notre monde dans vingt ans&nbsp;?</p>
          <p className="hero-lead">Un clic pour voyager dans le temps. Un choix pour changer le futur.</p>
          <div className="actions"><button type="button" className="button primary" onClick={launch} disabled={travel}><Zap size={18} aria-hidden /> {travel ? `Voyage vers ${year}` : 'The Click'} <ArrowRight size={17} aria-hidden /></button><Link to="/museum" className="button glass">Entrer directement <ArrowUpRightIcon /></Link></div>
        </div>}
        {scene === 1 && <div className="hero-copy story-step"><p className="hero-tag"><Scan size={16} /> PORTAIL · {year}</p><h1 ref={sceneTitle} tabIndex={-1}>Bienvenue<br />en <em>2046.</em></h1><p className="hero-lead">Nous sommes en 2046. L’humanité n’a pas construit un monde parfait. Elle a appris à construire un monde meilleur.</p><button type="button" className="button primary" onClick={() => setScene(2)}>Revenir en 2026 <ArrowRight size={16} /></button></div>}
        {scene === 2 && <div className="hero-copy story-step"><p className="hero-tag"><CircleAlert size={16} /> SIGNAL PERDU</p><h1 ref={sceneTitle} tabIndex={-1}>Les souvenirs<br /><em>s’effacent.</em></h1><p className="hero-lead">Connexion temporelle interrompue. Les souvenirs de 2046 commencent à disparaître. Retrouvez les 18 fragments de mémoire qui racontent cette ville.</p><button type="button" className="button primary" onClick={() => setScene(3)}>Créer mon profil <ArrowRight size={16} /></button></div>}
        {scene === 3 && <div className="hero-copy story-step form-scene"><h1 ref={sceneTitle} tabIndex={-1}>Votre <em>passeport.</em></h1><form onSubmit={(event) => { event.preventDefault(); update((p) => ({ ...p, name: name.trim() || 'Explorateur' })); setScene(4) }}>
          <label>Pseudonyme <input value={name} onChange={(event) => setName(event.target.value)} maxLength={30} autoComplete="nickname" /></label>
          <AvatarPicker passport={passport} change={(avatar) => update((p) => ({ ...p, avatar }))} />
          <div className="setting-options"><label><input type="checkbox" checked={passport.sound} onChange={(event) => update((p) => ({ ...p, sound: event.target.checked }))} /><AudioLines size={16} /> Son du portail</label><label><input type="checkbox" checked={passport.eco} onChange={(event) => update((p) => setEco(p, event.target.checked))} /><EcoLabel /></label></div>
          <div className="actions"><button className="button primary" type="submit">Ouvrir les portes <ArrowRight size={16} /></button><button className="button glass" type="button" onClick={() => { if (passport.sound) Tone(); setScene(4) }}>Continuer en visite libre</button></div>
        </form></div>}
        {scene === 4 && <div className="hero-copy story-step"><p className="hero-tag"><Sparkles size={16} /> MUSÉE DES RÉUSSITES HUMAINES</p><h1 ref={sceneTitle} tabIndex={-1}>Les portes<br />sont <em>ouvertes.</em></h1><p className="hero-lead">Six salles, dix-huit fragments et une salle de jeux vous attendent.</p><Action to="/museum">Entrer dans le hall</Action></div>}
        {scene > 0 && <Link className="skip-story" to="/museum">Passer l’introduction <ArrowRight size={15} aria-hidden /></Link>}
        <div className="hero-coordinates" aria-hidden><span />{scene === 0 ? '2046 / APERÇU' : `${scene + 1} / 05`}</div>
        {scene === 0 && <a className="hero-scroll" href="#collections"><ArrowDown size={16} aria-hidden /> Les collections</a>}
      </div>
    </section>
    <div className="mission-strip"><div className="wrap"><span><Compass size={18} /> <b>6</b> salles</span><span><Layers size={18} /> <b>18</b> innovations</span><span><Orbit size={18} /> <b>5</b> époques</span><span className="strip-line" /></div></div>
    <section id="collections" className="wrap collections intro-collections"><div className="section-heading"><div><p className="kicker"><span /> LE MUSÉE</p><h2>Explorez les collections.</h2></div><Action to="/museum" subtle>Voir le hall</Action></div><RoomGrid limit={3} /></section>
  </>
}

function ArrowUpRightIcon() { return <ArrowRight size={17} aria-hidden style={{ rotate: '-35deg' }} /> }
