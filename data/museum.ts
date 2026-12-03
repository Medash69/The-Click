import { agricultureExhibits } from './agriculture';
import { energyExhibits } from './energy';
import { habitatExhibits } from './habitat';
import { humanityExhibits } from './humanity';
import { mobilityExhibits } from './mobility';
import { makeProduct } from './museum-records';
import type { Product, Room, RoomId } from './museum-schema';
import { technologyExhibits } from './technology';

export { editorialStatuses, productSchema, roomIds, roomSchema, sourceSchema, timelineSchema, years } from './museum-schema';
export type { Product, Quiz, Room, RoomId, Source, TimelineEntry, Year } from './museum-schema';

export const eras = [
  { year: 2006, title: 'The Origins', label: 'Les origines', color: '#f4a36a' },
  { year: 2016, title: 'The Digital Revolution', label: 'La révolution numérique', color: '#75b9f5' },
  { year: 2026, title: 'The Present', label: 'Le présent', color: '#dbe9dd' },
  { year: 2036, title: 'The Transition', label: 'La transition', color: '#65dcc9' },
  { year: 2046, title: 'The Future', label: 'Le futur', color: '#b4f56b' },
] as const;

export const goals = [
  [1, 'Pas de pauvreté'], [2, 'Faim zéro'], [3, 'Bonne santé et bien-être'],
  [4, 'Éducation de qualité'], [5, 'Égalité entre les sexes'], [6, 'Eau propre et assainissement'],
  [7, 'Énergie propre et d’un coût abordable'], [8, 'Travail décent et croissance économique'],
  [9, 'Industrie, innovation et infrastructure'], [10, 'Inégalités réduites'],
  [11, 'Villes et communautés durables'], [12, 'Consommation et production responsables'],
  [13, 'Mesures relatives à la lutte contre les changements climatiques'], [14, 'Vie aquatique'],
  [15, 'Vie terrestre'], [16, 'Paix, justice et institutions efficaces'],
  [17, 'Partenariats pour la réalisation des objectifs'],
].map(([id, title]) => ({ id: Number(id), title: String(title), url: `https://sdgs.un.org/goals/goal${id}` }));

export const rooms: Room[] = [
  {
    id: 'energy', title: 'Smart Energy', shortDescription: 'Produire, stocker et partager une énergie plus propre.',
    description: 'Des premiers toits photovoltaïques aux réseaux coopératifs, suivez l’électricité quand le soleil se couche ou qu’un quartier demande davantage d’énergie.',
    mission: 'Identifiez les compromis entre produire davantage, déplacer la demande et stocker l’électricité.',
    color: '#fbbf24', icon: 'Zap', image: '/images/energy.webp', imageAlt: 'Illustration du musée consacrée à l’énergie solaire et au réseau',
    sdgs: [7, 9, 12, 13], badgeId: 'energy-guardian', badgeName: 'Energy Guardian',
  },
  {
    id: 'mobility', title: 'Smart Mobility', shortDescription: 'Relier les personnes avec des transports plus durables.',
    description: 'Des rails et des lignes de bus réunissent des territoires. Explorez comment l’électrification, les correspondances et l’accessibilité changent un trajet quotidien.',
    mission: 'Imaginez un trajet combinant mobilité partagée, faible impact et accès pour tous.',
    color: '#63cfff', icon: 'TrainFront', image: '/images/mobility.webp', imageAlt: 'Illustration du musée consacrée aux transports collectifs',
    sdgs: [7, 9, 11, 13], badgeId: 'future-driver', badgeName: 'Future Driver',
  },
  {
    id: 'agriculture', title: 'Smart Agriculture', shortDescription: 'Nourrir les territoires et prendre soin des sols et de l’eau.',
    description: 'Parcourez des champs, des réseaux d’irrigation et des stations d’eau. Les outils de mesure prennent leur sens avec les savoirs et les décisions de celles et ceux qui cultivent.',
    mission: 'Repérez quand mesurer, partager un équipement ou changer une pratique permet de préserver la ressource.',
    color: '#a3e86e', icon: 'Sprout', image: '/images/agriculture.webp', imageAlt: 'Illustration du musée consacrée aux cultures et aux ressources en eau',
    sdgs: [2, 6, 12, 13, 15], badgeId: 'nature-guardian', badgeName: 'Nature Guardian',
  },
  {
    id: 'habitat', title: 'Smart Habitat', shortDescription: 'Habiter, éclairer et entretenir des lieux durables.',
    description: 'Entre la rénovation d’un logement, le dessin d’un éclairage et la collecte d’un quartier, découvrez des choix qui transforment les lieux de vie.',
    mission: 'Comparez une action sur le bâtiment, les usages et les déchets pour améliorer un lieu de vie.',
    color: '#62dcc0', icon: 'House', image: '/images/habitat.webp', imageAlt: 'Illustration du musée consacrée à l’habitat et à l’espace public',
    sdgs: [7, 11, 12, 13], badgeId: 'green-architect', badgeName: 'Green Architect',
  },
  {
    id: 'technology', title: 'Smart Technology', shortDescription: 'Concevoir un numérique accessible, maîtrisable et réparable.',
    description: 'Des téléphones aux agents logiciels et aux robots, suivez les personnes qui conçoivent ces équipements, les font durer et gardent la main sur leurs décisions.',
    mission: 'Définissez les usages qu’un appareil peut assister et les décisions qui exigent une personne responsable.',
    color: '#c1a7ff', icon: 'Cpu', image: '/images/technology.webp', imageAlt: 'Illustration du musée consacrée au numérique et à la robotique',
    sdgs: [4, 8, 9, 10, 12], badgeId: 'tech-pioneer', badgeName: 'Tech Pioneer',
  },
  {
    id: 'humanity', title: 'Smart Humanity', shortDescription: 'Prendre soin, mieux produire et inclure davantage de personnes.',
    description: 'Explorez les gestes quotidiens que transforment les vêtements, les cosmétiques et les outils de santé. Chaque invention dépend de métiers souvent invisibles et de la confiance des usagers.',
    mission: 'Évaluez qui a accès à une innovation, qui l’entretient et à quel moment elle devient un déchet.',
    color: '#ffa7bb', icon: 'HeartHandshake', image: '/images/humanity.webp', imageAlt: 'Illustration du musée consacrée au soin et à la vie quotidienne',
    sdgs: [3, 5, 8, 10, 12], badgeId: 'humanity-hero', badgeName: 'Humanity Hero',
  },
];

const roomExhibits = {
  energy: energyExhibits, mobility: mobilityExhibits, agriculture: agricultureExhibits,
  habitat: habitatExhibits, technology: technologyExhibits, humanity: humanityExhibits,
} satisfies Record<RoomId, typeof energyExhibits>;

export const products: Product[] = rooms.flatMap((room) => roomExhibits[room.id].map((exhibit) => makeProduct(room, exhibit)));
