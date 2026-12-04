import { useSyncExternalStore } from 'react'

const preference = '(prefers-reduced-motion: reduce)'

function subscribe(callback: () => void) {
  const media = window.matchMedia?.(preference)
  media?.addEventListener('change', callback)
  return () => media?.removeEventListener('change', callback)
}

function getSnapshot() {
  return window.matchMedia?.(preference).matches ?? false
}

function getServerSnapshot() {
  return false
}

export function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
