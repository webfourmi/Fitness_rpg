# Fitness RPG — recette et reprise V7.10.1 (30/12/2026)

Base GitHub vérifiée : main V7.10.0, commit 3b496b8b48eb0302411245e8128758633718739b.
Branche : fix/planning-quotas-v7.10.1. Ne pas fusionner sans validation de Webfourmi.

## Diagnostic et corrections
- La capacité de l'agenda était correcte, mais les seules essentielles non validées de la semaine de campagne servaient de source. Après trois validations la semaine civile suivante pouvait donc se retrouver presque vide en attendant un boss.
- Le planning donne désormais une prévision datée des essentielles de la prochaine semaine du programme, sans bouton de démarrage tant que les conditions de progression ne sont pas remplies. Le boss facultatif (Tour du Mage) ne retient plus la semaine d'entraînement ; le boss obligatoire (dont le Phénix) continue à conditionner la progression.
- Les compléments de campagne déjà récompensés ne pouvaient plus être sélectionnés, même sur une nouvelle semaine civile. Si nécessaire, des exercices libres compatibles et légers complètent le quota. Ils entrent dans le journal via planningSource hero-optional, sans crédit de campagne ni nouvelle récompense de programme. Les entrées libres ont les récompenses ordinaires ; l'identifiant de séance empêche une double validation. Les données existantes ne sont ni effacées ni migrées.
- Un boss effectivement réalisé utilise la place d'un complément lorsque le quota le permet ; aucune mission de boss n'est placée automatiquement sur un repos. Les jours déclarés comme repos et les disponibilités restent prioritaires. Le rythme plus faible demandé par le joueur est conservé. Si la capacité ou la compatibilité est insuffisante, le planning montre le déficit plutôt que d'imposer un entraînement.
- L'ancien mode Perte de poids utilise les mêmes règles de capacité et de prévision, sans modifier la campagne historique.
- Le résumé distingue les séances réellement validées, prévues et le quota de la semaine civile. Les prévisions de campagne sont explicitement conditionnelles.

## Tests locaux
Node v24.24.0 : 69 tests ciblés réussis, 0 échec. Contrôle de syntaxe des scripts récupérés, vérification des versions PWA et du diff.
- Matrice de 1 152 combinaisons de disponibilités et quotas, 19 programmes du catalogue (niveau reconnu par programme, cinq jours, matériel compatible).
- Cas de repos/report, historique, changement de rythme, profils restrictifs, sauvegardes et récupération : tests existants.
- Nouveaux cas : facultatives déjà créditées, complément libre et doublon, Tour du Mage et Phénix, boss sur repos déclaré, parcours Perte de poids historique, prévisions et absence de déblocage prématuré.
- Le quota reste une cible, non une obligation : fin de campagne sans semaine suivante, nombre de jours insuffisant, blocage ou absence d'activité compatible peuvent réduire les propositions. La répétition volontaire d'une semaine conserve les règles existantes (pas de crédit ni de journal d'entraînement supplémentaire).

## Reprise
1. Ouvrir la PR en brouillon et attendre les résultats du workflow GitHub (suite complète, Chrome, installation PWA). La recette locale a porté sur les scripts et trois fichiers de tests récupérés de GitHub, non sur l'ensemble des actifs et des tests de navigateur.
2. Examiner en priorité la semaine civile qui suit trois essentielles validées, avec et sans boss, et cinq jours sélectionnés ; vérifier sur mobile le résumé des quotas, l'accès à la séance du jour et le recalcul après repos.
3. Vérifier les résultats de CI et l'absence de conflit avec main. En cas d'échec, corriger sur cette branche et relancer.
4. Demander l'accord explicite de Webfourmi avant fusion. Une fois la fusion autorisée et réalisée, vérifier le déploiement et le bouton Installer la mise à jour en V7.10.1.
