const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");

function boot(extra = [], records = new Map()) {
  const localStorage = {
    get length() { return records.size; },
    key: (index) => [...records.keys()][index],
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, String(value)),
    removeItem: (key) => records.delete(key)
  };
  const window = { addEventListener() {}, setTimeout() {}, alert() {} };
  const document = { readyState: "loading", addEventListener() {}, querySelector: () => null };
  const context = vm.createContext({ window, console, document, localStorage, structuredClone, Intl, Blob });
  for (const name of ["config", "data", "dragon-exercises", "dragon-program", "program-forge-exercises", "program-forge", "program-champion-arenes", ...extra]) {
    vm.runInContext(readFileSync(path.join(root, `app-${name}.js`), "utf8"), context, { filename: name });
  }
  return window;
}

test("les nouvelles fiches Dragon sont distinctes et réutilisent des adaptations identifiées", () => {
  const { FitnessRpgData: data } = boot();
  const exercises = data.getExerciseList();
  const dragon = exercises.filter((exercise) => exercise.dragonMovement);
  const titleKey = (exercise) => exercise.title.toLocaleLowerCase("fr").normalize("NFD").replace(/\p{Diacritic}/gu, "");
  assert.equal(dragon.length, 23);
  assert.equal(new Set(exercises.map((exercise) => exercise.id)).size, exercises.length);
  assert.equal(new Set(exercises.map(titleKey)).size, exercises.length);
  for (const exercise of dragon) {
    const metadata = exercise.dragonMovement;
    assert.ok(metadata.standing && metadata.muscles.length >= 1 && metadata.easy);
    assert.ok(data.getExerciseById(metadata.fallback), exercise.id);
    assert.notEqual(metadata.fallback, exercise.id);
    assert.match(exercise.description, /Respiration.*Muscles.*À éviter.*Matériel/);
    assert.ok(exercise.coachTip && exercise.difficultyVariants.length === 2);
    if (exercise.unit === "sec") assert.equal(exercise.xpPerUnit, 0.3);
    assert.ok(data.exerciseCategories.some((category) => category.id === exercise.categoryId));
  }
  assert.equal(data.getExerciseById("dragon_band_chop").dragonMovement.fallback, "dragon_diagonal_chop");
});

test("chaque exercice a deux planches WebP légères prévues dans le cache hors connexion", () => {
  const { FitnessRpgData: data } = boot();
  const worker = readFileSync(path.join(root, "service-worker.js"), "utf8");
  for (const exercise of data.exercises.filter((item) => item.dragonMovement)) {
    const { homme, femme } = exercise.images;
    assert.notEqual(homme, femme);
    for (const file of [homme, femme]) {
      const bytes = readFileSync(path.join(root, file));
      assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
      assert.ok(bytes.length < 120_000, file);
    }
    assert.ok(worker.includes(`"${exercise.id.slice("dragon_".length)}"`));
  }
});

function verifyLevel(programId, expectedTier) {
  const { FitnessRpgData: data, FitnessRpgConfig: config } = boot();
  const program = data.getProgramDetail(programId);
  assert.equal(config.getProgramTier(config.getProgramById(programId)), expectedTier);
  assert.equal(program.weeks.length, 8);
  const knownFloor = ["dead_bug_simplified", "side_plank_knees", "bird_dog"];
  const durations = [];
  for (const [index, week] of program.weeks.entries()) {
    assert.equal(week.week, index + 1);
    assert.deepEqual(Array.from(week.days, (day) => day.optional), [false, false, false, true, true]);
    for (const day of week.days) {
      assert.ok(day.instructions && day.exercises.length >= 4);
      assert.equal(day.exercises.length, day.standingExercises.length);
      assert.ok(day.exercises.filter((item) => !knownFloor.includes(item.exerciseId)).length / day.exercises.length >= 0.7);
      assert.ok(day.standingExercises.every((item) => !knownFloor.includes(item.exerciseId)));
      for (const item of [...day.exercises, ...day.standingExercises]) {
        assert.ok(data.getExerciseById(item.exerciseId) && item.amount > 0 && item.cue && item.phase);
      }
    }
    durations.push(week.days[0].exercises.reduce((total, item) => total + item.amount, 0));
  }
  assert.ok(durations[7] > durations[0]);
  assert.ok(new Set(durations).size >= 5);
  return program;
}

