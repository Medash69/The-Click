import { ArrowUpRight, Code2, ExternalLink, Layers3 } from 'lucide-react'
import { Back, Out, PageTitle } from '../components/UI'

const projects = [
  {
    title: 'Litha Espresso',
    description: 'Une expérience web dédiée à l’univers du café et à la découverte de ses arômes.',
    url: 'https://medash69.github.io/litha-espresso/',
    accent: 'project-card coffee',
  },
  {
    title: 'Break Out Memory',
    description: 'Un jeu de mémoire inspiré du breakout, avec des défis rapides et une progression ludique.',
    url: 'https://break-out-memory.netlify.app',
    accent: 'project-card arcade',
  },
  {
    title: 'Peaceful Squirrel',
    description: 'Une expérience web calme et créative, pensée autour d’une interface légère et immersive.',
    url: 'https://peaceful-squirrel-cfa9b9.netlify.app',
    accent: 'project-card calm',
  },
  {
    title: 'MIRAGE',
    description: 'Un laboratoire interactif autour de la mobilité et de l’énergie solaire du futur.',
    url: 'https://salmaa12372.github.io/MIRAGE/',
    accent: 'project-card mirage',
  },
]

export function Projects() {
  return <div className="wrap inner projects-page"><Back to="/museum">Le Grand Hall</Back><PageTitle kicker="COLLECTION CRÉATIVE" title="Les autres projets."><p>Retrouve d’autres expériences conçues par la même équipe. Chaque bouton ouvre le projet dans un nouvel onglet.</p></PageTitle>
    <section className="projects-intro tile"><div className="projects-intro-icon"><Layers3 size={25} aria-hidden /></div><div><h2>Un même atelier, plusieurs univers</h2><p>Jeux, interfaces et expériences interactives réunis dans un petit espace de découverte.</p></div></section>
    <div className="projects-grid">{projects.map((project) => <article className={project.accent} key={project.url}><div className="project-card-icon"><Code2 size={22} aria-hidden /></div><div><p className="project-type">PROJET WEB</p><h2>{project.title}</h2><p>{project.description}</p></div><Out href={project.url} className="button primary">Ouvrir le projet <ArrowUpRight size={16} aria-hidden /></Out></article>)}</div>
    <p className="projects-note"><ExternalLink size={15} aria-hidden /> Les projets s’ouvrent sur leurs sites publics respectifs.</p>
  </div>
}
