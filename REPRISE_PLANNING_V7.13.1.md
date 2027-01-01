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

## Complément validé le 1 janvier 2027 — adaptation et affichage
- Après la première recette GitHub verte (320/320, Chrome, PWA), Webfourmi a validé le complément avant fusion et demandé l'arrondi des durées totales.
- Technique : une variante explicitement cataloguée peut être choisie à intensité dynamique ou exigeante, avec récupération confirmée, activité régulière, niveau compatible et sans restriction. Pas de nouvelle charge automatique, ni de hausse de dose sur le mouvement promu. En douceur, préférer les variantes accessibles. La substitution pour incompatibilité reste prioritaire ; si rien n'est compatible, le mouvement reste écarté et expliqué.
- Créneau long : travail déjà prévu prolongé dans des limites bornées ; intensité normale conserve les répétitions nominales et peut prolonger le cardio compatible, intensités dynamiques/exigeantes peuvent adapter répétitions et temps. Un tour supplémentaire éventuel est placé dans son propre défi, avant le finisher. Pas de remplissage obligatoire du créneau, ni de modification des repos, échauffements, retours au calme ou séances en cours. Les plafonds ne tronquent plus une prescription source à volume inchangé.
- Affichage : minute entière dans planning, détail, aperçu, guilde, bilan de séance et informations du coach. Chronomètres, prescriptions en secondes et données enregistrées inchangés. La version reste V7.13.1 tant que la PR #90 n'est pas fusionnée.
- Tests locaux ciblés : 91/91, dont 228 comparaisons (19 programmes × 3 essentielles de la première semaine × 4 intensités), contraintes, temps disponible, variante technique, placement des cycles, arrondis et précision des exercices. Les 1152 combinaisons historiques de calendrier et les séances Phénix sont couvertes. Syntaxe JS et diff contrôlés. Réexécuter la CI complète sur la PR #90 après ce commit, puis attendre l'accord de fusion. Vérification sur le profil réel après publication.
