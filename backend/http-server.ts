import { createHash, timingSafeEqual } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { eras, goals, products, rooms, years } from '../data/museum'
import { createAccountHandler } from './account-http'
import type { AccountStore } from './accounts'
import { json, readJsonBody } from './http-json'
import { generateGuideAnswer } from './guide'
import { createMuseumMcp } from './mcp'
import { serveMuseumPage } from './static'
import { visitPlanResponse, type VisitPlanStore } from './visit-plans'

const maxMcpBodyBytes = 16_384
const localHosts = ['localhost', '127.0.0.1', '[::1]']
const planPath = /^\/api\/visit-plans\/([a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12})$/

type MuseumHttpOptions = {
  store: VisitPlanStore
  accounts?: AccountStore
  writeToken?: string
  publicBaseUrl?: string
  allowedHosts?: string[]
  allowedOrigins?: string[]
  staticRoot?: string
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

export function createMuseumHttpServer(options: MuseumHttpOptions) {
  const { store, accounts, writeToken, publicBaseUrl, staticRoot } = options
  const serveAccount = accounts ? createAccountHandler(accounts, publicBaseUrl) : undefined
  const deploymentHost = publicBaseUrl ? new URL(publicBaseUrl).host : undefined
  const allowedHosts = new Set([...localHosts, ...(options.allowedHosts ?? []).map((host) => host.toLowerCase())])
  if (deploymentHost) allowedHosts.add(deploymentHost)
  const allowedOrigins = new Set(options.allowedOrigins ?? [])
  if (publicBaseUrl) allowedOrigins.add(publicBaseUrl)
  const writeDigest = writeToken ? tokenDigest(writeToken) : undefined
  let guideAvailableAt = 0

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

    const body = await readJsonBody(request, maxMcpBodyBytes)
    if (response.destroyed) return
    if (!body.valid) {
      if (body.status !== 400) response.setHeader('connection', 'close')
      const errors = { 400: 'Invalid JSON', 413: 'Request exceeds 16 KiB', 415: 'Content-Type must be application/json' }
      rpcError(response, body.status, errors[body.status])
      return
    }
    const payload = body.value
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
      if (pathname === '/api/account' || pathname.startsWith('/api/account/')) {
        if (serveAccount) await serveAccount(request, response, pathname)
        else json(response, 404, { error: 'Ressource introuvable.' })
        return
      }
      if (pathname === '/api/guide' && request.method === 'POST') {
        if (!isAllowedMcpRequest(request, allowedHosts, allowedOrigins)) { json(response, 403, {}); return }
        const body = await readJsonBody(request, 8192)
        const question = body.valid && typeof body.value === 'object' && body.value !== null && 'question' in body.value ? body.value.question : undefined
        if (typeof question !== 'string' || !question.trim() || question.length > 300) { json(response, 400, {}); return }
        if (Date.now() < guideAvailableAt) { json(response, 429, {}); return }
        guideAvailableAt = Date.now() + 500
        const history = body.valid && typeof body.value === 'object' && body.value !== null && 'history' in body.value && Array.isArray(body.value.history) ? body.value.history.filter((item): item is { role: 'user' | 'bot'; text: string } => item && (item.role === 'user' || item.role === 'bot') && typeof item.text === 'string' && item.text.length <= 1000).slice(-6) : []
        const text = await generateGuideAnswer(question.trim(), history).catch(() => undefined)
        json(response, text ? 200 : 503, text ? { text } : {})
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
