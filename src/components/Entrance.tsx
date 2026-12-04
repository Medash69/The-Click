import { useEffect, useState } from 'react'

const entranceKey = 'the-click-entrance-v2'

export function Entrance({ disabled }: { disabled: boolean }) {
  const [visible, setVisible] = useState(() => {
    if (disabled) return false
    try { return sessionStorage.getItem(entranceKey) !== 'seen' } catch { return true }
  })

  useEffect(() => {
    if (!visible) return
    try { sessionStorage.setItem(entranceKey, 'seen') } catch { /* The animation still runs without browser storage. */ }
    const timer = window.setTimeout(() => setVisible(false), 2775)
    return () => window.clearTimeout(timer)
  }, [visible])

  if (disabled || !visible) return null
  return <div className="museum-entrance">
    <div className="entrance-door" aria-hidden />
    <div className="entrance-door" aria-hidden />
    <div className="entrance-wordmark" aria-hidden><img src="/images/IconeTheClickVert.png" alt="" /><strong>THE CLICK</strong><span>MUSÉE SMART GREEN 2046</span></div>
    <button type="button" className="button glass" onClick={() => { setVisible(false); document.getElementById('content')?.focus() }}>Passer l’animation</button>
  </div>
}
