# Guilde V8 · Phase 6 · 7.8.0 · 26 décembre 2026

Branche v8-guilde-navigation, PR 83 en brouillon. Parent distant d271824b575536861b6ba8358b3cdbeb3525cacc.

## Modifications

- Journal, statistiques, poids et progression dans la charte médiévale de la guilde. Réutilisation des décors WebP du grimoire, de la salle et des victoires, déjà présents dans l’application.
- Les quatre filtres du journal et les cinq périodes statistiques sont visibles sans défilement horizontal. Texte complet des chroniques, compteurs plus compacts, fin de la barre de recherche collante qui gênait la lecture sur petit écran.
- Les détails statistiques restent ouverts lorsqu’une période change. Les graphiques défilables sont accessibles au clavier, avec une indication sur mobile.
- Les résumés des mesures sont lisibles sur petit écran, évolution du poids en couleurs neutres. Les contrôles d’enregistrement, périodes, suppression confirmée et confidentialité restent en place. Aucun changement de formule, clé de stockage, programme, XP ou récompense.

## Recette locale

- Syntaxe JS, git diff --check, absence d’identifiants HTML dupliqués et chemins des décors vérifiés. 278 tests Node sur 278.
- Chromium 133, comparaison d’un profil fictif avant et après habillage. 24 résultats identiques après retrait des pictogrammes décoratifs dans les résumés : recherches et filtres du journal, cinq périodes statistiques et valeurs des barres, trois affichages du poids avec historique et choix des périodes, progression RPG. Vérifications à 320, 360 et 1 280 px, aucun débordement horizontal constaté pour les composants inspectés, aucun ID dupliqué. Les graphiques longs conservent leur défilement interne.
- tests/wardrobe-browser.cjs à 360 et 1 280 px : filtres combinés, détails statistiques conservés, accès aux trois périodes de poids, annulation puis suppression ciblée d’une mesure fictive et absence de modification des XP. Les parcours existants, dont les plannings standard et personnalisé, restent vérifiés.
- Scénario local Dragon adapté avec mise à jour par le bouton depuis la 7.3.3, sauvegarde conservée, éditeur hors ligne et séance conservée après mise à jour différée depuis la 7.2.0. Installation native contrôlée séparément sur GitHub Actions. Aucun essai sur téléphone physique.

## Prochain point de reprise

Une fois validée, reprendre à la tête de la PR 83 et vérifier les résultats GitHub Actions. Phase suivante proposée : harmonisation finale des écrans secondaires (objectifs, profil sportif, trophées et familiers hors campement, sauvegarde et musique), revue des contrastes, boutons et navigation, puis recette globale sur profil existant et profil neuf en ligne et hors ligne. Faire l’inventaire des écrans restant réellement à harmoniser. Préserver le campement, les réglages, les sauvegardes et toutes les options. Aucune fusion avant accord explicite.

Phase 6 de complexité moyenne, Sol ou Codex à raisonnement moyen recommandé. Revue globale de complexité moyenne à haute, raisonnement élevé pour les tests d’intégration et migration uniquement.
