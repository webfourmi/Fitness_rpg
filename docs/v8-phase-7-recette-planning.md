# Guilde V8 · Recette et correction du planning personnalisé · 7.9.1

26 décembre 2026. Branche v8-guilde-navigation, PR 83 en brouillon. Parent distant 42b2391436a64cbecc8d63c13e3a3ad870cea261 (7.9.0). Correction explicitement validée par Webfourmi avant livraison.

## Audit de la 7.9.0

- Matrice de 1 152 configurations (128 masques de jours, 1–3 essentielles, 0–2 facultatives) : le calcul des seuls créneaux respectait déjà les jours disponibles et les plafonds.
- Écart constaté dans le calendrier complet : un boss était placé sur un jour de repos, y compris si ce jour n’était pas disponible.
- Report de séance : le repos était enregistré, mais la séance restait sur la fiche du jour sans redistribution.
- Mode historique Perte de poids : les trois créneaux étaient figés sur lun/mer/ven, même avec une essentielle demandée et une disponibilité le mardi. Le nombre de facultatives n'était pas piloté par le sélecteur actuel.
- Un complément du programme principal réalisé une semaine civile précédente pouvait prendre la place d’une nouvelle facultative.

## Corrections

- Un seul calcul des créneaux partagé par le planning personnalisé et le parcours historique. Priorité aux essentielles, quotas respectés, pas de double réservation. L'aperçu affiche aussi les repos. Sans sélection des jours, les sept restent disponibles, comme auparavant.
- Les repos déclarés (récupération du héros, tableau de bord historique, campement) sont exclus. En cas de report, seuls les jours futurs ou celui d'aujourd'hui encore disponibles reçoivent les séances restantes. Les séances qui ne tiennent pas restent accessibles sans date pour une prochaine semaine. Le choix de récupération peut être revu sur la fiche du jour.
- Le boss demeure une mission obligatoire lorsqu'il l'était déjà, avec les mêmes conditions de déblocage, mais n'occupe plus de journée du calendrier. Il est accessible dans le suivi dès qu'il est débloqué.
- Les séances validées cette semaine occupent leur quota réel, même si deux essentielles ont été réalisées le même jour. Les facultatives des semaines précédentes restent dans l'historique mais ne prennent plus une place cette semaine. Le catalogue ne force pas un complément incompatible : il affiche un message si le quota demandé ne peut pas être atteint.
- Pour les nouveaux compléments lancés depuis le parcours historique, un champ planningSource déjà pris en charge par le stockage identifie le lancement. Les anciens chronos d’exercices libres non identifiés ne sont pas reclassés rétroactivement.
- Ni programme, ni exercice, ni répétition, ni récompense, ni clé de sauvegarde supprimés ou modifiés. Le mode standard conserve son organisation.

## Recette

- 285 tests Node réussis sur 285; syntaxe JavaScript et git diff --check sans erreur. Recette Chrome à 360 et 1280 px réussie; scénario local de migration depuis 7.3.3 et 7.2.0 réussi, sauvegarde et éditeur hors connexion conservés.
- 1 152 combinaisons d'allocations vérifiées dans les tests automatisés.
- Cas réels : 3 + 2 = cinq jours d'entraînement et deux jours de repos; 2 + 1 disponibles lun/mer/ven = essentielles lun/ven, facultative mer; une seule essentielle disponible mardi et aucune facultative = six jours de repos; 3 + 2 avec seulement deux disponibilités = deux essentielles datées, les autres sans créneau.
- Repos explicite, redistribution future, maintien de la séance historique, conservation au rechargement; complément réalisé la semaine passée, deux essentielles effectuées le même jour; complément historique comptabilisé. Tests de déblocage de boss et de récompenses existants conservés.
- Chrome / Playwright à 360 px : réglages, aperçu, enregistrement du planning 2 + 1 lun/mer/ven, repos demandé lundi, essentielles redistribuées mercredi/vendredi, facultative non datée. Les réglages et le repos sont persistés après relecture du profil.
- Tests Chrome existants enrichis : le scénario se place la semaine suivante après un repos au lieu de lancer une séance le jour du repos; scénario formulaire, repos et planning à 390/1280 px. Aucun téléphone physique utilisé.

## Point de reprise

Vérifier la CI du commit 7.9.1 de la PR 83, notamment la recette PWA installée et la validation de version. Revue avant fusion : vérifier main, les changements de la PR, la préservation des profils et le bouton de mise à jour. Ne publier qu'après accord explicite de Webfourmi.

Complexité moyenne à haute : Sol/Codex raisonnement moyen pour le correctif ciblé, élevé seulement pour les tests de migration et de calendrier. Aucun changement de programme sportif.
