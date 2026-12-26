// Grimoire du Phénix : exercices additionnels, sans modifier les fiches existantes.
(() => {
  const data = window.FitnessRpgData;
  const add = (id, title, stat, move, breath, avoid, material, easy, harder, options = {}) => {
    if (data.getExerciseById(id)) return;
    const art = "assets/exercices/phenix/" + id + ".webp";
    const unit = options.unit || "répétitions";
    data.exercises.push({
      id, title, categoryId: options.categoryId || "muscle", unit,
      defaultValue: options.defaultValue || 8, min: 1, step: 1,
      xpPerUnit: unit === "min" ? 3 : 1.4, stat, pose: "default",
      hasTimer: unit === "min", images: options.images || { male: art, female: art, homme: art, femme: art },
      shortDescription: move, description: move + " Respiration : " + breath + " À éviter : " + avoid + " Matériel : " + material + ".",
      coachTip: options.tip || "Garde deux répétitions en réserve et arrête si le mouvement devient douloureux.",
      difficultyVariants: [{label:"Découverte",description:easy},{label:"Progression",description:harder}]
    });
  };
  add("phenix_treadmill_walk", "Marche active sur tapis", "Endurance / jambes",
    "Marche à vitesse confortable sur le tapis, commence à plat puis utilise une pente légère si elle est bien tolérée. Reste capable de parler en phrases.",
    "Respire librement.", "Tenir les poignées pour soutenir tout le poids, accélérer brutalement ou augmenter vitesse et pente ensemble.",
    "tapis roulant avec dispositif d’arrêt", "Marche lente à plat.", "Augmente légèrement la durée ou la pente, une seule variable à la fois.",
    {unit:"min",categoryId:"cardio",defaultValue:8,tip:"Fixe le clip de sécurité si disponible ; ralentis avant de descendre. Pas de course imposée."});
  add("phenix_bulgarian_squat", "Squat bulgare avec haltères", "Quadriceps / fessiers",
    "Un pied devant, l’autre posé sur un banc bas et stable. Descends verticalement en fléchissant la jambe avant, remonte en poussant le sol. Effectue les répétitions de chaque côté.",
    "Inspire en descendant, expire à la remontée.", "Perdre l’équilibre, décoller le talon avant ou forcer l’amplitude.",
    "banc stable et haltères", "Fente arrière au sol, sans charge et avec appui si nécessaire.", "Augmente la charge seulement lorsque les deux côtés sont maîtrisés.");
  add("phenix_hip_thrust", "Hip thrust sur banc avec haltère", "Fessiers / ischio-jambiers",
    "Appuie le haut du dos sur un banc stable, pieds à plat et charge protégée sur le bassin. Monte les hanches jusqu’à aligner le tronc et les cuisses, puis redescends lentement.",
    "Expire à la montée, inspire au retour.", "Cambrer les lombaires, basculer le banc ou laisser glisser la charge.",
    "banc stable calé contre un mur, haltère", "Pont fessier sans charge au sol.", "Marque une courte pause en haut sans cambrer.");
  add("phenix_incline_press", "Développé incliné avec haltères", "Pectoraux / triceps / épaules",
    "Sur un banc incliné de façon modérée et verrouillé, pieds stables, pousse les haltères au-dessus de la poitrine puis redescends sans forcer l’ouverture des coudes.",
    "Expire pendant la poussée, inspire au retour.", "Cambrure excessive, rebond, poignets cassés ou banc mal verrouillé.",
    "banc inclinable stable, haltères", "Développé couché sur banc plat ou pompes inclinées.", "Augmente progressivement la charge à technique constante.",
    {tip:"Si le banc n’est pas inclinable, choisis le développé couché sur banc plat."});
  add("phenix_hanging_knee_raise", "Relevé de genoux suspendu", "Abdominaux / fléchisseurs de hanche",
    "Suspends-toi à une barre fixée et adaptée à ton poids, épaules actives. Monte les genoux fléchis vers la taille sans élan, puis redescends sous contrôle.",
    "Expire en montant les genoux.", "Se balancer, sauter pour saisir la barre ou poursuivre si la prise faiblit.",
    "barre de traction solidement fixée", "Dead bug ou relevés de genoux allongé.", "Marque une courte pause en haut sans balancement.");
  add("phenix_renegade_row", "Tirage Renegade avec haltères", "Dos / abdominaux / bras",
    "En planche haute, pieds écartés, appuie-toi sur des haltères hexagonaux antidérapants. Tire une charge vers les côtes, repose-la, puis alterne. Compte les répétitions par côté.",
    "Expire en tirant, inspire en reposant.", "Tourner le bassin, utiliser des haltères ronds comme appuis, creuser le dos.",
    "haltères hexagonaux stables, sol antidérapant", "Rowing unilatéral sur banc.", "Marque une courte pause en haut avec les hanches immobiles.",
    {tip:"Si tes haltères roulent, n’effectue pas cette variante ; utilise le rowing sur banc."});
  add("phenix_single_leg_rdl", "Soulevé de terre roumain unilatéral", "Ischio-jambiers / fessiers / équilibre",
    "Sur une jambe légèrement fléchie, recule les hanches pendant que l’autre jambe s’étend derrière. Garde le dos neutre, reviens debout puis change de côté.",
    "Inspire en basculant, expire en te redressant.", "Tourner le bassin, arrondir le dos ou descendre au-delà de ton équilibre.",
    "haltère et appui stable si nécessaire", "Charnière de hanche avec les deux pieds au sol.", "Augmente progressivement l’amplitude avant la charge.");
  // Distinct du défi « maximum propre » : séries submaximales prescrites.
  add("phenix_pullup", "Tractions contrôlées en réserve", "Dos / biceps",
    "Saisis une barre stable, tire sans élan, redescends sous contrôle. Arrête la série avant de perdre la technique ; réduis le nombre si nécessaire.",
    "Expire en montant, inspire en redescendant.", "Chercher le maximum, balancer les jambes ou descendre brutalement.",
    "barre de traction", "Tractions avec assistance sûre ou rowing sur banc.", "Augmente les répétitions seulement si tu peux en conserver deux en réserve.",
    {defaultValue:4,images:data.getExerciseById("pullups_clean_max").images});
})();
