const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function boot() {
  const records = new Map();
  const localStorage = { getItem: key => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, String(value)), removeItem: key => records.delete(key) };
  const window = { addEventListener() {}, setTimeout() {}, alert() {} };
  const document = { readyState: "loading", addEventListener() {}, querySelector: () => null };
  const context = vm.createContext({ window, console, document, localStorage, structuredClone, Intl, Blob });
  for (const name of ["config", "data", "dragon-exercises", "dragon-program", "program-forge-exercises", "program-forge",
    "program-champion-arenes", "phenix-exercises", "program-phenix", "rewards", "state", "camp", "progress", "render", "programs", "exercise-adaptation",
    "goal-rules", "sport", "weight-planning", "adaptive-coach", "hero-planning", "hero-dashboard", "dragon-tools", "personalization"]) {
    vm.runInContext(readFileSync(path.join(__dirname, "..", `app-${name}.js`), "utf8"), context, { filename: name });
  }
  const state = window.FitnessRpgState;
  state.setProfile(state.createDefaultProfile({ name: "Coach", goalId: "affinement-silhouette" }));
  const sport = state.updateSportProfile({ level: "beginner", preferredDuration: 20, equipment: ["wall", "chair"],
    trainingProfile: { activity: "regular", availableDays: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] } });
  window.FitnessRpgHeroPlanning.saveSettings("affinement-silhouette", sport);
  window.FitnessRpgHeroPlanning.saveRecovery("ready");
  return { window, state, p: window.FitnessRpgPersonalization, hero: window.FitnessRpgHeroPlanning,
    programs: window.FitnessRpgPrograms, coach: window.FitnessRpgAdaptiveCoach, records };
}
const plain = value => JSON.parse(JSON.stringify(value));

test("les préférences assainies survivent à la sauvegarde sans modifier récompenses ni favoris", () => {
  const { state, p } = boot();
  state.getProfile().favoriteExerciseIds = ["walk"];
  const prior = plain(state.getProfile());
  state.updateSportProfile({ personalization: { physicalLevel: "advanced", intensity: "dynamic", position: "standing",
    secondaryGoal: "endurance", optionalCount: 1, styles: ["pilates", "invalid", "pilates"],
    excludedExerciseIds: ["walk", "invalid", "walk"] } });
  state.loadProfile();
  const prefs = p.preferences();
  assert.equal(prefs.physicalLevel, "advanced");
  assert.equal(state.getSportProfile().level, "beginner");
  assert.equal(prefs.optionalCount, 1);
  assert.deepEqual(plain(prefs.styles), ["pilates"]);
  assert.deepEqual(plain(prefs.excludedExerciseIds), ["walk"]);
  const after = plain(state.getProfile());
  delete prior.sportProfile; delete after.sportProfile;
  delete prior.updatedAt; delete after.updatedAt;
  assert.deepEqual(after, prior);
});

test("une ancienne sauvegarde conserve ses séances déjà adaptées malgré de nouvelles préférences", () => {
  const { state, programs } = boot();
  const session = state.startProgramSession("dragon-apprenti", 1, 1);
  const before = JSON.stringify(programs.getActiveProgramWorkout(session).exercises);
  state.updateSportProfile({ personalization: { intensity: "demanding", excludedExerciseIds: ["march_on_spot"] } });
  state.loadProfile();
  assert.equal(JSON.stringify(programs.getActiveProgramWorkout(state.loadActiveProgramSession()).exercises), before);
});

test("le formulaire expose les deux objectifs, les positions et les exclusions du vrai catalogue", () => {
  const { p, state } = boot();
  const html = Object.values(p.profileHtml(state.getSportProfile())).join("");
  assert.match(html, /Condition physique/);
  assert.match(html, /Objectif secondaire/);
  assert.match(html, /value="dragon_knee_clap"/);
  assert.equal(p.normalize(null).intensity, "normal");
  assert.equal(p.normalize({ optionalCount: 7 }).optionalCount, 2);
});

module.exports = { boot, plain };

test("les 120 séances restent dans le budget et conservent leurs données sources", () => {
  const { state, p, hero, programs, window } = boot();
  let count = 0;
  for (const [index, id] of window.FitnessRpgDragon.levels.entries()) {
    state.updateSportProfile({ level: ["beginner", "intermediate", "advanced"][index],
      preferredDuration: 20, equipment: ["wall", "mat", "chair", "resistance-band", "dumbbells"],
      personalization: { physicalLevel: ["beginner", "intermediate", "advanced"][index] } });
    state.getProfile().heroPlanning.programId = id;
    for (const week of programs.getProgramWeeks(id)) for (const day of week.days) {
      const source = programs.getProgramDay(id, day.day, week.week);
      const before = JSON.stringify(source);
      const result = hero.adaptWorkout(id, source, { planningSource: day.optional ? "hero-optional" : undefined });
      assert.ok(result.exercises.length, `${id}/${week.week}/${day.day}`);
      assert.ok(p.estimate(result.exercises) <= result.minutes + 0.00001);
      assert.equal(JSON.stringify(source), before);
      const phaseRanks = result.exercises.map(item => {
        const type = programs.parseProgramPhase(item.phase).type;
        return type === "warmup" ? 0 : type === "cooldown" ? 2 : 1;
      });
      assert.deepEqual(phaseRanks, [...phaseRanks].sort((a, b) => a - b));
      count++;
    }
  }
  assert.equal(count, 120);
});

test("un créneau court protège la préparation et la fin et signale une séance impossible", () => {
  const { p } = boot();
  const warmup = { exerciseId: "march_on_spot", amount: 1, unit: "min", phase: "Échauffement" };
  const cooldown = { exerciseId: "slow_breathing", amount: 1, unit: "min", phase: "Retour au calme" };
  const main = { exerciseId: "walk", amount: 15, unit: "min", phase: "Cycle 1" };
  const fit = p.fit([warmup, main, cooldown], 5);
  assert.deepEqual(plain(fit[0]), warmup);
  assert.deepEqual(plain(fit.at(-1)), cooldown);
  assert.ok(p.estimate(fit) <= 5);
  assert.equal(p.fit([{ ...warmup, amount: 5 }, main, cooldown], 5).length, 0);
});

test("exclusions, debout, matériel absent et mouvements suspendus priment sur les favoris", () => {
  const { state, p, hero, programs, window } = boot();
  state.getProfile().favoriteExerciseIds = ["dragon_wall_plank"];
  state.updateSportProfile({ personalization: { position: "standing", excludedExerciseIds: ["dragon_wall_plank"] },
    equipment: [], level: "intermediate" });
  state.getProfile().adaptiveCoach = { safety: { paused: ["dragon_split_arm_reach"] }, history: [] };
  state.getProfile().heroPlanning.programId = "dragon-disciple";
  const result = hero.adaptWorkout("dragon-disciple", programs.getProgramDay("dragon-disciple", 2, 4));
  assert.ok(result.exercises.length);
  for (const item of result.exercises) {
    assert.ok(!["dragon_wall_plank", "dragon_split_arm_reach"].includes(item.exerciseId));
    const meta = window.FitnessRpgExerciseAdaptation.getMetadata(item.exerciseId);
    assert.ok(!meta.supports.includes("floor"));
    assert.equal(meta.equipment.length, 0);
  }
  assert.ok(p.estimate(result.exercises) <= result.minutes);
});

test("une limitation articulaire locale ne plafonne plus tous les mouvements à dix minutes", () => {
  const { state, hero } = boot();
  state.updateSportProfile({ preferredDuration: 30, trainingProfile: { activity: "regular", limitations: ["wrists"] } });
  const source = { exercises: [{ exerciseId: "walk", amount: 15, unit: "min", phase: "Cycle 1" }] };
  assert.equal(hero.adaptWorkout("dragon-apprenti", source).minutes, 30);
  state.updateSportProfile({ trainingProfile: { activity: "inactive" } });
  assert.equal(hero.adaptWorkout("dragon-apprenti", source).minutes, 10);
});

test("le Dragon propose une progression après deux bilans comparables et la consomme une seule fois", () => {
  const { state, hero, programs, coach } = boot();
  const source = programs.getProgramDay("dragon-apprenti", 1, 3);
  const base = hero.adaptWorkout("dragon-apprenti", source);
  assert.equal(base.progressionAllowed, true);
  const movements = base.exercises.map(item => ({ ...item, plannedAmount: item.amount, actualAmount: item.amount }));
  const draft = { programId: "dragon-apprenti", type: "program", dayNumber: 1, heroPlanningFocus: "affinement-silhouette",
    heroProgressionAllowed: true, personalizationVersion: 1, exercises: movements };
  const easy = { effort: 3, pain: "none", fatigue: "low", recovery: "good" };
  assert.equal(coach.record({ ...draft, sourceSessionId: "first" }, easy).result, "hold");
  assert.equal(coach.record({ ...draft, dayNumber: 2, sourceSessionId: "different-day" }, easy).result, "hold");
  assert.equal(coach.record({ ...draft, sourceSessionId: "second" }, easy).result, "offer");
  assert.equal(hero.adaptWorkout("dragon-apprenti", source).increased, false);
  assert.equal(coach.choose("accepted"), true);
  const increased = hero.adaptWorkout("dragon-apprenti", source);
  assert.equal(increased.increased, true);
  const changed = increased.exercises.filter((item, index) => item.amount !== base.exercises[index].amount);
  assert.equal(changed.length, 1);
  const original = base.exercises.find(item => item.exerciseId === changed[0].exerciseId);
  assert.ok(changed[0].amount <= original.amount * 1.1 + 0.0001);
  const session = state.startProgramSession("dragon-apprenti", 1, 3);
  assert.equal(session.heroProgressed, true);
  assert.equal(hero.adaptWorkout("dragon-apprenti", source).increased, false);
  assert.equal(JSON.stringify(state.loadActiveProgramSession().adaptedExercises), JSON.stringify(increased.exercises));
});

