# Fitness RPG — V7.10.2 : niveau technique et bilan de semaine (30/12/2026)

Base GitHub vérifiée : main 320a05598b6955d5d4cc7dd1e93f7614c4ab310b (V7.10.1).
Branche de correction : fix/planning-niveau-et-semaine-v7.10.2. Ne pas fusionner sans validation.

## Diagnostic
La capture utilisateur montre la priorité Affinement de la silhouette, niveau intermédiaire, mode Dynamique, 30 min, 3 essentielles et 2 facultatives, sept jours disponibles. L'aperçu affiche pourtant L'Apprenti du Dragon. V7.10.1 sélectionnait le premier niveau Dragon non terminé, indépendamment du niveau technique, et pouvait conserver un programme commencé de niveau différent. Corrigé : Apprenti / Disciple / Maître selon le niveau technique demandé ; les autres objectifs filtrent également le niveau. Une sauvegarde antérieure de niveau incohérent est résolue en lecture sans modification du journal ni crédit des campagnes précédentes. Les verrous standard et les récompenses ne sont pas modifiés.

Le cas précis de 1 + 1 sur le téléphone ne peut pas être confirmé sans le journal et repos locaux. Une semaine fraîche reproduisant les réglages donne 3 + 2. Le quota civil prend en compte les séances déjà réalisées, y compris dans un autre programme ou en mode standard ; par exemple deux essentielles et une facultative réalisées laissent 1 + 1 à prévoir. Après un repos confirmé on ne replace pas de séances dans le passé. Si les contraintes empêchent le quota, le calendrier indique désormais explicitement le manque et ses raisons. Le bilan visible sous « Ma semaine » montre programme/niveau, réalisé + prévu, quota et boss ; distingue jours passés, repos, indisponibilité, activité réalisée. Pas de suppression ni migration de sauvegarde. Les anciens parcours Perte de poids reçoivent le même bilan ; leur progression historique n'est pas réinitialisée.

## Recette
- `node --test tests/*.test.cjs` : 73 réussis, 0 échec, 0 ignoré.
- 19 programmes, 30 combinaisons priorité/niveau, 1152 combinaisons disponibilités/quotas.
- Régression capture exacte mercredi, ancienne sauvegarde débutant et intermédiaire demandé, rechargement, absence de crédits des étapes non faites.
- Régression historique 2 + 1 effectuées, 1 + 1 restant ; récupération tardive et quota impossible ; boss et progression, sauvegardes, répétitions, version PWA.
- `git diff --check` : OK.
- Première CI GitHub (52828135830) : 300/301 tests Node réussis ; un ancien test Dragon exigeait Apprenti en mode personnalisé malgré un niveau intermédiaire. Test mis en cohérence avec le niveau choisi, en conservant explicitement la recommandation standard Apprenti et l'absence de crédit préalable. Le test modifié passe localement (1/1). Relancer la CI complète sur le nouveau commit. Les tests locaux ne simulent pas la sauvegarde réelle du téléphone ni une installation physique.

## Prochain point de reprise
1. Consulter la CI de la PR ; ne fusionner qu'après accord de Webfourmi.
2. Après fusion autorisée, vérifier main, GitHub Pages et version.json à 7.10.2, puis le bouton de mise à jour et l'intégrité de la sauvegarde.
3. Sur téléphone : Planning > Personnalisé > Ma semaine : vérifier Disciple du Dragon, niveau intermédiaire, bilan réalisé/prévu, cinq créneaux si aucun historique ni contrainte. Si le quota manque encore, relever le bilan affiché et les jours concernés ; reproduire sans effacer le profil. Ne jamais fabriquer de validations ni modifier le journal utilisateur.
