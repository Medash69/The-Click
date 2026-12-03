// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { PassportPage } from '../src/pages/Other'
import { initialPassport, passportKey } from '../src/lib/passport'
import { PassportProvider } from '../src/state'

beforeEach(() => {
  const values = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  })
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

function renderProfile(settings = false) {
  return render(<MemoryRouter><PassportProvider><PassportPage settings={settings} /></PassportProvider></MemoryRouter>)
}

describe('profil du visiteur', () => {
  it('restaure le pseudonyme et le mode Éco', () => {
    window.localStorage.setItem(passportKey, JSON.stringify({ ...initialPassport(), name: 'Mina', eco: true }))
    renderProfile(true)
    expect(screen.getByRole('heading', { name: 'Mina' })).toBeTruthy()
    expect((screen.getByRole('checkbox', { name: 'Mode Éco' }) as HTMLInputElement).checked).toBe(true)
    expect((screen.getByRole('button', { name: /Future Architect/ }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('enregistre un profil sans compte puis réinitialise les données sur demande', () => {
    renderProfile(true)
    fireEvent.change(screen.getByRole('textbox', { name: 'Pseudonyme' }), { target: { value: 'Charlie' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer le pseudonyme' }))
    expect(JSON.parse(window.localStorage.getItem(passportKey) ?? '{}').name).toBe('Charlie')
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser le passeport' }))
    fireEvent.click(screen.getByRole('button', { name: 'Effacer les données' }))
    expect(screen.getByRole('heading', { name: 'Explorateur' })).toBeTruthy()
    expect(JSON.parse(window.localStorage.getItem(passportKey) ?? '{}')).toEqual(initialPassport())
  })
})
