import { FormEvent, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Bot, Compass, MapPin, Send, UserRound } from 'lucide-react'
import { guideAnswer } from '../lib/guide'
import { lastGuideSuggestion, saveGuideSuggestion } from '../lib/cookies'
import { Back, PageTitle } from '../components/UI'

const prompts = ['Compare le solaire en 2006 et 2046', 'À quoi servent les robots ?', 'Montre les innovations pour l’eau en 2046']

export function Guide() {
  const [search] = useSearchParams()
  const [question, setQuestion] = useState(() => search.get('q')?.slice(0, 300) ?? prompts[Number(lastGuideSuggestion())] ?? '')
  const [answer, setAnswer] = useState<ReturnType<typeof guideAnswer> | null>(null)
  const [generative, setGenerative] = useState(true)
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState('Catalogue local')
  const [messages, setMessages] = useState<Array<{ id: number; role: 'user' | 'bot'; text: string }>>([])
  const endRef = useRef<HTMLDivElement>(null)

  async function ask(event: FormEvent) {
    event.preventDefault()
    if (!question.trim() || busy) return
    const asked = question.trim()
    const id = Date.now()
    setBusy(true)
    setQuestion('')
    setMessages((items) => [...items, { id, role: 'user', text: asked }])
    const local = guideAnswer(asked)
    setAnswer(local)
    setMode('Catalogue local')
    let text = local.text
    try {
      if (generative) {
        const history = messages.slice(-6).map(({ role, text }) => ({ role, text }))
        const response = await fetch('/api/guide', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: asked, history }), signal: AbortSignal.timeout(15000) })
        if (response.ok) {
          const result = await response.json()
          if (typeof result.text === 'string' && result.text.trim()) {
            text = result.text.trim()
            setMode('Gemini connecté')
          }
        } else setMode('Gemini indisponible · catalogue local')
      }
    } catch { setMode('Gemini indisponible · catalogue local') }
    finally { setMessages((items) => [...items, { id: id + 1, role: 'bot', text }]); setBusy(false); window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 50) }
  }

  return <div className="wrap inner slim"><Back to="/museum">Le Grand Hall</Back><PageTitle kicker="GUIDE DU MUSÉE" title="Parle à Écho."><p>Ton copilote du musée. Il compare les époques, résume les innovations et te conduit vers la bonne salle.</p></PageTitle>
    <section className="tile guide-panel"><form onSubmit={ask}>
      <div className="guide-identity"><img src="/images/IconeTheClickVertChat.png" alt="" width="58" height="58" /><div><strong>Écho</strong><span>Guide intelligent du musée</span></div><span className="guide-online"><i /> {mode}</span></div>
      <div className="guide-chat" aria-live="polite">{messages.length === 0 && <div className="guide-welcome"><Bot size={28} /><p>Bonjour, je connais les 6 salles, 18 produits, 5 époques et le laboratoire myDiL. Que veux-tu découvrir&nbsp;?</p></div>}{messages.map((message) => <div className={`guide-message ${message.role}`} key={message.id}>{message.role === 'bot' ? <img src="/images/IconeTheClickVertChat.png" alt="" /> : <UserRound aria-hidden /> }<p>{message.text}</p></div>)}{busy && <p role="status">Écho prépare sa réponse…</p>}<div ref={endRef} /></div>
      <label className="guide-input">Ta question<textarea value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ex. Compare l'eau en 2006 et 2046…" required maxLength={300} rows={2} /></label>
      <div className="actions">{prompts.map((prompt, index) => <button type="button" className="button subtle" key={prompt} onClick={() => { setQuestion(prompt); saveGuideSuggestion(index) }}>{prompt}</button>)}</div>
      <label className="guide-mode"><input type="checkbox" checked={generative} onChange={(event) => setGenerative(event.target.checked)} /> Utiliser l’assistant Google AI Studio quand il est configuré</label>
      <button className="button primary" type="submit" disabled={busy}><Send size={17} aria-hidden /> {busy ? 'Écho réfléchit…' : 'Envoyer'}</button>
    </form>
    {answer && <section className="guide-answer"><h2><Compass aria-hidden /> Sources dans le musée</h2><p className="guide-label">{mode}</p><div className="actions">{answer.matches.map(({ slug, year, title }) => <Link className="button subtle" key={`${slug}-${year}`} to={`/product/${slug}?year=${year}`}><MapPin size={15} /> {year} · {title}<ArrowRight size={16} aria-hidden /></Link>)}</div></section>}
    </section>
  </div>
}
