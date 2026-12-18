# Fitness RPG — V7.3.3

Fitness RPG est une application web mobile-first qui transforme l'entraînement sportif en aventure RPG.

La série V6.1 a principalement consolidé l'expérience mobile, les séances guidées, les écrans secondaires, les images d'exercices et la stabilité générale de l'application.

## Version actuelle

**V7.3.3 — Planning mobile**

L’activité du jour s’affiche en haut du planning. Déplie une activité facultative pour voir la séance ou la démarrer. Dans **Ma semaine**, touche une date pour afficher sa fiche. Les paramètres et les Épreuves du Héros se trouvent juste en dessous.

[Aperçu, tests et point de reprise](docs/v7.3.3-planning-reprise.md).

## Versions précédentes

**V7.3.2 — Mon entraînement**

Depuis Héros ou Planning → Personnalisé, ouvre **Mes paramètres sportifs**. Choisis tes jours et ton rythme, puis vérifie la semaine type et la durée estimée de la prochaine séance. Les préférences, les limites, le matériel et la recherche d’exercices à exclure sont regroupés sous cet aperçu.

[Aperçu, tests et point de reprise](docs/v7.3.2-personnalisation-reprise.md).

**V7.3.1 — Le Vestiaire**

Les coiffes et les tuniques classiques sont centrées dans leurs cases. Le portrait agrandi conserve la position des accessoires sur les deux personnages. [Vérifications et point de reprise](docs/v7.3.1-vestiaire-reprise.md).

**V7.3.0 — Le Camp des Légendes**

- Explore la boutique, essaie les huit collections et personnalise tes pièces à la Forge de Brunhilde.
- Retrouve tes compagnons au Refuge et expose tes victoires dans la Salle des trophées.
- Après ta première victoire sur le Dragon Astral, choisis une récompense dans le coffre de la Tour du Mage.
- Au campement, « Télécharger tout le camp » permet de conserver les 228 images hors connexion (29,8 Mo). Tu peux suspendre le téléchargement, le reprendre et réparer les fichiers manquants.

[Résultats des tests et point de reprise](docs/v7.3.0-camp-legendes-reprise.md).

**V7.2.0 — Le Coach du Héros**

- Condition physique et niveau technique distincts, intensité, positions, objectif secondaire, activités préférées et exclusions.
- Trois essentielles du programme en cours et jusqu’à deux facultatives variées selon les objectifs, le matériel et les disponibilités.
- Ajustement avant séance avec aperçu, durée et variantes compatibles.
- Progression du Dragon après deux bilans comparables et accord du héros, sans augmentation automatique des charges.
- Bilan sportif sur quatre ou huit semaines dans le planning et les statistiques.
- Sauvegardes et prescriptions déjà commencées conservées.

[Décisions, résultats des tests et point de reprise](docs/v7.2.0-coach-heros-reprise.md).


**V7.0.3 — Combats de boss et suivi du poids**

- Les PV d’un boss diminuent à chaque exercice validé, avec une animation d’entrée et de fin de combat. Une séance reprise retrouve ses PV.
- Les victoires contre le Golem de Marbre, le Chevalier du Rempart et le Dragon Astral donnent un trophée équipable. Les anciennes victoires enregistrées sont reconnues.
- Le détail des PO se déplie au campement. Le retour du navigateur ou du téléphone remonte les écrans de l’application.
- Le suivi du poids permet de choisir une semaine ou un mois, en plus de l’historique complet.

**V7.0.2 — Blasons de niveau et équipement des boss**

- Un losange s’ajoute au blason à chaque niveau dans le rang. La couleur et les ornements repartent au changement de rang.
- Les emplacements permettent d’équiper ou de retirer les objets depuis le campement. Le familier actuel peut apparaître à côté du portrait.
- La boutique fait défiler les objets par type et demande confirmation avant l’achat d’un cosmétique. Une pièce inspirée d’un boss devient disponible à chaque niveau à partir du niveau 2.

**V7.0.1 — Progression et sacs de pièces**

- Le même portrait équipé apparaît au tableau du héros, au campement, dans la progression et à la montée en niveau. La couleur du blason évolue avec le rang.
- Chaque niveau atteint pour la première fois rapporte un sac de 20 PO, en plus des récompenses existantes.
- Les héros déjà créés reçoivent aussi leurs sacs pour les niveaux franchis avant la mise à jour.
- Le premier exercice libre ou programme perso de la journée rapporte 5 PO en plus de ses XP. Les compléments de récupération rapportent 10 XP et 5 PO à leur première validation.
- L’équipement est visible dans cinq emplacements au campement. Le bandeau grenat et la tunique indigo rejoignent la boutique.

**V7.0.0 — Apparence, boutique et pièces d’or**

- Campement avec inventaire, objets visibles sur les deux portraits personnalisables et boutique en PO.
- Deux gels gratuits par mois, deux achats mensuels de fioles au maximum et un jour de repos entre deux jours actifs.
- Les sauvegardes existantes migrent à la première ouverture. [Règles du campement et migration](docs/CAMPEMENT-V7.md).

**V6.6.14 — Bras du héros**

- Quatre semaines qui introduisent progressivement les charges légères à partir de la troisième semaine.
- Trois séances essentielles et deux compléments facultatifs par semaine.
- Reprise des séances ouvertes avant la mise à jour.

**V6.6.13 — Rempart du Héros**

- Publication de la révision du programme : 4 semaines et 12 séances essentielles avec progression du gainage ;
- 2 compléments facultatifs par semaine et 4 boss rééquilibrés, sans changement des XP et badges historiques ;
- Annonce de cette mise à jour par le nouveau mécanisme « Installer MAJ ».

