# Guilde V8 · Phase 4 · 7.6.0 · 26 décembre 2026

Branche v8-guilde-navigation, PR 83 en brouillon. Base distante 8cdcecc9c306ac9ea9aa5754ff8830f20ba4908f.

## Périmètre

- Grimoire illustré. Emblèmes existants des 18 programmes avec repli si une illustration est indisponible. Niveaux accessibles au clavier, durées et objectifs lisibles, retour dégagé sous la barre fixe. Le statut « Terminée » suit désormais campaignComplete, boss requis compris.
- Salle d’entraînement. Recherche, favoris, programmes personnels puis 9 catégories pour 148 exercices. Actions textuelles sur les cartes mobiles et illustrations carrées.
- Deux nouveaux décors WebP dans le cache initial. Aucune migration des sauvegardes ni modification du calcul des récompenses ou du planning.

## Résultats locaux

- Syntaxe JavaScript et git diff --check validés. 277 tests Node réussis sur 277. Le test d’ordre des favoris contrôle aussi la présence du titre.
- Chromium 133, tests/wardrobe-browser.cjs à 360 et 1 280 px. Sélection et focus des niveaux, catalogue complet, recherche, retour aux catégories et accès à la création. Parcours du campement et plannings standard, personnalisé et historique vérifiés.
- Essai tactile complémentaire à 320, 390 et 1 280 px. Décodage des 6, 8 et 4 emblèmes par niveau, contrôle des largeurs des cartes et métadonnées, ouverture des fiches et catégories. Recherche « squat », ajout aux favoris, création d’une séance personnelle, rechargement, vérification des deux éléments et retrait du favori. Aucune erreur de page.
- Adaptation locale du scénario Dragon avec passage de la 7.3.3 à la 7.6.0 par le bouton de mise à jour, sauvegarde conservée, éditeur hors ligne et mise à jour différée depuis la 7.2.0. Installation native à contrôler dans GitHub Actions. Aucun essai sur appareil physique.

## Prochain point de reprise

Après accord pour la phase 5, repartir de la tête vérifiée de la PR 83. Lire les résultats GitHub Actions. Examiner d’abord les vues de séance guidée, les coachs et les défis dans app-render.js et les sections correspondantes de app-v5.css. Comparer les entrées depuis le planning standard et personnalisé, la reprise après interruption, les chronomètres et le retour à la bonne date. Vérifier une seule attribution des XP et pièces. Garder la PR en brouillon sans fusion.

Phase 4 de complexité moyenne, Codex à raisonnement moyen recommandé. Phase 5 de complexité haute pour les tests de reprise et récompenses, raisonnement élevé recommandé pour ces interactions uniquement.
