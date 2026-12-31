# Fitness RPG — V7.11.1 — 31 décembre 2026

## Demande
Afficher « Boss ou repos » directement dans le planning du samedi, dans les deux modes, sans modifier les séances de la V7.11.0.

## Contrat et décisions
- Le rappel apparaît en priorité le samedi si le jour est libre, disponible, non passé et sans repos confirmé ; sinon le dimanche s'il répond aux mêmes conditions. Si aucun des deux jours ne convient, le boss reste accessible via son récapitulatif habituel.
- Si le boss est verrouillé, le rappel explique la condition des trois essentielles ; après validation, « Voir la mission du boss » ouvre le choix existant des variantes. Le rappel ne lance pas une séance.
- Il ne compte pas dans les quotas, ne déplace aucune séance, n'attribue ni XP ni récompense et ne modifie pas le journal. Le boss reste non imposé et les règles de sécurité/récupération existantes s'appliquent.
- Pas de rappel pendant une révision, pour un boss déjà vaincu ou lorsqu'un boss du programme a déjà été validé dans la semaine civile. Les autres boss restent accessibles à leur emplacement habituel.
- Même rendu et modèle en standard et personnalisé ; les disponibilités du mode personnalisé sont respectées.
- Version PWA 7.11.1, cohérence du cache et des références.

## Tests locaux
`node --test tests/personalization.test.cjs tests/weight-planning.test.cjs tests/pwa-version.test.cjs` : 80/80 réussis.
Assertions : 19 programmes avec cinq puis sept jours disponibles ; mêmes cinq séances, rappel verrouillé/débloqué, report dimanche, disponibilité, repos confirmé, jour passé, victoire, aucun changement de données à la consultation. Tests du parcours historique conservés.
Test Chrome de recette ajouté : carte du samedi, état du verrouillage, ouverture de la mission après trois validations simulées, aucune séance démarrée et profil de test restauré. À confirmer sur GitHub Actions.

## Reprise
Créer la PR brouillon, attendre la CI complète Node/Chrome/PWA et consigner son résultat. Ne fusionner qu'après accord de Webfourmi. Après fusion, vérifier GitHub Pages et installer la V7.11.1 sur le téléphone existant, sans réinitialiser les données. Tester le samedi dans les deux modes, puis le déblocage après trois essentielles.

## Recette GitHub — validée
PR #88 en brouillon. Tête applicative testée : `5abe1a695ec9bf4bcd1d131494bce926777ef322`.
[Run 52903700529](https://github.com/webfourmi/Fitness_rpg/actions/runs/52903700529) : syntaxe OK, **308/308 tests Node réussis**, les deux scénarios Chrome réussis. Le rappel a été vérifié en navigateur : verrouillage, déblocage, accès direct sans démarrer une séance, quotas identiques. Installation réelle de la PWA V7.11.1 et incrément de version validés.
Le commit enregistrant ces résultats ne change aucun fichier applicatif.

**Prochaine action :** attendre l'autorisation de fusion, vérifier la CI de tête, fusionner PR #88, confirmer la publication de la V7.11.1 et faire la recette du téléphone existant, comme indiqué ci-dessus.
