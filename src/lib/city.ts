export const projects = [
  { id: 'solar', name: 'Toitures solaires', cost: 24, eco: 20, social: 4, energy: -18, water: 0, note: 'Produit de jour et demande une gestion du surplus.' },
  { id: 'storage', name: 'Batteries de quartier', cost: 18, eco: 9, social: 7, energy: -5, water: 0, note: 'Déplace de l’énergie vers le soir avec des pertes.' },
  { id: 'transit', name: 'Bus électriques', cost: 23, eco: 16, social: 20, energy: 9, water: 0, note: 'Améliore la desserte et ajoute une charge au réseau électrique.' },
  { id: 'water', name: 'Irrigation pilotée', cost: 12, eco: 13, social: 7, energy: 3, water: -22, note: 'Évite des arrosages inutiles et alimente des capteurs.' },
  { id: 'recycle', name: 'Atelier de réemploi', cost: 13, eco: 10, social: 13, energy: 2, water: -5, note: 'Prolonge la vie des objets et crée un lieu de formation.' },
  { id: 'buildings', name: 'Isolation des bâtiments', cost: 25, eco: 21, social: 11, energy: -23, water: -2, note: 'Réduit les besoins de chauffage. Les travaux mobilisent des matériaux.' },
  { id: 'access', name: 'Espaces accessibles', cost: 15, eco: 2, social: 24, energy: 0, water: 0, note: 'Améliore l’accès aux services et à la vie de quartier.' },
] as const

export function evaluateCity(selected: readonly string[]) {
  const state = { budget: 100, eco: 0, social: 0, energy: 100, water: 100 }
  for (const project of projects) {
    if (!selected.includes(project.id)) continue
    state.budget -= project.cost
    state.eco += project.eco
    state.social += project.social
    state.energy += project.energy
    state.water += project.water
  }
  return { ...state, valid: state.budget >= 0, successful: state.budget >= 0 && state.eco >= 30 && state.social >= 30 }
}
