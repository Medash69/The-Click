---
name: greenskill-auditor
description: Audite et réduit la consommation de ressources du code. À utiliser pour une demande d’écoconception logicielle, de réduction des cycles CPU, de la mémoire, des accès réseau ou disque, ou de vérification de gains d’une optimisation.
---

# GreenSkill Auditor

Dans Claude Code, invoquer `/greenskill-auditor`. Dans Codex, invoquer `$greenskill-auditor`. Une demande comme « réduis la consommation de la comparaison de dates » déclenche le même audit sur le périmètre demandé.

## Repérer et confirmer

1. Lire le contrat de la fonctionnalité et ses appelants. Choisir un parcours courant, un cas limite et la ressource à mesurer. Dans THE CLICK, lancer `node scripts/green-audit/audit.mjs` depuis la racine après installation des dépendances. Le script affiche des indices statiques JSON avec leurs emplacements. Pour un autre dépôt, utiliser l’analyseur équivalent du langage et les outils de profilage disponibles.
2. Examiner les boucles imbriquées, recherches linéaires répétées, tris et calculs répétés. Compter les passages, allocations et volumes traités avant de conclure. Contrôler les requêtes redondantes et les entrées/sorties synchrones ou répétées au moyen d’un tracé réseau, d’un compteur ou d’un profil.
3. Dans une interface, profiler les rendus sur une interaction représentative et rapprocher les rendus coûteux de leurs causes. Vérifier les timers, abonnements et écouteurs après montage et démontage. Répéter les transitions et examiner les allocations retenues pour confirmer une fuite. Vérifier les animations hors écran, en onglet masqué et avec préférence de mouvement réduit. Mesurer le transfert, les dimensions rendues et le décodage des images. Confirmer la présence d’une dépendance dans le bundle, les imports dynamiques, la configuration et les scripts avant de la supprimer.
4. Sauvegarder la version initiale ou son diff et une commande reproductible. Mesurer la charge sur les données représentatives dans le même environnement que la version modifiée. Pour des temps courts, prévoir un échauffement, plusieurs mesures et des tailles de lot identiques. Relever la médiane et la dispersion, les compteurs d’opérations et la version du runtime utilisée. Relever les octets, allocations, requêtes ou appels disque lorsque pertinents.

## Corriger et vérifier

- Préférer un seul parcours avec arrêt anticipé quand il préserve les résultats. N’introduire un index, cache ou calcul préalable que si le gain et la stratégie d’invalidation sont vérifiés. Conserver ordre, doublons, états vides et règles de fraîcheur qui font partie du contrat.
- Mutualiser les requêtes équivalentes ou regrouper les entrées/sorties lorsque les délais, erreurs et invalidations sont compatibles. Nettoyer les ressources à la fin de leur durée de vie. Suspendre les animations inutiles lorsque le contenu n’est pas visible et conserver l’accès au contenu avec les mouvements réduits.
- Redimensionner et compresser les images en vérifiant le rendu aux tailles utiles. Charger les ressources différables à la demande. Pour React, isoler les mises à jour coûteuses et valider l’effet de la mémorisation par profilage.
- Ajouter une régression ciblée sur le contrat et couvrir les cas limites identifiés. Exécuter les tests de la fonctionnalité et la suite du projet. Rejouer le même protocole de mesure sur les deux versions, vérifier l’équivalence de leurs résultats et examiner le coût ajouté en mémoire ou en complexité. Dans THE CLICK, `node --test scripts/green-audit/compare.test.mjs` vérifie le comparateur. `node --import tsx scripts/green-audit/benchmark.mjs` mesure un lot de comparaisons du catalogue.

## Livrer les résultats

Indiquer le périmètre et les emplacements, les constats confirmés et les indices en attente d’un profil, le code avant et après, la commande, les conditions de mesure et les sorties des tests. Exprimer les résultats dans leurs unités mesurées. Les mesures de durée, d’octets ou d’opérations ne permettent pas de déduire directement une consommation électrique ou des émissions de CO₂. Signaler les mesures indisponibles et les résultats variables entre exécutions.
