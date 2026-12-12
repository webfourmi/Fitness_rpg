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
    "program-champion-arenes", "rewards", "state", "camp", "progress", "render", "programs", "exercise-adaptation",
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
  const html = p.profileHtml(state.getSportProfile());
  assert.match(html, /Condition physique/);
  assert.match(html, /Objectif secondaire/);
  assert.match(html, /value="dragon_knee_clap"/);
  assert.equal(p.normalize(null).intensity, "normal");
  assert.equal(p.normalize({ optionalCount: 7 }).optionalCount, 2);
});

module.exports = { boot, plain };
