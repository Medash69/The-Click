import { test, expect } from '@playwright/test'

test('guide du catalogue, consentement et jeux illustrés', async ({ page, context }) => {
  await page.goto('/guide')
  await page.getByRole('button', { name: 'Essentiels seulement' }).click()
  await page.getByRole('button', { name: 'Compare le solaire en 2006 et 2046' }).click()
  await page.getByRole('button', { name: 'Envoyer' }).click()
  await expect(page.locator('.guide-message.bot')).toContainText('2046')
  expect((await context.cookies()).some(({ name }) => name === 'tc_guide_prompt')).toBe(false)
  await page.getByRole('button', { name: 'Cookies', exact: true }).click()
  await page.getByRole('button', { name: 'Accepter les préférences' }).click()
  await page.getByRole('button', { name: 'Compare le solaire en 2006 et 2046' }).click()
  expect((await context.cookies()).some(({ name }) => name === 'tc_guide_prompt')).toBe(true)
  await page.goto('/games')
  await expect(page.locator('.game-cover')).toHaveCount(3)
})

test('les XP du premier cartel sont attribués une seule fois', async ({ page }) => {
  await page.goto('/product/solar-energy?year=2006')
  await expect(page.getByRole('link', { name: 'Profil, 5 XP' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Profil, 5 XP' })).toBeVisible()
})
