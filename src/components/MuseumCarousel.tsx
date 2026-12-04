import { ArrowRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { Link, useNavigate } from 'react-router-dom'
import { rooms } from '../../data/museum'
import CircularCarousel from './CircularCarousel.jsx'
import { useArtSource } from './Eco'

export function MuseumCarousel() {
  const sample = useArtSource(rooms[0].image, rooms.length + 1)
  const reduced = useReducedMotion()
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const low = Boolean(sample?.endsWith('-low.webp'))
  const items = useMemo(() => rooms.map((room) => ({
    id: room.id, title: room.title, subtitle: room.shortDescription,
    src: low ? room.image.replace(/\.webp$/, '-low.webp') : room.image,
  })), [low])
  if (!sample || reduced) return null
  const room = rooms[active]
  return <section className="circular-gallery tile" aria-labelledby="gallery-heading">
    <div className="gallery-copy"><h2 id="gallery-heading">Panorama des salles</h2><h3>{room.title}</h3><p>{room.shortDescription}</p><Link className="back" to={`/museum/${room.id}`}>Entrer dans cette salle <ArrowRight size={16} aria-hidden /></Link></div>
    <div className="registry-carousel"><CircularCarousel items={items} preset="cylinder" curve={0} cardWidth={192} aspectRatio={1.5} autoplay="off" intro="none" captions onChange={setActive} onItemClick={(item) => navigate(`/museum/${item.id}`)} /></div>
  </section>
}
