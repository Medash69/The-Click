import { Compass, Gamepad2, Layers3, Leaf, Menu, Radio, Ticket, UserRound, X, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { EcoBoundary } from './components/Eco'
import { Action, PageTitle } from './components/UI'
import { Story } from './pages/Story'
import { Hall, RoomPage, Timeline } from './pages/Museum'
import { ProductPage } from './pages/Product'
import { City, Detective, Games, TimelineQuiz } from './pages/Games'
import { About, Earth, PassportPage, Sources, Visit } from './pages/Other'
import { Account } from './pages/Account'
import { Twin } from './pages/Twin'
import { Guide } from './pages/Guide'
import { Projects } from './pages/Projects'
import { CookieChoices } from './components/CookieChoices'
import { setEco, totalXp } from './lib/passport'
import { t } from './i18n'
import { usePassport } from './state'

function Brand() {
  return <Link to="/" className="brand" aria-label="THE CLICK, accueil"><span className="brand-mark"><img src="/images/IconeTheClickVert.png" alt="" /></span><span>THE CLICK<small>SMART GREEN 2046</small></span></Link>
}

function Shell() {
  const [menu, setMenu] = useState(false)
  const { pathname, key } = useLocation()
  const { passport, update, member } = usePassport()
  useEffect(() => {
    setMenu(false)
    window.scrollTo(0, 0)
    if (key !== 'default') document.getElementById('content')?.focus({ preventScroll: true })
    const heading = document.querySelector('h1')?.innerText.replace(/\s+/g, ' ')
    document.title = pathname === '/' || !heading ? 'THE CLICK · Smart Green 2046' : `${heading} · THE CLICK`
  }, [key, pathname])

  return <div className={`site${passport.eco ? ' eco-mode' : ''}`}>
    <a href="#content" className="skip-link">Aller au contenu</a>
    <header className="site-header"><div className="site-nav wrap">
      <Brand />
      <button type="button" aria-controls="primary-nav" className="mobile-toggle" aria-expanded={menu} aria-label={menu ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
      <nav id="primary-nav" aria-label="Navigation principale" className={menu ? 'show' : ''}>
        <NavLink to="/museum"><Compass size={16} aria-hidden />{t.museum}</NavLink>
        <NavLink to="/games"><Gamepad2 size={17} aria-hidden />{t.games}</NavLink>
        <NavLink to="/passport"><Ticket size={16} aria-hidden />{t.passport}</NavLink>
        <NavLink to="/laboratoire"><Radio size={16} aria-hidden />Le laboratoire</NavLink>
        <NavLink to="/guide">Guide</NavLink>
        <NavLink to="/projects"><Layers3 size={16} aria-hidden />Projets</NavLink>
      </nav>
      <div className="header-actions"><button type="button" className="eco-switch" aria-label={t.eco} aria-pressed={passport.eco} onClick={() => update((p) => setEco(p, !p.eco))}><Leaf size={16} aria-hidden /> <span>{t.eco}</span></button><Link className="xp-link" to="/profile" aria-label={`Profil, ${totalXp(passport)} XP`}><Zap size={15} aria-hidden /> {totalXp(passport)} XP</Link><Link className="account-link" to={member ? '/profile' : '/login'} aria-label={member ? 'Mon compte' : 'Connexion'}>{member ? <img src={`/avatars/${passport.avatar}.svg`} alt="" width="18" height="18" /> : <UserRound size={16} aria-hidden />}<span>{member ? 'Mon compte' : 'Connexion'}</span></Link></div>
    </div></header>
    <main id="content" tabIndex={-1}>
      <Routes>
        <Route path="/" element={<Story />} />
        <Route path="/museum" element={<Hall />} />
        <Route path="/museum/:roomId" element={<RoomPage />} />
        <Route path="/timeline" element={<Timeline />} />
        <Route path="/product/:slug" element={<ProductPage />} />
        <Route path="/games" element={<Games />} />
        <Route path="/games/green-city" element={<City />} />
        <Route path="/games/timeline-quiz" element={<TimelineQuiz />} />
        <Route path="/games/data-detective" element={<Detective />} />
        <Route path="/passport" element={<PassportPage />} />
        <Route path="/profile" element={<PassportPage settings />} />
        <Route path="/login" element={<Account />} />
        <Route path="/earth-2046" element={<Earth />} />
        <Route path="/visit/:id" element={<Visit />} />
        <Route path="/about" element={<About />} />
        <Route path="/sources" element={<Sources />} />
        <Route path="/laboratoire" element={<Twin />} />
        <Route path="/guide" element={<Guide />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="*" element={<div className="wrap inner"><PageTitle title="Cette exposition est introuvable" /><Action to="/museum">Retour au musée</Action></div>} />
      </Routes>
    </main>
    <footer className="site-footer"><div className="wrap footer-layout"><Brand /><p>Le musée des réussites humaines · Nuit de l’Info 2026</p><nav aria-label="Liens du musée"><Link to="/about">À propos</Link><Link to="/sources">Sources</Link><Link to="/projects">Autres projets</Link><Link to="/earth-2046">Terre 2046</Link><CookieChoices /></nav></div></footer>
  </div>
}

export function App() { return <EcoBoundary><Shell /></EcoBoundary> }
