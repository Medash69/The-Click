import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'

const defaultDatabasePath = fileURLToPath(new URL('../.local/the-click.sqlite', import.meta.url))

export function openMuseumDatabase(path = process.env.CLICK_DB_PATH?.trim() || defaultDatabasePath) {
  const databasePath = path === ':memory:' ? path : resolve(path)
  if (databasePath !== ':memory:') mkdirSync(dirname(databasePath), { recursive: true })

  const database = new DatabaseSync(databasePath)
  database.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')
  return database
}
