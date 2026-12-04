import { fileURLToPath } from 'node:url'
import { openAccountStore } from './accounts'
import { createMuseumHttpServer } from './http-server'
import { openVisitPlanStore, readPublicBaseUrl } from './visit-plans'

const port = Number(process.env.PORT || 3001)
if (!Number.isSafeInteger(port) || port < 1 || port > 65_535) throw new Error('PORT must be a number from 1 to 65535')

const host = process.env.HOST || '127.0.0.1'
const publicBaseUrl = readPublicBaseUrl()
const store = openVisitPlanStore()
const accounts = openAccountStore()
const entries = (value?: string) => value?.split(',').map((item) => item.trim()).filter(Boolean)

const server = createMuseumHttpServer({
  store,
  accounts,
  publicBaseUrl,
  writeToken: process.env.MCP_WRITE_TOKEN?.trim(),
  allowedHosts: entries(process.env.MCP_ALLOWED_HOSTS),
  allowedOrigins: entries(process.env.MCP_ALLOWED_ORIGINS),
  staticRoot: fileURLToPath(new URL('../dist', import.meta.url)),
})

server.once('close', () => {
  accounts.close()
  store.close()
})
process.once('SIGINT', () => server.close())
process.once('SIGTERM', () => server.close())
server.listen(port, host, () => { console.log(`THE CLICK en écoute sur ${host}:${port}`) })
