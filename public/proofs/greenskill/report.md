# GreenSkill · Comparaison des époques

## Optimisation appliquée

La fiche produit et l’outil MCP `compare_eras` utilisent la chronologie partagée du musée. L’audit a signalé deux appels à `find` sur `product.timeline` dans `src/lib/eraCompare.ts`. Les deux appels relisaient les premières fiches de la chronologie.

La fonction actuelle lit chaque année une fois et s’arrête dès que les deux fiches sont trouvées. Après la première date trouvée, elle ne cherche que la date restante dans la suite de la chronologie. Elle conserve l’ordre demandé, retient la première occurrence d’une année, accepte une comparaison à la même date et renvoie `undefined` si une date manque. Chaque appel consulte la chronologie actuelle.

- [Fonction initiale archivée](./eraCompare.before.ts)
- [Différence de code](./comparison.diff)
- [Audit statique du projet](./audit.json)
- [Mesures et échantillons bruts](./measurements.json)

## Reproduire les mesures

Depuis la racine de THE CLICK, après l’installation des dépendances, avec Node.js 22.13 ou ultérieur.

```sh
node --import tsx --test scripts/green-audit/audit.test.mjs scripts/green-audit/compare.test.mjs
node scripts/green-audit/audit.mjs
node --import tsx scripts/green-audit/benchmark.mjs
```

Le benchmark utilise le vrai catalogue de 18 produits et toutes les paires ordonnées de ses cinq années, y compris les comparaisons à la même date. Il vérifie que les variantes retournent les mêmes fiches pour les 450 cas. Les variantes exécutent chacune 300 tours d’échauffement, puis neuf échantillons de 20 000 tours. L’ordre des variantes alterne entre les paires d’échantillons. Les lectures du champ `year` sont comptées dans un tour instrumenté distinct. Les échantillons de durée et de temps CPU proviennent d’exécutions sans instrumentation des lectures.

## Mesures avant et après

Campagne du 3 décembre 2026 sur Windows x64, avec Node.js 26.14.0 et un AMD Ryzen 7 5800H. Cette capture a utilisé le chargement TypeScript natif de Node.js et Zod 4.6.5 déjà présent sur le poste. Le chargement du catalogue précède l’échauffement et les mesures.

| Mesure | Avant | Après | Variation |
| --- | ---: | ---: | ---: |
| Lectures de `year` pour 450 comparaisons | 2 700 | 1 710 | −36,7 % |
| Durée médiane pour 9 millions de comparaisons | 158,6 ms | 143,2 ms | −9,7 % |
| Temps CPU médian pour 9 millions de comparaisons | 156 ms | 141 ms | −9,6 % |

La durée des lots varie de 150,7 à 165,7 ms avant, et de 137,6 à 205,3 ms après. Les plages se chevauchent. Les résultats décrivent l’activité du comparateur sur ce poste. La durée d’une page complète dépend aussi du navigateur, des ressources et du réseau.

## Contrôles de non-régression

Le test sur les accès à `year` échoue avec la fonction initiale et réussit après l’optimisation. Les autres tests couvrent une chronologie non triée, une année dupliquée, la sélection de la même date, une date absente et la modification d’une chronologie entre deux appels. Le script d’audit possède aussi des tests sur les parcours, les ressources à nettoyer, les animations, les images et les références des dépendances.

L’audit statique fournit des indices à examiner. Il s’appuie sur l’arbre syntaxique de TypeScript et l’inventaire des ressources locales. Le classement des images utilise un seuil de repérage de 350 Kio. Une dépendance sans référence visible peut être chargée dynamiquement ou utilisée par un outil. Les fuites, la fréquence des rendus et l’activité réelle des animations nécessitent un profilage du parcours concerné.

[Défi officiel GreenSkill · Nuit de l’Info](https://www.nuitdelinfo.com/defis/01a21f23-42c9-7c60-89c8-11ec0c8b6ee4)
