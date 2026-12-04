import { openAccountStore } from '../backend/accounts'
import { products, rooms } from '../data/museum'
import { initialPassport, type Passport } from '../src/lib/passport'

const password = process.env.CLICK_ADMIN_PASSWORD
if (!password || password.length < 10 || password.length > 128) throw new Error('CLICK_ADMIN_PASSWORD doit contenir 10 à 128 caractères.')
const discoveries = products.flatMap(({ slug, timeline }) => timeline.map(({ year }) => ({ slug, year })))
const passport: Passport = { ...initialPassport(), name: 'MEDASH', avatar: 'architect', rewards: [
  ...rooms.flatMap(({ id }) => (['visit', 'mission', 'room'] as const).map((type) => ({ type, id }))),
  ...products.flatMap(({ slug }) => (['product', 'quiz'] as const).map((type) => ({ type, id: slug }))),
  ...discoveries.map(({ slug, year }) => ({ type: 'read' as const, id: `${slug}:${year}` })),
  ...['green-city', 'timeline-quiz', 'data-detective'].map((id) => ({ type: 'game' as const, id })),
  { type: 'detective', id: 'solar' }, { type: 'eco', id: 'enabled' },
] }
const accounts = openAccountStore()
try {
  if (!await accounts.seedAdmin('medash@theclick.tn', password, passport, discoveries)) {
    throw new Error('Le compte existe avec des identifiants différents.')
  }
  console.log('Compte MEDASH initialisé.')
} finally { accounts.close() }
