# THE CLICK · Smart Green 2046

Musée interactif créé pour la Nuit de l’Info 2026. Le visiteur parcourt les réussites humaines, compare leur évolution de 2006 à 2046 et imagine un avenir plus durable. Les faits documentés, les projections et les fictions sont signalés dans les cartels.

**6 salles · 18 innovations · 5 époques · 90 cartels**

## Démarrage rapide

Prérequis : Node.js **22.13 ou supérieur** et npm. Depuis un terminal PowerShell ouvert dans le dossier du projet :

```powershell
cd D:\Education\Nuit-info
npm ci
npm run build
npm run api
```

Ouvrir **http://127.0.0.1:3001**. Le serveur Node sert le site construit, les comptes, le catalogue et les API. Pour arrêter le serveur, appuyer sur `Ctrl+C`.

Si le terminal affiche `EADDRINUSE`, un autre processus utilise déjà le port 3001. Fermer l’ancien serveur ou choisir un autre port dans `.env`.

### Développement avec rechargement automatique

Ouvrir deux terminaux dans le dossier du projet :

```powershell
# Terminal 1 : API et comptes
npm run api
```

```powershell
# Terminal 2 : interface Vite
npm run dev
```

Ouvrir l’adresse indiquée par Vite, normalement **http://127.0.0.1:5173**. Le développement relaie les appels `/api` au serveur local. La visite libre et les jeux fonctionnent aussi sans serveur, avec une progression locale dans le navigateur.

## Que contient le musée ?

| Page | Rôle |
| --- | --- |
| `/` | Introduction animée et entrée dans le musée. |
| `/museum` | Grand Hall et panorama des six salles. |
| `/museum/:roomId` | Une salle thématique et ses innovations. |
| `/product/:slug` | Fiche d’une innovation, cinq époques et illustrations propres à chacune. La première ouverture d’un cartel donne automatiquement 5 XP. |
| `/timeline` | Parcours chronologique des innovations. |
| `/games` | Trois jeux : ville durable, quiz temporel et enquête sur les données. |
| `/passport` et `/profile` | Progression, XP, badges, avatar, historique et réglages. |
| `/login` | Création de compte et connexion pour synchroniser le passeport avec SQLite. |
| `/guide` | Écho, guide conversationnel. Il répond à partir du catalogue local et peut utiliser Gemini lorsque l’API est disponible. |
| `/projects` | Sélection des autres projets web de l’équipe, avec accès direct à leurs sites publics. |
| `/laboratoire` | Vigie 2046, jumeau numérique du défi myDiL Lille : mesures évolutives, seuil d’alerte et bouton de simulation. |
| `/earth-2046` | Projection cinématographique fictive débloquée après la découverte des 90 cartels. |
| `/sources` et `/about` | Références et présentation du projet. |

Les salles couvrent **Smart Energy, Smart Mobility, Smart Agriculture, Smart Habitat, Smart Technology et Smart Humanity**. Les cinq époques sont **2006, 2016, 2026, 2036 et 2046**. Les données éditoriales communes au site et au serveur se trouvent dans [`data/museum.ts`](data/museum.ts).

## Configuration

Pour personnaliser le serveur, copier le modèle puis modifier `.env` :

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Le fichier `.env` est ignoré par Git. Ne jamais y placer une clé destinée au dépôt public.

| Variable | Utilité |
| --- | --- |
| `HOST`, `PORT` | Adresse et port du serveur, par défaut `127.0.0.1:3001`. |
| `PUBLIC_BASE_URL` | Adresse publique du site pour les liens créés par le serveur. |
| `CLICK_DB_PATH` | Chemin de la base SQLite des comptes et parcours. |
| `GEMINI_API_KEY` | Clé Google AI Studio utilisée exclusivement côté serveur pour Écho. |
| `GEMINI_MODEL` | Modèle Gemini, configuré par défaut sur `gemini-2.5-flash`. |
| `MCP_ALLOW_WRITES`, `MCP_WRITE_TOKEN` | Contrôle des écritures du serveur MCP. |

Sans clé Gemini fonctionnelle, Écho utilise le catalogue local et l’interface indique que Gemini est indisponible. La clé ne doit jamais être exposée dans le code client. Une clé qui renvoie `403 PERMISSION_DENIED` doit être vérifiée dans Google AI Studio ou remplacée.

Le compte administrateur de démonstration se prépare localement avec le script ci-dessous, après avoir défini un mot de passe dans l’environnement. Le script n’enregistre aucun mot de passe dans le dépôt :

```powershell
$env:CLICK_ADMIN_PASSWORD="choisir-un-mot-de-passe-long"
node --env-file-if-exists=.env --import tsx scripts/seed-admin.ts
Remove-Item Env:CLICK_ADMIN_PASSWORD
```

## Vérifications

```powershell
npm run typecheck
npm run lint
npm run coverage
npm run build
npx playwright install chromium
npm run test:e2e
npm run test:green
```

Si le port de test `4173` est occupé, choisir un autre port sans arrêter l’autre programme :

```powershell
$env:CLICK_TEST_PORT="4183"
npm run test:e2e
Remove-Item Env:CLICK_TEST_PORT
```

`npm run coverage` exécute les tests Vitest et produit le rapport dans `coverage/`. `npm run test:e2e` lance les parcours Playwright et démarre son serveur de test. Les mesures EROOM et la méthode sont documentées dans [`public/proofs/eroom.md`](public/proofs/eroom.md). Les contrôles GreenSkill sont dans [`reports/greenskill/report.md`](reports/greenskill/report.md).

## Structure du projet

```text
src/         Interface React, pages, composants et progression locale
data/        Catalogue des salles, produits et époques
backend/     Serveur HTTP, comptes SQLite, guide Gemini et MCP
public/      Images, éléments statiques et preuves
tests/       Tests unitaires et parcours navigateur
docs/        Documentation des défis, sources et protocole MCP
scripts/     Outils de génération, audit et préparation locale
```

Technologies principales : **React, TypeScript, Vite, Tailwind CSS, Node.js, SQLite, Vitest et Playwright**. Le hall utilise Circular Carousel de React Bits et la projection finale charge un globe 3D à la demande.

## Mise en ligne et rendu

Un dépôt GitHub public présente le code, mais l’URL `127.0.0.1` n’est pas accessible au jury. Déployer le site sur un hébergement Node.js avec un stockage persistant pour SQLite, définir les variables d’environnement côté hébergeur, puis vérifier les liens directs `/guide`, `/games` et `/earth-2046`. Communiquer **l’URL publique du site** et **l’URL GitHub** selon les consignes de l’équipe et des défis.

Les éléments attendus pour chaque défi sont recensés dans [`docs/CHALLENGES.md`](docs/CHALLENGES.md). Le transport MCP et ses protections sont expliqués dans [`docs/MCP.md`](docs/MCP.md). Le défi Toyota impose une inscription et une configuration SonarCloud propres à l’équipe ; suivre son [énoncé officiel](https://github.com/Haingue/nuitdelinfo2026) avant de déclarer ce défi livré.
