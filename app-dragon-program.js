(() => {
  "use strict";

  const data = window.FitnessRpgData;
  const config = window.FitnessRpgConfig;
  const library = new Map(data.exercises.map((exercise) => [exercise.id, exercise]));
  const floorAlternatives = {
    dead_bug_simplified: "dragon_cross_thigh_press",
    side_plank_knees: "dragon_wall_side_plank",
    bird_dog: "dragon_split_arm_reach"
  };
  const names = [
    "La Danse du Dragon", "L’Équilibre du Dragon", "La Spirale du Dragon",
    "Le Souffle du Dragon", "La Souplesse du Dragon"
  ];
  const instructions = [
    "Suis les intervalles sans saut. Enchaîne les mouvements quand ton souffle le permet. Garde assez de souffle pour parler en phrases.",
    "Travaille lentement avec un appui stable à portée. Garde les côtes au-dessus du bassin et respire.",
    "Dessine les diagonales sans élan. Laisse les pieds se réorienter et réduis la rotation si elle gêne.",
    "Endurance complémentaire. Marche à un rythme qui permet de parler en phrases. Fractionne si besoin.",
    "Récupération complémentaire. Garde une respiration calme et une amplitude confortable."
  ];
  const safety = "Arrête en cas de douleur aiguë, de malaise, de gêne thoracique ou d’essoufflement anormal. En cas de restriction médicale, demande un avis adapté avant de commencer.";
  const tiers = config.programTierLabels;

  function move(id, amount, unit, cue = "") {
    const exerciseId = library.has(id) ? id : `dragon_${id}`;
    const exercise = library.get(exerciseId);
    if (!exercise) throw new Error(`Exercice de la Ceinture du Dragon inconnu : ${id}`);
    return { exerciseId, amount, unit: unit || exercise.unit, cue: cue || exercise.shortDescription || exercise.description };
  }

  const time = (id, seconds, cue) => move(id, seconds, "sec", cue);

  function station(id, reps, hold) {
    const exercise = library.get(id) || library.get(`dragon_${id}`);
    if (exercise.id === "single_leg_balance") {
      return time(id, 2 * hold, "Partage le temps entre les deux jambes, doigts sur un appui stable au besoin.");
    }
    const timed = ["sec", "s", "secondes", "min"].includes(exercise.unit);
    const floorCues = {
      dead_bug_simplified: "Allonge-toi sur le dos et abaisse un talon vers le sol en gardant le bassin stable. Alterne.",
      side_plank_knees: "Coude sous l’épaule, genoux fléchis. Soulève légèrement les hanches en respirant.",
      bird_dog: "À quatre pattes, tends un bras et la jambe opposée sans tourner le bassin. Alterne."
    };
    const cue = floorCues[id] || exercise.shortDescription || exercise.description;
    const sided = ["side_plank_knees", "wall_side_plank", "pallof_press", "band_chop", "anti_rotation_step",
      "suitcase_carry", "standard_bearer", "cross_thigh_press", "diagonal_wall_press", "split_band_row"].includes(id);
    return move(id, timed ? hold : reps, timed ? "sec" : "répétitions",
      sided ? `${cue} Répartis ${timed ? "le temps" : "les répétitions"} entre les deux côtés.` : cue);
  }

  function block(phase, items) {
    const excludeEndurance = ["Échauffement", "Retour au calme", "Mobilité debout"].includes(phase);
    return items.map((item) => ({ ...item, phase, ...(excludeEndurance && { excludeEndurance }) }));
  }

  function standingItems(items) {
    return items.map((item) => {
      const replacement = floorAlternatives[item.exerciseId];
      if (!replacement) return item;
      const exercise = library.get(replacement);
      const amount = exercise.unit === item.unit ? item.amount
        : exercise.unit === "sec" ? item.amount * 3 : Math.max(4, Math.round(item.amount / 3));
      return { ...item, exerciseId: replacement, amount, unit: exercise.unit, cue: `${exercise.shortDescription} Répartis la dose entre les deux côtés.` };
    });
  }

  function durationLabel(items) {
    const seconds = items.reduce((total, item) => total + item.amount * (item.unit === "sec" ? 1 : 3), 0);
    return `≈ ${Math.round(seconds / 60)} min`;
  }

  function circuit(stations, rounds, rest, warmup, { groupSize = 1, stationRest = rest } = {}) {
    const cooldown = time("slow_breathing", 45, "Reste debout sur deux pieds. Relâche les épaules et respire librement.");
    return [
      ...block("Échauffement", [time("march_on_spot", warmup, "Monte les pieds à faible hauteur."), time("arm_open_close", 40, "Ouvre et ramène les bras sous la hauteur des épaules.")]),
      ...Array.from({ length: rounds }, (_, round) => block(`Circuit · Cycle ${round + 1}`, stations.flatMap((item, index) => {
        const lastStation = index === stations.length - 1;
        const needsPause = lastStation ? round + 1 < rounds : (index + 1) % groupSize === 0;
        if (!needsPause) return [item];
        return [item, time("slow_breathing", lastStation ? rest : stationRest,
          "Pause debout. Relâche les bras et repars quand la respiration est confortable.")];
      }))).flat(),
      ...block("Retour au calme", [time("slow_walk", 45), cooldown])
    ];
  }

  // Les anciennes séances standard ne stockaient que les indices des mouvements cochés.
  const sourceRows = new Map();

  function essentialCircuit(row, day, rank, gentle = false) {
    const [, [interval, reps, hold, rest, rounds], cardio, balance, spiral] = row;
    const extra = gentle ? 0 : rank;
    const stations = day === 1 ? cardio.map((entry) => {
      const [id, cue] = Array.isArray(entry) ? entry : [entry];
      return time(id, interval + extra * 5, cue);
    }) : (day === 2 ? balance : spiral).map((id) =>
      station(id, reps + extra, hold + (day === 2 ? extra * 4 : extra * 2)));
    if (gentle) return circuit(stations, rounds, rest, 60);
    return circuit(stations, rounds, rest, 60, {
      groupSize: day === 1 ? 2 : 1,
      stationRest: day === 1 ? rest : Math.ceil(rest * [0.65, 0.55, 0.5][rank])
    });
  }

  function gentleWorkout(day) {
    const rows = sourceRows.get(day.dragonProgramId);
    if (!rows || day.day > 3) return day;
    const exercises = essentialCircuit(rows[day.dragonWeek - 1], day.day, 0, true);
    return { ...day, difficultyLabel: durationLabel(exercises), exercises, standingExercises: standingItems(exercises) };
  }

  function registerLevel(level, rows) {
    const { id, title, tier, material, subtitle, notes } = level;
    const rank = { beginner: 0, intermediate: 1, advanced: 2 }[tier];
    sourceRows.set(id, rows);
    const progression = rows.map(([focus]) => focus);
    const weeks = rows.map((row, index) => {
      const [focus, [, , , , , walkMinutes, mobility]] = row;
      const sequence = [
        ...[1, 2, 3].map((day) => essentialCircuit(row, day, rank)),
        [
          ...block("Échauffement", [time("slow_walk", 60)]),
          ...block("Endurance", [
            time("walk", Math.floor(walkMinutes / 2) * 60, "Marche active sur terrain plat à une allure où tu peux parler."),
            time("slow_walk", 60, "Retour à une allure facile."),
            time("walk", Math.ceil(walkMinutes / 2) * 60, "Reprends une allure active si tu te sens à l’aise.")
          ]),
          ...block("Retour au calme", [time("slow_walk", 60)])
        ],
        block("Mobilité debout", [
          time("slow_walk", 60), time("dragon_mermaid", mobility, "Moitié du temps de chaque côté, sans forcer l’inclinaison."),
          time(tier !== "beginner" && index % 2 ? "dragon_wall_open_book" : "hip_circles", mobility),
          time("thoracic_rotation", mobility, "Pieds stables, tourne le haut du buste dans une amplitude confortable."),
          time("slow_breathing", 60, "Debout, relâche les épaules et laisse la respiration redevenir régulière.")
        ])
      ];
      return {
        week: index + 1,
        title: `Semaine ${index + 1}`,
        progression: focus,
        days: sequence.map((exercises, dayIndex) => ({
          day: dayIndex + 1,
          dragonProgramId: id, dragonWeek: index + 1,
          title: names[dayIndex],
          optional: dayIndex >= 3,
          xp: dayIndex >= 3 ? 0 : config.xpRules.normalSession,
          instructions: `${instructions[dayIndex]} ${dayIndex < 3 ? `${focus} Espace les séances essentielles d’un jour plus léger si possible.` : ""} ${safety}`,
          difficultyLabel: durationLabel(exercises),
          standingExercises: standingItems(exercises),
          exercises
        }))
      };
    });

    const program = {
      id, title, tier, level: tiers[tier], unlockLevel: 1, icon: "🐉",
      objective: "La Ceinture du Dragon · contrôle abdominal, endurance sans impact et posture",
      frequency: "8 semaines · 3 séances essentielles et 2 compléments facultatifs",
      duration: "Durée progressive selon la semaine",
      coachAdvice: "Violette, Elmin ou Xara",
      xp: config.xpRules.normalSession,
      weeklySlots: [0, 2, 4]
    };
    config.programs.push(program);
    data.programDetails[id] = {
      ...program, subtitle, material, notes,
      progression, weeks, workoutRevision: "dragon-2"
    };
  }

  registerLevel({
    id: "dragon-apprenti", title: "L’Apprenti du Dragon", tier: "beginner",
    material: "Aucun équipement. Mur à proximité si tu as besoin d’un appui.",
    subtitle: "Apprends les appuis, les diagonales et la respiration avec le tronc stable.",
    notes: [
      "Commence à un effort léger et repose-toi davantage si nécessaire. Un seul circuit suffit pour commencer.",
      "Le travail du tronc développe le contrôle et l’endurance musculaire. Les exercices abdominaux seuls ne ciblent pas la graisse du ventre."
    ]
  }, [
    ["Découvre les appuis côte à côte et une petite amplitude.", [30, 6, 12, 45, 1, 6, 25],
      ["march_on_spot", "step_touch", "knee_pull", "march_on_spot"],
      ["ballet_weight_transfer", "split_arm_reach", "standing_abduction", "cross_thigh_press"],
      ["thoracic_rotation", "diagonal_chop", "cross_thigh_press", "ballet_gliding_tendu"]],
    ["Garde les gestes bas et soutiens l’équilibre si besoin.", [35, 8, 15, 40, 1, 7, 30],
      ["step_touch", "no_jump_jacks", "knee_pull", "knee_clap"],
      ["single_leg_balance", "standing_abduction", "split_arm_reach", "cross_thigh_press"],
      ["thoracic_rotation", "diagonal_chop", "cross_knee_tap", "split_arm_reach"]],
    ["Essaie un deuxième tour si tu as bien récupéré.", [30, 6, 12, 40, 2, 8, 35],
      ["knee_clap", "step_touch", "double_knee", "light_boxer"],
      ["ballet_weight_transfer", "single_leg_balance", "split_arm_reach", "cross_thigh_press"],
      ["diagonal_chop", "side_crunch", "thoracic_rotation", "cross_knee_tap"]],
    ["Consolide les appuis et observe ta respiration. Garde un seul tour si la fatigue persiste.", [35, 8, 15, 40, 1, 8, 40],
      ["knee_pull", "step_touch", "no_jump_jacks", "knee_clap"],
      ["standing_abduction", "single_leg_balance", "ballet_gliding_tendu", "split_arm_reach"],
      ["thoracic_rotation", "side_crunch", "diagonal_chop", "cross_thigh_press"]],
    ["Stabilise le pied d’appui avant chaque changement de côté.", [35, 8, 16, 40, 2, 9, 45],
      ["cross_boxing", "knee_clap", "no_jump_jacks", "double_knee"],
      ["standing_abduction", "single_leg_balance", "split_arm_reach", "cross_thigh_press"],
      ["cross_knee_tap", "side_crunch", "diagonal_chop", "ballet_weight_transfer"]],
    ["Allonge un peu le mouvement bras ou jambe si le buste reste stable.", [40, 8, 18, 35, 2, 10, 50],
      ["no_jump_jacks", "double_knee", "cross_boxing", "knee_pull"],
      ["single_leg_balance", "ballet_gliding_tendu", "standing_abduction", "cross_thigh_press"],
      ["diagonal_chop", "side_crunch", "cross_knee_tap", "split_arm_reach"]],
    ["Réduis légèrement la pause si le souffle est revenu.", [40, 10, 20, 30, 2, 11, 55],
      ["step_touch", "cross_boxing", "double_knee", "knee_clap"],
      ["standing_abduction", "split_arm_reach", "single_leg_balance", "cross_thigh_press"],
      ["thoracic_rotation", "cross_knee_tap", "diagonal_chop", "side_crunch"]],
    ["Teste un enchaînement régulier et termine avec quelques répétitions en réserve.", [45, 10, 22, 30, 2, 12, 60],
      ["knee_clap", "double_knee", "cross_boxing", "no_jump_jacks"],
      ["single_leg_balance", "standing_abduction", "cross_thigh_press", "split_arm_reach"],
      ["cross_knee_tap", "side_crunch", "diagonal_chop", "thoracic_rotation"]]
  ]);
  registerLevel({
    id: "dragon-disciple", title: "Le Disciple du Dragon", tier: "intermediate",
    material: "Mur stable et élastique souple sur ancrage fixe. Tapis facultatif.",
    subtitle: "Enchaîne les pas sans impact et résiste à une tension latérale en gardant le buste stable.",
    notes: [
      "Commence avec une tension faible. Prolonge la pause ou termine après un tour si la respiration ou la posture se dégrade.",
      "Quelques exercices au tapis ont une variante intégralement debout. La semaine 4 consolide les acquis."
    ]
  }, [
    ["Retrouve les appuis de l’Apprenti et découvre la pression légère au mur.", [40, 8, 20, 45, 2, 12, 45],
      ["step_touch", "cross_boxing", "wall_climber", "knee_pull"],
      ["wall_plank", "split_arm_reach", "single_leg_balance", "dead_bug_simplified"],
      ["diagonal_chop", "cross_hinge", "diagonal_wall_press", "side_crunch"]],
    ["Garde les épaules basses lors du Pallof et sur les mouvements diagonaux.", [45, 10, 22, 42, 2, 13, 50],
      ["no_jump_jacks", "double_knee", "wall_climber", "cross_boxing"],
      ["wall_side_plank", "standing_abduction", "single_leg_hinge", "bird_dog"],
      ["pallof_press", "diagonal_chop", "cross_hinge", "cross_knee_tap"]],
    ["Enchaîne deux gestes sans hâter le retour de l’élastique.", [50, 10, 24, 40, 2, 14, 55],
      ["knee_clap", "cross_boxing", "step_touch", "wall_climber"],
      ["single_leg_hinge", "split_band_row", "cross_thigh_press", "side_plank_knees"],
      ["pallof_press", "band_chop", "side_crunch", "split_arm_reach"]],
    ["Séance d’assimilation. Garde des pauses plus longues et une amplitude facile.", [42, 8, 20, 48, 2, 12, 50],
      ["step_touch", "knee_clap", "cross_boxing", "knee_pull"],
      ["wall_plank", "standing_abduction", "single_leg_balance", "dead_bug_simplified"],
      ["diagonal_wall_press", "diagonal_chop", "cross_hinge", "cross_knee_tap"]],
    ["Ajoute un pas antirotation, puis stabilise-toi avant de repartir.", [50, 10, 24, 38, 2, 15, 55],
      ["wall_climber", "no_jump_jacks", "double_knee", "cross_boxing"],
      ["split_band_row", "single_leg_hinge", "wall_side_plank", "bird_dog"],
      ["anti_rotation_step", "band_chop", "cross_hinge", "cross_knee_tap"]],
    ["Cherche le même contrôle sur le deuxième tour que sur le premier.", [55, 12, 26, 36, 2, 16, 60],
      ["knee_pull", "double_knee", "cross_boxing", "wall_climber"],
      ["wall_plank", "single_leg_hinge", "standing_abduction", "side_plank_knees"],
      ["pallof_press", "anti_rotation_step", "side_crunch", "band_chop"]],
    ["Prolonge légèrement les maintiens sans augmenter la tension.", [50, 10, 28, 35, 3, 17, 65],
      ["cross_boxing", "no_jump_jacks", "wall_climber", "knee_clap"],
      ["single_leg_balance", "split_band_row", "wall_side_plank", "dead_bug_simplified"],
      ["cross_hinge", "anti_rotation_step", "band_chop", "diagonal_wall_press"]],
    ["Alterne diagonales et résistance au mouvement. Garde une technique égale des deux côtés.", [55, 12, 30, 34, 3, 18, 70],
      ["double_knee", "wall_climber", "cross_boxing", "step_touch"],
      ["single_leg_hinge", "wall_side_plank", "split_band_row", "bird_dog"],
      ["pallof_press", "band_chop", "anti_rotation_step", "cross_hinge"]]
  ]);
  registerLevel({
    id: "dragon-maitre", title: "Le Maître du Dragon", tier: "advanced",
    material: "Mur stable, élastique souple sur ancrage fixe et un haltère léger pour les portés. Tapis facultatif.",
    subtitle: "Coordonne les diagonales, les frappes à vide et les portés asymétriques en gardant la technique.",
    notes: [
      "Commence chaque nouvel enchaînement sans charge. Les efforts restent maîtrisés et les intervalles sont modulables.",
      "Garde la même charge si tu augmentes la durée, la cadence ou le nombre de passages. Utilise un appui si nécessaire."
    ]
  }, [
    ["Retrouve les circuits du Disciple. Apprends à marcher sans te pencher avec une charge légère le long du corps.", [50, 10, 25, 45, 2, 16, 55],
      ["cross_boxing", "wall_climber", "double_knee", "no_jump_jacks"],
      ["wall_plank", "single_leg_hinge", "suitcase_carry", "bird_dog"],
      ["pallof_press", "band_chop", "cross_hinge", "anti_rotation_step"]],
    ["Essaie le port près de l’épaule, à vide au premier passage. Reste vertical à chaque changement d’appui.", [55, 12, 28, 43, 2, 17, 60],
      [["cross_boxing", "Alterne deux frappes croisées et un pas glissé. Reviens en garde avant de changer de côté."],
        "double_knee", "wall_climber", "knee_clap"],
      ["standard_bearer", "single_leg_hinge", "split_band_row", "side_plank_knees"],
      ["band_chop", "anti_rotation_step", "side_crunch", "diagonal_wall_press"]],
    ["Place les arrêts au bon moment. Marque une pose de pied stable avant chaque nouveau geste.", [55, 10, 26, 42, 3, 18, 60],
      [["double_knee", "Deux montées du même genou, puis un pas latéral court et une pause d’un temps. Alterne."],
        "cross_boxing", "no_jump_jacks", "wall_climber"],
      ["suitcase_carry", "split_band_row", "wall_side_plank", "single_leg_hinge"],
      ["pallof_press", "cross_hinge", "anti_rotation_step", "band_chop"]],
    ["Allège le circuit et garde la charge la plus facile. Observe la symétrie des appuis.", [48, 10, 22, 48, 2, 16, 55],
      ["step_touch", "cross_boxing", "knee_pull", "wall_climber"],
      ["wall_plank", "single_leg_balance", "cross_thigh_press", "dead_bug_simplified"],
      ["diagonal_chop", "diagonal_wall_press", "cross_hinge", "pallof_press"]],
    ["Ralentis les retours du bûcheron. Sur le porté, garde les épaules à la même hauteur.", [60, 12, 28, 40, 3, 19, 65],
      [["no_jump_jacks", "Fais un step jack bras bas, puis ramène le coude près des côtes vers le genou sans saut. Alterne."],
        "double_knee", "cross_boxing", "wall_climber"],
      ["standard_bearer", "single_leg_hinge", "wall_side_plank", "bird_dog"],
      ["band_chop", "anti_rotation_step", "pallof_press", "side_crunch"]],
    ["Ajoute un arrêt bref pendant une marche. Garde des pas de même longueur des deux côtés.", [60, 12, 32, 38, 3, 20, 70],
      [["step_touch", "Pose le pied de côté, tourne légèrement le haut du buste vers ce pied, puis reviens au centre et alterne."],
        "knee_clap", "wall_climber", "cross_boxing"],
      ["suitcase_carry", "split_band_row", "single_leg_hinge", "side_plank_knees"],
      ["cross_hinge", "pallof_press", "band_chop", "anti_rotation_step"]],
    ["Progresse par enchaînement et garde la tension habituelle. Ralentis si la précision diminue.", [65, 12, 34, 36, 3, 21, 75],
      [["cross_boxing", "Enchaîne deux frappes à vide, un pas d’écart et un retour en garde. Alterne sans bondir."],
        "double_knee", "no_jump_jacks", "wall_climber"],
      ["standard_bearer", "suitcase_carry", "single_leg_hinge", "wall_side_plank"],
      ["anti_rotation_step", "band_chop", "pallof_press", "diagonal_wall_press"]],
    ["Réalise les transitions en restant capable de parler. Garde la même charge que la semaine précédente.", [65, 14, 36, 34, 3, 22, 80],
      [["double_knee", "Deux montées, un pas puis deux frappes à vide. Reviens aux doubles montées seules si la coordination se défait."],
        "cross_boxing", "no_jump_jacks", "wall_climber"],
      ["suitcase_carry", "single_leg_hinge", "standard_bearer", "wall_plank"],
      ["pallof_press", "band_chop", "anti_rotation_step", "cross_hinge"]]
  ]);
  const rewards = {
    "dragon-apprenti": { title: "Gardien du souffle", belt: "Ceinture du Dragon de bronze", trophy: "Écaille des Braises", color: "#cc945c", mark: "◆" },
    "dragon-disciple": { title: "Maître de l’équilibre", belt: "Ceinture du Dragon d’argent", trophy: "Anneau des Spires", color: "#c5d5e0", mark: "◇" },
    "dragon-maitre": { title: "Maître de la métamorphose", belt: "Ceinture du Dragon d’or", trophy: "Sceau du Dragon d’or", color: "#f8ca64", mark: "✶" }
  };
  const bossNames = [
    ["Veilleur des Braises", "Drake des Appuis", "Sentinelle de Terre", "Écho des Collines",
      "Gardienne des Écailles", "Serpent du Seuil", "Drake de la Traversée", "Gardien du souffle"],
    ["Drake du Grand Pont", "Sentinelle des Deux Rives", "Serpent de la Traverse", "Gardienne du Vent Calme",
      "Veilleur du Pas Stable", "Drake de l’Élastique", "Éclaireuse des Courants", "Gardien des Spires"],
    ["Drake de la Route Haute", "Gardienne du Porté", "Sentinelle du Bouclier d’Or", "Dragon des Cendres",
      "Veilleur de la Corniche", "Serpent des Diagonales", "Drake des Quatre Temps", "Dragon de la Métamorphose"]
  ];
  const missions = {
    endurance: "Observe si tu peux parler et garder des appuis silencieux jusqu’au bout.",
    balance: "Compare la stabilité des deux côtés. L’appui des doigts est autorisé.",
    trunk: "Observe si tu peux garder les côtes et le bassin alignés en respirant pendant l’effort.",
    combined: "Enchaîne les trois repères : souffle, appuis symétriques et contrôle du tronc."
  };
  const bossFocus = ["endurance", "balance", "trunk", "endurance", "balance", "trunk", "endurance", "combined"];
  const levels = Object.keys(rewards);

  for (const [rank, programId] of levels.entries()) {
    const program = config.getProgramById(programId);
    const detail = data.getProgramDetail(programId);
    const reward = rewards[programId];
    const badgeId = `${programId}-vaincu`;
    const nextPrograms = levels.slice(rank + 1, rank + 2);
    program.reward = detail.reward = { badgeId, title: reward.title, nextPrograms };
    data.badges.push({
      id: badgeId, title: reward.title, type: "program-boss", programId, weekNumber: 8, target: 1,
      description: reward.trophy, icon: "🐉", image: `assets/badges/badge_dragon_${["bronze", "argent", "or"][rank]}.webp`
    });

    detail.bosses = bossNames[rank].map((title, index) => {
      const week = index + 1;
      const focus = bossFocus[index];
      const hold = 12 + rank * 4 + index * 2;
      const endurance = [time("walk", 75 + rank * 30 + index * 10, "Garde de la réserve et marche à un rythme où tu peux parler.")];
      const balance = ["gauche", "droite"].map((side) =>
        time("single_leg_balance", hold, `Jambe ${side}. Appui fixe ou pied libre au sol au besoin.`));
      const trunk = rank === 0
        ? [time("dragon_cross_thigh_press", 2 * hold, "Partage le temps entre les côtés sans bloquer la respiration.")]
        : [station(focus === "combined" && rank === 2 ? "band_chop" : "pallof_press", 8 + rank * 2, hold)];
      const tasks = focus === "combined" ? [...endurance, ...balance, ...trunk]
        : { endurance, balance, trunk }[focus];
      const adjusted = tasks.map((item) => {
        if (!library.get(item.exerciseId).dragonMovement?.equipment.length) return item;
        return time("dragon_cross_thigh_press", 2 * hold, "Partage le temps entre les côtés, l’autre main en appui au besoin.");
      });
      const variants = Object.fromEntries([
        ["indoor", "Épreuve principale", tasks],
        ["standing", "Debout, sans équipement", adjusted]
      ].map(([id, label, core]) => {
        const exercises = circuit(core, focus === "combined" ? 1 : 2, 35, 40);
        return [id, { id, label, title, mission: missions[focus], difficultyLabel: durationLabel(exercises), exercises,
          instructions: `${missions[focus]} Tu peux écourter la dose et faire une pause. ${safety}` }];
      }));
      return {
        week, title, subtitle: missions[focus], coachLine: missions[focus], focus,
        xp: config.xpRules.weeklyBoss, variants, optional: false,
        lockedMessage: "Valide les trois séances essentielles pour débloquer cette épreuve.",
        ...(week === 8 && { badgeId, nextPrograms })
      };
    });
  }

  const silhouette = "affinement-silhouette";
  config.goals.push({
    id: silhouette, icon: "🐉", title: "Affinement de la silhouette",
    rhythm: "Endurance sans impact, équilibre et contrôle abdominal",
    recommendedProgramId: levels[0], programProgression: [...levels]
  });
  config.goalPaths[silhouette] = [["La Ceinture du Dragon", ...levels]];
  for (const goalId of ["perte-poids", "gainage"]) {
    const goal = config.getGoalById(goalId);
    goal.programProgression.push(...levels);
    config.goalPaths[goalId].push(["La Ceinture du Dragon", ...levels]);
  }
  config.getGoalById("gainage").title = "Renforcement abdominal et posture";

  function selectStanding(workout, standing) {
    return standing && workout.standingExercises ? { ...workout, exercises: workout.standingExercises, standing: true } : workout;
  }

  window.FitnessRpgDragon = { levels, rewards, selectStanding, gentleWorkout };
})();
