import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogIn, UserPlus } from 'lucide-react'
import { Action, Back, PageTitle } from '../components/UI'
import { usePassport } from '../state'

export function Account() {
  const { member, passport, signIn } = usePassport()
  const navigate = useNavigate()
  const [registration, setRegistration] = useState(false)
  const [name, setName] = useState(passport.name)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [importGuest, setImportGuest] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const failure = await signIn({ email: email.trim(), password }, registration ? { name: name.trim(), importGuest } : undefined)
    setBusy(false)
    if (failure) setError(failure)
    else navigate('/passport', { replace: true })
  }

  return <div className="wrap inner slim"><Back to="/museum">Le Grand Hall</Back>
    <PageTitle title={member ? 'Votre compte.' : registration ? 'Créer un compte.' : 'Se connecter.'}><p>Retrouvez votre avatar, vos badges et votre historique de visite.</p></PageTitle>
    {member ? <Action to="/passport">Voir mon passeport</Action> : <section className="tile account-panel">
      <form onSubmit={(event) => { void submit(event) }}>
        {registration && <label>Pseudonyme <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="nickname" required maxLength={30} /></label>}
        <label>Adresse e-mail <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required maxLength={254} /></label>
        <label>Mot de passe <input type="password" aria-describedby={registration ? 'password-rule' : undefined} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={registration ? 'new-password' : 'current-password'} required minLength={registration ? 10 : undefined} maxLength={128} /></label>
        {registration && <><p id="password-rule">Utilisez au moins 10 caractères.</p><label className="account-import"><input type="checkbox" checked={importGuest} onChange={(event) => setImportGuest(event.target.checked)} /> Importer mon passeport invité</label></>}
        {error && <p role="alert" className="account-error">{error}</p>}
        <div className="actions"><button className="button primary" type="submit" disabled={busy}>{registration ? <UserPlus size={17} aria-hidden /> : <LogIn size={17} aria-hidden />}{busy ? 'Patientez…' : registration ? 'Créer mon compte' : 'Me connecter'}</button><button type="button" className="button subtle" disabled={busy} onClick={() => { setRegistration(!registration); setError(''); setPassword('') }}>{registration ? 'J’ai déjà un compte' : 'Créer un compte'}</button></div>
      </form>
      <Link className="back" to="/museum">Continuer sans compte</Link>
    </section>}
  </div>
}
