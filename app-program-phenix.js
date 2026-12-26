// Le Phénix ardent — campagne indépendante de quatre semaines.
(() => {
  const config = window.FitnessRpgConfig, data = window.FitnessRpgData;
  const id = "phenix-ardent";
  if (data.programDetails[id]) return;
  const names = ["L’Étincelle", "L’Embrasement", "Le Brasier infernal", "La Renaissance"];
  const bossNames = ["Le Gardien des Braises", "Le Colosse de Cendres", "Le Dragon de Magma", "Le Seigneur des Flammes"];
  const titles = ["Gardien des Braises", "Maître des Cendres", "Cœur de Magma", "Phénix renaissant"];
  const badgeId = n => "phenix-badge-" + n;
  const e = (exerciseId, amount, unit = "répétitions") => ({ exerciseId, amount, unit });
  const each = (exerciseId, amount, unit = "répétitions") => ({...e(exerciseId, amount * 2, unit), cue:"Répartis la dose en deux parts égales, une par côté."});
  const phase = (name, item) => ({...item, phase:name});
  const pause = e("slow_breathing", 60, "sec");
  const warm = [phase("Échauffement", e("advanced_standard_warmup",5,"min"))];
  const cool = [phase("Retour au calme", e("advanced_standard_cooldown",5,"min"))];
  const cycles = (n, count, movements) => Array.from({length:count}, (_, index) =>
    movements.flatMap(item => [phase("Défi " + n + " · Cycle " + (index + 1), item),
      phase("Défi " + n + " · Cycle " + (index + 1), pause)])).flat();
  const advice = "Garde environ deux répétitions en réserve. Les récupérations d’une minute sont un minimum ; prolonge-les jusqu’à retrouver une respiration confortable. Pour les gestes unilatéraux, partage le total affiché entre les deux côtés, y compris les secondes du porté et du gainage. Arrête en cas de douleur, vertige ou perte de contrôle.";
  const finish = [8,10,10,12];
  const walk = minutes => e("phenix_treadmill_walk",minutes,"min");
  const makeDay = (number, title, first, second, w, note = "") => ({
    day:number, title, xp:65, difficultyLabel:"≈ 45 à 60 min selon récupération",
    instructions:advice+" "+note,
    exercises:[...warm,...cycles(1,3,first),...cycles(2,2,second),phase("Finisher",walk(finish[w-1])),...cool]
  });
  const squat = n => e("goblet_squat",n);
  const hinge = n => e("forge_romanian_deadlift",n);
  const bench = n => e("forge_dumbbell_bench_press",n);
  const row = n => each("forge_one_arm_row",n);
  const pull = n => e("phenix_pullup",n);
  const dead = n => e("kettlebell_deadlift",n);
  const core = n => e("core",n,"sec");
  const calf = n => e("calf_raises",n);
  const push = n => e("pushups",n);
  const side = n => each("side_plank",n,"sec");
  const climber = n => e("mountain_climber_slow",n,"sec");
  const military = n => each("kettlebell_military_press",n);
  const carry = n => ({...e("dragon_suitcase_carry",n,"sec"),cue:"Change de main à mi-temps."});
  const bridge = n => each("single_leg_bridge_alternate",n);
  const bug = n => each("dead_bug",n);
  const training = [
    [
      [[squat(10),hinge(10),each("reverse_lunges",8)],[calf(15),core(35),bug(10)]],
      [[bench(10),pull(4),row(10)],[military(8),push(10),side(30)]],
      [[e("forge_goblet_squat",12),bench(10),dead(10)],[climber(30),row(10),core(35)]]
    ],
    [
      [[squat(12),hinge(12),each("phenix_bulgarian_squat",8)],[calf(18),e("phenix_hip_thrust",10),core(40)]],
      [[e("phenix_incline_press",10),pull(4),row(12)],[military(10),push(12),side(35)]],
      [[e("forge_goblet_squat",12),bench(12),dead(12)],[carry(30),climber(35),bug(12)]]
    ],
    [
      [[squat(14),each("phenix_single_leg_rdl",8),each("forge_reverse_lunge",10)],[bridge(12),calf(20),core(45)]],
      [[bench(12),pull(4),row(14)],[military(10),push(14),e("phenix_hanging_knee_raise",8)]],
      [[squat(14),dead(14),bench(12)],[each("phenix_renegade_row",8),carry(40),climber(40)]]
    ],
    [
      [[squat(15),hinge(12),each("phenix_bulgarian_squat",10)],[calf(20),e("phenix_hip_thrust",12),core(50)]],
      [[e("phenix_incline_press",12),pull(4),row(15)],[military(12),push(15),side(40)]],
      [[e("forge_goblet_squat",15),each("phenix_single_leg_rdl",10),bench(12)],[each("phenix_renegade_row",10),carry(45),e("plank_shoulder_taps",24)]]
    ]
  ];
  const optionals = week => {
    const duration = [25,30,35,40][week-1];
    const mobility = week === 1 ? 20 : 25;
    return [
      {day:4,title:"Le Souffle du Phénix",optional:true,xp:0,difficultyLabel:"≈ "+duration+" min",
        instructions:"Marche à allure conversationnelle. La pente est facultative. Ce complément ne conditionne pas le boss.",
        exercises:[phase("Échauffement",e("slow_walk",3,"min")),phase("Endurance",walk(Math.floor((duration-5)/2))),
          phase("Endurance",walk(Math.ceil((duration-5)/2))),phase("Retour au calme",e("slow_walk",2,"min"))]},
      {day:5,title:"Les Ailes au repos",optional:true,xp:0,difficultyLabel:"≈ "+mobility+" min",
        instructions:"Mobilité et Pilates doux, sans douleur ni recherche de performance. Ce complément ne conditionne pas le boss.",
        exercises:[phase("Échauffement",e("march_on_spot",3,"min")),
          ...[1,2].flatMap(n => [phase("Mobilité · Tour "+n,e("cat_cow",10)),
            phase("Mobilité · Tour "+n,e("thoracic_rotation",12)),phase("Mobilité · Tour "+n,e("hip_quad_stretch",2,"min")),
            phase("Mobilité · Tour "+n,e("gentle_back_stretch",2,"min"))]),
          phase("Mobilité",e("arm_circles",1,"min")),phase("Mobilité",e("hip_circles",2,"min")),
          ...(week===1?[]:[phase("Mobilité",e("ankle_circles",1,"min")),phase("Mobilité",e("thigh_calf_stretch",2,"min"))]),
          phase("Retour au calme",e("slow_breathing",week===1?2:4,"min"))]}
    ];
  };
  const bossTraining = [
    [squat(12),push(10),dead(10),core(30)],
    [squat(12),push(10),row(12),core(35)],
    [squat(14),push(12),dead(12),core(40)],
    [squat(15),push(12),row(12),dead(12),core(45)]
  ];
  const bosses = bossNames.map((title,i) => ({
    week:i+1,title,image:"assets/badges/badge_phenix_"+(i+1)+".webp",subtitle:"Épreuve de maîtrise et d’endurance, sans chronomètre compétitif.",
    xp:[90,110,130,160][i],badgeId:badgeId(i+1),difficultyLabel:"Épreuve contrôlée · 30 à 55 min",
    instructions:advice+" Choisis un jour d’entraînement disponible à la place d’un complément, ou reporte le boss. Ne sacrifie jamais un repos prévu.",
    lockedMessage:"Termine les trois séances essentielles pour accéder à cette épreuve.",
    variants:{indoor:{id:"indoor",label:"⚔️ Épreuve du Phénix",title,mission:"Maîtrise des mouvements, sans aller à l’échec. "+advice,
      difficultyLabel:"≈ 30 à 55 min",exercises:[...warm,...cycles(1,i===0?2:3,bossTraining[i]),phase("Finisher",walk(i<2?8:10)),...cool]}},
    ...(i===3?{nextPrograms:[],chest:true}:{})
  }));
  const common = {duration:"45 à 60 min",frequency:"3 essentielles + 2 facultatives par semaine · boss à programmer séparément"};
  const reward = {badgeId:badgeId(4),badgeTitle:titles[3],title:titles[3],chest:true,nextPrograms:[]};
  config.programs.push({id,icon:"🔥",title:"Le Phénix ardent",objective:"Perte de poids · force et endurance à domicile",tier:"advanced",
    level:"Avancé",unlockLevel:1,...common,coachAdvice:"Xara ou Bazul",xp:65,reward});
  config.getGoalById("perte-poids").programProgression.push(id);
  config.goalPaths["perte-poids"][0].push(id);
  data.programDetails[id] = {id,subtitle:"Quatre semaines de renforcement complet et d’endurance modulable.",
    ...common,unlockLevel:1,material:"Tapis de sol, tapis roulant, haltères (hexagonaux pour le Renegade), banc stable (inclinable si disponible), kettlebell, barre de traction sûre.",
    reward,weeks:names.map((title,i)=>({week:i+1,title,xp:65,
      progression:["Maîtriser les gestes et jauger ses charges.","Introduire le squat bulgare, le hip thrust, le développé incliné et le porté unilatéral.","Découvrir les exercices unilatéraux, suspendus et de gainage dynamique.","Consolider les gestes avec une charge maîtrisée."][i],
      days:[...training[i].map(([first,second],j)=>makeDay(j+1,["Les Flammes de la Forge","Les Ailes du Phénix","Le Brasier"][j],first,second,i+1,
        i===2?"Sur tapis, alterne seulement de petites variations d’allure si tu restes capable de parler.":"")), ...optionals(i+1)]})),
    bosses,notes:[advice,"Au moins deux jours sans entraînement programmé. Choisis l’épreuve à la place d’un complément, jamais sur un jour de repos déclaré.",
      "Le banc plat remplace le banc incliné ; le rowing sur banc remplace le Renegade si les haltères ne sont pas stables. N’utilise pas d’installation de traction non vérifiée.",
      "La perte de poids ne doit jamais être un objectif de performance par séance ; l’activité et la récupération priment."]};
  titles.forEach((title,i)=>data.badges.push({id:badgeId(i+1),title,icon:"🔥",type:"program-boss",programId:id,weekNumber:i+1,target:1,
    description:"Vaincre "+bossNames[i]+" dans Le Phénix ardent.",image:"assets/badges/badge_phenix_"+(i+1)+".webp"}));
})();
