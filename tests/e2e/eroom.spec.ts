import { mkdirSync, writeFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'

test('transferts EROOM sur huit routes', async ({ page, browser }) => {
  const context = page.context()
  const session = await context.newCDPSession(page)
  await session.send('Network.enable')
  const active = new Map<string, { url: string; bytes: number; cached: boolean }>()
  session.on('Network.requestWillBeSent', ({ requestId, request }) => {
    if (request.url.startsWith('http://127.0.0.1:4173/')) active.set(requestId, { url: new URL(request.url).pathname, bytes: 0, cached: false })
  })
  session.on('Network.requestServedFromCache', ({ requestId }) => { const item = active.get(requestId); if (item) item.cached = true })
  session.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => { const item = active.get(requestId); if (item) item.bytes = encodedDataLength })
  const pages: { path: string; budget: number | null; meterBytes: number; networkBytes: number; network: { url: string; bytes: number; cached: boolean }[] }[] = []
  const meter = page.locator('.eco-meter')
  const floor = 49152
  let previous: number | null = null
  async function capture(path: string) {
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await expect(meter).toHaveAttribute('data-route', path)
    await expect.poll(() => page.evaluate(() => Array.from(document.images).every((image) => image.complete))).toBe(true)
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    await page.waitForLoadState('networkidle')
    await expect(meter).toHaveAttribute('data-status', previous === null ? 'Page de référence' : 'Conforme')
    const network = [...active.values()]
    const networkBytes = network.reduce((total, item) => total + (item.cached ? 0 : item.bytes), 0)
    const budget: number | null = previous === null ? null : Math.max(floor, Math.floor(previous * 2 / 3))
    const meterBytes = Number(await meter.getAttribute('data-bytes'))
    if (budget !== null) {
      expect(Number(await meter.getAttribute('data-budget'))).toBe(budget)
      expect(meterBytes).toBeLessThanOrEqual(budget)
      expect(networkBytes).toBeLessThanOrEqual(budget)
    }
    pages.push({ path, budget, meterBytes, networkBytes, network })
    previous = meterBytes
    active.clear()
  }
  await page.goto('/')
  await capture('/')
  await expect(page.locator('.museum-entrance')).toHaveCount(0)
  await page.screenshot({ path: 'test-results/desktop-portal.png', fullPage: true })
  await page.getByRole('link', { name: 'Entrer directement' }).click()
  await capture('/museum')
  await page.getByRole('link', { name: /Smart Energy/ }).click()
  await capture('/museum/energy')
  await page.getByRole('link', { name: /Solar Energy/ }).click()
  await capture('/product/solar-energy')
  await page.getByRole('link', { name: /Ouvrir Data Detective/ }).click()
  await capture('/games/data-detective')
  await page.getByRole('link', { name: 'Passeport', exact: true }).click()
  await capture('/passport')
  await page.getByRole('link', { name: 'Le laboratoire', exact: true }).click()
  await capture('/laboratoire')
  await page.getByRole('link', { name: 'À propos', exact: true }).click()
  await capture('/about')
  const evidence = { browser: `Chromium ${browser.version()}`, date: new Date().toISOString(), floor, pages }
  mkdirSync('test-results', { recursive: true })
  writeFileSync('test-results/eroom-browser.json', `${JSON.stringify(evidence, null, 2)}\n`)
})
