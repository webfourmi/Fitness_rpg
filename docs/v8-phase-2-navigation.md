# Guilde · Phase 2 · Navigation et charte

Base 6560938 (7.3.3). Version intermédiaire 7.4.0 pour distinguer les caches. La livraison V8 complète reste à venir. Les illustrations de la maquette et ses valeurs fictives ne sont pas intégrées.

## Inventaire des accès à conserver

| Accès | Comportement à préserver |
| --- | --- |
| Accueil, création du héros | L’entrée mène à la création ou à la quête selon le profil. Le bas de page est masqué pendant la création. |
| Quête | Séance, aperçu, démarrage ou reprise, exercice libre, campagne, campement. Conserver les restrictions pendant un minuteur. |
| Exercices | Catégories, recherche, favoris, explications, entraînement personnalisé. |
| Programmes | Choix, semaines, séances, variantes, répétition et disponibilité du boss. |
| Planning standard | Choix du programme, activité du jour, facultatives, sept dates et Épreuves du Héros. |
| Planning personnalisé | Profil sportif, disponibilités, objectif, séances et compléments, journal, endurance et récupération. Garder la demande de profil et son report. |
| Ancien parcours Perte de poids | Conserver le rendu des profils existants et la navigation par date. |
| Plus → Objectif, Progression, Statistiques, Badges | Sélection de l’objectif, avancement et récompenses. |
| Plus → Familiers, Campement | Compagnons, tenue, forge, boutique, coffre, trophées, refuge et téléchargement hors ligne. |
| Plus → Héros, Coach | Identité, paramètres sportifs, objectif et modification du coach. Le coach ouvre l’éditeur. |
| Plus → Journal, Poids | Activités consignées, mesures et historique. |
| Plus → Musique, Sauvegarde | Lecture, export et restauration. |
| Plus → Vérifier les MAJ, Installer l’appli | Commandes PWA, mise à jour différée en séance et installation selon le navigateur. |
| En-tête | Retour, entraînement, version, mise à jour et raccourcis sur écran large. |

Les 79 boutons statiques et les 200 identifiants de index.html sont conservés. Les actions dynamiques continuent de dépendre de app-navigation.js, app-render.js et des modules de chaque rubrique. Cet inventaire couvre les accès. Il ne vaut pas recette de chaque action conditionnelle.

## Charte

La couleur de l’or, le filet et le fond du campement sont partagés dans app-v5.css. Les titres utilisent une police à empattements disponible sur l’appareil. Le corps reste en police système. Les icônes SVG intégrées sont décoratives et les commandes gardent leur libellé. La colonne Programmes est plus large. Plus conserve les douze destinations et les deux actions PWA. La disponibilité des séances et les règles sportives restent inchangées.

## Vérifications du 22 décembre 2026

- 277 tests Node réussis sur 277, dont deux nouveaux tests dans tests/guild-navigation.test.cjs. Syntaxe des scripts modifiés et diff vérifiés. Incrément 7.3.3 → 7.4.0 validé, 48 références versionnées dans index.html.
- Chromium 133, tests/wardrobe-browser.cjs à 360 et 1 280 px. Parcours du profil sportif, planning standard, personnalisé et ancien suivi du poids, jours, vestiaire et trophées validés.
- Essai tactile local à 320, 360, 390, 412 et 699 px. Quête, Exercices, Programmes, Planning, Plus et Campement accessibles. Sept onglets et deux choix de mode présents. Aucun bouton de navigation en débordement horizontal. Rechargement hors connexion et accès au planning vérifiés sur profil fictif après report de la saisie du profil sportif.
- Aucun test sur téléphone physique ni installation de production. Aucun changement de programme, exercice, règle de récompense, structure de données ou clé de stockage.

## Prochain point de reprise

Après validation, phase 3 sur cette branche. Commencer par la quête dans index.html et app-render.js, puis les panneaux du planning. Brancher le visuel sur les données du héros et de son familier. Préserver la reprise d’une séance active, le repos, le boss et le profil vierge. Tester les deux modes et l’ancien suivi du poids avant toute fusion. Complexité haute pour les états et la reprise, Codex à raisonnement élevé. Complexité moyenne pour les styles et les contrôles visuels, raisonnement moyen.
