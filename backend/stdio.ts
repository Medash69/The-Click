import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { createMuseumMcp } from './mcp'
import { openVisitPlanStore, readPublicBaseUrl } from './visit-plans'

const publicBaseUrl = readPublicBaseUrl()
const store = openVisitPlanStore()
const server = createMuseumMcp({
  store,
  canWrite: process.env.MCP_ALLOW_WRITES === '1',
  publicBaseUrl,
})

process.once('exit', () => store.close())
await server.connect(new StdioServerTransport())
