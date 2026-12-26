# Guilde V8 · Phase 5 · 7.7.0 · 26 décembre 2026

Branche v8-guilde-navigation, PR 83 en brouillon. Parent distant ad6b6b9655a3394fc4a748d9fbabd063ef9a4368.

## Modifications

- Galerie des six coachs avec portrait, réplique, accès direct par nom et navigation au clavier. Le profil change seulement après enregistrement.
- En séance guidée, exercice avant les conseils du coach, compteur et progression distincts. Barre dorée aussi dans les séances personnelles. Nom complet du coach et chiffres de largeur constante dans le minuteur.
- Arène des six épreuves avec médaillons existants, durée, record et disponibilité. La liste lit la même date que la vérification de tentative. Aucun changement de programme, de référence exerciseId, de calcul des gains ou de clé de sauvegarde.

## Recette locale

- Syntaxe JavaScript et git diff --check validés. Pas de nouvelle fonction en double. 278 tests Node sur 278, dont le contrôle des six images et de la disponibilité du jour.
- Chromium 133, tests/wardrobe-browser.cjs à 360 et 1 280 px. Aperçu des six coachs, annulation, plannings standard et personnalisé, commandes mobiles, arrêt de sécurité et double validation sans duplication.
- Essais tactiles à 320 et 360 px sur profil temporaire. Sélection de Xara, ouverture des squats, préparation annulée, séance Éveil du héros, pause après compte à rebours, reprise et arrêt du minuteur. Validation puis rechargement avec la première étape conservée. Aucun débordement horizontal constaté sur les panneaux contrôlés, aucun identifiant dupliqué sur les vues testées à 320 px.
- Scénario local Dragon adapté avec mise à jour par le bouton depuis la 7.3.3, sauvegarde conservée, éditeur hors ligne et séance conservée après mise à jour différée depuis la 7.2.0. Installation native contrôlée séparément sur GitHub Actions. Aucun essai sur téléphone physique.

## Prochain point de reprise

Après accord, vérifier la tête et les tests de la PR 83. Phase 6 proposée pour le journal, les statistiques et les mesures. Partir des vues existantes dans index.html et app-render.js, puis des règles correspondantes de app-v5.css. Comparer les périodes, les graphiques et les entrées avant et après habillage sur un profil fictif. Garder les filtres et toutes les commandes de gestion. Ne pas modifier les données ni fusionner la PR.

Complexité moyenne pour les vues, Sol ou Codex à raisonnement moyen recommandé. Réserver le raisonnement élevé aux interactions de sauvegarde et de validation de la phase 5.
