"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const storage = new Map();
const localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: key => storage.delete(key)
};
const window = { addEventListener() {}, setTimeout() {}, alert() {} };
const document = { readyState: "loading", addEventListener() {}, querySelector: () => null };
const context = vm.createContext({ window, console, document, localStorage, structuredClone, Intl, Blob });
for (const name of ["config", "data", "dragon-exercises", "dragon-program", "program-forge-exercises", "program-forge",
  "program-champion-arenes", "rewards", "state", "camp", "progress", "render", "programs", "exercise-adaptation",
  "goal-rules", "sport", "weight-planning", "adaptive-coach", "hero-planning", "dragon-tools"]) {
  const file = `app-${name}.js`;
  vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
}

const { FitnessRpgState: state, FitnessRpgPrograms: programs, FitnessRpgCamp: camp,
  FitnessRpgHeroPlanning: hero, FitnessRpgWeightPlanning: planning, FitnessRpgDragon: dragon } = window;

function measure(exercises, dayNumber) {
  const duration = { work: 0, pause: 0, preparation: 0 };
  const cycles = new Set();
  let enduranceIndex = 0;
  for (const item of exercises) {
    const rate = planning.secondsPerUnit(item.unit);
    assert.ok(rate > 0, item.unit);
    const seconds = item.amount * rate;
    const phase = programs.parseProgramPhase(item.phase);
    // Le deuxième intervalle du Souffle est la récupération, même après substitution.
    const walkingBreak = dayNumber === 4 && item.phase === "Endurance" && ++enduranceIndex === 2;
    const recovery = item.exerciseId === "slow_breathing" || walkingBreak;
    if (["warmup", "cooldown"].includes(phase.type)) duration.preparation += seconds;
    else if (recovery) duration.pause += seconds;
    else {
      duration.work += seconds;
      const match = item.phase.match(/Cycle (\d+)/);
      if (match) cycles.add(match[1]);
    }
  }
  if (dayNumber === 4) assert.equal(enduranceIndex, 3);
  return { ...duration, cycles: cycles.size };
}

const scenarios = [null, 10, 30];
const profileLevels = ["beginner", "intermediate", "advanced"];
const rows = [];

for (const [rank, programId] of dragon.levels.entries()) {
  const weeks = programs.getProgramWeeks(programId);
  assert.equal(weeks.length, 8);
  for (const minutes of scenarios) {
    state.setProfile(state.createDefaultProfile({ name: "Audit", goalId: "affinement-silhouette" }));
    const sport = state.updateSportProfile({
      level: profileLevels[rank], preferredDuration: minutes ?? 30,
      equipment: rank === 0 ? [] : ["wall", "mat", "resistance-band", ...(rank === 2 ? ["dumbbells"] : [])],
      trainingProfile: { activity: "regular", noImpact: true }
    });
    if (minutes === null) state.getProfile().planningMode = "standard";
    else {
      for (const previous of dragon.levels.slice(0, rank)) {
        camp.migrate(state.getProfile()).claims[JSON.stringify(["campaign", previous])] = true;
      }
      assert.equal(hero.saveSettings("affinement-silhouette", sport), true);
      assert.equal(state.getProfile().heroPlanning.programId, programId);
      assert.equal(hero.saveRecovery("ready"), true);
    }

    for (const { week, days } of weeks) {
      assert.equal(days.length, 5);
      const workouts = days.map(day => ({ number: day.day, title: day.title,
        start: () => state.startProgramSession(programId, day.day, week, day.optional ? { planningSource: "hero-optional" } : {}) }));
      const boss = programs.getProgramBoss(programId, week);
      workouts.push({ number: 0, title: boss.title, start: () => state.startProgramBossSession(programId, week, "indoor") });
      for (const workout of workouts) {
        const session = workout.start();
        assert.ok(session);
        assert.equal(Boolean(session.heroPlanningWorkout), minutes !== null);
        const { exercises } = programs.getActiveProgramWorkout(session);
        assert.ok(exercises.length > 0);
        const duration = measure(exercises, workout.number);
        if (minutes !== null) {
          const estimated = duration.work + duration.pause + duration.preparation + exercises.length * 5;
          assert.ok(estimated <= session.adaptation.estimatedDurationMinutes * 60 + 0.001);
        }
        rows.push({ rank, week, number: workout.number, title: workout.title, minutes, ...duration });
        state.clearActiveProgramSession();
      }
    }
  }
}

assert.equal(rows.length, 432);
assert.equal(new Set(rows.map(({ rank, week, number, minutes }) => [rank, week, number, minutes].join("/"))).size, rows.length);
process.stdout.write(JSON.stringify(rows, null, 2) + "\n");
