const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");

function boot(extra = [], records = new Map()) {
  const localStorage = {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, String(value)),
    removeItem: (key) => records.delete(key)
  };
  const window = { addEventListener() {}, setTimeout() {}, alert() {} };
  const document = { addEventListener() {}, querySelector: () => null };
  const context = vm.createContext({ window, console, document, localStorage, structuredClone, Intl });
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
      assert.ok(bytes.length < 30_000, file);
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