**V6.6.12 — détection des MAJ et contrôle des versions**

- nouveau bouton « Installer MAJ » dès qu'une version plus récente est détectée ;
- comparaison avec `version.json` récupéré sans cache et contrôle du service worker ;
- vérification au lancement, au retour dans l'application, à la reconnexion et toutes les 15 minutes ;
- rechargement différé pendant les séances, sauvegardes préservées ;
- « Vérifier les MAJ » dans le menu mobile ;
- contrôle CI obligatoire de l'incrément et de la cohérence des versions.

Les prochaines publications doivent mettre à jour `app-config.js`, `index.html`, `service-worker.js` et `version.json` ensemble.

**V6.6.2 — pesées et exercices favoris**

- suppression individuelle d’une pesée avec confirmation ; historique complet accessible ;
- mise à jour immédiate de la courbe et du résumé après suppression ;
- étoile pour ajouter ou retirer un exercice des favoris depuis une catégorie ou la recherche ;
- favoris regroupés avant « Crée ton propre programme », avec les mêmes actions d’entraînement ;
- favoris inclus dans le profil et les sauvegardes JSON ; anciennes sauvegardes compatibles ;
- conservation des programmes, exercices, XP, badges et clés de sauvegarde.

Tests ciblés (Node.js, sans dépendance) : `node --test tests/weight-favorites.test.cjs`.

**V6.6.1 — recherche d’exercices**

La bibliothèque d’exercices dispose désormais d’une recherche instantanée par nom, catégorie, description ou type d’effort, avec navigation paginée adaptée au mobile.

**V6.6 — application mobile PWA**

Cette version rend Fitness RPG installable sur mobile et utilisable hors connexion après une première ouverture en ligne. Elle ajoute un cycle de mise à jour contrôlé qui ne recharge jamais l’application pendant une séance active.

### Travaux V6.6

- manifeste d’application et icônes mobiles ;
- lancement en mode autonome depuis l’écran d’accueil ;
- cache du socle applicatif pour le fonctionnement hors ligne ;
- cache des images consultées avec actualisation en arrière-plan ;
- invitation d’installation intégrée ;
- notification de mise à jour avec rechargement différé pendant les séances ;
- conservation stricte des programmes, exercices, XP, badges et clés de sauvegarde.

### Travaux V6.5.13

- génération de 396 images WebP à partir des PNG existants ;
- réduction des grandes illustrations carrées à 1024 × 1024 ;
- conservation de la transparence des illustrations qui l'utilisent ;
- bascule des références actives de l'application vers WebP ;
- retrait des PNG d'origine après validation technique et accord explicite ;
- poids mesuré des images actives : 40,67 Mio en WebP contre 564,98 Mio en PNG.

### Travaux V6.1F

- nettoyage et consolidation de `app-v5.css` ;
- correction des chemins d'images manifestement erronés ;
- utilisation des fallbacks officiels pour les illustrations réellement absentes ;
- sécurisation de `activeProgramSession` ;
- suppression de la définition redondante de `getHeroImagePathForLevel` ;
- harmonisation de la version et du cache en V6.1F.

## Principes du projet

- application mobile-first ;
- programmes sportifs scénarisés comme des aventures ;
- progression par XP, niveaux, badges, boss et familiers ;
- séances guidées ;
- reprise d'une séance interrompue ;
- planning ;
- statistiques ;
- journal ;
- sauvegarde et restauration.

## Fichiers principaux

- `index.html` : structure générale de l'application ;
- `app-config.js` : configuration et version ;
- `app-state.js` : état, profil, sauvegarde et séance active ;
- `app-data.js` : exercices, coachs, badges, boss et programmes ;
- `app-render.js` : rendu de l'interface ;
- `app-navigation.js` : navigation ;
- `app-programs.js` : programmes et séances guidées ;
- `app-exercises.js` : bibliothèque d'exercices et programmes personnalisés ;
- `app-progress.js` : XP, niveaux et badges ;
- `app-rewards.js` : familiers et récompenses ;
- `app-pwa.js` : installation, connexion et mises à jour PWA ;
- `service-worker.js` : cache du socle applicatif et fonctionnement hors ligne ;
- `manifest.webmanifest` : identité de l’application installable ;
- `app-v5.css` : styles de l'application.

## Règles importantes

Les structures `days`, les programmes, les répétitions, l'XP, les badges et les clés de sauvegarde historiques ne doivent pas être modifiés sans besoin explicite.

Les illustrations d'exercices sont conçues en format carré 1024 × 1024 et doivent rester entièrement visibles :

```css
aspect-ratio: 1 / 1;
object-fit: contain;
object-position: center;
```

Fallbacks officiels :

```text
assets/exercices/homme_default.webp
assets/exercices/femme_default.webp
```

La clé de sauvegarde historique de la séance active reste :

```text
fitnessRpgV54ActiveProgramSession
```

## Documentation

La documentation technique du projet se trouve dans :

- `AGENTS.md`
- `docs/ARCHITECTURE.md`
- `docs/REGLES_PROJET.md`
- `docs/OPTIMISATION_IMAGES_V6.5.13.md`
- `docs/PWA_V6.6.md`
- `docs/AUDIT_V6.1F.md`

## Validation

Après modification JavaScript, lancer :

```bash
node --check nom-du-fichier.js
```

La priorité actuelle du projet reste la stabilité, avec validation visuelle des images WebP avant fusion de la pull request.
