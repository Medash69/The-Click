import { z } from 'zod'

export const scenarios = {
  clean: 'Relevé de référence',
  duplicate: 'Mois en double',
  missing: 'Mois manquant',
  negative: 'Valeur négative',
  inconsistent: 'Valeur incohérente',
} as const

export type ScenarioId = keyof typeof scenarios
const months = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
const rowSchema = z.object({ id: z.string(), month: z.number().int().min(1).max(12), kwh: z.number() })
const scenarioSchema = z.enum(['clean', 'duplicate', 'missing', 'negative', 'inconsistent'])
export const decisionSchema = z.object({
  auditId: z.uuid(), id: scenarioSchema, date: z.iso.datetime(), label: z.string(),
  original: z.array(rowSchema).max(13), proposed: z.array(rowSchema).length(12),
  anomalies: z.array(z.string()), affectedId: z.string(), before: z.number(), after: z.number(),
  decision: z.enum(['accepted', 'review']), reason: z.string().trim().min(3).max(500),
})

export function monthName(month: number) {
  return months[month - 1]
}

export function analyzeScenario(id: ScenarioId) {
  const reference = months.map((_, index) => ({ id: `M${index + 1}`, month: index + 1, kwh: 400 }))
  const original = reference.map((row) => ({ ...row }))
  const anomalies: string[] = []
  let affectedId = ''
  switch (id) {
    case 'duplicate':
      original.push({ ...reference[6], id: 'M7-bis' })
      anomalies.push('Juillet figure deux fois à 400 kWh. La ligne M7-bis répète le même relevé.')
      affectedId = 'M7-bis'
      break
    case 'missing':
      original.splice(6, 1)
      anomalies.push('Le relevé de juillet manque. Le registre de référence pédagogique fournit 400 kWh.')
      affectedId = 'M7'
      break
    case 'negative':
      original[6].kwh = -600
      anomalies.push('Le compteur de production brute ne peut pas enregistrer −600 kWh. Le registre de référence contient 400 kWh.')
      affectedId = 'M7'
      break
    case 'inconsistent':
      original[6].kwh = 2000
      anomalies.push('Le relevé de juillet dépasse le maximum mensuel de 1 200 kWh fixé pour cette simulation. Le registre de référence fournit 400 kWh.')
      affectedId = 'M7'
      break
  }
  const total = (rows: typeof original) => rows.reduce((sum, row) => sum + row.kwh, 0)
  return { id, label: scenarios[id], original, proposed: reference, anomalies, affectedId, before: total(original), after: total(reference) }
}

export function createDecision(result: ReturnType<typeof analyzeScenario>, decision: 'accepted' | 'review', reason: string) {
  if (!result.anomalies.length) throw new Error('Ce relevé ne contient aucune anomalie à arbitrer.')
  return decisionSchema.parse({ ...result, auditId: crypto.randomUUID(), date: new Date().toISOString(), decision, reason })
}

export type AuditDecision = z.infer<typeof decisionSchema>