test("les performances difficiles allègent le seul exercice concerné et les facultatives ne progressent pas", () => {
  const { state, hero, programs } = boot();
  const source = programs.getProgramDay("dragon-apprenti", 1, 3);
  const base = hero.adaptWorkout("dragon-apprenti", source);
  const target = base.exercises.find(item => item.phase.includes("Cycle") && item.exerciseId !== "slow_breathing");
  for (const id of ["a", "b"]) state.addPerformanceRecord({ sourceSessionId: id, programId: "dragon-apprenti", rpe: 8,
    exercises: [{ exerciseId: target.exerciseId, unit: target.unit, phase: target.phase, plannedAmount: 20, actualAmount: 10 }] });
  const next = hero.adaptWorkout("dragon-apprenti", source);
  assert.ok(next.exercises.find(item => item.exerciseId === target.exerciseId && item.phase === target.phase).amount < target.amount);
  assert.equal(next.exercises[0].amount, base.exercises[0].amount);
  const optional = hero.adaptWorkout("dragon-apprenti", programs.getProgramDay("dragon-apprenti", 4, 3), { planningSource: "hero-optional" });
  assert.equal(optional.progressionAllowed, false);
  assert.equal(optional.increased, false);
});

test("l’ajustement avant séance reste limité à la date et à la semaine source", () => {
  const { state, p, hero, programs } = boot();
  assert.equal(p.saveOverride("dragon-apprenti", 3, 1, { minutes: 12, intensity: "dynamic", position: "standing", noEquipment: true }), true);
  assert.equal(p.getOverride("dragon-apprenti", 2, 1), null);
  const result = hero.adaptWorkout("dragon-apprenti", programs.getProgramDay("dragon-apprenti", 1, 3), { weekNumber: 3 });
  assert.equal(result.minutes, 12);
  const session = state.startProgramSession("dragon-apprenti", 1, 3);
  assert.equal(JSON.stringify(session.adaptedExercises), JSON.stringify(result.exercises));
  state.loadProfile();
  assert.equal(p.getOverride("dragon-apprenti", 3, 1).intensity, "dynamic");
  const before = JSON.stringify(state.getActiveProgramSession().adaptedExercises);
  p.saveOverride("dragon-apprenti", 3, 1, { minutes: 30, intensity: "gentle" });
  assert.equal(JSON.stringify(programs.getActiveProgramWorkout(state.loadActiveProgramSession()).exercises), before);
  state.todayKey = () => "2099-01-01";
  assert.equal(p.getOverride("dragon-apprenti", 3, 1), null);
});

test("un remplacement manuel passe les mêmes contrôles et les contraintes médicales restent prioritaires", () => {
  const { state, p, hero } = boot();
  const workout = { day: 1, exercises: [{ exerciseId: "walk", amount: 5, unit: "min", phase: "Cycle 1" }] };
  p.saveOverride("dragon-apprenti", 1, 1, { replacements: { walk: "slow_walk" } });
  assert.equal(hero.adaptWorkout("dragon-apprenti", workout, { weekNumber: 1 }).exercises[0].exerciseId, "slow_walk");
  p.saveOverride("dragon-apprenti", 1, 1, { replacements: { walk: "goblet_squat" } });
  assert.equal(hero.adaptWorkout("dragon-apprenti", workout, { weekNumber: 1 }).exercises[0].exerciseId, "walk");
  state.updateSportProfile({ trainingProfile: { medicalRestriction: true } });
  assert.equal(hero.adaptWorkout("dragon-apprenti", workout).restricted, true);
});

test("les facultatives varient selon le second objectif, respectent le niveau et le nombre choisi", () => {
  const { state, p, hero, window } = boot();
  state.updateSportProfile({ personalization: { secondaryGoal: "souplesse", styles: ["mobility", "pilates"], optionalCount: 2 } });
  const sport = state.getSportProfile();
  const rule = window.FitnessRpgGoalRules.getRule("affinement-silhouette", sport.level);
  const sessions = hero.optionalSessions("dragon-apprenti", 1, sport, rule, state.getWeekKeys());
  assert.equal(sessions.length, 2);
  assert.notEqual(sessions[0].activity, sessions[1].activity);
  assert.ok(sessions.some(session => ["mobility", "stability"].includes(session.activity)));
  assert.ok(sessions.every(session => window.FitnessRpgConfig.getProgramTier(session.program) === "beginner"));
  assert.equal(p.accessible(window.FitnessRpgConfig.getProgramById("dragon-maitre"), { ...sport, level: "advanced" }), false);
  state.updateSportProfile({ personalization: { optionalCount: 0 } });
  assert.equal(hero.optionalSessions("dragon-apprenti", 1, state.getSportProfile(), rule, state.getWeekKeys()).length, 0);
});

test("le planning garde trois essentielles espacées et rend visibles les séances sans créneau", () => {
  const { state, hero } = boot();
  const slots = hero.sessionSlots(state.getSportProfile());
  assert.equal(slots.essentials.join(","), "0,2,4");
  assert.equal(slots.extras.length, 2);
  const summary = {}, grid = {};
  assert.equal(hero.render(summary, grid), true);
  assert.equal((grid.innerHTML.match(/Essentielle ·/g) || []).length, 3);
  assert.match(summary.innerHTML, /Priorité sportive · Affinement de la silhouette/);
  assert.doesNotMatch(summary.innerHTML, /Objectif du héros · Affinement de la silhouette/);
  state.getProfile().goalId = "cardio";
  hero.render(summary, grid);
  assert.match(summary.innerHTML, /Objectif du héros · Cardio/);
  state.updateSportProfile({ trainingProfile: { activity: "regular", availableDays: ["mon"] } });
  hero.render(summary, grid);
  assert.match(summary.innerHTML, /Séances sans créneau/);
  assert.equal((grid.innerHTML.match(/Essentielle ·/g) || []).length + (summary.innerHTML.match(/Essentielle ·/g) || []).length, 3);
});

test("le bilan quatre ou huit semaines compte les vraies séances et compare le même gainage", () => {
  const { state, p } = boot();
  const today = state.todayKey();
  state.addTrainingEntry({ id: "logged", type: "program", programId: "dragon-apprenti", weekNumber: 1, dayNumber: 1,
    date: today, weightEnduranceMinutes: 8 });
  state.addPerformanceRecord({ sourceSessionId: "logged", programId: "dragon-apprenti", date: today, rpe: 5,
    durationMinutes: 14, exercises: [
      { exerciseId: "dragon_wall_plank", actualAmount: 25, plannedAmount: 25, unit: "sec" },
      { exerciseId: "dragon_wall_plank", actualAmount: 20, plannedAmount: 25, unit: "sec" },
      { exerciseId: "chair_squat", actualAmount: 12, plannedAmount: 12, unit: "répétitions", loadKg: null }
    ] });
  state.addPerformanceRecord({ sourceSessionId: "orphan", date: today, durationMinutes: 999, exercises: [] });
  const result = p.progressRows(4);
  assert.equal(result.rows.length, 4);
  assert.equal(p.progressRows(8).rows.length, 8);
  assert.equal(result.rows.at(-1).trainingMinutes, 14);
  assert.equal(result.rows.at(-1).activeDays, 1);
  assert.equal(result.rows.at(-1).hold, 25);
  assert.equal(result.rows.at(-1).reps, 12);
  assert.equal(result.rows.at(-1).load, null);
  assert.equal(result.reference, "dragon_wall_plank");
  assert.equal(result.rows[0].effort, null);
  assert.match(p.progressHtml(), /Comparaison des semaines/);
  assert.match(p.progressHtml(), /Charge kg/);
});

test("les nouvelles prescriptions valident les essentielles, débloquent le boss et gardent un crédit unique", () => {
  const { state, hero, programs, window } = boot();
  window.FitnessRpgRender.renderAll = window.FitnessRpgRender.renderProgramDetail = window.FitnessRpgRender.showModal = () => {};
  const finish = day => {
    const session = state.startProgramSession("dragon-apprenti", day, 1, day >= 4 ? { planningSource: "hero-optional" } : {});
    assert.ok(session.heroPlanningWorkout && session.adaptedExercises.length);
    session.adaptedExercises.forEach((item, index) => state.completeProgramSessionExercise(`${index}-${item.exerciseId}`));
    programs.finishProgramSession();
    assert.equal(state.getActiveProgramSession(), null);
  };
  finish(4); finish(5);
  assert.equal(programs.isProgramBossUnlocked("dragon-apprenti", 1), false);
  finish(1); finish(2);
  assert.equal(programs.isProgramBossUnlocked("dragon-apprenti", 1), false);
  finish(3);
  assert.equal(programs.isProgramBossUnlocked("dragon-apprenti", 1), true);
  const xp = state.getProfile().totalXp;
  const gold = state.getProfile().camp.gold;
  finish(3);
  assert.equal(state.getProfile().totalXp, xp);
  assert.equal(state.getProfile().camp.gold, gold);
  assert.equal(state.getAllEntries().filter(entry => entry.type === "program" && entry.programId === "dragon-apprenti" && entry.dayNumber === 3).length, 1);
  assert.equal(hero.saveSettings("affinement-silhouette", state.getSportProfile()), true);
  assert.equal(state.getProfile().heroPlanning.programId, "dragon-apprenti");
});

test("Champion des Arènes conserve ses routines complètes dans la prescription adaptée", () => {
  const { state, p, programs, window } = boot();
  state.updateSportProfile({ level: "advanced", preferredDuration: 30, equipment: window.FitnessRpgSport.equipmentOptions.map(item => item[0]) });
  state.getProfile().heroPlanning.programId = "champion-arenes";
  const result = p.adapt("champion-arenes", programs.getProgramDay("champion-arenes", 1, 1));
  assert.ok(result.exercises.length);
  assert.ok(result.exercises.some(item => programs.parseProgramPhase(item.phase).type === "warmup"));
  assert.ok(result.exercises.some(item => programs.parseProgramPhase(item.phase).type === "cooldown"));
  assert.ok(result.exercises.some(item => item.exerciseId === "bird_dog"));
  assert.ok(p.estimate(result.exercises) <= 30);
});

