# Guilde V8 · Phase 7 · 7.9.0 · 26 décembre 2026

Branche v8-guilde-navigation, PR 83 en brouillon. Parent distant 0fc3d8e965bcd155827838fe88bebccfc033186f.

## Périmètre et décisions

- Sept écrans harmonisés avec les décors existants de la guilde et du campement : objectifs, profil sportif, gestion du héros, badges, familiers, sauvegarde et musique. Les emblèmes des programmes recommandés illustrent les objectifs sans décerner de récompense.
- Les objectifs gardent leurs parcours de progression et le catalogue dépliable des 18 programmes. La sélection active est explicite visuellement et via aria-pressed.
- Le formulaire conserve les paramètres, les groupes dépliables, les 7 jours disponibles, la configuration des séances essentielles et facultatives, les modes de planning et ses contrôles. Aucun nouveau calcul ni changement des règles de progression.
- Les cartes des collections tiennent dans leur colonne mobile. Les commandes de carrousel restent visibles et les badges verrouillés restent verrouillés. Les familiers non découverts conservent leur identité secrète. Aucun ajout de badge ou de familier.
- Sauvegarde : résumé à deux colonnes sur mobile, focus du sélecteur accessible et avertissements conservés. Export, contrôle, aperçu, annulation et restauration après confirmation inchangés. Musique : lecteur local et commandes existantes conservés.
- Trois décors existants du campement sont également demandés au précache optionnel, sans rendre l'installation dépendante de leur téléchargement. Aucun fichier image ni musique ajouté.
- Aucun changement des clés de stockage, des données sportives, des sessions, de XP, de pièces ou de récompenses.

## Résultats de recette locale

- 278 tests Node sur 278, syntaxe JavaScript et git diff --check validés.
- Chromium 133 à 320, 360 et 1 280 px : 7 pages fonctionnelles, aucun débordement horizontal constaté, aucun ID dupliqué. Comparaison avant/après identique des 9 objectifs, 18 programmes, objectif choisi, entrées/valeurs/groupes du formulaire sportif, 71 badges et verrouillage, décompte des 31 familiers, état des boutons de sauvegarde et statut audio.
- tests/wardrobe-browser.cjs : recette 360 et 1 280 px enrichie avec le contrôle des objectifs, des dimensions des collections, des badges verrouillés, de l'accès au refuge, de l'import JSON valide/invalide, de l'annulation sans modification des données, du lecteur audio. Régressions sur les plannings standard/personnalisé et autres phases toujours couvertes.
- Chrome / Playwright : téléchargement effectif du fichier JSON sur profil fictif, lecture du fichier, aperçu, annulation. Les sept écrans sont accessibles après rechargement hors connexion, sans erreur JavaScript.
- Scénario local de mise à jour depuis la 7.3.3, accès aux séances/planning personnalisé, sauvegarde et équipement préservés, édition hors ligne. Mise à jour différée depuis la 7.2.0 pendant une séance. Installation native non exposée par le Chromium headless local : vérifier sur Chrome GitHub Actions. Aucun test sur un téléphone physique.

## Prochain point de reprise

Reprendre exactement à la tête de la PR 83 après validation de la CI associée à la version 7.9.0. Les phases 2 à 7 sont terminées. Dernière étape proposée (nécessite l'accord de Webfourmi) : recette de livraison, vérification de la PR complète et des résultats de CI, comparaison avec main, contrôle des versions et de la migration, puis préparation de la fusion uniquement avec accord explicite. Après fusion autorisée, vérifier le déploiement, le bouton d'installation de la mise à jour et l'intégrité des données sur un profil fictif. Ne pas supprimer de données ni réinitialiser de profil réel.

Complexité de la phase 7 : moyenne, Sol/Codex raisonnement moyen. Revue de livraison : moyenne à haute, Sol/Codex raisonnement moyen, élevé seulement pour migration et PWA.