test("les huit semaines de l’Apprenti progressent avec 24 séances et 16 compléments debout sans équipement", () => {
  const program = verifyLevel("dragon-apprenti", "beginner");
  const { FitnessRpgData: data } = boot();
  for (const week of program.weeks) {
    for (const day of week.days) {
      for (const item of day.exercises) {
        const equipment = data.getExerciseById(item.exerciseId).dragonMovement?.equipment;
        assert.ok(!equipment?.length, item.exerciseId);
      }
    }
  }
});

test("le Disciple ajoute élastique, équilibre et antirotation, avec remplacement du tapis", () => {
  const program = verifyLevel("dragon-disciple", "intermediate");
  const sessions = program.weeks.flatMap((week) => week.days);
  const items = sessions.flatMap((day) => day.exercises);
  for (const id of ["dragon_pallof_press", "dragon_band_chop", "dragon_anti_rotation_step", "dragon_single_leg_hinge", "side_plank_knees"]) {
    assert.ok(items.some((item) => item.exerciseId === id), id);
  }
  assert.ok(sessions.some((day) => day.exercises.some((item, index) =>
    item.exerciseId !== day.standingExercises[index].exerciseId)));
});

test("le Maître ajoute portés asymétriques et enchaînements, et le cycle totalise 120 séances", () => {
  const advanced = verifyLevel("dragon-maitre", "advanced");
  const { FitnessRpgData: data } = boot();
  const levels = ["dragon-apprenti", "dragon-disciple", "dragon-maitre"];
  const days = levels.flatMap((id) => data.getProgramDetail(id).weeks.flatMap((week) => week.days));
  assert.equal(days.filter((day) => !day.optional).length, 72);
  assert.equal(days.filter((day) => day.optional).length, 48);
  const items = advanced.weeks.flatMap((week) => week.days.flatMap((day) => day.exercises));
  assert.ok(items.some((item) => item.exerciseId === "dragon_suitcase_carry"));
  assert.ok(items.some((item) => item.exerciseId === "dragon_standard_bearer"));
  assert.ok(items.some((item) => item.cue.includes("frappes à vide")));
});

test("les 24 boss s’ouvrent après les trois essentielles et offrent une variante debout", () => {
  const { FitnessRpgData: data, FitnessRpgPrograms: programs, FitnessRpgDragon: dragon } = boot(["programs"]);
  for (const id of dragon.levels) {
    const bosses = programs.getProgramBosses(id);
    assert.equal(bosses.length, 8);
    assert.equal(new Set(bosses.map((boss) => boss.title)).size, 8);
    assert.equal(new Set(bosses.map((boss) => boss.focus)).size, 4);
    for (const boss of bosses) {
      assert.equal(boss.optional, false);
      assert.ok(boss.variants.standing.exercises.every((item) =>
        !data.getExerciseById(item.exerciseId).dragonMovement?.equipment.length));
    }
  }
});

