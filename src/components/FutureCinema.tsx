import { Component, lazy, Suspense, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Globe2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { products, rooms } from '../../data/museum'
import { Art } from './Eco'
import type { GlobeMarker } from './ui/3d-globe'

const Globe = lazy(() => import('./ui/3d-globe'))
const locations = [[35, 10], [51, 4], [6, 36], [40, -74], [35, 139], [-23, -46]]
const narratives = [
  'Avant le lever du soleil, les batteries partagées alimentent les premiers services. Au fil de la journée, les habitants échangent une partie du courant qu’ils produisent.',
  'Les navettes et les trains se donnent rendez-vous aux mêmes stations. Les voyageurs peuvent changer de mode de transport sans quitter un itinéraire accessible.',
  'Dans les serres, les cultivateurs confrontent leurs observations aux données des balises. Ils gardent la main sur l’arrosage et choisissent quand laisser le sol se drainer.',
  'Les logements se protègent de la chaleur et la rue reste agréable la nuit. Dans les ateliers de quartier, les objets reviennent en circulation après une réparation.',
  'Les logiciels assistent les équipes de maintenance et les robots prennent en charge certains gestes répétitifs. Les personnes décident des interventions et vérifient leur résultat.',
  'Les centres de soins et les ateliers solidaires se partagent les ressources du quartier. Les habitants peuvent choisir des services avec ou sans appareil connecté.',
]
const markers = rooms.map((room, index): GlobeMarker => ({ lat: locations[index][0], lng: locations[index][1], src: room.image.replace('.webp', '-low.webp'), label: room.title }))
const earthTexture = '/images/earth-texture.webp'
const globeConfig = { textureUrl: earthTexture, bumpMapUrl: earthTexture, bumpScale: 0, autoRotateSpeed: 0, enableZoom: false, showAtmosphere: true, atmosphereColor: '#70ffc4' }

class GlobeFallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed ? <p role="status">Le globe 3D est indisponible. Les chapitres ci-dessous restent accessibles.</p> : this.props.children
  }
}

export function FutureCinema({ eco }: { eco: boolean }) {
  const [active, setActive] = useState(0)
  const [globe, setGlobe] = useState(false)
  const room = rooms[active]
  const move = (delta: number) => setActive((item) => (item + delta + rooms.length) % rooms.length)
  return <section className="future-cinema" aria-label="Projection privée Terre 2046">
    <div className="future-screen" key={room.id}>
      <Art src={room.image} batch={rooms.length} alt={room.imageAlt} className="card-art" /><div className="card-gradient" />
      <div><p className="kicker"><span /> PROJECTION PRIVÉE · CHAPITRE {active + 1} / {rooms.length}</p><h2>{room.title}</h2><p>{narratives[active]}</p></div>
    </div>
    <div className="actions future-controls"><button type="button" aria-label="Chapitre précédent" className="button subtle" onClick={() => move(-1)}><ArrowLeft size={17} aria-hidden /></button><button type="button" className="button primary" onClick={() => move(1)}>Chapitre suivant <ArrowRight size={17} aria-hidden /></button>{!eco && <button type="button" className="button subtle" aria-expanded={globe} onClick={() => setGlobe(!globe)}><Globe2 size={18} aria-hidden />{globe ? 'Fermer le globe' : 'Explorer le globe 3D'}</button>}</div>
    {!eco && globe && <div className="future-globe"><GlobeFallback><Suspense fallback={<p role="status">Chargement du globe…</p>}><Globe markers={markers} config={globeConfig} className="h-[340px] sm:h-[490px]" onMarkerClick={(marker) => { const index = markers.indexOf(marker); if (index >= 0) setActive(index) }} /></Suspense></GlobeFallback></div>}
    <div className="future-chapters" aria-label="Choisir un chapitre">{rooms.map((chapter, index) => <button className="button subtle" aria-pressed={active === index} key={chapter.id} type="button" onClick={() => setActive(index)}>{chapter.title}</button>)}</div>
    <ul className="compact-list">{products.filter(({ roomId }) => roomId === room.id).map((product) => <li key={product.slug}><Link to={`/product/${product.slug}?year=2046`}>{product.timeline.at(-1)?.title}</Link></li>)}</ul>
  </section>
}
