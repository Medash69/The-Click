import type { Product, Room, Source, TimelineEntry, Year } from './museum-schema';
import { years } from './museum-schema';

export function citation(
  title: string, publisher: string, url: string, publicationDate: string | null, supportedClaim: string,
): Source {
  return { title, publisher, url, publicationDate, accessDate: '2026-12-03', supportedClaim };
}

export type RecordText = readonly [
  title: string, summary: string, description: string, story: string, innovation: string,
  advantage: string, limitation: string, environmentalImpact: string, socialImpact: string,
  source?: Source, announced?: true,
];

export type Exhibit = readonly [
  slug: keyof typeof focusGoals, title: string, shortDescription: string,
  entries: readonly [RecordText, RecordText, RecordText, RecordText, RecordText],
  goalOrder?: readonly number[],
];

function makeQuiz(entries: Exhibit[3], current: RecordText, index: number) {
  const options = [entries[(index + 1) % entries.length][0], entries[(index + 3) % entries.length][0]];
  const correctIndex = index % (options.length + 1);
  options.splice(correctIndex, 0, current[0]);
  return {
    question: `Quelle innovation correspond à cet indice ? « ${current[1]} »`,
    options,
    correctIndex,
    explanation: current[2],
  };
}

function status(year: Year, announced: boolean): TimelineEntry['factualStatus'] {
  if (year <= 2016) return 'HISTORICAL FACT';
  if (year === 2026) return 'CURRENT TECHNOLOGY';
  if (year === 2036) return announced ? 'ANNOUNCED PROJECT' : 'SCIENTIFIC PROJECTION';
  return 'IMAGINED FUTURE';
}

export function makeProduct(room: Room, [slug, title, shortDescription, entries, goalOrder]: Exhibit): Product {
  const productGoals = [...(goalOrder ?? room.sdgs)];
  return {
    id: slug, slug, roomId: room.id, title, shortDescription, image: room.image,
    imageAlt: room.imageAlt, sdgs: productGoals, badgeId: room.badgeId,
    timeline: years.map((year, index) => {
      const entry = entries[index];
      const [entryTitle, summary, description, story, innovation, advantage, limitation, environmentalImpact, socialImpact, source, announced] = entry;
      const narration = year === 2046 ? 'Scène de fiction du musée.' : year === 2036 ? 'Perspective conditionnelle pour la transition.' : `Repère de ${year}.`;
      return {
        year, title: entryTitle, summary, description, story, innovation,
        problem: shortDescription, image: `/images/timeline-${year}.svg`,
        imageAlt: eraImageDescriptions[year],
        audioText: `${narration} ${entryTitle}. ${summary} ${description} ${story} ${limitation}`,
        advantages: [advantage], limitations: [limitation], environmentalImpact, socialImpact,
        sdgs: [...focusGoals[slug][year]],
        factualStatus: status(year, Boolean(announced)), sources: source ? [source] : [],
        quiz: makeQuiz(entries, entry, index),
      };
    }),
  };
}

const eraImageDescriptions = {
  2006: 'Illustration de 2006, un écran cathodique au-dessus de toits dans des tons chauds',
  2016: 'Illustration de 2016, un smartphone relié à un réseau dans des tons bleus',
  2026: 'Illustration de 2026, un tableau de suivi numérique au milieu de bâtiments',
  2036: 'Illustration prospective de 2036, des bâtiments autour d’un pavillon cyan au bord de l’eau',
  2046: 'Illustration fictive de 2046, un pavillon futuriste entouré de collines et de végétation',
} satisfies Record<Year, string>;

const focusGoals = {
  'solar-energy': { 2006: [7, 9], 2016: [7, 9, 13], 2026: [7, 9, 12], 2036: [7, 13], 2046: [7, 12, 13] },
  'smart-batteries': { 2006: [9, 12], 2016: [7, 9, 13], 2026: [9, 12], 2036: [7, 13], 2046: [7, 9, 12] },
  'smart-grid': { 2006: [7, 9], 2016: [7, 9], 2026: [7, 9, 13], 2036: [7, 13], 2046: [7, 9, 13] },
  'smart-cars': { 2006: [9, 13], 2016: [7, 11, 13], 2026: [7, 9, 11], 2036: [7, 11, 13], 2046: [9, 11, 13] },
  'future-trains': { 2006: [9, 11], 2016: [9, 11], 2026: [9, 11, 13], 2036: [9, 11], 2046: [7, 11, 13] },
  'public-transportation': { 2006: [11, 13], 2016: [9, 11], 2026: [7, 11, 13], 2036: [7, 9, 11], 2046: [9, 11, 13] },
  'smart-farming': { 2006: [2, 15], 2016: [2, 12, 15], 2026: [2, 12, 15], 2036: [2, 12, 13], 2046: [2, 12, 15] },
  'smart-irrigation': { 2006: [2, 6], 2016: [2, 6, 15], 2026: [2, 6], 2036: [6, 13, 15], 2046: [2, 6, 15] },
  'clean-water': { 2006: [6, 12], 2016: [6, 12, 15], 2026: [2, 6, 12], 2036: [6, 12, 15], 2046: [2, 6, 12] },
  'smart-buildings': { 2006: [7, 11], 2016: [7, 11, 13], 2026: [7, 11], 2036: [7, 11, 13], 2046: [7, 11, 12] },
  'smart-recycling': { 2006: [11, 12], 2016: [12, 13], 2026: [11, 12], 2036: [11, 12, 13], 2046: [11, 12, 13] },
  'smart-lighting': { 2006: [7, 12], 2016: [7, 13], 2026: [7, 11], 2036: [7, 11, 13], 2046: [7, 11, 12] },
  'smart-communication': { 2006: [9, 10], 2016: [9, 10], 2026: [9, 10, 12], 2036: [8, 9, 12], 2046: [8, 10, 12] },
  'agentic-ai': { 2006: [4, 9], 2016: [4, 9], 2026: [4, 8, 9], 2036: [8, 9, 10], 2046: [4, 10, 12] },
  'physical-ai': { 2006: [8, 9], 2016: [8, 9, 10], 2026: [8, 9], 2036: [8, 9, 12], 2046: [8, 10, 12] },
  'smart-textiles': { 2006: [8, 12], 2016: [8, 12], 2026: [10, 12], 2036: [8, 10, 12], 2046: [5, 8, 12] },
  'sustainable-cosmetics': { 2006: [3, 12], 2016: [3, 12], 2026: [3, 8, 12], 2036: [8, 12], 2046: [3, 8, 12] },
  'smart-healthcare': { 2006: [3, 10], 2016: [3, 5, 10], 2026: [3, 8, 10], 2036: [3, 5, 10], 2046: [3, 10, 12] },
} satisfies Record<string, Record<Year, readonly number[]>>;
