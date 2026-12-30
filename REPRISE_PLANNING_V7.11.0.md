# Fitness RPG — reprise V7.11.0 (30 décembre 2026)

## Diagnostic et contrat
La capture V7.10.2 montrait 2 essentielles et 2 facultatives créditées dans un autre parcours (Apprenti), donc seulement 1 essentielle et aucune facultative restantes pour le Disciple. Le mode personnalisé avait son propre moteur et retranchait les séances globales du journal des quotas. Ce n'est pas le souhait exprimé.

- Un calendrier unique et un rendu commun : activité du jour, facultatives, semaine, onglets et boutons Voir/Démarrer.
- Programme, semaine, jour, titre, historique exact et progression identiques en standard et personnalisé. Le profil personnalise les exercices, le volume, la durée, le matériel et l'intensité ; une priorité ou un niveau différents peuvent sélectionner un autre parcours. Le choix explicite d'un autre programme synchronise le niveau technique.
- Trois essentielles et deux facultatives pour le rythme demandé, cinq jours distincts si possible ; disponibilité et repos confirmés priment. Les séances qui ne tiennent pas restent nommées dans « Séances sans créneau ».
- Les activités d'un autre parcours restent au journal mais ne remplacent pas les séances du parcours courant. Les validations exactes sont affichées à leur date enregistrée. Les séances futures verrouillées sont visibles mais non démarrables.
- Boss séparé du quota : ni jour de repos absorbé, ni déblocage anticipé. La deuxième facultative de la Tour du Mage utilise le complément objectif si absent du programme natif.
- Les séances adaptées déjà en cours gardent leur snapshot. Aucun effacement de journal, de gains, de progression ou de sauvegarde. Aucun changement de format de stockage.
- PWA : V7.11.0, cache et version cohérents.

## Tests locaux
`node --test tests/*.test.cjs` : 94 tests, 92 réussis. Les deux autres vérifient des images WebP absentes du checkout local partiel ; à vérifier via GitHub Actions dans le dépôt complet.
Les tests de planning, personnalisation, niveau, récupération, préservation des données et PWA passent ; couverture des 19 programmes, 30 couples priorité/niveau et 1152 combinaisons de quotas/jours.
Le test Chrome compare les identités réelles et les dates en passant de personnalisé à standard et retour, avec 3+2 et tous les jours disponibles. Il vérifie également la fiche séance et le démarrage adaptés. À exécuter dans la CI complète.

## Prochain point de reprise
1. Ouvrir la PR brouillon de la branche `fix/planning-unifie-v7.11.0`.
2. Examiner les résultats GitHub Actions et corriger toute régression éventuelle, consigner le SHA de tête et le lien du run.
3. Demander l'autorisation de fusion (jamais automatique).
4. Une fois fusionnée, vérifier déploiement Pages et installation de V7.11.0 sans réinitialiser la PWA. Sur le téléphone existant, sélectionner Disciple, intermédiaire, dynamique, 30 min, 3+2, sept jours disponibles ; comparer titres et cartes dans les deux modes, les deux jours libres, puis ouvrir et démarrer une séance adaptée. Contrôler les anciennes validations et XP.

### Recette GitHub, phase 1
PR #87 brouillon, tête `12d4af361dac916a601071f68ef7fbb080f1fb04` ; run [52858482507](https://github.com/webfourmi/Fitness_rpg/actions/runs/52858482507) : syntaxe OK, 305/306 tests Node OK (images comprises). Le test Cœur du Dragon pilotait l'ancien `getTodayPlanIndex` : il simule désormais des dates réelles, vérifie les identités exactes des deux compléments, le boss débloqué hors calendrier et leur navigation. Test ciblé local réussi. Relancer la CI complète sur la nouvelle tête avant fusion.

### Recette GitHub, phase 2
Tête `f04f85e1b338962666852d4f6caf5cff10c5a72d`, run [52858729557](https://github.com/webfourmi/Fitness_rpg/actions/runs/52858729557) : **306/306 tests Node réussis**, syntaxe OK. Le premier scénario Chrome signalait les sélecteurs de l'ancien mode Perte de poids, puis l'inspection a révélé l'absence du panneau d'informations et conseils historique. Restauré en suivi séparé (conseil, adaptation, endurance, mesures, suivi et activités extérieures), sans deuxième moteur de planning. Les tests de vestiaire utilisent maintenant les actions communes, vérifient les séances facultatives nommées des deux modes, l'aperçu dans la fiche programme et le démarrage après récupération. 70 tests ciblés réussis après restauration.

### Recette GitHub finale — réussie
Tête de code testée : `d031aa9eaf38c89e18ad86cbaf1d5a047135f3a1`.
[Run 52859144209](https://github.com/webfourmi/Fitness_rpg/actions/runs/52859144209) : succès de toutes les étapes.
- Syntaxe JavaScript : OK.
- **306/306 tests Node**, zéro échec.
- Chrome 360 et 1280 px : vestiaire, trophées, historique, planning, récupération et commandes OK.
- Chrome 390 et 1280 px : mêmes cinq identifiants et dates en Standard/Personnalisé, aperçu et démarrage personnalisés, profil, reprise, bilan.
- Installation PWA réelle en mode autonome V7.11.0, bouton de mise à jour, sauvegarde ancienne préservée, report de mise à jour en séance active : OK.
- Incrément de version : OK.

**Prochaine action : attendre l'autorisation explicite de Webfourmi pour fusionner la PR #87.** Le commit de documentation qui enregistre ce résultat ne modifie aucun fichier d'application. Après fusion, vérifier Pages, puis faire la recette du téléphone existant comme décrite plus haut. Ne jamais réinitialiser ses données.
