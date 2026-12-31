# Fitness RPG — V7.12.0 (31 décembre 2026)

## Demande validée
Webfourmi a autorisé l'évolution et la fusion sous réserve des tests. La branche de la PR #88 (V7.11.1) reçoit V7.12.0 et son rappel Boss ou repos.

## Règles
- Les deux modes utilisent le même calendrier. Le journal réel pilote la progression : une validation manuelle d'une essentielle du programme courant apparaît à sa date, y compris au-delà du quota. Les compléments natifs supplémentaires sont conservés.
- Si aucune prochaine essentielle n'est datée, la prochaine séance déverrouillée apparaît dans « Prochaine séance · à ton rythme ». Elle n'augmente pas le quota obligatoire. Le verrou des boss nécessaires est conservé.
- Après les trois essentielles d'une semaine du programme, le boss est proposé à la place d'une facultative restante. Si la seule proposition est passée, le complément peut être redistribué vers un jour libre et disponible restant. Pas de remplacement ni de gain avant la victoire réelle.
- Une victoire réelle du programme actif crédite une place facultative restante, y compris si le joueur lance lui-même le boss. La référence de la facultative remplacée est sauvegardée avec l'entrée du boss (champ facultatif rétrocompatible). Ne jamais valider fictivement le complément remplacé. Une facultative refaite volontairement est une validation réelle qui reste visible. Une fois le quota facultatif complet, le rappel « Boss ou repos » reste disponible au week-end sans imposer de séance.
- Journal, historique d'autres programmes, progression, sauvegardes, sécurité et attribution unique des récompenses préservés. Les anciennes victoires ne sont pas rétroactivement déduites des quotas. Les dates historiques déjà enregistrées ne sont pas changées.
- PWA version 7.12.0, cache et références alignés.

## Tests locaux
`node --test tests/personalization.test.cjs tests/weight-planning.test.cjs tests/pwa-version.test.cjs` : 83/83 réussis. Vérification des 19 programmes et des trois niveaux, 1152 combinaisons de quotas/jours, validation manuelle, victoire réelle, référence de remplacement, rechargement, quatrième essentielle, prochaine séance, boss hors quota si deux facultatives terminées, aucun double gain.
Recette Chrome adaptée pour vérifier le choix du boss sur une facultative. CI complète requise avant fusion.

## Point de reprise
Mettre à jour la PR #88, vérifier la CI complète et consigner son résultat. Fusion autorisée si verte. Vérifier après fusion la CI de main et la publication Pages. Sur le téléphone existant, installer V7.12.0 sans réinitialiser, faire une séance du Disciple directement depuis Programmes, revenir au planning, vérifier la prochaine séance et après trois essentielles le choix du boss sur une facultative non réalisée.
