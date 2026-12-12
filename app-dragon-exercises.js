(() => {
  "use strict";

  const data = window.FitnessRpgData;
  const exercises = [];

  function add(id, title, family, categoryId, options) {
    const { level = "beginner", unit = "répétitions", equipment = [], fallback,
      joints = [], balance = "low", effort = "light", limitedSpace = true, muscles, move, breath,
      avoid, caution, easy, harder } = options;
    const revision = ["cross_thigh_press", "diagonal_wall_press"].includes(id) ? "_v2" : "";
    const homme = `assets/exercices/dragon/homme_${id}${revision}.webp`;
    const femme = `assets/exercices/dragon/femme_${id}${revision}.webp`;
    const material = equipment.length ? equipment.map((item) => ({
      wall: "mur stable", "resistance-band": "élastique", dumbbells: "un haltère léger"
    })[item]).join(", ") : "Aucun";
    exercises.push({
      id: `dragon_${id}`, title, categoryId, unit, defaultValue: unit === "sec" ? 20 : 8,
      min: 1, step: 1, xpPerUnit: unit === "sec" ? 0.3 : 1, stat: muscles.join(" / "), pose: "default", hasTimer: unit === "sec",
      images: { homme, femme, male: homme, female: femme },
      shortDescription: move,
      description: `${move} Respiration : ${breath} Muscles : ${muscles.join(", ")}. À éviter : ${avoid} Matériel : ${material}.`,
      coachTip: caution,
      difficultyVariants: [
        { label: "Découverte", description: easy },
        { label: "Progression", description: harder }
      ],
      dragonMovement: { standing: true, family, level, effort, equipment, joints, balance, limitedSpace, muscles, fallback, easy },
    });
  }

  add("knee_clap", "Clap sous le genou", "cardio", "cardio", {
    fallback: "march_on_spot", joints: ["hips", "knees"], balance: "moderate", effort: "moderate",
    muscles: ["fléchisseurs de hanche", "abdominaux", "stabilisateurs de cheville"],
    move: "Monte un genou, rapproche les mains sous la cuisse sans tirer dessus, puis repose le pied et alterne.",
    breath: "Souffle à la montée et inspire à la repose.", avoid: "Arrondir le dos pour atteindre la cuisse.",
    caution: "Garde le genou sous la hauteur de hanche. Avec un appui, touche la cuisse d'une seule main.",
    easy: "Tape doucement le côté de la cuisse levée.", harder: "Enchaîne à rythme régulier en marquant la réception."
  });

  add("side_crunch", "Crunch latéral debout", "trunk", "strength", {
    fallback: "dragon_wall_side_plank", joints: ["back", "hips"], balance: "moderate",
    muscles: ["obliques", "stabilisateurs de hanche"],
    move: "Debout, plie un bras près du buste. Monte légèrement le genou du même côté et rapproche les côtes de la hanche.",
    breath: "Expire pendant le rapprochement.", avoid: "Tirer sur la nuque ou incliner le tronc vers l'avant.",
    caution: "Le genou reste bas. En cas d'inconfort lombaire, garde le buste fixe et utilise un appui.",
    easy: "Garde l'orteil au sol et ramène le coude près des côtes.", harder: "Fais une courte pause avant de reposer le pied."
  });

  add("cross_hinge", "Charnière croisée debout", "hinge", "strength", {
    level: "intermediate", fallback: "dragon_diagonal_chop", joints: ["back", "hips", "knees"],
    muscles: ["fessiers", "ischio-jambiers", "obliques"],
    move: "Pieds écartés, recule les hanches et dirige une main vers la cuisse opposée. Redresse-toi avant de changer de côté.",
    breath: "Inspire en reculant les hanches et expire en revenant.", avoid: "Chercher le sol en arrondissant le dos.",
    caution: "Le toucher du pied est facultatif. Pour le moulin, ouvre le bras libre seulement si l'équilibre et l'épaule le permettent.",
    easy: "Garde la main libre sur la hanche et vise le haut de la cuisse.", harder: "Moulin de petite amplitude, bras libre ouvert à l'oblique."
  });

  add("diagonal_chop", "Bûcheron en diagonale", "trunk", "strength", {
    fallback: "ballet_weight_transfer", joints: ["back", "hips", "shoulders"],
    muscles: ["obliques", "fessiers", "ceinture scapulaire"],
    move: "Joins les mains devant une épaule. Dessine une diagonale jusqu'à la hanche opposée et laisse le talon arrière pivoter.",
    breath: "Expire sur la diagonale.", avoid: "Projeter les bras ou tordre un genou pied bloqué.",
    caution: "Garde les mains entre le sternum et les hanches si l'épaule est sensible.",
    easy: "Diagonale courte avec les mains près du tronc.", harder: "Freine le retour en deux temps avec les bras légèrement plus éloignés."
  });

  add("knee_pull", "Genou-poitrine avec tirage", "cardio", "cardio", {
    fallback: "march_on_spot", joints: ["hips", "knees", "shoulders"], balance: "moderate", effort: "moderate",
    muscles: ["fléchisseurs de hanche", "abdominaux", "grand dorsal"],
    move: "Avance les mains à hauteur de poitrine. Monte un genou bas en ramenant les deux coudes vers les côtes, puis alterne.",
    breath: "Expire en ramenant les coudes.", avoid: "Rejeter les épaules ou la tête vers l'arrière.",
    caution: "Réduis la hauteur du genou et des mains si nécessaire.",
    easy: "Ramène un seul coude avec l'autre main en appui.", harder: "Garde un rythme continu avec une pose de pied silencieuse."
  });

  add("double_knee", "Double montée du même genou", "cardio", "cardio", {
    fallback: "march_on_spot", joints: ["hips", "knees", "ankles"], balance: "moderate", effort: "moderate",
    muscles: ["fléchisseurs de hanche", "fessiers", "abdominaux"],
    move: "Monte deux fois le même genou en effleurant le sol entre les deux montées. Pose le pied et change de jambe.",
    breath: "Souffle à chaque montée.", avoid: "Rebondir sur la jambe d'appui.",
    caution: "Prends un appui fixe si la pose intermédiaire manque de stabilité.",
    easy: "Marque complètement l'appui entre les deux montées.", harder: "Garde la cadence identique des deux côtés sans sauter."
  });

  add("cross_boxing", "Boxe croisée sans impact", "cardio", "cardio", {
    fallback: "step_touch", joints: ["shoulders", "elbows", "back", "knees"], effort: "moderate",
    muscles: ["obliques", "pectoraux", "triceps"],
    move: "En garde, avance un poing vers une cible imaginaire au niveau du sternum. Accompagne avec un léger pivot du pied arrière. Alterne.",
    breath: "Souffle sur chaque frappe.", avoid: "Verrouiller le coude ou chercher une rotation maximale.",
    caution: "Frappe dans le vide, lentement au départ, avec les poings sous la hauteur d'épaule.",
    easy: "Alterne un petit mouvement des poings sans appuyer la rotation.", harder: "Enchaîne deux frappes puis un pas glissé."
  });

  add("wall_climber", "Mountain climber debout au mur", "cardio", "cardio", {
    equipment: ["wall"], fallback: "dragon_knee_pull", joints: ["hips", "knees", "shoulders", "wrists"],
    effort: "moderate", muscles: ["abdominaux", "fléchisseurs de hanche", "ceinture scapulaire"],
    move: "Mains sur un mur stable, recule légèrement les pieds. Monte un genou bas sans modifier l'angle du tronc. Repose et alterne.",
    breath: "Expire à la montée.", avoid: "Laisser le bassin tomber vers le mur.",
    caution: "Choisis des chaussures adhérentes. Si les poignets gênent, approche les pieds et appuie les avant-bras.",
    easy: "Reste presque vertical et décolle à peine le pied.", harder: "Alterne à cadence vive, chaque pied revient au sol."
  });

  add("mermaid", "Sirène debout", "backMobility", "mobility", {
    unit: "sec", fallback: "slow_breathing", joints: ["back", "shoulders"],
    muscles: ["obliques et grand dorsal en étirement doux"],
    move: "Sur deux pieds, allonge un bras en oblique au-dessus de toi et incline doucement le buste du côté opposé. Reviens et change.",
    breath: "Inspire dans les côtes du côté qui s'allonge.", avoid: "Tourner le buste ou forcer l'inclinaison.",
    caution: "La main peut rester sur la hanche si la montée du bras est inconfortable.",
    easy: "Fais glisser une main sur la cuisse sans élever l'autre bras.", harder: "Marque deux respirations calmes par côté."
  });

  add("standing_abduction", "Élévation latérale de jambe debout", "balance", "strength", {
    fallback: "ballet_gliding_tendu", joints: ["hips", "ankles"], balance: "moderate",
    muscles: ["moyen fessier", "petit fessier", "stabilisateurs de cheville"],
    move: "Avec un mur à portée de main, soulève une jambe légèrement sur le côté, orteils vers l'avant, puis redescends.",
    breath: "Expire à la montée.", avoid: "Pencher le buste ou ouvrir le pied vers le plafond.",
    caution: "Garde le genou d'appui souple et limite la hauteur à celle qui laisse le bassin horizontal.",
    easy: "Glisse la pointe au sol sur le côté.", harder: "Marque un temps en haut et redescends en deux temps."
  });

  add("pallof_press", "Pallof press", "trunk", "strength", {
    level: "intermediate", equipment: ["resistance-band"], fallback: "dragon_diagonal_wall_press",
    joints: ["shoulders", "back"], muscles: ["obliques", "abdominaux profonds", "stabilisateurs du dos"],
    move: "Place-toi de côté par rapport à un élastique ancré à poitrine. Pousse les mains devant le sternum sans laisser le tronc pivoter.",
    breath: "Expire en poussant et inspire en ramenant les mains.", avoid: "Hausser les épaules ou tourner vers le point d'ancrage.",
    caution: "Vérifie l'élastique et son ancrage fixe. Débute avec très peu de tension et garde les poignets droits.",
    easy: "Garde les mains près du sternum.", harder: "Tiens deux secondes à distance confortable du buste."
  });

  add("suitcase_carry", "Marche du porteur unilatéral", "carry", "strength", {
    level: "advanced", unit: "sec", limitedSpace: false, equipment: ["dumbbells"], fallback: "dragon_wall_side_plank",
    joints: ["shoulders", "back", "hips"], balance: "moderate",
    muscles: ["obliques", "carré des lombes", "avant-bras"],
    move: "Tiens une charge légère le long d'une cuisse, marche lentement sur un sol plat, puis change de main à l'arrêt.",
    breath: "Respire librement pendant la marche.", avoid: "Pencher le buste du côté de la charge ou la balancer.",
    caution: "Libère le passage. Si tu manques d'espace, marche sur place ou garde les deux pieds au sol.",
    easy: "Maintiens la charge immobile sur deux pieds.", harder: "Marche plus longtemps avec la même charge et le buste vertical."
  });

  add("band_chop", "Bûcheron avec élastique", "trunk", "strength", {
    level: "intermediate", equipment: ["resistance-band"], fallback: "dragon_diagonal_chop",
    joints: ["shoulders", "back", "hips", "knees"], muscles: ["obliques", "fessiers", "grand dorsal"],
    move: "Ancre un élastique solide à hauteur d'épaule. Place-toi de côté, puis tire les deux mains en diagonale vers l'autre hanche.",
    breath: "Souffle en tirant et inspire au retour lent.", avoid: "À-coup, rotation forcée ou retour libre de l'élastique.",
    caution: "Vérifie que l'ancrage est stable. Laisse le pied se réorienter et réduis la tension si tu perds tes appuis.",
    easy: "Bûcheron mains jointes sans élastique.", harder: "Ralentis le retour avant d'envisager plus de tension."
  });

  add("standard_bearer", "Marche du porte-étendard", "carry", "strength", {
    level: "advanced", unit: "sec", limitedSpace: false, equipment: ["dumbbells"], fallback: "dragon_split_arm_reach",
    joints: ["shoulders", "elbows", "back", "hips"], balance: "moderate",
    muscles: ["abdominaux", "deltoïdes", "stabilisateurs de l'omoplate"],
    move: "Pose un haltère léger près de l'épaule, poignet droit et coude sous la charge. Marche lentement sans décaler les côtes.",
    breath: "Garde une expiration facile et régulière.", avoid: "Lever la charge au-dessus de la tête ou cambrer le dos.",
    caution: "Change de main à l'arrêt. En cas de gêne à l'épaule, pose la charge et travaille à vide.",
    easy: "Garde les deux pieds fixes et tiens la charge contre le buste.", harder: "Marche avec des arrêts brefs en gardant la même charge."
  });

  add("cross_thigh_press", "Pression diagonale main-cuisse", "trunk", "strength", {
    unit: "sec", fallback: "dragon_wall_plank", joints: ["hips", "back"], balance: "moderate",
    muscles: ["obliques", "abdominaux profonds", "fléchisseurs de hanche"],
    move: "Pointe du pied au sol devant toi, pose la main opposée sur la cuisse. Exerce une légère pression mutuelle sans tourner le buste.",
    breath: "Expire pendant la pression, puis relâche.", avoid: "Bloquer le souffle ou s'arrondir pour atteindre le genou.",
    caution: "Maintiens la pression à intensité faible. Utilise la main libre en soutien si nécessaire.",
    easy: "Réduis la pression et garde les deux talons au sol.", harder: "Décolle légèrement le pied pendant une expiration si l'appui est stable."
  });

  add("wall_plank", "Gainage debout au mur", "trunk", "strength", {
    unit: "sec", equipment: ["wall"], fallback: "dragon_cross_thigh_press",
    joints: ["shoulders", "back"], muscles: ["abdominaux", "grand dentelé", "fessiers"],
    move: "Pose les avant-bras contre le mur, coudes sous les épaules. Recule un peu les pieds et aligne tête, bassin et chevilles.",
    breath: "Respire tranquillement sans relâcher l'alignement.", avoid: "Adapter la difficulté en cambrant le bas du dos.",
    caution: "Choisis un sol adhérent et rapproche les pieds du mur si nécessaire.",
    easy: "Reste presque droit.", harder: "Recule de quelques centimètres avec la même durée et un sol sec."
  });

  add("wall_side_plank", "Gainage latéral debout au mur", "trunk", "strength", {
    unit: "sec", equipment: ["wall"], fallback: "dragon_split_arm_reach",
    joints: ["shoulders", "back"], muscles: ["obliques", "moyen fessier", "stabilisateurs de l'épaule"],
    move: "Place-toi de profil, avant-bras proche au mur. Éloigne les pieds de quelques centimètres et aligne les épaules et le bassin.",
    breath: "Souffle doucement sans retenir l'air.", avoid: "Laisser tomber la hanche vers le mur.",
    caution: "Garde le coude sous l'épaule. Change de côté à mi-temps.",
    easy: "Tiens la position presque verticale.", harder: "Éloigne légèrement les pieds et garde les deux appuis au sol."
  });

  add("anti_rotation_step", "Pas latéral antirotation", "trunk", "strength", {
    level: "intermediate", equipment: ["resistance-band"], fallback: "dragon_diagonal_wall_press",
    joints: ["shoulders", "hips", "back"], balance: "moderate",
    muscles: ["obliques", "moyen fessier", "stabilisateurs du dos"],
    move: "Élastique ancré sur le côté au niveau du sternum, tiens les mains contre la poitrine. Éloigne un pied de l'ancrage puis reviens.",
    breath: "Souffle sur le pas d'écart.", avoid: "Laisser le bassin tourner ou croiser les pieds.",
    caution: "Garde une tension faible. Utilise un élastique intact sur un ancrage fixe.",
    easy: "Écarte et rapproche seulement la pointe du pied.", harder: "Marque un arrêt stable à chaque pas."
  });

  add("wall_open_book", "Ouverture thoracique au mur", "backMobility", "mobility", {
    unit: "sec", equipment: ["wall"], fallback: "dragon_mermaid", joints: ["back", "shoulders"],
    muscles: ["rotateurs thoraciques", "pectoraux en étirement doux"],
    move: "De profil près du mur, pose l'avant-bras proche à hauteur de poitrine. Ouvre le bras libre en tournant légèrement le haut du buste.",
    breath: "Inspire à l'ouverture et expire au retour.", avoid: "Tirer l'épaule loin derrière ou bloquer le bassin en force.",
    caution: "L'ouverture reste douce. Garde le coude du bras libre fléchi si besoin.",
    easy: "Tourne seulement le sternum de quelques degrés.", harder: "Marque une respiration à l'ouverture."
  });

  add("single_leg_hinge", "Charnière sur une jambe", "hinge", "strength", {
    level: "intermediate", fallback: "dragon_standing_abduction", joints: ["hips", "ankles", "back"], balance: "high",
    muscles: ["fessiers", "ischio-jambiers", "stabilisateurs du tronc"],
    move: "Avec un appui fixe accessible, recule une jambe pendant que le buste penche doucement. Garde les deux hanches vers le sol.",
    breath: "Inspire à la descente et expire en te redressant.", avoid: "Ouvrir la hanche de la jambe arrière.",
    caution: "Pose les orteils arrière derrière toi si l'équilibre est incertain. Le mouvement peut rester très court.",
    easy: "Charnière en fente courte avec les orteils arrière au sol.", harder: "Arrête une seconde à mi-amplitude avant de te redresser."
  });

  add("split_band_row", "Tirage d’élastique en fente statique", "pull", "muscle", {
    level: "intermediate", equipment: ["resistance-band"], fallback: "dragon_knee_pull",
    joints: ["shoulders", "elbows", "knees", "back"], balance: "moderate",
    muscles: ["grand dorsal", "rhomboïdes", "abdominaux"],
    move: "Face à l'ancrage à hauteur du sternum, place un pied devant l'autre. Tire les coudes en arrière sans déplacer le buste.",
    breath: "Expire en tirant.", avoid: "Se pencher en arrière ou enfoncer le genou avant.",
    caution: "Vérifie l'ancrage. Garde une fente courte et alterne le pied avant entre les séries.",
    easy: "Pieds décalés de quelques centimètres, élastique souple.", harder: "Ralentis le retour en gardant les hanches stables."
  });

  add("diagonal_wall_press", "Poussée diagonale isométrique au mur", "trunk", "strength", {
    unit: "sec", equipment: ["wall"], fallback: "dragon_split_arm_reach", joints: ["shoulders", "back"],
    muscles: ["obliques", "pectoraux", "grand dentelé"],
    move: "Face au mur, pose une paume légèrement vers le côté opposé à hauteur de sternum. Pousse doucement sans tourner le bassin.",
    breath: "Expire pendant la pression et relâche à l'inspiration.", avoid: "Avancer une hanche ou hausser l'épaule.",
    caution: "Place la paume près du centre si l'épaule est sensible. Garde la pression légère.",
    easy: "Reste droit, deux pieds à plat.", harder: "Place un pied en arrière et garde les côtes centrées."
  });

  add("split_arm_reach", "Allongement alterné des bras en fente courte", "trunk", "pilates", {
    fallback: "ballet_preparatory_arms", joints: ["shoulders", "hips", "back"],
    muscles: ["abdominaux", "grand dentelé", "fessiers"],
    move: "Pieds décalés, allonge un bras devant toi à hauteur de poitrine puis ramène-le. Alterne les bras, hanches face à l'avant.",
    breath: "Expire quand le bras s'allonge.", avoid: "Soulever les côtes ou hausser l'épaule.",
    caution: "Rapproche les pieds si la fente gêne. L'avant-bras peut rester sous la poitrine.",
    easy: "Tends le bras à mi-distance avec les pieds presque parallèles.", harder: "Tiens une respiration en bout de geste, bassin stable."
  });

  data.exercises.push(...exercises);
})();