test("les variantes temporelles gardent leur dose même si la fiche utilise une autre unité de temps", () => {
  const { p, state } = boot();
  const result = p.adapt("dragon-apprenti", { day: 1, exercises: [
    { exerciseId: "walk", amount: 120, unit: "sec", phase: "Cycle 1" }
  ] }, { override: { intensity: "gentle" } });
  assert.equal(result.exercises[0].exerciseId, "slow_walk");
  assert.equal(result.exercises[0].unit, "sec");
  assert.ok(result.exercises[0].amount <= 120);
  const next = p.slots(state.getSportProfile(), { essentialCount: 2, optionalCount: 0, used: [0], essentialUsed: [0] });
  assert.equal(next.essentials.join(","), "2,4");
});

test("une variante plus exigeante exige performances, bilans et accord sans introduire une charge", () => {
  const { state, p, coach } = boot();
  state.updateSportProfile({ level: "intermediate", equipment: ["chair", "wall"], preferredDuration: 20, personalization: { physicalLevel: "intermediate" } });
  const source = { day: 1, exercises: [{ exerciseId: "chair_squat", amount: 10, unit: "répétitions", phase: "Cycle 1" }] };
  const draft = { programId: "dragon-apprenti", type: "program", dayNumber: 1, personalizationVersion: 1,
    heroPlanningFocus: "affinement-silhouette", heroProgressionAllowed: true,
    exercises: [{ ...source.exercises[0], plannedAmount: 10, actualAmount: 13 }] };
  const easy = { effort: 3, pain: "none", fatigue: "low", recovery: "good" };
  for (const id of ["strong-1", "strong-2"]) {
    state.addPerformanceRecord({ ...draft, sourceSessionId: id, rpe: 3 });
    coach.record({ ...draft, sourceSessionId: id }, easy);
  }
  assert.equal(p.adapt("dragon-apprenti", source).exercises[0].exerciseId, "chair_squat");
  coach.choose("accepted");
  const result = p.adapt("dragon-apprenti", source);
  assert.equal(result.exercises[0].exerciseId, "squats");
  assert.equal(result.exercises[0].amount, 10);
  assert.equal(result.increased, true);
  assert.match(result.coachNote, /Variante plus exigeante/);
});

test("l’ancien planning Perte de poids reste accessible et conserve sa campagne après enregistrement des paramètres", () => {
  const { state, p, hero, window } = boot();
  state.setGoal("perte-poids");
  delete state.getProfile().heroPlanning;
  state.getProfile().weightPlanningEnabled = true;
  state.getProfile().planningMode = "personalized";
  const stage = window.FitnessRpgWeightPlanning.currentStage().id;
  const before = plain(state.getProfile());
  assert.equal(window.FitnessRpgWeightPlanning.enabled(), true);
  assert.equal(state.getProfile().heroPlanning, undefined);
  assert.equal(hero.saveSettings("perte-poids", state.getSportProfile()), true);
  assert.equal(state.getProfile().heroPlanning.programId, stage);
  assert.equal(state.getProfile().heroPlanning.focus, "perte-poids");
  assert.equal(window.FitnessRpgWeightPlanning.enabled(), false);
  state.loadProfile();
  assert.equal(hero.isPersonalized(), true);
  assert.equal(state.getProfile().totalXp, before.totalXp);
  assert.equal(JSON.stringify(state.getProfile().camp), JSON.stringify(before.camp));
  assert.deepEqual(plain(state.getAllEntries()), before.entries || []);
});

test("le rythme répartit les essentielles sur plusieurs semaines, sans masquer les trois séances", () => {
  const { state, hero } = boot();
  const sport = state.updateSportProfile({ sessionsPerWeek: 1, personalization: { optionalCount: 0 } });
  assert.deepEqual(plain(hero.sessionSlots(sport)), { essentials: [0], extras: [] });
  const summary = {}, grid = {};
  hero.render(summary, grid, {});
  assert.equal((grid.innerHTML.match(/Essentielle ·/g) || []).length, 1);
  assert.equal((summary.innerHTML.match(/Essentielle ·/g) || []).length, 2);
  assert.doesNotMatch(grid.innerHTML, /Complément facultatif/);
  const two = state.updateSportProfile({ sessionsPerWeek: 2, personalization: { optionalCount: 1 },
    trainingProfile: { availableDays: ["mon","wed","fri"] } });
  assert.deepEqual(plain(hero.sessionSlots(two)), { essentials: [0,4], extras: [2] });
  assert.deepEqual(plain(hero.sessionSlots(two, { essentialUsed: [0], used: [0], essentialCount: 2 })),
    { essentials: [4], extras: [2] });
  assert.deepEqual(plain(hero.sessionSlots(two, { essentialUsed: [0,4], used: [0,4], essentialCount: 1 })),
    { essentials: [], extras: [2] });
  assert.equal(hero.sessionSlots({ ...two, sessionsPerWeek: 7 }).essentials.length, 3);
});

test("l’aperçu du programme est sans effet et un changement de niveau corrige une orientation non commencée", () => {
  const { hero, state, window } = boot();
  const sport = state.getSportProfile();
  const before = plain(state.getProfile());
  const first = hero.programFor("endurance", sport);
  assert.deepEqual(plain(state.getProfile()), before);
  assert.ok(hero.saveSettings("endurance", sport));
  assert.equal(state.getProfile().heroPlanning.programId, first);
  const next = { ...sport, level: "intermediate" };
  const id = hero.programFor("endurance", next);
  assert.equal(window.FitnessRpgConfig.getProgramTier(window.FitnessRpgConfig.getProgramById(id)), next.level);
  assert.notEqual(id, first);
  state.addTrainingEntry({ id: "déjà-fait", type: "program", date: state.todayKey(), programId: first, weekNumber: 1, dayNumber: 1 });
  assert.equal(hero.programFor("endurance", next), id);
  assert.ok(state.getAllEntries().some(entry=>entry.id==="déjà-fait"));
});

test("une priorité ne compte jamais aussi comme objectif secondaire", () => {
  const { state, p } = boot();
  state.updateSportProfile({ personalization: { secondaryGoal: "affinement-silhouette" } });
  assert.equal(p.preferences().secondaryGoal, "");
  assert.equal(state.getSportProfile().personalization.secondaryGoal, "affinement-silhouette");
});

test("la semaine type annonce la prochaine séance réellement calculée sans l’enregistrer", () => {
  const { hero, state, programs, records } = boot();
  const sport = { ...state.getSportProfile(), preferredDuration: 12, personalization: { position: "standing" } };
  const initial = plain(state.getProfile()), storage = [...records];
  const preview = hero.previewSettings("posture-stabilite", sport);
  assert.deepEqual(plain(state.getProfile()), initial);
  assert.deepEqual([...records], storage);
  assert.ok(preview.workout.exercises.length);
  assert.ok(preview.workout.actualMinutes <= 12);
  assert.ok(hero.saveSettings("posture-stabilite", sport, { saveSport: true }));
  const id = state.getProfile().heroPlanning.programId;
  assert.equal(programs.getProgram(id).title, preview.title);
  const started = hero.adaptWorkout(id, programs.getProgramDay(id, 1, 1), { weekNumber: 1 });
  assert.deepEqual(plain(started.exercises), plain(preview.workout.exercises));
  assert.equal(started.actualMinutes, preview.workout.actualMinutes);
});

test("l’endurance privilégie une séance sans vélo quand le vélo manque, une campagne commencée reste prioritaire", () => {
  const { hero, state } = boot();
  const sport = { ...state.getSportProfile(), level: "intermediate", equipment: [] };
  assert.equal(hero.programFor("endurance", sport), "coeur-dragon");
  assert.equal(hero.programFor("endurance", { ...sport, equipment: ["bicycle"] }), "cavalier-route");
  hero.saveSettings("endurance", { ...sport, equipment: ["bicycle"] });
  state.startProgramSession("cavalier-route", 1, 1);
  assert.equal(hero.programFor("endurance", sport), "cavalier-route");
});

test("un échec de sauvegarde restaure le planning et le profil sportif ensemble", () => {
  const { state, hero, records } = boot();
  const before = plain(state.getProfile()), saved = [...records];
  state.saveProfile = () => { throw Error("Stockage indisponible"); };
  const sport = { ...state.getSportProfile(), level: "advanced", preferredDuration: 60 };
  assert.equal(hero.saveSettings("force", sport, { saveSport: true }), false);
  assert.deepEqual(plain(state.getProfile()), before);
  assert.deepEqual([...records], saved);
});

test("les 1152 combinaisons de rythme et de jours respectent les quotas et donnent priorité aux essentielles", () => {
  const { state, hero } = boot();
  const base = state.getSportProfile();
  const days = ["mon","tue","wed","thu","fri","sat","sun"];
  for (let mask=0; mask<128; mask++) {
    const availableDays=days.filter((_,index)=>mask & (1<<index));
    const capacity=availableDays.length || 7;
    for (let essential=1;essential<=3;essential++) for (let optional=0;optional<=2;optional++) {
      const sport={...base,sessionsPerWeek:essential,trainingProfile:{...base.trainingProfile,availableDays},
        personalization:{...base.personalization,optionalCount:optional}};
      const {essentials,extras}=hero.sessionSlots(sport);
      assert.equal(essentials.length,Math.min(essential,capacity));
      assert.equal(extras.length,Math.min(optional,capacity-essentials.length));
      assert.equal(new Set([...essentials,...extras]).size,essentials.length+extras.length);
      assert.ok([...essentials,...extras].every(index=>!availableDays.length||availableDays.includes(days[index])));
    }
  }
});

