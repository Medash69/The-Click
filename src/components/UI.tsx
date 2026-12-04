import { ArrowLeft, ArrowRight, ArrowUpRight, AudioLines, CircleHelp, Cpu, Droplets, Gamepad2, Headphones, HeartHandshake, House, Leaf, Sprout, TrainFront, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { avatars, totalXp, type Passport } from '../lib/passport'

const icons = { energy: Zap, mobility: TrainFront, agriculture: Sprout, habitat: House, technology: Cpu, humanity: HeartHandshake, games: Gamepad2, water: Droplets }
export function RoomIcon({ id, size = 21 }: { id: string; size?: number }) {
  const Icon = icons[id as keyof typeof icons] ?? CircleHelp
  return <Icon size={size} aria-hidden />
}

export function Back({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="back"><ArrowLeft size={15} aria-hidden />{children}</Link>
}

export function Action({ to, children, subtle = false }: { to: string; children: ReactNode; subtle?: boolean }) {
  return <Link className={`button ${subtle ? 'subtle' : 'primary'}`} to={to}>{children}<ArrowRight size={17} aria-hidden /></Link>
}

export function PageTitle({ kicker, title, children }: { kicker?: string; title: string; children?: ReactNode }) {
  return <div className="page-title">{kicker && <p className="kicker"><span />{kicker}</p>}<h1>{title}</h1>{children && <div className="lead">{children}</div>}</div>
}

export function Out({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return <a className={className ? `out ${className}` : 'out'} href={href} target="_blank" rel="noreferrer">{children}<ArrowUpRight size={15} aria-hidden /></a>
}

export function Speaker({ text }: { text: string }) {
  const [playing, setPlaying] = useState(false)
  const available = typeof window.speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined'
  useEffect(() => () => { if (available) window.speechSynthesis.cancel() }, [available, text])
  function toggle() {
    window.speechSynthesis.cancel()
    if (playing) { setPlaying(false); return }
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'fr-FR'
    utterance.onend = utterance.onerror = () => setPlaying(false)
    setPlaying(true)
    window.speechSynthesis.speak(utterance)
  }
  return <div className="speaker">
    {available && <button type="button" className="button subtle" onClick={toggle}>{playing ? <AudioLines size={17} /> : <Headphones size={17} />}{playing ? 'Arrêter la narration' : 'Écouter'}</button>}
    <details><summary>Lire la transcription</summary><p>{text}</p></details>
  </div>
}

export function AvatarPicker({ passport, change }: { passport: Passport; change: (avatar: Passport['avatar']) => void }) {
  return <fieldset className="avatar-picker"><legend>Avatar</legend><div className="avatar-options">{avatars.map((avatar) => {
    const locked = totalXp(passport) < avatar.xp
    return <button key={avatar.id} type="button" aria-pressed={passport.avatar === avatar.id} onClick={() => change(avatar.id)} disabled={locked}>
      <img src={`/avatars/${avatar.id}.svg`} width="42" height="42" alt="" />
      <span>{avatar.name}</span>{locked && <small>{avatar.xp} XP</small>}
    </button>
  })}</div></fieldset>
}

export function MeterBar({ value, max, label, color }: { value: number; max: number; label: string; color?: string }) {
  return <progress aria-label={label} value={value} max={max} style={{ '--progress-color': color } as CSSProperties} />
}

export function EcoLabel() { return <><Leaf size={16} aria-hidden /> Mode Éco</> }
