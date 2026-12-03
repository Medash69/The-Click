import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('introduction, visite et fragment préservés après rafraîchissement', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Le futur se construit.' })).toBeVisible()
  await expect(page.locator('.hero-art')).toHaveJSProperty('complete', true)
  expect(await page.locator('.hero-art').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'The Click' }).click()
  await expect(page.getByRole('heading', { name: 'Bienvenue en 2046.' })).toBeVisible()
  await page.getByRole('button', { name: 'Revenir en 2026' }).click()
  await page.getByRole('button', { name: 'Créer mon profil' }).click()
  await page.getByLabel('Pseudonyme').fill('Kaï')
  await page.getByRole('button', { name: 'Ouvrir les portes' }).click()
  await page.getByRole('link', { name: 'Entrer dans le hall' }).click()
  await expect(page.locator('.room-card')).toHaveCount(6)
  await page.getByRole('link', { name: /Smart Energy/ }).click()
  await page.getByRole('link', { name: /Solar Energy/ }).click()
  await page.getByRole('button', { name: /2026 Le présent/ }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('button', { name: /2036 La transition/ })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: /2046 Le futur/ }).click()
  await expect(page.getByText('Fiction 2046', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Comparer', exact: true }).click()
  await page.getByLabel('Année à comparer').selectOption('2006')
  await expect(page.locator('.compare-panel article')).toHaveCount(2)
  const quiz = page.locator('.mission').filter({ hasText: 'Testez votre mémoire' })
  for (const option of await quiz.locator('.answer-grid button').all()) {
    await option.click()
    if (await quiz.getByRole('button', { name: 'Collecter le fragment' }).isEnabled()) break
  }
  await quiz.getByRole('button', { name: 'Collecter le fragment' }).click()
  await page.reload()
  await expect(page.getByText('Fragment dans le passeport')).toBeVisible()
  await page.getByRole('link', { name: 'Passeport', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Kaï' })).toBeVisible()
  await expect(page.getByText('60 XP', { exact: true }).last()).toBeVisible()
  expect(errors).toEqual([])
})

test('ville, quiz et décision d’audit', async ({ page }) => {
  await page.goto('/games/green-city')
  await page.getByRole('checkbox', { name: /Toitures solaires/ }).check()
  await page.getByRole('checkbox', { name: /Bus électriques/ }).check()
  await page.getByRole('checkbox', { name: /Espaces accessibles/ }).check()
  await page.getByRole('button', { name: 'Évaluer la ville' }).click()
  await expect(page.getByRole('status')).toContainText('Ville validée')
  await page.getByRole('link', { name: 'Vérifier le relevé solaire de référence' }).click()
  await page.getByText('Consulter les données sources', { exact: true }).click()
  await expect(page.getByRole('rowheader', { name: 'M7-bis' })).toBeVisible()
  await page.getByLabel('Ligne concernée').selectOption('M7-bis')
  await page.getByRole('button', { name: 'Vérifier la ligne' }).click()
  await expect(page.getByRole('heading', { name: 'Correction proposée' })).toBeVisible()
  await page.getByLabel('Motif de la décision').fill('Le relevé de juillet est enregistré deux fois.')
  await page.getByRole('button', { name: 'Accepter la correction' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Consulter (1)' }).click()
  await page.getByText('Mois en double · Correction acceptée').click()
  await expect(page.getByText('Le relevé de juillet est enregistré deux fois.')).toBeVisible()
  await page.goto('/games/timeline-quiz')
  for (let index = 0; index < 5; index += 1) {
    await page.getByRole('button', { name: ['2006', '2016', '2026'][index % 3], exact: true }).click()
    await page.getByRole('button', { name: index < 4 ? 'Question suivante' : 'Afficher mon score' }).click()
  }
  await expect(page.getByRole('status')).toContainText('5 / 5')
})

test('mode mobile, accès éducatif et contrôle Axe', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
  await page.getByRole('link', { name: 'Le musée', exact: true }).click()
  await page.getByRole('button', { name: 'Mode Éco' }).click()
  await expect(page.locator('.room-card img')).toHaveCount(0)
  await expect(page.locator('.room-card')).toHaveCount(6)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: 'test-results/mobile-museum.png', fullPage: true })
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(results.violations).toEqual([])
  await page.getByRole('link', { name: /Terre 2046 Les six badges/ }).click()
  await page.getByRole('link', { name: 'Visite éducative libre' }).click()
  await expect(page.locator('.earth .feature-link')).toHaveCount(18)
})

test('mission de salle, badge et certificat de la collection complète', async ({ page }) => {
  await page.goto('/museum/energy')
  await page.getByRole('button', { name: 'Stocker le surplus ou décaler certains usages' }).click()
  for (const slug of ['solar-energy', 'smart-batteries', 'smart-grid']) {
    await page.goto(`/product/${slug}`)
    const quiz = page.locator('.mission').filter({ hasText: 'Testez votre mémoire' })
    for (const option of await quiz.locator('.answer-grid button').all()) {
      await option.click()
      if (await quiz.getByRole('button', { name: 'Collecter le fragment' }).isEnabled()) break
    }
    await quiz.getByRole('button', { name: 'Collecter le fragment' }).click()
  }
  await page.goto('/passport')
  await expect(page.locator('.badge-grid li').filter({ hasText: 'Energy Guardian' })).toContainText('Obtenu')
  await page.evaluate(() => {
    const key = 'the-click-passport-v1'
    const profile = JSON.parse(localStorage.getItem(key)!)
    for (const id of ['mobility', 'agriculture', 'habitat', 'technology', 'humanity']) profile.rewards.push({ type: 'room', id })
    localStorage.setItem(key, JSON.stringify(profile))
  })
  await page.goto('/earth-2046')
  await expect(page.getByRole('heading', { name: 'Certificat Future Architect' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Imprimer le certificat' })).toBeEnabled()
})
