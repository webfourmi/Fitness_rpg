# Fitness RPG — V7.13.0 — Récompenses secrètes — 31 décembre 2026

## Périmètre et décisions
- Base vérifiée : main V7.12.0, 3bcb1e611ffc8cfc0d8b45d284b4550380217418. Seuls les rendus et messages de récompenses, la navigation de collection, les styles et les versions PWA sont modifiés.
- Refuge et collection : seules les identités acquises ; pas de silhouette, emplacement mystère ni total du catalogue. Ancien lien vers un familier non acquis redirigé vers un compagnon réellement acquis ou écran vide. L’œuf obtenu reste identifiable comme œuf, sans nom de son occupant avant éclosion. Les évolutions d'un compagnon déjà découvert restent consultables.
- Salle : victoires attestées uniquement, filtres construits sur les acquis, récompenses d'objets exclusivement possédées ; trophées historiques sans preuve d'une victoire précise conservés et consultables. Statues exposées et dates conservées.
- Aperçus de trophées cachés dans les détails de programmes et les collections de boutique jusqu'à acquisition ; titres Dragon et badges de programme/boss non acquis masqués lorsqu'ils révèlent une récompense. Les autres badges et les pièces de boutique ordinaires restent disponibles.
- Coffres : identité du familier non injectée avant l'ouverture ; animation de révélation des coffres, du bilan de trophée et de la première présentation de l'éclosion dans la session. Respect de la réduction de mouvement. Rien n'est ajouté aux règles d'attribution.
- Pas de migration destructive ; mêmes clés, XP, pièces, badges, désirs d'équipement, programmes et données de séance. Version PWA 7.13.0 (config, HTML, service worker, version.json).

## Commits GitHub
- Fonctionnalité : 6ba5e310a9ad11be7c0ce815cb875decdc5ae5a3
- Tests : 3390b4e55fed91879239a4613f0f56a2d6f1f5fb

## Recette
- Toutes les sources JavaScript : node --check OK ; git diff --check OK.
- Six nouveaux tests Node sur Refuge vide/partiel, Salle vide/partielle, anciennes récompenses, boutique, coffre. Tous réussis. Les anciennes assertions de prévisualisation sont adaptées à la demande ; les assertions de gains et de conservation restent.
- Suite locale avant changements : 302/311 réussis ; après : 308/317. Les 9 échecs sont rigoureusement les mêmes tests de fichiers WebP/empreintes qu'avant, car l'archive locale du 26/11 précède les actifs de décembre. Aucune image ni référence d'exercice n'est modifiée.
- Chrome local indisponible : /usr/bin/chromium existe comme script mais le binaire /usr/lib/chromium/chromium est absent. Recette Chrome existante de GitHub enrichie d'assertions sur les collections et les coffres ; exécution CI nécessaire sur dépôt complet.
- Les blobs créés correspondent à leurs SHA Git locaux. Aucun fichier de données sportives modifié.

## Reprise
1. Ouvrir la PR brouillon vers main.
2. Attendre la CI Tests Fitness RPG (Node, Chrome, installation PWA, incrément de version). Si échec, corriger sur cette branche et relancer.
3. Vérifier spécifiquement les écrans Campement/Refuge/Trophées sur mobile et la révélation en mode mouvement réduit. Vérifier aussi l'ancien parcours d'incubation.
4. Demander l'accord de Webfourmi avant fusion. Ne pas fusionner automatiquement. Après accord et CI verte, vérifier GitHub Pages et l'apparition de « Installer la mise à jour » dans la PWA.

## CI — première exécution GitHub (53009723422)
- 317/317 tests Node réussis sur le dépôt complet ; syntaxe OK.
- Chrome : une assertion historique attendait le catalogue exhaustif des badges alors que les badges révélant les trophées doivent être cachés. Assertion corrigée, contrôles des cartes de familiers acquis ou collection vide renforcés. La CI sera relancée ; aucune fusion.
