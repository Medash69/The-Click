import { useEffect, useState } from 'react'
import { Droplets, Radio, Thermometer, TriangleAlert } from 'lucide-react'
import { rooms } from '../../data/museum'
import { Back, Out, PageTitle } from '../components/UI'
import { moistureLimit, twinReading } from '../lib/twin'

export function Twin() {
  const [tick, setTick] = useState(23)
  const [storm, setStorm] = useState<number | null>(null)
  const [running, setRunning] = useState(true)
  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => { if (!document.hidden) setTick((value) => value + 1) }, 1000)
    return () => window.clearInterval(timer)
  }, [running])
  const reading = twinReading(tick, storm)
  const history = Array.from({ length: 24 }, (_, index) => {
    const time = tick - 23 + index
    return twinReading(time, storm !== null && time >= storm ? storm : null)
  })
  const points = history.map(({ moisture }, index) => `${index * 20},${100 - moisture}`).join(' ')
  return <div className="wrap inner twin-page"><Back to="/museum">Le Grand Hall</Back>
    <PageTitle kicker="JUMEAU NUMÉRIQUE · MYDIL LILLE" title="Vigie 2046"><p>Une balise fictive installée dans une serre urbaine du musée pour anticiper la saturation du sol avant qu’elle n’endommage les cultures.</p></PageTitle>
    <section className="tile mission" aria-labelledby="mirage-lab-title">
      <h2 id="mirage-lab-title">Atelier MIRAGE 2046</h2>
      <p>Essayez le rover solaire fictif qui relie les salles {rooms.find(({ id }) => id === 'energy')?.title} et {rooms.find(({ id }) => id === 'mobility')?.title}. Les deux bancs réagissent aux incidents et donnent accès aux fichiers Fritzing.</p>
      <div className="actions">
        <a className="button primary" href="/mirage/index.html">Ouvrir l’atelier MIRAGE 2046</a>
        <a className="button subtle" href="/mirage/index.html#mobilite">Simulation mobilité</a>
        <a className="button subtle" href="/mirage/index.html#solaire">Simulation photovoltaïque</a>
      </div>
    </section>
    <div className="twin-grid">
      <section className="tile twin-chart"><h2><Droplets aria-hidden /> Humidité du sol</h2><p className="twin-value">{reading.moisture.toLocaleString('fr-FR')} %</p>
        <svg viewBox="0 0 460 100" role="img" aria-label="Courbe des 24 dernières mesures d’humidité simulée" preserveAspectRatio="none"><line x1="0" y1="25" x2="460" y2="25" stroke="#ffc48b" strokeDasharray="6 5"/><polyline points={points} fill="none" stroke="#b4f56b" strokeWidth="3" vectorEffect="non-scaling-stroke"/></svg>
        <p>Seuil de démonstration · {moistureLimit} % d’humidité relative du substrat.</p>
      </section>
      <section className="tile twin-console"><h2><Radio aria-hidden /> État de la serre</h2><p> <Thermometer size={18} aria-hidden /> {reading.temperature.toLocaleString('fr-FR')} °C · Cycle {tick}</p>
        <p className={reading.alert ? 'twin-alert' : 'success'} role="status">{reading.alert ? <><TriangleAlert size={19} aria-hidden /> Seuil dépassé. Électrovanne fermée automatiquement.</> : 'Dans la plage de fonctionnement. Irrigation disponible.'}</p>
        <div className="actions"><button type="button" className="button primary" onClick={() => setStorm(tick)}>Simuler un dépassement</button><button type="button" className="button subtle" onClick={() => setRunning(!running)}>{running ? 'Mettre en pause' : 'Reprendre'}</button><button type="button" className="button subtle" onClick={() => { setStorm(null); setTick(23) }}>Réinitialiser</button></div>
      </section>
    </div>
    <section className="tile mission"><h2>Comment la balise réagit</h2><p>Le modèle combine un cycle lent, un léger bruit de capteur et un pic d’humidité après une averse. Le sol se draine progressivement. Une nouvelle mesure est simulée chaque seconde.</p><p>Prototype pédagogique fictif. Les seuils ne constituent pas des consignes agronomiques.</p><Out href="https://www.nuitdelinfo.com/defis/01a21de8-b424-7777-ba0f-f255a4769b1a">Défi Ctrl+Alt+Lab de myDiL Lille</Out></section>
  </div>
}