test("le boss ne consomme aucun jour de repos et les facultatives sans date ne sont pas proposées deux fois", () => {
  const { state, hero } = boot();
  const keys=state.getWeekKeys();
  state.todayKey=()=>keys[0];
  const summary={},grid={},optional={};
  state.updateSportProfile({sessionsPerWeek:2,personalization:{optionalCount:1},trainingProfile:{availableDays:["mon","wed","fri"]}});
  hero.render(summary,grid,optional);
  const cards=grid.innerHTML.split('<article class="planning-day-card').slice(1);
  assert.equal(cards.length,7);
  assert.match(cards[0],/Essentielle ·/);
  assert.match(cards[2],/Complément facultatif/);
  assert.match(cards[4],/Essentielle ·/);
  for(const index of [1,3,5,6]) assert.match(cards[index],/<h2>Repos<\/h2>/);
  assert.match(summary.innerHTML,/Mission sans créneau imposé/);
  state.updateSportProfile({sessionsPerWeek:3,personalization:{optionalCount:2},trainingProfile:{availableDays:["mon","tue"]}});
  hero.render(summary,grid,optional);
  assert.equal((grid.innerHTML.match(/Essentielle ·/g)||[]).length,2);
  assert.equal((grid.innerHTML.match(/Complément facultatif/g)||[]).length,0);
  assert.match(summary.innerHTML,/Séances sans créneau/);
  assert.doesNotMatch(optional.innerHTML || "",/data-optional-date=""/);
});

test("un report explicite recalcule les créneaux futurs et garde les séances non datées", () => {
  const { state, hero } = boot();
  const keys=state.getWeekKeys(),summary={},grid={},optional={};
  state.todayKey=()=>keys[2];
  state.updateSportProfile({sessionsPerWeek:2,personalization:{optionalCount:1},trainingProfile:{availableDays:["mon","wed","fri","sat"]}});
  assert.equal(hero.saveRecovery("rest"),true);
  hero.render(summary,grid,optional);
  const cards=grid.innerHTML.split('<article class="planning-day-card').slice(1);
  assert.match(cards[2],/<h2>Repos confirmé<\/h2>/);
  assert.match(cards[4],/Essentielle ·/);
  assert.match(cards[5],/Essentielle ·/);
  assert.doesNotMatch(cards[0],/Essentielle ·/);
  assert.match(summary.innerHTML,/Séances sans créneau/);
  assert.match(cards[2],/Revoir ma récupération/);
  assert.equal(hero.saveRecovery("ready"),true);
  hero.render(summary,grid,optional);
  assert.doesNotMatch(grid.innerHTML,/Repos confirmé/);
  assert.equal(state.getProfile().heroPlanningRest[keys[2]],false);
});

test("les facultatives de la semaine source restent identifiables après validation, sans remplacement", () => {
  const {state,hero,programs}=boot();
  const keys=state.getWeekKeys();state.todayKey=()=>keys[0];
  const old=new Date(keys[0]+"T12:00:00Z");old.setUTCDate(old.getUTCDate()-1);
  state.getProfile().programComplements={"dragon-apprenti":{"1-4":{date:old.toISOString().slice(0,10)},"1-5":{date:old.toISOString().slice(0,10)}}};
  const model=programs.getPlanningCalendar();
  assert.equal(model.optional.length,2);
  assert.deepEqual(plain(model.optional.map(s=>[s.programId,s.weekNumber,s.dayNumber,s.completed,s.completedThisWeek])),
    [["dragon-apprenti",1,4,true,false],["dragon-apprenti",1,5,true,false]]);
  const summary={},grid={}; hero.render(summary,grid,{});
  assert.equal((grid.innerHTML.match(/Complément facultatif · Déjà validée/g)||[]).length,2);
  assert.doesNotMatch(grid.innerHTML,/data-hero-plan="weekly-complement"/);
  assert.equal(hero.weeklyHistory(keys).optional.length,0);
});

test("deux essentielles déjà validées le même jour utilisent deux places, et non une seule", () => {
  const { state, hero }=boot();
  const keys=state.getWeekKeys();state.todayKey=()=>keys[0];
  state.updateSportProfile({sessionsPerWeek:2,personalization:{optionalCount:0}});
  for(let day=1;day<=2;day++)state.addTrainingEntry({id:"audit-"+day,type:"program",date:keys[0],programId:"dragon-apprenti",weekNumber:1,dayNumber:day,xp:0});
  const history=hero.weeklyHistory(keys);
  assert.equal(history.essential.length,2);
  assert.equal(hero.sessionSlots(state.getSportProfile(),{essentialUsed:history.essential,used:history.used}).essentials.length,0);
});

test("chaque programme du catalogue propose trois essentielles et deux facultatives pour cinq jours disponibles", () => {
  const { state, hero, programs, window } = boot();
  const keys=state.getWeekKeys();
  state.todayKey=()=>keys[0];
  const config=window.FitnessRpgConfig;
  let count=0;
  for (const program of config.programs) {
    const essential=programs.getProgramDaysForWeek(program.id,1).filter(day=>!day.optional);
    if (!essential.length) continue;
    const level=config.getProgramTier(program);
    const sport=state.updateSportProfile({level,preferredDuration:45,
      equipment:window.FitnessRpgSport.equipmentOptions.map(([id])=>id),
      sessionsPerWeek:3,personalization:{optionalCount:2,physicalLevel:level},
      trainingProfile:{activity:"regular",availableDays:["mon","tue","wed","thu","fri"]}});
    state.getProfile().heroPlanning={goalId:state.getGoalId(),focus:"entretien",programId:program.id};
    const summary={},grid={},optional={};
    const before=plain(state.getProfile());
    assert.equal(hero.render(summary,grid,optional),true,program.id);
    const cards=grid.innerHTML.split('<article class="planning-day-card').slice(1);
    assert.equal(cards.length,7,program.id);
    assert.equal((grid.innerHTML.match(/Essentielle ·/g)||[]).length,Math.min(3,essential.length),program.id);
    assert.equal((grid.innerHTML.match(/Complément facultatif/g)||[]).length,2,program.id);
    assert.match(cards[5],/<h2>Repos<\/h2>/,program.id);
    assert.match(cards[6],/<h2>Repos<\/h2>/,program.id);
    const identity = model => plain(model.days.map(day=>day.sessions.map(s=>[s.programId,s.weekNumber,s.dayNumber,s.source])));
    assert.deepEqual(identity(programs.getPlanningCalendar({personalized:true})),identity(programs.getPlanningCalendar({personalized:false})),program.id);
    assert.deepEqual(plain(state.getProfile()),before,program.id);
    state.updateSportProfile({trainingProfile:{availableDays:["mon","tue","wed","thu","fri","sat","sun"]}});
    for (const personalized of [true,false]) {
      const model=programs.getPlanningCalendar({personalized});
      assert.equal(model.days.flatMap(day=>day.sessions).length,5,program.id);
      if (model.boss && !model.boss.defeated) {
        assert.equal(model.days[5].bossReminder?.programId,program.id,program.id);
        assert.equal(model.days.filter(day=>day.bossReminder).length,1,program.id);
      }
    }
    count++;
  }
  assert.equal(count,config.programs.length);
  console.log("Catalogue vérifié :",count,"programmes");
});

test("le Tour du Mage passe à la semaine suivante même si le boss facultatif précédent est disponible", () => {
  const {state,hero,programs}=boot();
  const keys=state.getWeekKeys(); state.todayKey=()=>keys[0];
  state.getProfile().heroPlanning={goalId:state.getGoalId(),focus:"posture-stabilite",programId:"tour-mage"};
  const previous=new Date(keys[0]+"T12:00:00Z");
  previous.setUTCDate(previous.getUTCDate()-1);
  const old=previous.toISOString().slice(0,10);
  for(const day of programs.getProgramDaysForWeek("tour-mage",1).filter(day=>!day.optional)) {
    state.addTrainingEntry({id:"mage-old-"+day.day,type:"program",programId:"tour-mage",weekNumber:1,dayNumber:day.day,date:old,xp:0});
  }
  assert.equal(programs.getProgramBoss("tour-mage",1).optional,true);
  assert.equal(programs.getPlanningBossWeekNumber("tour-mage"),1);
  const summary={},grid={},optional={},campaign={};
  hero.render(summary,grid,optional,campaign);
  assert.equal(campaign.weekNumber,2);
  assert.equal((grid.innerHTML.match(/Essentielle ·/g)||[]).length,3);
  assert.match(summary.innerHTML,/Débloqué/);
  assert.match(summary.innerHTML,/Voir la mission du boss/);
});

test("le Phénix ardent prévoit les prochaines essentielles sans franchir le boss requis",()=>{
  const {state,hero,programs,window}=boot();
  const keys=state.getWeekKeys(); state.todayKey=()=>keys[0];
  const sport=state.updateSportProfile({level:"advanced",sessionsPerWeek:3,preferredDuration:60,
    equipment:["mat","dumbbells","bench","treadmill","kettlebell","pull-up-bar","wall"],
    personalization:{optionalCount:2},trainingProfile:{activity:"regular",availableDays:["mon","tue","wed","thu","fri","sat","sun"]}});
  assert.equal(hero.saveSettings("perte-poids",sport,{explicitProgram:"phenix-ardent"}),true);
  const previous=new Date(keys[0]+"T12:00:00Z");
  previous.setUTCDate(previous.getUTCDate()-1);
  const old=previous.toISOString().slice(0,10);
  for(const day of programs.getProgramDaysForWeek("phenix-ardent",1).filter(day=>!day.optional)) {
    state.addTrainingEntry({id:"phenix-old-"+day.day,type:"program",programId:"phenix-ardent",weekNumber:1,dayNumber:day.day,date:old,xp:0});
  }
  assert.equal(programs.getProgramProgressDetails("phenix-ardent").nextItem.type,"boss");
  const summary={},grid={},optional={},campaign={};
  hero.render(summary,grid,optional,campaign);
  assert.equal(campaign.weekNumber,1);
  assert.equal((grid.innerHTML.match(/Essentielle · Prévision semaine 2/g)||[]).length,3);
  assert.ok(programs.getPlanningCalendar().essential.every(s=>s.forecast));
  assert.equal((grid.innerHTML.match(/data-forecast="true"[^>]*disabled/g)||[]).length,3);
  assert.equal((grid.innerHTML.match(/Complément facultatif/g)||[]).length,2);
  assert.match(summary.innerHTML,/Voir la mission du boss/);
  state.addTrainingEntry({id:"phenix-boss",type:"program-boss",programId:"phenix-ardent",weekNumber:1,date:keys[0],xp:0});
  hero.render(summary,grid,optional,campaign);
  assert.equal(campaign.weekNumber,2);
  assert.equal((grid.innerHTML.match(/Essentielle ·/g)||[]).length,3);
  assert.doesNotMatch(grid.innerHTML,/Prévision semaine/);
  assert.equal((grid.innerHTML.match(/Complément facultatif/g)||[]).length,2);
  assert.equal((grid.innerHTML.match(/<h2>Repos<\/h2>/g)||[]).length,2);
});

