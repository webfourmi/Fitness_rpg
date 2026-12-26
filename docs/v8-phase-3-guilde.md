# Guilde · Phase 3 · Quête et planning

Reprise du 26 décembre 2026 sur la branche v8-guilde-navigation, après 9f661c1. Version intermédiaire 7.5.0. La page d’entrée est conservée. Le nouvel accueil du héros se trouve dans Quête.

## Fonctionnement

La salle de la guilde est une illustration originale en WebP. La police locale est un sous-ensemble de Cormorant Garamond Bold, licence dans assets/guilde/OFL.txt. Les deux ressources sont précachées. Le portrait réutilise les calques du campement et respecte le choix d’afficher le familier. La bourse, les XP et les compteurs viennent du profil.

La mission utilise le rendu du jour du planning dans des éléments détachés. La semaine reste consultable par onglets dans Planning. Les actions passent par la navigation existante. La reprise reste prioritaire si une séance est en cours. Les parcours personnalisés indiquent au rendu la campagne et la semaine effectivement choisies, y compris pour un ancien profil Perte de poids. Le bouton de campagne ouvre le programme. Lorsqu’une illustration de boss manque, le médaillon associé sert de remplacement si disponible.

Aucune modification de programme, de règle d’attribution des gains, de répétition ou de clé de sauvegarde.

## Vérifications locales

- Syntaxe des scripts et git diff --check vérifiés. Les 277 tests Node passent.
- Chromium 133, tests/wardrobe-browser.cjs, fenêtres 360 et 1 280 px. Comparaison des titres entre Quête et Planning, profil et pièces, navigation aller-retour, absence de récompense à la consultation, planning standard, personnalisé et ancien suivi du poids.
- Profil fictif Forge du guerrier à 390 px, les sept dates simulées donnent les mêmes titres sur les deux pages, sans identifiant dupliqué. Vérification du rattrapage du samedi, du repos le dimanche et des deux facultatives. Contrôle de la barre mobile à 320, 360, 390, 412 et 699 px et rechargement hors connexion.
- Essai complémentaire du scénario Dragon avec les ressources de la 7.3.3 comme point de départ. Le bouton de mise à jour conserve les données du profil de test. Vérification de la reprise différée depuis la 7.2.0 dans un onglet. L’installation native est contrôlée par GitHub Actions. Aucun essai sur téléphone physique.

## Prochain point de reprise

Après validation de la phase 4, repartir du dernier commit de la PR 83 et vérifier le statut des tests. Commencer par les cartes du catalogue Programmes et les filtres Exercices dans app-render.js, app-exercises.js et leurs sections existantes de app-v5.css. Préserver la sélection, les favoris, les variantes, les programmes libres, la progression, les illustrations carrées et les actions d’accessibilité. Tester la transition depuis la fiche de la guilde et le retour à la bonne date. Ne pas changer le moteur des séances. Complexité moyenne, Codex à raisonnement moyen. Réserver le raisonnement élevé aux interactions de sauvegarde et de reprise si elles nécessitent une correction.
