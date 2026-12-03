import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import type { Product, Room } from '../data/museum'

type VisitPlanDraft = {
  title: string
  rooms: Pick<Room, 'id' | 'title'>[]
  products: Pick<Product, 'slug' | 'title' | 'roomId'>[]
}

type StoredVisitPlan = VisitPlanDraft & {
  id: string
  createdAt: string
}

const defaultDatabasePath = fileURLToPath(new URL('../.local/the-click.sqlite', import.meta.url))

export function openVisitPlanStore(path = process.env.CLICK_DB_PATH?.trim() || defaultDatabasePath) {
  const databasePath = path === ':memory:' ? path : resolve(path)
  if (databasePath !== ':memory:') mkdirSync(dirname(databasePath), { recursive: true })

  const database = new DatabaseSync(databasePath)
  database.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS visit_plans (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL
    ) STRICT;
  `)
  const insert = database.prepare('INSERT INTO visit_plans (id, payload) VALUES (?, ?)')
  const select = database.prepare('SELECT payload FROM visit_plans WHERE id = ?')

  return {
    create(draft: VisitPlanDraft): StoredVisitPlan {
      const plan = { ...draft, id: randomUUID(), createdAt: new Date().toISOString() }
      insert.run(plan.id, JSON.stringify(plan))
      return plan
    },
    get(id: string): StoredVisitPlan | undefined {
      const payload = select.get(id)?.payload
      return typeof payload === 'string' ? JSON.parse(payload) as StoredVisitPlan : undefined
    },
    close() {
      database.close()
    },
  }
}

export type VisitPlanStore = ReturnType<typeof openVisitPlanStore>

export function readPublicBaseUrl(value = process.env.PUBLIC_BASE_URL): string | undefined {
  if (!value?.trim()) return undefined
  const url = new URL(value.trim())
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('PUBLIC_BASE_URL must be an HTTP(S) origin')
  }
  return url.origin
}

export function visitPlanResponse(plan: StoredVisitPlan, publicBaseUrl?: string) {
  return { ...plan, url: `${publicBaseUrl ?? ''}/visit/${plan.id}` }
}
