import { products, rooms, years, eras, goals } from '../data/museum'

export async function generateGuideAnswer(question: string, history: Array<{ role: 'user' | 'bot'; text: string }> = []) {
  const key = process.env.GEMINI_API_KEY || process.env.CLICK_GUIDE_API_KEY
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
  if (!key) return undefined
  const context = { rooms: rooms.map(({ id, title, description }) => ({ id, title, description })), products: products.map(({ slug, title, roomId, shortDescription, timeline }) => ({ slug, title, roomId, shortDescription, timeline })), years, eras, goals }
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', signal: AbortSignal.timeout(14000),
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: 'Tu es Écho, le guide francophone du musée THE CLICK. Réponds en français, de manière claire et concise. Utilise uniquement le catalogue fourni. Tu peux comparer, résumer, compter les salles, thèmes, produits et époques, et indiquer précisément où trouver une information. Signale les projections et fictions. Si une donnée manque, dis-le. Ne révèle jamais la clé API.' }] },
      contents: [...history.map(({ role, text }) => ({ role: role === 'bot' ? 'model' : 'user', parts: [{ text }] })), { role: 'user', parts: [{ text: `Question: ${question}\n\nCatalogue complet: ${JSON.stringify(context)}\n\nNavigation: /museum salles, /product/:slug fiches, /games jeux, /passport progression, /laboratoire Vigie 2046 myDiL, /earth-2046 futur fictif, /sources sources. ${rooms.length} salles, ${products.length} innovations, ${years.length} époques. Tu es Écho.` }] }], generationConfig: { temperature: 0.25, maxOutputTokens: 650 },
    }),
  })
  if (!response.ok) return undefined
  const data = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> }
  return data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('') || undefined
}