test("une activité libre hors planning reste dans le journal sans remplacer une séance du programme",()=>{
  const {state,hero,programs,window}=boot();
  const keys=state.getWeekKeys();state.todayKey=()=>keys[0];
  const identity=()=>plain(programs.getPlanningCalendar().days.map(d=>d.sessions.map(s=>[s.programId,s.weekNumber,s.dayNumber])));
  const before=identity();
  const completions=plain(state.getProfile().programComplements || {});
  const rec={id:"free-one",type:"exercise",exerciseId:"slow_walk",planningSource:"hero-optional",date:keys[0],xp:0};
  state.addTrainingEntry(rec); state.addTrainingEntry(rec); state.loadProfile();
  assert.equal(state.getAllEntries().length,1);
  assert.equal(hero.weeklyHistory(keys).optional.length,1);
  assert.deepEqual(identity(),before);
  assert.deepEqual(plain(state.getProfile().programComplements || {}),completions);
  assert.equal(programs.getCompletedProgramWeekDays("dragon-apprenti",1).size,0);
});

test("un repos déclaré interdit aussi l'ouverture du boss depuis le planning",()=>{
  const {state,hero,programs}=boot();
  const keys=state.getWeekKeys(); state.todayKey=()=>keys[0];
  state.getProfile().heroPlanningRest={[keys[0]]:true};
  let message=null;
  programs.showMessage=(args)=>{message=args};
  hero.handle({dataset:{heroPlan:"boss"}});
  assert.equal(message?.title,"Repos confirmé");
});

test("capture V7.10.1 : l'affinement intermédiaire ouvre le Disciple, avec 3 essentielles et 2 facultatives", () => {
  const { state, hero, programs, window, records } = boot();
  const keys=state.getWeekKeys(); state.todayKey=()=>keys[2];
  const sport=state.updateSportProfile({level:"intermediate",preferredDuration:30,sessionsPerWeek:3,
    trainingProfile:{activity:"regular",availableDays:["mon","tue","wed","thu","fri","sat","sun"]},
    personalization:{intensity:"dynamic",optionalCount:2}});
  // Le niveau était auparavant débutant ; l'ancienne sélection subsiste dans la sauvegarde.
  assert.equal(state.getProfile().heroPlanning.programId,"dragon-apprenti");
  state.loadProfile();
  const before=plain(state.getProfile()), storage=[...records];
  const summary={},grid={},optional={},campaign={};
  hero.render(summary,grid,optional,campaign);
  assert.equal(campaign.id,"dragon-disciple");
  assert.equal(hero.previewSettings("affinement-silhouette",sport).title,programs.getProgram("dragon-disciple").title);
  assert.equal((grid.innerHTML.match(/Essentielle ·/g)||[]).length,3);
  assert.equal((grid.innerHTML.match(/Complément facultatif/g)||[]).length,2);
  assert.equal((grid.innerHTML.match(/<h2>Repos<\/h2>/g)||[]).length,1);
    assert.equal((grid.innerHTML.match(/<h2>Boss ou repos<\/h2>/g)||[]).length,1);
  const model=programs.getPlanningCalendar();
  assert.equal(model.essential.length,3); assert.equal(model.optional.length,2);
  assert.equal(model.unplaced.length,0);
  assert.equal(programs.getPlanningCalendar({personalized:false}).programId,"dragon-disciple");
  assert.deepEqual(plain(state.getProfile()),before);
  assert.deepEqual([...records],storage);
  assert.equal(hero.saveSettings("affinement-silhouette",sport,{saveSport:true}),true);
  state.loadProfile();
  assert.equal(state.getProfile().heroPlanning.programId,"dragon-disciple");
  assert.equal(state.getSportProfile().level,"intermediate");
  assert.equal(state.isGoalProgramComplete("dragon-apprenti"),false);
});

test("toutes les priorités sélectionnent un programme du niveau demandé et planifient 3 + 2", () => {
  const {state,hero,window,programs}=boot();
  const config=window.FitnessRpgConfig;
  const keys=state.getWeekKeys();state.todayKey=()=>keys[2];
  let count=0;
  for(const focus of window.FitnessRpgGoalRules.goalIds) for(const level of ["beginner","intermediate","advanced"]) {
    const sport=state.updateSportProfile({level,preferredDuration:30,sessionsPerWeek:3,
      equipment:window.FitnessRpgSport.equipmentOptions.map(([id])=>id),
      personalization:{optionalCount:2,physicalLevel:level,intensity:"dynamic"},
      trainingProfile:{activity:"regular",availableDays:["mon","tue","wed","thu","fri","sat","sun"]}});
    assert.ok(hero.saveSettings(focus,sport,{saveSport:true}),focus+"/"+level);
    state.loadProfile();
    const id=state.getProfile().heroPlanning.programId;
    assert.equal(config.getProgramTier(config.getProgramById(id)),level,focus+"/"+level);
    const summary={},grid={},campaign={};
    hero.render(summary,grid,{},campaign);
    assert.equal(campaign.id,id);
    const model=programs.getPlanningCalendar();
    assert.equal(model.essential.length,3,focus+"/"+level); assert.equal(model.optional.length,2,focus+"/"+level);
    assert.equal(model.unplaced.length,0,focus+"/"+level);
    const identity=m=>plain(m.days.map(d=>d.sessions.map(s=>[s.programId,s.weekNumber,s.dayNumber])));
    assert.deepEqual(identity(model),identity(programs.getPlanningCalendar({personalized:false})),focus+"/"+level);
    count++;
  }
  assert.equal(count,30);
});

test("capture V7.10.2 : les 2 essentielles et 2 facultatives de l'Apprenti ne retirent aucune séance au Disciple",()=>{
  const {state,hero,programs,window}=boot();
  const keys=state.getWeekKeys();state.todayKey=()=>keys[2];
  for(let day=1;day<=2;day++) state.addTrainingEntry({id:"old-level-"+day,type:"program",
    programId:"dragon-apprenti",weekNumber:2,dayNumber:day,date:keys[day-1],xp:0});
  state.getProfile().programComplements={"dragon-apprenti":{"2-4":{date:keys[0]},"2-5":{date:keys[1]}}};
  const sport=state.updateSportProfile({level:"intermediate",preferredDuration:30,sessionsPerWeek:3,
    personalization:{optionalCount:2,intensity:"dynamic"}});
  hero.saveSettings("affinement-silhouette",sport); state.loadProfile();
  const before=plain(state.getProfile());
  const identity=m=>plain(m.days.map(d=>d.sessions.map(s=>[s.programId,s.weekNumber,s.dayNumber,s.source])));
  const a=programs.getPlanningCalendar({personalized:false});
  const b=programs.getPlanningCalendar({personalized:true});
  assert.equal(a.programId,"dragon-disciple");
  assert.deepEqual(identity(a),identity(b));
  assert.equal(b.essential.length,3); assert.equal(b.optional.length,2);
  assert.equal(b.unplaced.length,0);
  assert.ok(b.essential.every(s=>!s.completed)); assert.ok(b.optional.every(s=>!s.completed));
  assert.deepEqual(plain(b.days.map(d=>d.sessions.length)),[1,1,1,1,1,0,0]);
  for(const model of [a,b]){
    const summary={},grid={},extras={};
    window.FitnessRpgRender.renderSharedPlanning(summary,grid,extras,model);
    assert.equal((grid.innerHTML.match(/Essentielle ·/g)||[]).length,3);
    assert.equal((grid.innerHTML.match(/Complément facultatif ·/g)||[]).length,2);
    assert.equal((grid.innerHTML.match(/<h2>Repos<\/h2>/g)||[]).length,1);
    assert.equal((grid.innerHTML.match(/<h2>Boss ou repos<\/h2>/g)||[]).length,1);
    for(const s of model.essential)assert.ok(grid.innerHTML.includes(s.title));
  }
  assert.deepEqual(plain(state.getProfile()),before);
  assert.equal(state.getAllEntries().length,2);
});
test("un report explique le quota impossible et ne présente pas les jours passés comme des repos déclarés",()=>{
  const {state,hero,programs}=boot();
  const keys=state.getWeekKeys();state.todayKey=()=>keys[4];
  state.updateSportProfile({sessionsPerWeek:3,personalization:{optionalCount:2}});
  hero.saveRecovery("rest");
  const summary={},grid={};
  hero.render(summary,grid,{});
  assert.match(summary.innerHTML,/Séances sans créneau/);
  assert.equal(programs.getPlanningCalendar().unplaced.length,3);
  assert.equal((grid.innerHTML.match(/<h2>Jour passé<\/h2>/g)||[]).length,4);
  assert.equal((grid.innerHTML.match(/<h2>Repos confirmé<\/h2>/g)||[]).length,1);
  assert.equal((grid.innerHTML.match(/Essentielle ·/g)||[]).length,2);
});

