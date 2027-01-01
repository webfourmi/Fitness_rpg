# Fitness RPG — V7.13.1 (1 janvier 2027)

Base GitHub : `bcec745aad0af4a7864f93abd609215f072f367c` (V7.13.0). Branche de travail : `fix/planning-commun-v7.13.1`.

## Diagnostic et correctifs
- `getPlanningCalendar` imposait les quotas 3/2 et ignorait les disponibilités en mode standard uniquement. Désormais les deux modes partagent les mêmes paramètres, créneaux, catégories, identités de séances et repos. Sans réglage, les valeurs par défaut restent 3/2. Les séances sans créneau restent visibles.
- `dose` tronquait une prescription source supérieure à 30 répétitions, y compris sans réduction requise ; les totaux explicitement répartis en deux parts égales pouvaient devenir impairs. La prescription source est conservée à intensité normale si les contraintes le permettent ; les augmentations restent plafonnées et la réduction bilatérale reste paire. Les tours supplémentaires automatiques exigent une intensité dynamique ou exigeante. Les restrictions, la récupération et le temps disponible restent prioritaires.
- Aucune modification du catalogue, des clés de sauvegarde, des XP, des récompenses, du journal ni des séances en cours. Version PWA et cache alignés.

## Tests
- Recette ciblée Node : `node --test tests/personalization.test.cjs tests/weight-planning.test.cjs tests/pwa-version.test.cjs` : 86/86.
- Nouveau test : 19 programmes × 4 configurations de disponibilité et quota, comparaison des modes avec repos et après rechargement. Les 1152 combinaisons de créneaux existantes restent testées.
- Nouveau test : les 12 séances essentielles du Phénix, 4 semaines, répétitions source à créneau suffisant et doses bilatérales paires à créneau réduit ; contrôle du plafond à partir d'une prescription existante.
- La recette de Cœur du Dragon dépendait du jour de lancement ; échec reproduit sur main le vendredi. Test rendu déterministe en fixant son jour de référence au lundi. Test ciblé vert.
- Recette complète locale limitée : copie textuelle de main via API, sans les images binaires et scripts externes ; les tests exigeant ces ressources ne peuvent pas être déclarés verts sur cette copie. CI GitHub complète nécessaire avant toute fusion.

## Reprise
Vérifier la PR brouillon, les checks CI et la recette Chrome sur le dépôt complet. Tester sur mobile avec le profil réel Phénix (jours choisis, nombre d'essentielles, durée, intensité, récupération). Comparer les exercices et les répétitions au standard ; demander un exemple précis si un écart persiste. Attendre la validation explicite de la fusion dans main. Ne pas modifier une séance déjà démarrée.
