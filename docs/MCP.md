# Le musée dans un client MCP

THE CLICK expose sept outils avec le SDK TypeScript officiel de Model Context Protocol. Les outils, l’API et l’interface puisent dans le même catalogue. Les statuts éditoriaux et les sources accompagnent les périodes historiques, contemporaines, projetées et fictives. [Documentation du SDK TypeScript](https://github.com/modelcontextprotocol/typescript-sdk/tree/v1.29.0/docs)

## Connexion locale avec stdio

Installez les dépendances avec `npm ci` sous Node.js 22.13 ou supérieur. Dans un client qui accepte le champ `mcpServers`, renseignez le chemin absolu du dépôt et, si nécessaire, celui de l’exécutable Node.

```json
{
  "mcpServers": {
    "the-click": {
      "command": "node",
      "args": ["--import", "tsx", "backend/stdio.ts"],
      "cwd": "D:/Education/Nuit-info",
      "env": {
        "MCP_ALLOW_WRITES": "1",
        "PUBLIC_BASE_URL": "http://127.0.0.1:3001"
      }
    }
  }
}
```

Le client lance le processus stdio. Activez `MCP_ALLOW_WRITES=1` uniquement pour le client local autorisé à enregistrer les parcours. Depuis le dépôt, `npm run mcp` démarre le même transport pour les clients qui savent lancer une commande npm.

## Connexion avec Streamable HTTP

Exécutez `npm run build`, puis `npm run api`. Par défaut, le musée est disponible sur `http://127.0.0.1:3001` et le client MCP se connecte à `http://127.0.0.1:3001/mcp` en mode Streamable HTTP. En développement, `npm run dev` peut tourner en parallèle et relaie les appels `/api` au serveur du musée. Pour ouvrir les parcours dans Vite, définissez `PUBLIC_BASE_URL` sur l’origine affichée par Vite.

Les outils de consultation sont accessibles sans identifiant. Pour enregistrer un parcours par HTTP, configurez un secret `MCP_WRITE_TOKEN` côté serveur et configurez le client pour envoyer l’en-tête `Authorization: Bearer <secret>`. Le secret reste dans la configuration du serveur et du client. Utilisez HTTPS pour une instance distante et définissez `PUBLIC_BASE_URL` sur l’origine publique du musée. `MCP_ALLOWED_HOSTS` et `MCP_ALLOWED_ORIGINS` acceptent des listes séparées par des virgules si une autre origine ou un autre hôte de confiance doit être accepté. La connexion est sans session et renvoie les résultats en JSON. [Spécification du transport Streamable HTTP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#streamable-http)

## Outils et exemples

| Outil | Paramètres | Exemple |
| --- | --- | --- |
| `list_rooms` | Objet vide | `{}` |
| `search_innovations` | `query` (100 caractères), `roomId`, `sdg`, `limit` facultatifs | `{"query":"voiture"}` |
| `get_product_history` | `slug` | `{"slug":"smart-cars"}` |
| `compare_eras` | `slug`, `fromYear`, `toYear` | `{"slug":"smart-cars","fromYear":2006,"toYear":2046}` |
| `get_sdg_impact` | `sdg` de 1 à 17, `slug` facultatif | `{"sdg":13}` |
| `create_visit_plan` | `title` (80 caractères), `roomIds` et `productSlugs` | `{"title":"Énergie, eau et recyclage","roomIds":["energy","agriculture"],"productSlugs":["smart-recycling"]}` |
| `validate_museum_data` | `scenario` facultatif | `{"scenario":"duplicate"}` |

1. Demandez « Compare les voitures de 2006 et 2046 ». La réponse donne des sources pour la première période et identifie la seconde comme une fiction du musée.
2. Demandez « Quelles innovations contribuent à l’ODD 13 ? ». Les résultats incluent les impacts associés aux périodes documentées.
3. Demandez « Crée un parcours sur l’énergie, l’agriculture et le recyclage ». Le résultat fournit un identifiant et un lien `/visit/<id>`. Ouvrez ce lien dans le musée pour suivre le parcours.
4. Demandez de rejouer le doublon de Data Detective. Le résultat donne les lignes originales, la correction proposée et le passage de 5 200 à 4 800 kWh.

Les écritures sont conservées dans `.local/the-click.sqlite` par défaut. Si vous changez `CLICK_DB_PATH`, utilisez le même fichier depuis les deux transports. En déploiement, montez un volume persistant et indiquez son chemin absolu. Un parcours est consultable par toute personne qui possède son URL. Utilisez un titre descriptif sans donnée personnelle. L’API retrouve le parcours à `GET /api/visit-plans/<id>`.

## Vérification

```sh
npm test -- tests/mcp.test.ts
```

Les tests utilisent les clients stdio et Streamable HTTP du SDK officiel. Ils appellent les sept outils, vérifient les entrées bornées et l’autorisation d’écriture, rouvrent la base SQLite et récupèrent un parcours par l’API du musée.
