# V7.14.0 — Fiches débutant
## Phase 1 — Diagnostic
Base maintenue : main 14dcc5d2e611bc6088c6348e18c93e27ee22b5a8.
Inventaire VM : 156 exercices, 24 sans description ni description courte. Bibliothèque et séance partagent exerciseCardHtml et openExerciseDetails. Des descriptions contiennent déjà des consignes utiles ; conserver les variantes et la prescription de chaque séance. Aucune modification aux illustrations, chemins, données des programmes, récompenses ou sauvegardes.
Sources de contrôle technique : NHS, Strength exercises (https://www.nhs.uk/live-well/exercise/strength-exercises/) ; ACE, Bird-dog (https://www.acefitness.org/resources/everyone/exercise-library/14/bird-dog/). Ces sources couvrent des mouvements de base, pas une validation médicale du catalogue.
Test du diagnostic : inventaire exécuté avec Node VM sur les cinq modules de données ; 156 IDs.
Prochain point : écrire le guide séparé et ses tests, puis intégrer le bouton de fiche aux cartes et au dialogue existant. Ne pas fusionner.

## Phase 2 — Réécriture et intégration
Guide autonome pour les 156 identifiants, aucun ajout aux données de jeu. Fiches structurées (départ, gestes, respiration, comptage, erreurs, variantes, précautions), lexique anglais et accès « Comment faire ? » pour la bibliothèque, les séances et le parcours libre guidé ; consigne et cible de la séance conservées. Les consignes initiales restent consultables. La PWA précache le guide ; version 7.14.0.
Sources additionnelles : ACE, Turkish Get-up (https://www.acefitness.org/resources/everyone/exercise-library/388/turkish-get-up/) et Swing (https://www.acefitness.org/resources/everyone/exercise-library/391/swing/). Les illustrations du relevé de bassin et du dead bug simplifié ont été consultées depuis la copie du projet pour confirmer la variante, sans aucune modification. Révision pédagogique, non certification médicale individuelle du catalogue.

## Phase 3 — Vérifications locales
- node --check des scripts modifiés : OK.
- node --test tests/exercise-guide.test.cjs tests/pwa-version.test.cjs tests/personalization.test.cjs tests/weight-planning.test.cjs : 96/96.
- Comparaison des 156 cartes avant/après (balises img, champ cible, validation), des données complètes sérialisées, test de toutes les fiches et échappement modal : OK.
- git diff --check : OK. SHA des sept fichiers sources existants vérifiés contre main, identiques à la base locale.
- Chromium local non exploitable : lanceur présent, binaire /usr/lib/chromium/chromium absent. Pas de validation visuelle complète sur appareil. Faire le contrôle mobile après CI et avant diffusion si possible.
- Aucune image, référence, donnée programme, quota, récompense ou sauvegarde modifiés.

## Point de reprise
Pousser uniquement les fichiers du lot sur branche exercices-guide-debutant, créer une PR brouillon, consulter la CI ; solliciter la validation avant fusion. Sur mobile vérifier notamment que la fiche s’ouvre en haut, que la liste d’étapes est lisible et que « Compris » retourne à la séance sans la valider.
