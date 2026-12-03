import { createHash, timingSafeEqual } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { eras, goals, products, rooms, years } from '../data/museum'
import { createMuseumMcp } from './mcp'
import { serveMuseumPage } from './static'
import { visitPlanResponse, type VisitPlanStore } from './visit-plans'

const maxMcpBodyBytes = 16_384
const localHosts = ['localhost', '127.0.0.1', '[::1]']
const planPath = /^\/api\/visit-plans\/([a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12})$/

type MuseumHttpOptions = {
  store: VisitPlanStore
  writeToken?: string
  publicBaseUrl?: string
  allowedHosts?: string[]
  allowedOrigins?: string[]
  staticRoot?: string
}

function json(response: ServerResponse, status: number, data: unknown) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  }).end(JSON.stringify(data))
}

function rpcError(response: ServerResponse, status: number, message: string) {
  json(response, status, { jsonrpc: '2.0', id: null, error: { code: -32000, message } })
}

function tokenDigest(token: string) {
  return createHash('sha256').update(token).digest()
}

function isAllowedMcpRequest(
  request: IncomingMessage,
  allowedHosts: Set<string>,
  allowedOrigins: Set<string>,
) {
  const host = request.headers.host?.toLowerCase() ?? ''
  const hostname = /^(\[[a-f\d:]+\]|[a-z\d.-]+)(?::\d{1,5})?$/.exec(host)?.[1]
  if (!hostname || !(allowedHosts.has(host) || allowedHosts.has(hostname))) return false

  const origin = request.headers.origin
  return origin === undefined || allowedOrigins.has(origin) || (localHosts.includes(hostname) && origin === `http://${host}`)
}

async function parseMcpBody(request: IncomingMessage, response: ServerResponse): Promise<unknown> {
  const mediaType = request.headers['content-type']?.split(';')[0]?.trim().toLowerCase()
  if (mediaType !== 'application/json') {
    response.setHeader('connection', 'close')
    rpcError(response, 415, 'Content-Type must be application/json')
    return
  }
  if (Number(request.headers['content-length']) > maxMcpBodyBytes) {
    response.setHeader('connection', 'close')
    rpcError(response, 413, 'Request exceeds 16 KiB')
    return
  }
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
    size += chunk.length
    if (size > maxMcpBodyBytes) {
      response.setHeader('connection', 'close')
      rpcError(response, 413, 'Request exceeds 16 KiB')
      return
    }
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks, size).toString('utf8')) as unknown
  } catch {
    rpcError(response, 400, 'Invalid JSON')
  }
}

export function createMuseumHttpServer(options: MuseumHttpOptions) {
  const { store, writeToken, publicBaseUrl, staticRoot } = options
  const deploymentHost = publicBaseUrl ? new URL(publicBaseUrl).host : undefined
  const allowedHosts = new Set([...localHosts, ...(options.allowedHosts ?? []).map((host) => host.toLowerCase())])
  if (deploymentHost) allowedHosts.add(deploymentHost)
  const allowedOrigins = new Set(options.allowedOrigins ?? [])
  if (publicBaseUrl) allowedOrigins.add(publicBaseUrl)
  const writeDigest = writeToken ? tokenDigest(writeToken) : undefined

  async function serveMcp(request: IncomingMessage, response: ServerResponse) {
    if (!isAllowedMcpRequest(request, allowedHosts, allowedOrigins)) {
      rpcError(response, 403, 'MCP Host or Origin is not allowed')
      return
    }
    if (request.method !== 'POST') {
      response.setHeader('allow', 'POST')
      rpcError(response, 405, 'Use POST for stateless Streamable HTTP')
      return
    }

    const payload = await parseMcpBody(request, response)
    if (response.writableEnded || response.destroyed) return
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
      rpcError(response, 400, 'Expected a JSON-RPC object')
      return
    }
    const bearer = /^Bearer ([^\s]+)$/i.exec(request.headers.authorization ?? '')?.[1]
    const canWrite = Boolean(writeDigest && bearer && timingSafeEqual(writeDigest, tokenDigest(bearer)))
    const mcp = createMuseumMcp({ store, canWrite, publicBaseUrl })
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
    response.once('close', () => { void mcp.close() })
    await mcp.connect(transport)
    await transport.handleRequest(request, response, payload)
  }

  return createServer({ maxHeaderSize: 8_192, headersTimeout: 5_000, requestTimeout: 10_000 }, async (request, response) => {
    response.setHeader('x-content-type-options', 'nosniff')
    response.setHeader('referrer-policy', 'no-referrer')
    try {
      const { pathname } = new URL(request.url ?? '/', 'http://localhost')
      if (pathname === '/mcp') {
        await serveMcp(request, response)
        return
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.setHeader('allow', 'GET, HEAD')
        json(response, 405, { error: 'Méthode non autorisée.' })
        return
      }
      if (pathname === '/api/health') {
        json(response, 200, { status: 'ok' })
        return
      }
      if (pathname === '/api/museum') {
        json(response, 200, { rooms, products, years, eras, goals })
        return
      }
      const planId = planPath.exec(pathname)?.[1]
      if (planId) {
        const plan = store.get(planId)
        if (plan) {
          json(response, 200, visitPlanResponse(plan, publicBaseUrl))
          return
        }
      } else if (staticRoot && pathname !== '/api' && !pathname.startsWith('/api/')) {
        if (await serveMuseumPage(request, response, staticRoot, pathname)) return
      }
      json(response, 404, { error: 'Ressource introuvable.' })
    } catch (error) {
      console.error('Museum HTTP request failed', error)
      if (response.headersSent) response.destroy()
      else json(response, 500, { error: 'Erreur du serveur.' })
    }
  })
}
