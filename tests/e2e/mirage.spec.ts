import { expect, test } from '@playwright/test'

test('ouvre les archives Fritzing directement et affiche la simulation associée', async ({ page }) => {
  await page.goto('/mirage/circuit.html#mobilite')
  await expect(page.locator('#parts')).toContainText('L298N')
  await expect(page.getByRole('img', { name: 'Liaisons entre les composants du circuit' })).toBeVisible()
  await expect(page.locator('#wiring path.wire').first()).toHaveAttribute('d', /^M190 /)
  await expect(page.locator('#wires')).toContainText('↔')
  await page.getByRole('button', { name: 'Simuler un dépassement' }).click()
  await expect(page.locator('#reaction')).toHaveText(/Traction coupée/)
  await page.getByRole('link', { name: 'Ouvrir le .fzz photovoltaïque' }).click()
  await expect(page.locator('#metrics')).toContainText('Production solaire')
  await page.getByRole('button', { name: 'Simuler un dépassement' }).click()
  await expect(page.locator('#reaction')).toHaveText(/Mode réserve/)
  await page.getByLabel('Ouvrir un fichier .fzz local').setInputFiles('public/mirage/circuits/mobilite.fzz')
  await expect(page.locator('#metrics')).toContainText('Courant des moteurs')
  await page.getByLabel('Ouvrir un fichier .fzz local').setInputFiles({
    name: 'invalide.fzz', mimeType: 'application/octet-stream', buffer: Buffer.from('invalide'),
  })
  await expect(page.locator('#message')).toHaveText(/Ouverture impossible/)
})

test('le musée ouvre les deux bancs et la simulation répond au clavier', async ({ page }) => {
  await page.goto('/laboratoire')
  await page.getByRole('link', { name: 'Simulation mobilité' }).click()
  await expect(page).toHaveURL(/\/mirage\/index\.html#mobilite$/)
  await expect(page.getByRole('heading', { name: 'Courant des moteurs' })).toBeVisible()
  const clock = page.locator('#sim-clock')
  const first = await clock.textContent()
  await expect(clock).not.toHaveText(first ?? '')
  await page.getByRole('button', { name: 'Mettre en pause' }).click()
  await page.getByRole('button', { name: 'Simuler un dépassement' }).press('Space')
  await expect(page.getByRole('status')).toHaveText(/Traction coupée/)
  await expect(page.locator('#metric-speed')).toHaveText('0,00')
  await page.getByRole('link', { name: 'Photovoltaïque', exact: true }).click()
  await page.getByRole('button', { name: 'Simuler un dépassement' }).press('Enter')
  await expect(page.getByRole('status')).toHaveText(/Mode réserve/)
  await expect(page.locator('#metric-battery')).toHaveText('22,0')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Reprendre' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText(/Mode réserve/)
  await expect(page.getByText(/Blocage de roue simulé · Protection activée/)).toBeVisible()
  await page.getByRole('button', { name: 'Réinitialiser' }).click()
  await expect(page.getByRole('status')).toHaveText(/plage normale/)
})

test('les circuits Fritzing sont consultables et les deux originaux sont téléchargeables', async ({ page, request }) => {
  await page.goto('/mirage/index.html#circuits')
  await page.getByText('Voir les liaisons du fichier mobilité').click()
  await expect(page.getByText('S3 · Pont en H L298N', { exact: true })).toBeVisible()
  await expect(page.getByText('M2 · connector0 ↔ S3 · M1-02', { exact: true })).toBeVisible()
  await page.getByText('Voir les liaisons du fichier photovoltaïque').click()
  await expect(page.getByText('PV3 · Panneau 6 V', { exact: true })).toBeVisible()
  for (const [name, expected] of [
    ['Télécharger le .fzz mobilité', 'mobility Sketch.fzz'],
    ['Télécharger le .fzz solaire', 'photovoltaic Sketch.fzz'],
  ]) {
    const link = page.getByRole('link', { name })
    const path = await link.getAttribute('href')
    const response = await request.get('/mirage/' + path)
    expect(response.ok()).toBe(true)
    expect((await response.body()).subarray(0, 4).toString('hex')).toBe('504b0304')
    const [download] = await Promise.all([page.waitForEvent('download'), link.click()])
    expect(download.suggestedFilename()).toBe(expected)
  }
})

test('le banc solaire reste utilisable sur mobile hors ligne', async ({ page, context }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/mirage/index.html#solaire')
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Charge de la batterie' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await page.getByRole('button', { name: 'Simuler un dépassement' }).click()
  await expect(page.getByRole('status')).toHaveText(/Mode réserve/)
})
