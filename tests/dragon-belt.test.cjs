const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");

function boot() {
  const window = {};
  const context = vm.createContext({ window, console, document: { addEventListener() {} } });
  for (const name of ["config", "data", "dragon-exercises", "program-forge-exercises", "program-forge", "program-champion-arenes"]) {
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