test("titres, trophées et ceintures se gagnent à la fin de chaque parcours et ne se créditent qu’une fois", () => {
  const records = new Map();
  const extra = ["rewards", "state", "camp", "progress", "programs"];
  const app = boot(extra, records);
  const { FitnessRpgState: state, FitnessRpgPrograms: programs, FitnessRpgCamp: camp,
    FitnessRpgDragon: dragon } = app;
  state.setProfile(state.createDefaultProfile({ name: "Draco", gender: "femme" }));
  const finish = (boss) => {
    assert.ok(state.getActiveProgramSession());
    programs.getActiveProgramWorkout().exercises.forEach(({ exerciseId }, index) =>
      state.completeProgramSessionExercise(`${index}-${exerciseId}`));
    if (boss) programs.finishProgramBossSession();
    else programs.finishProgramSession();
    assert.equal(state.getActiveProgramSession(), null);
  };
  for (const id of dragon.levels) {
    assert.match(camp.mutate("title-equip", id), /Termine ce parcours/);
    const trophy = `trophy-campaign-${id}`, belt = `belt-${id}`;
    for (let week = 1; week <= 8; week += 1) {
      programs.startProgramBossSession(id, week, "standing");
      assert.equal(state.getActiveProgramSession(), null);
      for (const day of [1, 2]) state.addTrainingEntry({ type: "program", programId: id, weekNumber: week, dayNumber: day });
      assert.equal(programs.isProgramBossUnlocked(id, week), false);
      state.addTrainingEntry({ type: "program", programId: id, weekNumber: week, dayNumber: 3 });
      assert.equal(programs.isProgramBossUnlocked(id, week), true);
      assert.equal(state.getProfile().camp.owned.includes(trophy), false);
      programs.startProgramBossSession(id, week, "standing");
      finish(true);
    }
    const before = state.getProfile().totalXp;
    const gold = state.getProfile().camp.gold;
    programs.startProgramBossSession(id, 8, "indoor");
    finish(true);
    assert.equal(state.getProfile().totalXp, before);
    assert.equal(state.getProfile().camp.gold, gold);
    assert.equal(state.getProfile().camp.owned.filter((item) => item === trophy).length, 1);
    assert.equal(state.getProfile().camp.owned.filter((item) => item === belt).length, 1);
    assert.ok(state.hasBadge(`${id}-vaincu`));
    assert.ok(programs.getProgramProgressDetails(id).campaignComplete);
    assert.match(camp.mutate("equip", belt), /Équipé/);
    assert.match(camp.mutate("equip", trophy), /Équipé/);
    assert.match(camp.mutate("title-equip", id), /Titre équipé/);
    assert.equal(camp.getHeroTitle(), dragon.rewards[id].title);
    assert.ok(camp.isEquipped(belt) && camp.isEquipped(trophy));
    assert.match(camp.avatar("Héroïne"), /camp-avatar-belt" data-camp-ornament/);
  }
  const reloaded = boot(extra, records);
  reloaded.FitnessRpgState.loadProfile();
  const profile = reloaded.FitnessRpgState.getProfile();
  assert.ok(reloaded.FitnessRpgCamp.hasValidSave(profile.camp));
  assert.equal(profile.camp.owned.filter((id) => id.startsWith("belt-dragon-")).length, 3);
});

const integrated = ["rewards", "state", "camp", "progress", "render", "programs", "exercise-adaptation",
  "goal-rules", "sport", "weight-planning", "hero-planning", "dragon-tools", "backup"];

test("le mode debout garde les exercices sélectionnés jusque dans une séance restaurée", () => {
  const records = new Map();
  const app = boot(integrated, records);
  const state = app.FitnessRpgState;
  const programs = app.FitnessRpgPrograms;
  state.setProfile(state.createDefaultProfile({ name: "Draco" }));
  state.profile.dragonStanding = true;
  state.saveProfile();
  const id = "dragon-disciple";
  const variant = programs.getProgramDay(id, 2, 1);
  assert.ok(variant.standing);
  assert.ok(variant.exercises.some(({ exerciseId }) => exerciseId === "dragon_cross_thigh_press"));
  assert.ok(!variant.exercises.some(({ exerciseId }) => exerciseId === "dead_bug_simplified"));
  state.startProgramSession(id, 2, 1);
  const expected = JSON.stringify(programs.getActiveProgramWorkout().exercises);
  const reopened = boot(integrated, records);
  reopened.FitnessRpgState.loadProfile();
  assert.ok(reopened.FitnessRpgState.loadActiveProgramSession().dragonStanding);
  assert.equal(JSON.stringify(reopened.FitnessRpgPrograms.getActiveProgramWorkout().exercises), expected);
});

test("l’affinement suit les trois niveaux, respecte temps, repos et restrictions, et conserve les compléments Dragon", () => {
  const app = boot(integrated);
  const { FitnessRpgState: state, FitnessRpgHeroPlanning: hero, FitnessRpgPrograms: programs,
    FitnessRpgWeightPlanning: planning } = app;
  state.setProfile(state.createDefaultProfile({ name: "Draco", goalId: "affinement-silhouette" }));
  state.getWeekKeys = () => ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"];
  state.todayKey = () => "2026-11-30";
  const sport = state.updateSportProfile({
    level: "intermediate", sessionsPerWeek: 5, preferredDuration: 10, equipment: [],
    trainingProfile: { activity: "regular", noImpact: true, availableDays: ["mon", "tue", "wed", "thu", "sat"] }
  });
  assert.equal(hero.saveSettings("affinement-silhouette", sport), true);
  assert.equal(state.profile.heroPlanning.programId, "dragon-disciple");
  assert.equal(state.getRecommendedProgram().id, "dragon-apprenti"); // Progression standard : inchangée.
  assert.equal(state.isGoalProgramComplete("dragon-apprenti"), false);
  hero.saveSettings("perte-poids", sport);
  assert.equal(state.profile.heroPlanning.programId, "dragon-disciple");
  assert.equal(state.getActiveProgramId(), "dragon-disciple");
  state.setActiveProgramId("dragon-apprenti");
  hero.saveSettings("perte-poids", sport);
  assert.equal(state.profile.heroPlanning.programId, "dragon-disciple");
  const isDragonPath = (goal) => state.getGoalPaths(goal).some((entry) => entry.name === "La Ceinture du Dragon");
  for (const goal of ["affinement-silhouette", "perte-poids", "gainage"]) assert.ok(isDragonPath(goal));
  app.FitnessRpgCamp.migrate(state.profile).claims[JSON.stringify(["campaign", "dragon-apprenti"])] = true;
  hero.saveSettings("affinement-silhouette", sport);
  const id = "dragon-disciple";
  assert.equal(state.profile.heroPlanning.programId, id);
  const workout = programs.getProgramDay(id, 3, 3);
  assert.ok(hero.saveRecovery("ready"));
  const adapted = hero.adaptWorkout(id, workout);
  assert.ok(adapted.exercises.length);
  assert.ok(adapted.exercises[0].phase === "Échauffement");
  assert.ok(adapted.exercises.reduce((total, item) => total + 5 + item.amount * planning.secondsPerUnit(item.unit), 0) <= 600);
  assert.ok(adapted.exercises.every(({ exerciseId }) => !["dragon_pallof_press", "dragon_band_chop", "dead_bug_simplified"].includes(exerciseId)));
  const summary = {}, grid = {}, optional = {};
  assert.equal(hero.render(summary, grid, optional), true);
  assert.match(optional.innerHTML, /Souffle du Dragon/);
  assert.match(optional.innerHTML, /Souplesse du Dragon/);
  assert.match(grid.innerHTML, /data-day="1"/);
  assert.ok(hero.saveRecovery("rest"));
  programs.showMessage = () => {};
  assert.equal(hero.allowWorkout(id, workout), false);
  state.updateSportProfile({ trainingProfile: { medicalRestriction: true } });
  assert.equal(hero.adaptWorkout(id, workout).restricted, true);
});

test("le complément d’endurance est comptabilisé une fois et les mesures partagent les historiques existants", () => {
  const records = new Map();
  const app = boot(integrated, records);
  const { FitnessRpgState: state, FitnessRpgPrograms: programs, FitnessRpgDragon: dragon,
    FitnessRpgWeightPlanning: planning, FitnessRpgBackup: backup, FitnessRpgRender: render } = app;
  const id = "dragon-apprenti";
  state.setProfile(state.createDefaultProfile({ name: "Draco" }));
  render.renderAll = () => {};
  render.renderProgramDetail = () => {};
  render.showModal = () => {};
  const finish = (day) => {
    state.startProgramSession(id, day, 1);
    programs.getActiveProgramWorkout().exercises.forEach(({ exerciseId }, index) =>
      state.completeProgramSessionExercise(`${index}-${exerciseId}`));
    programs.finishProgramSession();
  };
  finish(4);
  const today = state.todayKey();
  assert.equal(planning.recordedDays().get(today), 7);
  const { journal, totalXp, camp } = state.getProfile();
  const gold = camp.gold;
  finish(4);
  finish(5);
  assert.equal(planning.recordedDays().get(today), 7);
  assert.equal(state.getProfile().totalXp, totalXp + 10);
  assert.equal(state.getProfile().camp.gold, gold + 5);
  assert.equal(state.getProfile().journal.length, journal.length + 1);
  assert.equal(programs.isProgramBossUnlocked(id, 1), false);
  state.addWeight(72.5, today);
  state.profile.weightWaist = { "2026-05-01": 86 };
  assert.ok(dragon.saveMeasures({ waist: 84.4, navel: 90, hips: 96, plank: 30, position: "wall" }));
  assert.ok(!dragon.saveMeasures({ waist: -4, hips: 100 }));
  assert.deepEqual(JSON.parse(JSON.stringify(state.profile.weightWaist)), { "2026-05-01": 86, [today]: 84.4 });
  assert.equal(dragon.series().weight.at(-1).value, 72.5);
  assert.equal(dragon.series().plank.at(-1).value, 30);
  assert.equal(dragon.series().navel.at(-1).value, 90);
  assert.match(dragon.programHtml(id), /Endurance par semaine/);
  finish(1);
  assert.equal(dragon.reviews(id, dragon.series())[0].count, 1);
  const saved = backup.buildBackup();
  assert.equal(backup.validateBackupObject(saved).errors.length, 0);
  const loaded = boot(integrated, records);
  loaded.FitnessRpgState.loadProfile();
  assert.equal(loaded.FitnessRpgDragon.series().hips.at(-1).value, 96);
  assert.equal(loaded.FitnessRpgDragon.series().weight.at(-1).value, 72.5);
});

test("les choix du planning donnent accès aux exercices Dragon selon le niveau, la priorité et les contraintes", () => {
  const app = boot(integrated);
  const { FitnessRpgHeroPlanning: hero, FitnessRpgGoalRules: rules } = app;
  const idsFor = (focus, sport) =>
    Array.from(hero.compatibleComplements(rules.getRule(focus, sport.level), sport), (exercise) => exercise.id);
  const beginner = { level: "beginner", equipment: [], trainingProfile: { activity: "regular", noImpact: true } };
  const introductory = idsFor("posture-stabilite", beginner);
  assert.ok(introductory.includes("dragon_mermaid"));
  assert.ok(!introductory.includes("dragon_wall_plank"));
  assert.ok(!introductory.includes("dragon_pallof_press"));
  assert.ok(!idsFor("endurance", beginner).includes("dragon_mermaid"));

  const advanced = { ...beginner, level: "advanced", equipment: ["wall", "resistance-band", "dumbbells"] };
  const options = idsFor("affinement-silhouette", advanced);
  for (const id of ["dragon_pallof_press", "dragon_wall_plank", "dragon_suitcase_carry"]) assert.ok(options.includes(id));
  assert.ok(!idsFor("affinement-silhouette", { ...advanced, smallSpace: true }).includes("dragon_suitcase_carry"));
  assert.ok(!idsFor("posture-stabilite", { ...advanced, trainingProfile: { limitations: ["shoulders"] } }).includes("dragon_mermaid"));
  assert.deepEqual(idsFor("posture-stabilite", { ...advanced, trainingProfile: { medicalRestriction: true } }), []);
});

test("la variante Dragon conserve la dose et affiche sa consigne dans une séance personnalisée existante", () => {
  const app = boot(integrated);
  const { FitnessRpgState: state, FitnessRpgHeroPlanning: hero, FitnessRpgExerciseAdaptation: adaptation } = app;
  state.setProfile(state.createDefaultProfile({ name: "Draco", goalId: "gainage" }));
  const sport = state.updateSportProfile({
    level: "beginner", preferredDuration: 10, equipment: ["wall"],
    trainingProfile: { activity: "regular", limitations: ["knees"] }
  });
  assert.equal(hero.saveSettings("posture-stabilite", sport), true);
  const source = { exerciseId: "knee_plank", unit: "sec", amount: 20, cue: "Pose les genoux au sol." };
  const resolved = adaptation.resolveMovement(source, sport);
  assert.equal(resolved.status, "replace");
  assert.equal(resolved.item.exerciseId, "dragon_wall_plank");
  assert.equal(resolved.item.amount, 20);
  assert.equal(resolved.item.unit, "sec");
  assert.match(resolved.item.cue, /mur/);
  assert.equal(source.exerciseId, "knee_plank");
  assert.equal(adaptation.resolveMovement(source, { ...sport, equipment: [] }).status, "skip");
  assert.equal(adaptation.resolveMovement(source, sport, { paused: ["dragon_wall_plank"] }).status, "skip");
  const planned = hero.adaptWorkout(state.profile.heroPlanning.programId, { exercises: [source] });
  assert.equal(planned.exercises[0].exerciseId, "dragon_wall_plank");
});

test("dix minutes conservent les deux tours prévus et les trois validations personnalisées ouvrent le boss", () => {
  const { FitnessRpgState: state, FitnessRpgHeroPlanning: hero, FitnessRpgPrograms: programs,
    FitnessRpgRender: render } = boot(integrated);
  const id = "dragon-apprenti", week = 3;
  state.setProfile(state.createDefaultProfile({ name: "Draco", goalId: "affinement-silhouette" }));
  const sport = state.updateSportProfile({ level: "beginner", preferredDuration: 10,
    trainingProfile: { activity: "regular", noImpact: true } });
  hero.saveSettings("affinement-silhouette", sport);
  const day = programs.getProgramDay(id, 1, week);
  hero.saveRecovery("tired");
  assert.ok(hero.adaptWorkout(id, day).exercises.every((item) => !item.phase.includes("Cycle 2")));
  hero.saveRecovery("ready");
  render.renderAll = render.renderProgramDetail = render.showModal = () => {};
  const finish = (number) => {
    const session = state.startProgramSession(id, number, week);
    assert.ok(session.heroPlanningWorkout);
    const exercises = programs.getActiveProgramWorkout(session).exercises;
    assert.deepEqual(Array.from(new Set(exercises.map((item) => item.phase))),
      ["Échauffement", "Circuit · Cycle 1", "Circuit · Cycle 2", "Retour au calme"]);
    exercises.forEach((item, index) => state.completeProgramSessionExercise(`${index}-${item.exerciseId}`));
    programs.finishProgramSession();
  };
  finish(1);
  finish(2);
  assert.equal(programs.isProgramBossUnlocked(id, week), false);
  const xp = state.profile.totalXp, gold = state.profile.camp.gold;
  finish(2);
  assert.equal(state.profile.totalXp, xp);
  assert.equal(state.profile.camp.gold, gold);
  assert.equal(programs.isProgramBossUnlocked(id, week), false);
  finish(3);
  assert.equal(programs.isProgramBossUnlocked(id, week), true);
  assert.equal(programs.isProgramBossUnlocked(id, week + 1), false);
});

test("une Danse standard commencée en V7.1.3 retrouve les mêmes pauses et cases cochées", () => {
  const records = new Map(), id = "dragon-apprenti";
  const { FitnessRpgState: state } = boot(integrated, records);
  state.setProfile(state.createDefaultProfile({ name: "Draco" }));
  const session = state.startProgramSession(id, 1, 1);
  session.workoutRevision = "dragon-1";
  state.completeProgramSessionExercise("3-slow_breathing");
  const restored = boot(integrated, records);
  restored.FitnessRpgState.loadProfile();
  const saved = restored.FitnessRpgState.loadActiveProgramSession();
  assert.ok(saved.completedExerciseKeys.includes("3-slow_breathing"));
  const work = restored.FitnessRpgPrograms.getActiveProgramWorkout(saved);
  const circuit = work.exercises.filter((item) => item.phase.includes("Cycle"));
  assert.deepEqual(Array.from(circuit, (item) => [item.exerciseId, item.amount]), [
    ["march_on_spot", 30], ["slow_breathing", 45], ["step_touch", 30], ["slow_breathing", 45],
    ["dragon_knee_pull", 30], ["slow_breathing", 45], ["march_on_spot", 30]
  ]);
  restored.FitnessRpgState.clearActiveProgramSession();
  const fresh = restored.FitnessRpgPrograms.getProgramDay(id, 1, 1);
  assert.equal(fresh.exercises.filter((item) => item.phase.includes("Cycle") && item.exerciseId === "slow_breathing").length, 1);
});

test("les 120 séances se restaurent en mode debout et les 24 semaines valident leurs trois essentielles personnalisées", () => {
  for (const [rank, id] of ["dragon-apprenti", "dragon-disciple", "dragon-maitre"].entries()) {
    const records = new Map(), app = boot(integrated, records);
    const { FitnessRpgState: state, FitnessRpgPrograms: programs, FitnessRpgHeroPlanning: hero,
      FitnessRpgRender: render, FitnessRpgCamp: camp, FitnessRpgData: data } = app;
    state.setProfile(state.createDefaultProfile({ name: "Recette", goalId: "affinement-silhouette" }));
    state.profile.dragonStanding = true;
    const sport = state.updateSportProfile({ level: ["beginner", "intermediate", "advanced"][rank],
      preferredDuration: 10, equipment: ["wall", "resistance-band", "dumbbells"],
      trainingProfile: { activity: "regular", noImpact: true } });
    for (const previous of app.FitnessRpgDragon.levels.slice(0, rank)) {
      camp.migrate(state.profile).claims[JSON.stringify(["campaign", previous])] = true;
    }
    hero.saveSettings("affinement-silhouette", sport);
    hero.saveRecovery("ready");
    render.renderAll = render.renderProgramDetail = render.showModal = () => {};
    for (let week = 1; week <= 8; week++) {
      const finish = (day) => {
        const session = state.startProgramSession(id, day, week, day >= 4 ? { planningSource: "hero-optional" } : {});
        assert.ok(session.heroPlanningWorkout);
        const exercises = programs.getActiveProgramWorkout(session).exercises;
        assert.ok(exercises.length);
        for (const item of exercises) {
          assert.ok(!["dead_bug_simplified", "side_plank_knees", "bird_dog"].includes(item.exerciseId));
          const images = data.getExerciseById(item.exerciseId).images;
          assert.ok((images.homme || images.male) && (images.femme || images.female));
        }
        state.completeProgramSessionExercise(`0-${exercises[0].exerciseId}`);
        const reload = boot(integrated, records);
        reload.FitnessRpgState.loadProfile();
        const restored = reload.FitnessRpgState.loadActiveProgramSession();
        assert.equal(JSON.stringify(reload.FitnessRpgPrograms.getActiveProgramWorkout(restored).exercises), JSON.stringify(exercises));
        assert.ok(restored.completedExerciseKeys.includes(`0-${exercises[0].exerciseId}`));
        exercises.forEach((item, index) => state.completeProgramSessionExercise(`${index}-${item.exerciseId}`));
        programs.finishProgramSession();
        assert.equal(state.getActiveProgramSession(), null);
      };
      finish(4); finish(5);
      assert.equal(programs.isProgramBossUnlocked(id, week), false);
      finish(1); finish(2);
      assert.equal(programs.isProgramBossUnlocked(id, week), false);
      finish(3);
      assert.equal(programs.isProgramBossUnlocked(id, week), true);
    }
  }
});

test("les trois badges ont une image propre et le Brassard des Écailles s’achète une seule fois puis se restaure", () => {
  const records = new Map(), app = boot(integrated, records);
  const { FitnessRpgData: data, FitnessRpgState: state, FitnessRpgCamp: camp } = app;
  const paths = app.FitnessRpgDragon.levels.map(id => data.badges.find(badge => badge.id === id + "-vaincu").image);
  assert.equal(new Set(paths).size, 3);
  for (const file of paths) {
    assert.equal(readFileSync(path.join(root, file)).toString("ascii", 8, 12), "WEBP");
  }
  state.setProfile(state.createDefaultProfile({ name: "Recette", gender: "femme" }));
  camp.migrate(state.profile).gold = 119;
  const id = "dragon-scales-arm";
  camp.mutate("buy", id);
  assert.equal(state.profile.camp.owned.includes(id), false);
  state.profile.camp.gold = 120;
  assert.match(camp.mutate("buy", id), /inventaire/);
  assert.equal(state.profile.camp.gold, 0);
  camp.mutate("buy", id);
  assert.equal(state.profile.camp.owned.filter(item => item === id).length, 1);
  assert.match(camp.mutate("equip", id), /Équipé/);
  assert.match(camp.avatar("Héroïne"), /camp-avatar--dragon-scales/);
  const reload = boot(integrated, records);
  reload.FitnessRpgState.loadProfile();
  assert.ok(reload.FitnessRpgCamp.hasValidSave(reload.FitnessRpgState.profile.camp));
  assert.equal(reload.FitnessRpgState.profile.camp.equipped.arm, id);
});
