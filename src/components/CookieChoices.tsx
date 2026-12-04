import { useState } from 'react'
import { cookiePreference, saveCookiePreference } from '../lib/cookies'

export function CookieChoices() {
  const [open, setOpen] = useState(() => !cookiePreference())
  function choose(accepted: boolean) { saveCookiePreference(accepted); setOpen(false) }
  return <>
    <button className="cookie-settings" type="button" aria-expanded={open} onClick={() => setOpen(!open)}>Cookies</button>
    {open && <section className="cookie-panel" aria-label="Préférences de cookies"><h2>Vos cookies</h2><p>Le cookie de session sert à vous connecter. Le cookie facultatif mémorise la dernière suggestion choisie dans le guide. Le musée ne place aucun cookie publicitaire.</p><div className="actions"><button type="button" className="button subtle" onClick={() => choose(false)}>Essentiels seulement</button><button type="button" className="button primary" onClick={() => choose(true)}>Accepter les préférences</button></div></section>}
  </>
}
