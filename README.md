# THE CLICK | SMART GREEN 2046

Un musée des réussites humaines pour la Nuit de l’Info 2026. Explorez six salles et dix-huit innovations, comparez cinq époques, récupérez des fragments et ouvrez l’exposition Terre 2046.

**One click. Forty years. One planet.**

## Démarrer

Prérequis · Node.js 22.13 ou supérieur, npm. Node.js 24 LTS est utilisé dans la CI.

```sh
npm ci
npm run dev
```

Ouvrez l’adresse affichée par Vite. Les visites libres, les jeux et la progression locale fonctionnent avec le frontend seul. Le profil et l’audit individuel sont conservés dans le navigateur. Le bouton de réinitialisation est dans `/profile`.

## Serveur et déploiement

Copiez `.env.example` vers `.env` pour personnaliser le port, l’origine publique et le fichier SQLite. Gardez les secrets dans l’environnement d’exécution.

```sh
npm run build
npm run api
```

Le serveur Node sert `dist/`, les liens directs par fallback vers `index.html`, l’API et `/mcp`. Son test de santé est `/api/health`. Derrière un proxy HTTPS, définissez `HOST=0.0.0.0` selon l’hébergeur, renseignez `PUBLIC_BASE_URL` et montez un volume persistant pour `CLICK_DB_PATH`. Sur un hébergement statique, faites rediriger les URLs du musée vers `index.html`. Vite inclut un fichier `_redirects` pour les hébergeurs qui le reconnaissent.

Le [guide MCP](docs/MCP.md) décrit les deux transports et les commandes de démonstration. Les écritures MCP requièrent un client local explicitement autorisé ou un jeton côté HTTP. L’API et le site partagent `data/museum.ts`.

## Vérifier et démontrer

```sh
npm run lint
npm run typecheck
npm run coverage
npm audit --audit-level=high
npm run build
npx playwright install chromium
npm run test:e2e
npm run test:green
```

Le rapport LCOV se trouve dans `coverage/lcov.info`. Playwright enregistre ses captures et sa mesure EROOM dans `test-results/`. Pour utiliser un Chrome installé sur la machine, définissez `CLICK_TEST_CHANNEL=chrome`. Le parcours de démonstration est accessible dans `/jury`. La méthode EROOM est détaillée dans [la note de mesure](public/proofs/eroom.md) et le comparateur dans [le rapport GreenSkill](reports/greenskill/report.md).

## Configuration Toyota

Lisez le [sujet officiel Toyota](https://github.com/Haingue/nuitdelinfo2026) et [l’état des défis](docs/CHALLENGES.md). L’équipe doit rendre le dépôt GitHub public, inscrire ce dépôt et son projet SonarCloud, ajouter le workflow exact et le secret de l’équipe, puis rendre le Quality Gate obligatoire via la protection de `main`.