test("basculer les deux modes conserve programme, identités, historique et séance active; seule la prescription change",()=>{
  const {state,hero,programs,window}=boot();
  const keys=state.getWeekKeys(); state.todayKey=()=>keys[0];
  const sport=state.updateSportProfile({level:"intermediate",preferredDuration:12,sessionsPerWeek:3,
    equipment:["wall","chair"],personalization:{intensity:"gentle",optionalCount:2}});
  assert.equal(hero.saveSettings("affinement-silhouette",sport,{saveSport:true}),true);
  hero.saveRecovery("ready");
  const source=programs.getPlanningCalendar().essential[0];
  const original=plain(source.workout.exercises);
  const expected=hero.adaptWorkout(source.programId,source.workout,{weekNumber:source.weekNumber,planningSource:source.source});
  assert.ok(expected.exercises.length);
  assert.notDeepEqual(plain(expected.exercises),original);
  const personal=state.startProgramSession(source.programId,source.dayNumber,source.weekNumber,{planningSource:source.source});
  assert.equal(personal.heroPlanningWorkout,true);
  assert.deepEqual(plain(programs.getActiveProgramWorkout(personal).exercises),plain(expected.exercises));
  const history=plain(state.getAllEntries()), saved=plain(state.getProfile().heroPlanning);
  state.getProfile().planningMode="standard";state.saveProfile();state.loadProfile();
  const resumed=state.loadActiveProgramSession();
  assert.equal(resumed.id,personal.id);
  assert.deepEqual(plain(programs.getActiveProgramWorkout(resumed).exercises),plain(expected.exercises));
  assert.deepEqual(plain(state.getProfile().heroPlanning),saved);
  assert.equal(programs.getPlanningCalendar().programId,source.programId);
  state.clearActiveProgramSession();
  const standard=state.startProgramSession(source.programId,source.dayNumber,source.weekNumber,{planningSource:source.source});
  assert.deepEqual(plain(programs.getActiveProgramWorkout(standard).exercises),original);
  assert.notEqual(standard.heroPlanningWorkout,true);
  assert.deepEqual(plain(state.getAllEntries()),history);
});

test("une essentielle exacte validée et un complément exact validé restent visibles au lieu de devenir des repos",()=>{
  const {state,hero,programs}=boot();
  const keys=state.getWeekKeys();state.todayKey=()=>keys[2];
  const before=programs.getPlanningCalendar();
  const main=before.essential[0], opt=before.optional[0];
  state.addTrainingEntry({id:"exact-main",type:"program",programId:main.programId,weekNumber:main.weekNumber,dayNumber:main.dayNumber,date:keys[0],xp:0});
  state.getProfile().programComplements={[opt.programId]:{[opt.weekNumber+"-"+opt.dayNumber]:{date:keys[1]}}};
  const identity=m=>plain(m.days.map(d=>d.sessions.map(s=>[s.programId,s.weekNumber,s.dayNumber,s.completed])));
  const a=programs.getPlanningCalendar({personalized:false}), b=programs.getPlanningCalendar({personalized:true});
  assert.deepEqual(identity(a),identity(b));
  assert.equal(b.essential.length,3);assert.equal(b.optional.length,2);
  assert.equal(b.essential.filter(s=>s.completedThisWeek).length,1);
  assert.equal(b.optional.filter(s=>s.completedThisWeek).length,1);
  assert.equal(b.days[0].sessions[0].completed,true);
  assert.equal(b.days[1].sessions[0].completed,true);
  assert.equal(b.unplaced.length,0);
});

test("jours disponibles, quota et repos ne changent jamais les identités de la prescription",()=>{
  const {state,hero,programs}=boot();
  const keys=state.getWeekKeys();state.todayKey=()=>keys[2];
  const identity=m=>plain([...m.essential,...m.optional].map(s=>[s.programId,s.weekNumber,s.dayNumber]));
  const standard=programs.getPlanningCalendar({personalized:false});
  state.updateSportProfile({sessionsPerWeek:2,personalization:{optionalCount:1},trainingProfile:{availableDays:["wed","fri","sat"]}});
  const profile=plain(state.getProfile());
  const personal=programs.getPlanningCalendar({personalized:true});
  assert.deepEqual(identity(personal),identity(standard));
  assert.equal(personal.days.flatMap(d=>d.sessions).length,3);
  assert.ok(personal.days.filter(d=>d.sessions.length).every(d=>[2,4,5].includes(d.index)));
  assert.equal(personal.unplaced.length,2);
  assert.deepEqual(plain(state.getProfile()),profile);
  hero.saveRecovery("rest");
  const moved=programs.getPlanningCalendar();
  assert.deepEqual(identity(moved),identity(standard));
  assert.equal(moved.days[2].sessions.length,0);
  assert.equal(moved.days[2].rest,true);
  assert.equal(moved.days.flatMap(d=>d.sessions).length,2);
  assert.equal(moved.unplaced.length,3);
});

test("une sélection explicite du programme est partagée et ne crée aucune validation de niveau inférieur",()=>{
  const {state,hero,programs,window}=boot();
  const id=window.FitnessRpgDragon.levels[2];
  const journal=plain(state.getAllEntries());
  assert.equal(hero.selectSharedProgram(id),true);
  assert.equal(state.getSportProfile().level,"advanced");
  assert.equal(state.getProfile().activeProgramId,id);
  assert.equal(programs.getPlanningCalendar({personalized:false}).programId,id);
  assert.equal(programs.getPlanningCalendar({personalized:true}).programId,id);
  assert.equal(state.isGoalProgramComplete(window.FitnessRpgDragon.levels[0]),false);
  assert.deepEqual(plain(state.getAllEntries()),journal);
});

test("modifier uniquement le matériel et la durée avant la première séance conserve le parcours sélectionné",()=>{
  const {state,hero,programs}=boot();
  const sport=state.updateSportProfile({level:"intermediate",equipment:["mat"],preferredDuration:30});
  assert.equal(hero.saveSettings("perte-poids",sport),true);
  const a=programs.getPlanningCalendar();
  const revised=state.updateSportProfile({equipment:["bicycle","dumbbells"],preferredDuration:10});
  assert.equal(hero.saveSettings("perte-poids",revised),true);
  const b=programs.getPlanningCalendar();
  assert.equal(b.programId,a.programId);
  assert.deepEqual(plain(b.essential.map(s=>[s.programId,s.weekNumber,s.dayNumber])),plain(a.essential.map(s=>[s.programId,s.weekNumber,s.dayNumber])));
});

test("le rappel du samedi est le même dans les deux modes, reste verrouillé avant les trois essentielles et disparaît après la victoire",()=>{
  const {state,programs,hero,window,records}=boot();
  const keys=state.getWeekKeys(); state.todayKey=()=>keys[0];
  const render=model=>{
    const grid={},summary={};
    window.FitnessRpgRender.renderSharedPlanning(summary,grid,{},model);
    return grid.innerHTML.split('<article class="planning-day-card').slice(1);
  };
  const id=programs.getPlanningCalendar().programId;
  const before=plain(state.getProfile()),storage=[...records];
  for(const personalized of [true,false]){
    const model=programs.getPlanningCalendar({personalized}),cards=render(model);
    assert.deepEqual(plain(model.days.map(day=>day.sessions.length)),[1,1,1,1,1,0,0]);
    assert.equal(model.days[5].bossReminder.weekNumber,1);
    assert.equal(model.days[5].bossReminder.unlocked,false);
    assert.match(cards[5],/<h2>Boss ou repos<\/h2>/);
    assert.match(cards[5],/Boss verrouillé/);
    assert.doesNotMatch(cards[5],/Voir la mission du boss/);
    assert.match(cards[6],/<h2>Repos<\/h2>/);
    assert.equal(model.days.filter(day=>day.bossReminder).length,1);
  }
  assert.deepEqual(plain(state.getProfile()),before);
  assert.deepEqual([...records],storage);
  for(const [index,day] of programs.getProgramDaysForWeek(id,1).filter(d=>!d.optional).entries()){
    state.addTrainingEntry({id:"reminder-main-"+index,type:"program",date:keys[index*2],programId:id,weekNumber:1,dayNumber:day.day,xp:0});
  }
  state.todayKey=()=>keys[5];
  for(const personalized of [true,false]){
    const model=programs.getPlanningCalendar({personalized}), cards=render(model);
    assert.equal(model.days[5].bossChoice.unlocked,true);
    assert.match(cards[5],/Au choix : cette séance facultative ou le boss/);
    assert.match(cards[5],/data-source="program-boss" data-week-number="1"/);
    assert.equal(model.days.flatMap(day=>day.sessions).length,5);
    assert.equal(model.optional.filter(session=>session.completed).length,0);
  }
  state.addTrainingEntry({id:"reminder-boss",type:"program-boss",date:keys[5],programId:id,weekNumber:1,xp:0});
  for(const personalized of [true,false]){
    const model=programs.getPlanningCalendar({personalized});
    assert.equal(model.days.some(day=>day.bossReminder),false);
    assert.doesNotMatch(render(model).join(""),/<h2>Boss ou repos<\/h2>/);
  }
});

