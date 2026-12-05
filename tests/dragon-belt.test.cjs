const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");

function boot() {
  const window = {};
  const context = vm.createContext({ window, console, document: { addEventListener() {} } });
  for (const name of ["config", "data", "dragon-exercises", "dragon-program", "program-forge-exercises", "program-forge", "program-champion-arenes"]) {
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
