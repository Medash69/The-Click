# Contrôles du projet

La CI indépendante du musée se trouve dans `.github/workflows/quality.yml`. Elle couvre le lint, TypeScript strict, la couverture LCOV, l’audit de dépendances, le build et les scénarios Playwright Chromium. Le rapport de couverture présenté couvre le catalogue, le backend et la logique métier TypeScript. La couverture des interactions navigateur est suivie séparément dans Playwright.

Exécution locale du 3 décembre 2026 · 19 tests Vitest réussis et 88,2 % des lignes couvertes sur le périmètre indiqué. Les tests MCP couvrent les transports stdio et Streamable HTTP, le refus d’une écriture non autorisée et la relecture du parcours par l’API. Les huit tests dédiés à GreenSkill passent. `npm audit` a signalé zéro vulnérabilité sur le verrou de dépendances inspecté.

Les cinq scénarios Chromium passent. Ils vérifient l’introduction, la navigation et la persistance, les trois jeux, le contrôle Axe sur le hall mobile en mode Éco, l’accès à l’exposition finale avec un passeport complet et les budgets de huit routes.

Mise à jour du 4 décembre 2026 · 22 tests Vitest, 8 tests GreenSkill et 7 scénarios Chromium réussis. La couverture atteint 88,87 % des lignes sur le périmètre mesuré. Les nouveaux scénarios couvrent les illustrations, la navigation au clavier dans le panorama et la restauration de l’avatar, des badges et de l’historique après reconnexion.

L’inscription au défi Toyota lie l’équipe, le dépôt public et le projet SonarCloud par un workflow et une empreinte fournis par l’organisateur. Les résultats SonarCloud, le secret `SONAR_TOKEN`, la règle de protection de `main` et la publication distante dépendent de cette configuration. [Dépôt officiel Toyota](https://github.com/Haingue/nuitdelinfo2026)
