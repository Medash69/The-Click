import { products, rooms, years } from '../../data/museum'

const normal = (value: string) => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
const ignored = new Set(['les', 'des', 'une', 'est', 'pour', 'dans', 'quoi', 'quel', 'quelle', 'comment', 'peux', 'parle', 'difference', 'entre', 'expliquer', 'explique', 'site', 'musee', 'information', 'informations', 'montre', 'innovation', 'innovations', 'produit', 'produits', 'annee', 'annees'])

export function guideAnswer(question: string) {
  const query = normal(question)
  const empty = [] as Array<{ slug: string; year: number; title: string; summary: string; status: string }>
  if (/qui (es|etes|est)[- ]?(tu|vous)|ton nom|tu t.appelles/.test(query)) return { text: 'Je suis Écho, le guide du musée THE CLICK. Je t’aide à explorer les six salles, à comparer les innovations de 2006 à 2046 et à retrouver les fiches du catalogue. Tu peux aussi me demander où se trouvent les jeux, ton passeport ou le laboratoire.', matches: empty }
  if (/que fait|contien|propos|a quoi sert|c.est quoi|presentation|resum.*(site|musee)/.test(query) && /(site|musee|the click)/.test(query)) return { text: `THE CLICK est un musée interactif sur les réussites humaines et un avenir plus durable. Il contient ${rooms.length} salles thématiques, ${products.length} innovations et ${years.length} époques, soit ${products.length * years.length} cartels. Explore les salles dans le Grand Hall (/museum), compare les années sur les fiches, joue sur /games, suis tes découvertes dans /passport et observe le jumeau numérique Vigie 2046 dans /laboratoire. Terre 2046 est une projection fictive à débloquer par la visite.`, matches: empty }
  if (/combien|nombre/.test(query)) return { text: `Le musée compte ${rooms.length} salles ou thèmes, ${products.length} innovations, ${years.length} époques (${years.join(', ')}) et ${products.length * years.length} cartels. Les thèmes sont ${rooms.map((room) => room.title).join(', ')}.`, matches: empty }
  if (/ou (trouv|est)|comment (acced|aller|visit)/.test(query)) {
    const routes = [['jeu', 'Les jeux sont dans /games.'], ['passeport', 'Ton passeport et tes badges sont dans /passport.'], ['laboratoire', 'Le laboratoire et la balise Vigie 2046 sont dans /laboratoire.'], ['2046', 'Terre 2046 est dans /earth-2046. La visite des cartels la débloque.'], ['source', 'Les sources sont dans /sources.']]
    const found = routes.find(([term]) => query.includes(term))
    if (found) return { text: found[1], matches: empty }
  }
  const requestedYears = years.filter((year) => query.includes(String(year)))
  const tokens = [...new Set(query.match(/[a-z]{3,}/g) ?? [])].filter((word) => !ignored.has(word)).map((word) => word.replace(/s$/, ''))
  const ranked = products.map((product) => {
    const room = rooms.find(({ id }) => id === product.roomId)!
    const heading = normal(`${product.title} ${product.slug} ${room.title}`).replace(/s\b/g, '')
    const body = normal(`${product.shortDescription} ${product.timeline.map(({ title, summary }) => `${title} ${summary}`).join(' ')}`).replace(/s\b/g, '')
    const score = tokens.reduce((total, word) => total + (heading.split(/[^a-z]+/).includes(word) ? 5 : body.split(/[^a-z]+/).includes(word) ? 1 : 0), 0)
    return { product, score }
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score)
  const matches = ranked.slice(0, requestedYears.length > 1 ? 1 : 2).flatMap(({ product }) =>
    (requestedYears.length ? requestedYears : [2026]).map((year) => {
      const entry = product.timeline.find((item) => item.year === year)!
      return { slug: product.slug, year, title: entry.title, summary: entry.summary, status: year === 2046 ? 'Fiction' : year === 2036 ? 'Projection ou projet annoncé' : 'Documenté' }
    }))
  return { text: matches.length ? matches.map((entry) => `${entry.year} · ${entry.title} (${entry.status}). ${entry.summary}`).join('\n\n') : 'Je ne trouve pas cette information dans le musée. Demande-moi un thème, une innovation, une époque, ou où se trouve une page.', matches }
}
