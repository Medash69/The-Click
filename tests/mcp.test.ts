import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import type { Server } from 'node:http'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { CallToolResultSchema } from '@modelcontextprotocol/sdk/types.js'
import { describe, expect, it } from 'vitest'
import { products, rooms } from '../data/museum'
import { createMuseumHttpServer } from '../backend/http-server'
import { createMuseumMcp } from '../backend/mcp'
import { openVisitPlanStore } from '../backend/visit-plans'

const toolNames = [
  'list_rooms', 'search_innovations', 'get_product_history', 'compare_eras',
  'get_sdg_impact', 'create_visit_plan', 'validate_museum_data',
]
const energyRoom = rooms.find((room) => room.id === 'energy')!
const car = products.find(({ slug }) => slug === 'smart-cars')!
const visitRequest = {
  name: 'create_visit_plan',
  arguments: { title: 'Un musée durable', roomIds: ['energy'], productSlugs: [car.slug] },
}

async function listen(server: Server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Expected an HTTP port')
  return new URL(`http://127.0.0.1:${address.port}`)
}

function close(server: Server) {
  return new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
  })
}

describe('Museum MCP integration', () => {
  it('serves the shared catalogue and validates tool inputs through the SDK', async () => {
    const store = openVisitPlanStore(':memory:')
    const server = createMuseumMcp({ store, canWrite: false })
    const client = new Client({ name: 'click-test', version: '1.0.0' })
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()

    try {
      await server.connect(serverTransport)
      await client.connect(clientTransport)
      expect((await client.listTools()).tools.map(({ name }) => name).sort()).toEqual([...toolNames].sort())
      const catalogue = await client.callTool({ name: 'list_rooms' })
      expect(catalogue.structuredContent).toMatchObject({ rooms: expect.arrayContaining([
        expect.objectContaining({ id: energyRoom.id, products: expect.arrayContaining([expect.any(Object)]) }),
      ]) })
      const search = await client.callTool({ name: 'search_innovations', arguments: { query: 'ENERGIE' } })
      expect(search.structuredContent).toMatchObject({ products: expect.arrayContaining([expect.any(Object)]) })
      const history = await client.callTool({ name: 'get_product_history', arguments: { slug: car.slug } })
      expect(history.structuredContent).toMatchObject({ slug: car.slug, timeline: car.timeline })
      const comparison = await client.callTool({ name: 'compare_eras', arguments: { slug: car.slug, fromYear: 2006, toYear: 2046 } })
      expect(comparison.structuredContent).toMatchObject({ from: { year: 2006 }, to: { year: 2046 } })
      const impact = await client.callTool({ name: 'get_sdg_impact', arguments: { sdg: 13 } })
      expect(impact.structuredContent).toMatchObject({ goal: { id: 13 }, count: expect.any(Number) })
      const validation = await client.callTool({ name: 'validate_museum_data', arguments: { scenario: 'duplicate' } })
      expect(validation.structuredContent).toMatchObject({ valid: true, scenarios: [{ id: 'duplicate', before: 5200, after: 4800 }] })
      const invalid = await client.callTool({ name: 'search_innovations', arguments: { query: 'x'.repeat(101) } })
      expect(invalid.isError).toBe(true)
      expect((await client.callTool(visitRequest)).isError).toBe(true)
    } finally {
      await client.close()
      await server.close()
      store.close()
    }
  })

  it('answers an official stdio client and persists an authorized itinerary', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'click-stdio-'))
    const dbPath = join(directory, 'plans.sqlite')
    const client = new Client({ name: 'click-test', version: '1.0.0' })

    try {
      await client.connect(new StdioClientTransport({
        command: process.execPath,
        args: ['--import', 'tsx', 'backend/stdio.ts'],
        env: { CLICK_DB_PATH: dbPath, MCP_ALLOW_WRITES: '1' },
        stderr: 'pipe',
      }))
      expect((await client.listTools()).tools).toHaveLength(7)
      const created = CallToolResultSchema.parse(await client.callTool(visitRequest))
      const id = created.structuredContent?.id
      expect(created.structuredContent).toMatchObject({
        id: expect.any(String), title: 'Un musée durable', url: `/visit/${id}`,
        rooms: expect.arrayContaining([{ id: energyRoom.id, title: energyRoom.title }]),
        products: expect.arrayContaining([{ slug: car.slug, title: car.title, roomId: car.roomId }]),
      })
      await client.close()

      const reopened = openVisitPlanStore(dbPath)
      try {
        expect(reopened.get(String(id))).toMatchObject({ title: 'Un musée durable' })
      } finally {
        reopened.close()
      }
    } finally {
      await client.close()
      await rm(directory, { force: true, recursive: true })
    }
  }, 15_000)

  it('exposes Streamable HTTP, guards writes and returns persisted plans to the web app', async () => {
    const store = openVisitPlanStore(':memory:')
    const token = 'test-token-with-more-than-thirty-two-characters'
    const server = createMuseumHttpServer({ store, writeToken: token, publicBaseUrl: 'https://example.com' })
    const base = await listen(server)
    const mcp = new URL('/mcp', base)
    const guest = new Client({ name: 'click-guest', version: '1.0.0' })
    const curator = new Client({ name: 'click-curator', version: '1.0.0' })

    try {
      await guest.connect(new StreamableHTTPClientTransport(mcp))
      expect((await guest.listTools()).tools).toHaveLength(7)
      expect((await guest.callTool(visitRequest)).isError).toBe(true)

      await curator.connect(new StreamableHTTPClientTransport(mcp, {
        requestInit: { headers: { authorization: `Bearer ${token}` } },
      }))
      const created = CallToolResultSchema.parse(await curator.callTool(visitRequest))
      const id = created.structuredContent?.id
      expect(created.structuredContent?.url).toBe(`https://example.com/visit/${id}`)
      const response = await fetch(new URL(`/api/visit-plans/${id}`, base))
      expect(response.status).toBe(200)
      expect(await response.json()).toEqual(created.structuredContent)
      expect((await fetch(new URL('/api/visit-plans/missing', base))).status).toBe(404)
      const museumResponse = await fetch(new URL('/api/museum', base))
      expect(await museumResponse.json()).toMatchObject({ rooms, products })
      expect((await fetch(mcp, { method: 'POST', headers: { origin: 'https://example.net' } })).status).toBe(403)
      expect((await fetch(mcp, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: '{',
      })).status).toBe(400)
      expect((await fetch(mcp, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify('x'.repeat(16_384)),
      })).status).toBe(413)
    } finally {
      await Promise.all([guest.close(), curator.close()])
      await close(server)
      store.close()
    }
  }, 15_000)

  it('serves production deep links and compresses hashed assets from the build directory', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'click-static-'))
    const staticRoot = join(directory, 'dist')
    const assets = join(staticRoot, 'assets')
    await mkdir(assets, { recursive: true })
    const script = '// Musée\n'.repeat(80)
    const index = '<!doctype html><title>THE CLICK</title>'
    await Promise.all([
      writeFile(join(staticRoot, 'index.html'), index),
      writeFile(join(assets, 'app-Aa20lf1Z.js'), script),
      writeFile(join(directory, 'private.json'), '{}'),
    ])
    const store = openVisitPlanStore(':memory:')
    const server = createMuseumHttpServer({ store, staticRoot })
    const base = await listen(server)

    try {
      const page = await fetch(new URL('/product/smart-cars', base))
      expect(await page.text()).toBe(index)
      const asset = await fetch(new URL('/assets/app-Aa20lf1Z.js', base), { headers: { 'accept-encoding': 'gzip' } })
      expect(asset.headers.get('content-encoding')).toBe('gzip')
      expect(asset.headers.get('cache-control')).toContain('immutable')
      expect(await asset.text()).toBe(script)
      expect((await fetch(new URL('/dist%5c..%5cprivate.json', base))).status).toBe(404)
      expect((await fetch(new URL('/api/inconnue', base))).status).toBe(404)
    } finally {
      await close(server)
      store.close()
      await rm(directory, { force: true, recursive: true })
    }
  })
})