test("le rappel se replie sur dimanche sans déplacer de séance ni enfreindre un repos ou proposer un jour passé",()=>{
  const {state,programs,hero}=boot();
  const keys=state.getWeekKeys(); state.todayKey=()=>keys[0];
  const reminder=()=>programs.getPlanningCalendar().days.find(day=>day.bossReminder);
  assert.equal(reminder()?.index,5);
  state.updateSportProfile({trainingProfile:{availableDays:["mon","tue","wed","thu","fri","sun"]}});
  assert.equal(reminder()?.index,6);
  state.updateSportProfile({trainingProfile:{availableDays:["tue","wed","thu","fri","sat","sun"]}});
  const model=programs.getPlanningCalendar();
  assert.equal(model.days[5].sessions.length,1);
  assert.equal(reminder()?.index,6);
  assert.equal(model.days.flatMap(day=>day.sessions).length,5);
  state.updateSportProfile({trainingProfile:{availableDays:["mon","tue","wed","thu","fri"]}});
  assert.equal(reminder(),undefined);
  state.updateSportProfile({trainingProfile:{availableDays:["mon","tue","wed","thu","fri","sat","sun"]}});
  state.getProfile().heroPlanningRest={[keys[5]]:true};
  assert.equal(reminder()?.index,6);
  state.getProfile().heroPlanningRest[keys[6]]=true;
  assert.equal(reminder(),undefined);
  state.getProfile().heroPlanningRest={};
  state.todayKey=()=>keys[6];
  assert.equal(reminder()?.index,6);
});

test("une victoire réellement enregistrée remplace une seule facultative, sans fausse validation, et la prochaine séance reste accessible",()=>{
  const {state,programs,hero,window}=boot();
  const keys=state.getWeekKeys();state.todayKey=()=>keys[0];
  const id=programs.getPlanningCalendar().programId;
  window.FitnessRpgRender.renderAll=window.FitnessRpgRender.renderProgramDetail=()=>{};
  window.FitnessRpgRender.showModal=()=>{};
  programs.showMessage=()=>{};
  for (const [index,day] of programs.getProgramDaysForWeek(id,1).filter(d=>!d.optional).entries()) {
    state.todayKey=()=>keys[index*2];hero.saveRecovery("ready");
    const session=state.startProgramSession(id,day.day,1);
    programs.getActiveProgramWorkout(session).exercises.forEach((move,i)=>state.completeProgramSessionExercise(i+"-"+move.exerciseId));
    programs.finishProgramSession();
    assert.equal(state.getAllEntries().filter(e=>e.type==="program"&&e.programId===id).length,index+1);
    const model=programs.getPlanningCalendar();
    assert.equal(model.essential.filter(s=>s.completedThisWeek).length,index+1);
    if(index<2)assert.equal(model.essential.find(s=>!s.completed)?.dayNumber,day.day+1);
  }
  state.todayKey=()=>keys[5];hero.saveRecovery("ready");
  let model=programs.getPlanningCalendar();
  assert.ok(model.days.some(d=>d.bossChoice));
  const choice=model.days.find(d=>d.bossChoice).sessions.find(s=>s.source!=="active-program"&&!s.completed);
  const replacedKey=[choice.programId,choice.weekNumber,choice.dayNumber].join(":");
  const variant=Object.keys(programs.getProgramBoss(id,1).variants)[0];
  const session=state.startProgramBossSession(id,1,variant);
  programs.getActiveProgramWorkout(session).exercises.forEach((move,i)=>state.completeProgramSessionExercise(i+"-"+move.exerciseId));
  programs.finishProgramBossSession();
  const victory=state.getAllEntries().find(e=>e.id===session.id);
  assert.equal(victory?.planningSource,"boss-optional");
  assert.equal(victory?.planningReplacedOptional,replacedKey);
  const xp=state.getProfile().totalXp;
  programs.finishProgramBossSession();state.loadProfile();
  assert.equal(state.getProfile().totalXp,xp);
  assert.equal(state.getAllEntries().filter(e=>e.type==="program-boss").length,1);
  for(const personalized of [true,false]){
    model=programs.getPlanningCalendar({personalized});
    assert.equal(model.optional.length,2);
    assert.equal(model.optional.filter(s=>s.source==="boss-optional"&&s.completedThisWeek).length,1);
    assert.equal(model.optional.filter(s=>!s.completed).length,1);
    assert.ok(!model.optional.some(s=>[s.programId,s.weekNumber,s.dayNumber].join(":")===replacedKey));
    assert.equal(model.days.flatMap(d=>d.sessions).length,5);
    assert.equal(model.nextVoluntary.weekNumber,2);
    assert.equal(model.nextVoluntary.dayNumber,1);
  }
  assert.equal(Object.keys(state.getProfile().programComplements?.[id]||{}).length,0);
  // A fourth essential started independently is recorded and shown, not hidden.
  state.todayKey=()=>keys[6];hero.saveRecovery("ready");
  const extra=state.startProgramSession(id,1,2);
  programs.getActiveProgramWorkout(extra).exercises.forEach((move,i)=>state.completeProgramSessionExercise(i+"-"+move.exerciseId));
  programs.finishProgramSession();
  state.loadProfile();
  model=programs.getPlanningCalendar();
  assert.equal(model.essential.filter(s=>s.completedThisWeek).length,4);
  assert.equal(model.days[6].sessions.some(s=>s.source==="active-program"&&s.weekNumber===2&&s.dayNumber===1),true);
  assert.equal(model.nextVoluntary.dayNumber,2);
  assert.equal(model.nextVoluntary.weekNumber,2);
  assert.equal(state.getAllEntries().filter(e=>e.type==="program"&&e.programId===id).length,4);
});

test("si les deux facultatives sont déjà validées, le boss demeure un choix de repos hors quota",()=>{
  const {state,programs,hero}=boot();
  const keys=state.getWeekKeys();state.todayKey=()=>keys[0];
  const id=programs.getPlanningCalendar().programId;
  programs.getProgramDaysForWeek(id,1).filter(d=>!d.optional).forEach((day,index)=>state.addTrainingEntry({
    id:"main-boss-"+index,type:"program",date:keys[index*2],programId:id,weekNumber:1,dayNumber:day.day,xp:0
  }));
  programs.getProgramDaysForWeek(id,1).filter(d=>d.optional).forEach((day,index)=>{
    state.todayKey=()=>keys[index*2+1]; state.completeProgramComplement(id,1,day.day,day.title);
  });
  state.todayKey=()=>keys[5];
  const model=programs.getPlanningCalendar();
  assert.equal(model.optionalRemaining,0);
  assert.equal(model.days.some(d=>d.bossChoice),false);
  assert.equal(model.days[5].bossReminder?.unlocked,true);
});

test("chaque programme conserve les validations manuelles et propose la suite ou le boss sans franchir un verrou",()=>{
  const {window,state,programs,hero}=boot();
  const keys=state.getWeekKeys();state.todayKey=()=>keys[0];
  const config=window.FitnessRpgConfig;
  let count=0;
  for(const program of config.programs){
    const level=config.getProgramTier(program);
    state.updateSportProfile({level,preferredDuration:30,sessionsPerWeek:3,
      personalization:{optionalCount:2},trainingProfile:{availableDays:["mon","tue","wed","thu","fri","sat","sun"]}});
    state.getProfile().heroPlanning={goalId:state.getGoalId(),focus:"entretien",programId:program.id};
    const essentials=programs.getProgramDaysForWeek(program.id,1).filter(d=>!d.optional);
    for(const [index,day] of essentials.entries()){
      state.addTrainingEntry({id:"manual-"+program.id+"-"+day.day,type:"program",date:keys[index*2],
        programId:program.id,weekNumber:1,dayNumber:day.day,xp:0});
      const model=programs.getPlanningCalendar();
      assert.equal(model.essential.filter(s=>s.completedThisWeek).length,index+1,program.id);
      if(index+1<essentials.length)assert.equal(model.essential.find(s=>!s.completed)?.dayNumber,essentials[index+1].day,program.id);
    }
    const model=programs.getPlanningCalendar();
    if(model.boss?.unlocked && !model.boss.defeated){
      assert.ok(model.days.some(d=>d.bossChoice)||model.optionalRemaining===0,program.id);
      if(!model.boss.optional)assert.equal(model.nextVoluntary,null,program.id);
    }
    const standard=programs.getPlanningCalendar({personalized:false});
    assert.deepEqual(plain(model.essential.map(s=>[s.programId,s.weekNumber,s.dayNumber,s.completed])),plain(standard.essential.map(s=>[s.programId,s.weekNumber,s.dayNumber,s.completed])),program.id);
    count++;
  }
  assert.equal(count,config.programs.length);
});

test("tous les programmes partagent les mêmes créneaux, quotas et repos dans les deux modes", () => {
  const {state, hero, programs, window}=boot();
  const keys=state.getWeekKeys(); state.todayKey=()=>keys[0];
  const config=window.FitnessRpgConfig;
  const calendar=m=>plain({days:m.days,targets:m.targets,unplaced:m.unplaced,
    boss:m.boss,nextVoluntary:m.nextVoluntary,optionalRemaining:m.optionalRemaining});
  const scenarios=[
    {n:3,o:2,days:["tue","wed","thu","sat","sun"]},
    {n:2,o:1,days:["mon","thu","sat"]},
    {n:3,o:2,days:["tue","thu"]},
    {n:3,o:2,days:[]}
  ];
  for(const program of config.programs){
    for(const {n,o,days} of scenarios){
      state.updateSportProfile({level:config.getProgramTier(program),sessionsPerWeek:n,
        personalization:{optionalCount:o},trainingProfile:{availableDays:days}});
      state.getProfile().heroPlanning={goalId:state.getGoalId(),focus:"entretien",programId:program.id};
      state.getProfile().heroPlanningRest={};
      const a=programs.getPlanningCalendar({personalized:false});
      const b=programs.getPlanningCalendar({personalized:true});
      assert.deepEqual(calendar(a),calendar(b),program.id+"/"+days);
      const capacity=days.length||7;
      assert.equal(b.days.flatMap(d=>d.sessions).filter(s=>s.source==="active-program").length,Math.min(n,capacity),program.id);
      assert.equal(b.days.flatMap(d=>d.sessions).filter(s=>s.source!=="active-program").length,Math.min(o,Math.max(0,capacity-n)),program.id);
      for(const d of b.days) if(d.unavailable) assert.equal(d.sessions.length,0);
      assert.equal(b.days.flatMap(d=>d.sessions).length+b.unplaced.length,b.essential.length+b.optional.length);
      // A declared rest is also identical after an actual mode switch and reload.
      state.getProfile().heroPlanningRest={[keys[1]]:true};
      state.getProfile().planningMode="standard"; state.saveProfile(); state.loadProfile();
      const standard=programs.getPlanningCalendar();
      state.getProfile().planningMode="personalized"; state.saveProfile(); state.loadProfile();
      const personal=programs.getPlanningCalendar();
      assert.deepEqual(calendar(standard),calendar(personal),program.id);
      assert.equal(personal.days[1].sessions.length,0);
      assert.equal(personal.days[1].rest,true);
    }
  }
});

