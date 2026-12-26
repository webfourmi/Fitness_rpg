# Le Phénix ardent — V7.10.0
Date : 26 décembre 2026. Base distante validée : main V7.9.1, d4d29606983ddc75dcd09aff1de6309b611a8e3b.

## Livraison
- Nouvelle campagne avancée : 4 semaines, 12 essentielles, 8 compléments et 4 boss. Progression contrôlée, sans échec, récupération entre séries. Estimations natives des essentielles : 47 à 57 min (affichage 45–60 min selon repos), deux tours du deuxième défi pour limiter le volume ; la personnalisation respecte le créneau demandé.
- Sept mouvements inédits illustrés ; la marche du porteur unilatéral est réutilisée (dragon_suitcase_carry). Huitième fiche ajoutée : tractions submaximales, distinctes du maximum propre. Sept illustrations carrées WebP originales partagées entre les deux profils visuels ; la traction reprend les illustrations existantes. Quatre nouveaux badges illustrés et un médaillon de campagne.
- Matériel : tapis de sol et roulant, haltères (hexagonaux pour Renegade), banc (inclinable si disponible), kettlebell, barre de traction sûre. Les variantes plus simples restent proposées ; pas de swing imposé. Les prescriptions n'impliquent ni vitesse ni charge fixes.
- Planning standard : lundi/mercredi/vendredi essentielles ; mardi/jeudi compléments ; samedi/dimanche repos. Boss accessible séparément après les 3 essentielles ; remplacer un complément ou reporter.
- Planning personnalisé : recommandation pour priorité perte de poids et niveau avancé, adaptation au matériel, quotas, jours disponibles et repos. Une campagne commencée est conservée jusqu'au choix explicite depuis Programmes ; aucun journal, trophée ou XP existant n'est supprimé.
- Endurance sur tapis comptabilisée comme marche, y compris les compléments standards ; badges et trophée répertoriés dans le cache du camp. Version PWA homogène 7.10.0.

## Recette locale
- 291/291 tests Node (285 historiques + 6 nouveaux) : intégrité des données, planning standard/personnalisé, 24 séances et missions, limites de créneaux, contrôle médical, récupération/repos, déblocage, fin de campagne, quatre insignes, médaillon, anti-double gain, choix explicite sans effacer l'historique.
- Syntaxe JS et diff --check : OK. Images WebP carrées, fichiers référencés existants, manifeste régénéré.
- Recette Chrome locale tentée mais le binaire Chromium est absent derrière le lanceur système. Les recettes navigateur GitHub habituelles restent obligatoires ; vérification du catalogue et décodage des nouvelles images ajoutés au test vestiaire.

## CI intermédiaire
- Run 51942699322 : syntaxe et 291 tests Node réussis ; Chrome a échoué sur un contrôle historique figé à 18 programmes, alors que le catalogue en contient désormais 19. Le contrôle a été actualisé pour exiger le catalogue complet et le Phénix ; aucun test fonctionnel désactivé. Relancer la CI.

## Point de reprise exact
Branche phenix-ardent-v7.10.0. Ouvrir la PR brouillon vers main après contrôle du SHA de chaque fichier transféré. Attendre la CI GitHub (Node, Chrome, PWA, incrément de version), vérifier les résultats. Si succès, demander à Webfourmi la validation de fusion ; ne jamais fusionner automatiquement. Après fusion autorisée, vérifier version.json publié, proposition « Installer la mise à jour » et conservation du profil sur le téléphone. Aucun déploiement main à ce stade.