test("la prescription neutre du Phénix garde les répétitions de chaque séance et les doses bilatérales restent paires",()=>{
  const {state,hero,programs,window}=boot();
  const sport=state.updateSportProfile({level:"advanced",preferredDuration:90,
    equipment:window.FitnessRpgSport.equipmentOptions.map(([id])=>id),
    personalization:{physicalLevel:"advanced",intensity:"normal",useFavorites:false},
    trainingProfile:{activity:"regular",recovery:"good"}});
  assert.ok(hero.saveSettings("perte-poids",sport,{explicitProgram:"phenix-ardent"}));
  hero.saveRecovery("ready");
  const id="phenix-ardent";
  const reps=workout=>plain(workout.exercises.filter(x=>x.unit==="répétitions").map(x=>[x.exerciseId,x.phase,x.amount]));
  for(let week=1;week<=4;week++)for(let day=1;day<=3;day++){
    const source=programs.getProgramDay(id,day,week),before=plain(source);
    const neutral=hero.adaptWorkout(id,source,{weekNumber:week,sport});
    assert.deepEqual(reps(neutral),reps(source),`${week}/${day}`);
    const shorter=hero.adaptWorkout(id,source,{weekNumber:week,sport:{...sport,preferredDuration:50}});
    assert.ok(shorter.exercises.length,`${week}/${day}`);
    for(const x of shorter.exercises.filter(x=>x.unit==="répétitions"&&/deux parts égales/i.test(x.cue)))
      assert.equal(x.amount%2,0,x.exerciseId);
    assert.deepEqual(plain(source),before);
  }
});

test("le calibrage temporel sans réduction ne tronque pas une répétition source supérieure au plafond générique",()=>{
  const {p}=boot();
  const source=[{exerciseId:"squats",amount:32,unit:"répétitions",phase:"Cycle 1"}];
  assert.equal(p.fit(source,10)[0].amount,32);
  assert.ok(p.fit(source,1.5)[0].amount<32);
  const timed=[{exerciseId:"walk",amount:25,unit:"min",phase:"Endurance"}];
  assert.equal(p.fit(timed,30)[0].amount,25);
  assert.ok(p.fit(timed,15)[0].amount<25);
});

test("l'intensité choisie peut adapter la technique sans cumuler une hausse de dose sur le mouvement promu",()=>{
  const {state,p,hero}=boot();
  const sport=state.updateSportProfile({level:"intermediate",preferredDuration:20,equipment:["chair","wall","kettlebell"],
    trainingProfile:{activity:"regular"},personalization:{physicalLevel:"intermediate",useFavorites:false}});
  hero.saveRecovery("ready");
  const source={day:1,exercises:[{exerciseId:"chair_squat",amount:10,unit:"répétitions",phase:"Cycle 1"},
    {exerciseId:"walk",amount:5,unit:"min",phase:"Endurance"}]};
  const run=intensity=>p.adapt("dragon-apprenti",source,{sport,override:{intensity}});
  const normal=run("normal"), gentle=run("gentle"), dynamic=run("dynamic"), demanding=run("demanding");
  assert.equal(normal.exercises[0].exerciseId,"chair_squat");
  assert.equal(normal.exercises[0].amount,10);
  assert.ok(gentle.exercises[0].amount<10);
  for(const plan of [dynamic,demanding]){
    assert.equal(plan.exercises[0].exerciseId,"squats");
    assert.equal(plan.exercises[0].amount,10);
    assert.ok(plan.exercises[1].amount>normal.exercises[1].amount);
    assert.match(plan.coachNote,/Variante technique/);
    assert.ok(plan.actualMinutes<=20);
  }
  hero.saveRecovery("tired");
  const tired=run("demanding");
  assert.equal(tired.exercises[0].exerciseId,"chair_squat");
  assert.ok(tired.exercises[0].amount<10);
  assert.doesNotMatch(tired.coachNote,/Variante technique/);
});

test("un temps disponible plus long prolonge le cardio prévu sans modifier les répétitions normales ni les pauses",()=>{
  const {state,p,hero}=boot();
  const sport=state.updateSportProfile({level:"intermediate",equipment:["chair","wall"],
    trainingProfile:{activity:"regular"},personalization:{physicalLevel:"intermediate",intensity:"normal"}});
  hero.saveRecovery("ready");
  const source={day:1,exercises:[{exerciseId:"march_on_spot",amount:1,unit:"min",phase:"Échauffement"},
    {exerciseId:"chair_squat",amount:10,unit:"répétitions",phase:"Cycle 1"},
    {exerciseId:"walk",amount:5,unit:"min",phase:"Endurance"},
    {exerciseId:"slow_breathing",amount:1,unit:"min",phase:"Retour au calme"}]};
  const short=p.adapt("dragon-apprenti",source,{sport:{...sport,preferredDuration:8}});
  const long=p.adapt("dragon-apprenti",source,{sport:{...sport,preferredDuration:20}});
  assert.deepEqual(plain(short.exercises.map(x=>x.amount)),[1,10,5,1]);
  assert.deepEqual(plain(long.exercises.map(x=>x.amount)),[1,10,5.7,1]);
  assert.ok(long.actualMinutes>short.actualMinutes && long.actualMinutes<=20);
  assert.match(long.coachNote,/Temps supplémentaire/);
});

test("les 19 programmes et quatre intensités gardent l'identité, les contraintes et la durée maximale",()=>{
  const {state,p,hero,programs,window}=boot();
  const C=window.FitnessRpgConfig, catalogue=window.FitnessRpgExerciseAdaptation;
  let count=0;
  for(const program of C.programs){
    const level=C.getProgramTier(program);
    const sport=state.updateSportProfile({level,preferredDuration:90,equipment:window.FitnessRpgSport.equipmentOptions.map(([id])=>id),
      trainingProfile:{activity:"regular"},personalization:{physicalLevel:level,useFavorites:false}});
    state.getProfile().heroPlanning.programId=program.id;
    hero.saveRecovery("ready");
    const first=programs.getProgramDaysForWeek(program.id,1).filter(d=>!d.optional);
    for(const day of first){
      const source=programs.getProgramDay(program.id,day.day,1), before=plain(source);
      for(const intensity of ["gentle","normal","dynamic","demanding"]){
        const plan=p.adapt(program.id,source,{sport,weekNumber:1,override:{intensity}});
        assert.ok(plan && !plan.restricted);
        if(intensity==="normal")assert.ok(plan.exercises.length,program.id);
        assert.ok(p.estimate(plan.exercises)<=plan.minutes+1e-6,program.id);
        for(const item of plan.exercises){
          const meta=catalogue.getMetadata(item.exerciseId);
          assert.ok(meta?.automatic,program.id+"/"+item.exerciseId);
          assert.ok(meta.equipment.every(e=>sport.equipment.includes(e)));
          assert.ok(item.amount>0);
        }
        assert.deepEqual(plain(source),before,program.id);
        count++;
      }
    }
  }
  assert.ok(count>=19*3*4);
  console.log("Comparaisons intensités/programmes :",count);
});

test("les durées totales sont arrondies à la minute, les durées des exercices restent précises",()=>{
  const {window}=boot();const R=window.FitnessRpgRender;
  assert.equal(R.roundSessionDurationLabel("30 min 29 s"),"30 min");
  assert.equal(R.roundSessionDurationLabel("30 min 30 s"),"31 min");
  assert.equal(R.roundSessionDurationLabel("≈ 45 à 60 min selon récupération"),"≈ 45 à 60 min selon récupération");
  assert.equal(R.roundSessionDurationLabel("20,7 min"),"21 min");
  assert.equal(R.formatWorkoutDuration(1835),"31 min");
  assert.equal(R.formatWorkoutDuration(null),"Non chronométrée");
  assert.match(R.formatWorkoutItemAmount({amount:45,unit:"sec"}),/45/);
});

test("un tour ajouté reste dans son défi et précède le finisher",()=>{
  const {state,p,hero}=boot();
  const sport=state.updateSportProfile({level:"intermediate",preferredDuration:60,equipment:[],
    trainingProfile:{activity:"regular"},personalization:{physicalLevel:"intermediate",intensity:"dynamic"}});
  hero.saveRecovery("ready");
  const move=phase=>({exerciseId:"squats",amount:30,unit:"répétitions",phase});
  const pause=phase=>({exerciseId:"slow_breathing",amount:60,unit:"sec",phase});
  const source={day:1,exercises:[...Array.from({length:3},(_,i)=>[move(`Défi 1 · Cycle ${i+1}`),pause(`Défi 1 · Cycle ${i+1}`)]).flat(),
    ...Array.from({length:2},(_,i)=>[move(`Défi 2 · Cycle ${i+1}`),pause(`Défi 2 · Cycle ${i+1}`)]).flat(),move("Finisher")]};
  const plan=p.adapt("dragon-apprenti",source,{sport});
  assert.deepEqual(plain(plan.exercises.map(x=>x.phase)),[...source.exercises.slice(0,-1).map(x=>x.phase),"Défi 2 · Cycle 3","Défi 2 · Cycle 3","Finisher"]);
  assert.ok(plan.actualMinutes<=60);
  assert.match(plan.coachNote,/tour supplémentaire/);
});
