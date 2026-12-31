const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function boot() {
  const storage = new Map();
  const localStorage = {
    get length() { return storage.size; },
    key: (index) => [...storage.keys()][index],
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key)
  };
  const window = { setTimeout() {} };
  const document = { readyState: "loading", addEventListener() {}, querySelector: () => null };
  const context = vm.createContext({ window, document, localStorage, console, structuredClone, Blob });
  for (const file of ["app-config.js", "app-data.js", "app-camp.js", "app-state.js", "app-render.js", "app-programs.js", "app-exercise-adaptation.js", "app-goal-rules.js", "app-sport.js", "app-weight-planning.js", "app-adaptive-coach.js", "app-hero-planning.js", "app-weight-dashboard.js", "app-backup.js"]) {
    vm.runInContext(readFileSync(join(__dirname, "..", file), "utf8"), context, { filename: file });
  }
  const state = window.FitnessRpgState;
  state.setProfile(state.createDefaultProfile({ name: "Test", gender: "femme", goalId: "perte-poids" }));
  state.setGoal("perte-poids");
  state.getProfile().weightPlanningEnabled = true;
  state.updateSportProfile({ level: "beginner", preferredDuration: 5, equipment: ["chair", "wall"], trainingProfile: { activity: "inactive", ageGroup: "65+" } });
  return { state, plan: window.FitnessRpgWeightPlanning, programs: window.FitnessRpgPrograms, coach: window.FitnessRpgAdaptiveCoach, dashboard: window.FitnessRpgWeightDashboard, backup: window.FitnessRpgBackup, hero: window.FitnessRpgHeroPlanning, rules: window.FitnessRpgGoalRules };
}

test("le parcours historique utilise le calendrier commun de trois essentielles, deux compléments et deux repos", () => {
  const {plan,programs,state}=boot();
  state.todayKey=()=>state.getWeekKeys()[0];
  const summary={},grid={};
  assert.equal(plan.render(summary,grid),true);
  assert.equal((grid.innerHTML.match(/Essentielle ·/g)||[]).length,3);
  assert.equal((grid.innerHTML.match(/Complément facultatif ·/g)||[]).length,2);
  assert.match(summary.innerHTML,/Après les séances essentielles/);
  assert.equal((grid.innerHTML.match(/<h2>Repos<\/h2>/g)||[]).length,1);
  assert.equal((grid.innerHTML.match(/<h2>Boss ou repos<\/h2>/g)||[]).length,1);
  const identity=m=>JSON.stringify(m.days.map(d=>d.sessions.map(s=>[s.programId,s.weekNumber,s.dayNumber,s.source])));
  assert.equal(identity(programs.getPlanningCalendar({personalized:true})),identity(programs.getPlanningCalendar({personalized:false})));
});

test("une séance personnalisée respecte le temps déclaré et survit au rechargement", () => {
  const { state, plan, programs } = boot();
  const source = programs.getProgramDay("eveil-heros", 3, 1);
  const before = JSON.stringify(source);
  const planned = plan.adaptWorkout("eveil-heros", source, { dayNumber: 3 });
  assert.ok(planned.exercises.length > 0);
  const seconds = planned.exercises.reduce((total, item) => total + 10
    + item.amount * (item.unit === "min" ? 60 : item.unit === "répétitions" ? 4 : 1), 0);
  assert.ok(seconds <= 300);
  assert.equal(JSON.stringify(source), before);
  const session = state.startProgramSession("eveil-heros", 3, 1);
  assert.equal(session.weightPlanningWorkout, true);
  assert.equal(JSON.stringify(state.loadActiveProgramSession().adaptedExercises), JSON.stringify(planned.exercises));
  state.updateSportProfile({ trainingProfile: { medicalRestriction: true } });
  assert.equal(plan.adaptWorkout("eveil-heros", source).restricted, true);
  assert.deepEqual(JSON.parse(JSON.stringify(state.getActiveProgramSession().adaptedExercises)), JSON.parse(JSON.stringify(planned.exercises)));
});

test("la campagne suivante nécessite les séances et les boss précédents", () => {
  const { state, plan, programs } = boot();
  function recordCampaign(id, bosses) {
    for (const { week, days } of programs.getProgramWeeks(id)) {
      for (const day of days.filter((day) => !day.optional)) {
        state.addTrainingEntry({ id: `${id}:${week}:${day.day}`, type: "program", programId: id, weekNumber: week, dayNumber: day.day });
      }
      if (bosses) state.addTrainingEntry({ id: `${id}:boss:${week}`, type: "program-boss", programId: id, weekNumber: week });
    }
  }
  recordCampaign("eveil-heros", false);
  assert.equal(plan.currentStage().id, "eveil-heros");
  recordCampaign("eveil-heros", true);
  assert.equal(plan.currentStage().id, "marche-aventurier");
  recordCampaign("marche-aventurier", true);
  assert.equal(plan.currentStage().id, "coeur-dragon");
});

test("l’endurance est rapprochée par date et activité, et une ressaisie remplace le total", () => {
  const { state, plan } = boot();
  const today = state.todayKey();
  state.addTrainingEntry({ id: "walk", exerciseId: "walk", amount: 15, unit: "min" });
  state.addTrainingEntry({ id: "guided", type: "program", enduranceByActivity: { walk: 5, bike: 0, other: 2 } });
  assert.equal(plan.saveActivity(today, "walk", 20), true);
  assert.equal(plan.saveActivity(today, "walk", 20), true);
  assert.equal(plan.saveActivity(today, "bike", 12), true);
  assert.equal(plan.recordedMinutes(), 34);
  assert.equal(plan.saveActivity(today, "walk", 30), true);
  state.loadProfile();
  assert.equal(plan.recordedMinutes(), 44);
  assert.equal(plan.saveActivity(today, "walk", -5), false);
});

test("deux bilans faciles comparables proposent une progression soumise à accord", () => {
  const { state, plan, coach } = boot();
  const draft = { programId: "marche-aventurier", type: "program" };
  const easy = { effort: 3, pain: "none", fatigue: "low", recovery: "good" };
  assert.equal(coach.record({ ...draft, sourceSessionId: "one" }, easy).result, "hold");
  assert.equal(coach.record({ ...draft, sourceSessionId: "two" }, easy).result, "offer");
  assert.equal(coach.adjustment(draft.programId, draft.type).increase, false);
  assert.equal(coach.choose("declined"), true);
  assert.equal(coach.adjustment(draft.programId, draft.type).increase, false);
  coach.record({ ...draft, sourceSessionId: "three" }, easy);
  coach.record({ ...draft, sourceSessionId: "four" }, easy);
  assert.equal(coach.choose("accepted"), true);
  state.updateSportProfile({ preferredDuration: 20, trainingProfile: { activity: "regular" } });
  state.loadProfile();
  const workout = { exercises: [{ exerciseId: "walk", amount: 5, unit: "min" }, { exerciseId: "slow_breathing", amount: 1, unit: "min" }] };
  const adjusted = plan.adaptWorkout(draft.programId, workout);
  assert.equal(adjusted.exercises[0].amount, 5.5);
  assert.equal(adjusted.exercises[1].amount, 1);
  state.startProgramSession(draft.programId, 1, 1);
  assert.equal(coach.adjustment(draft.programId, draft.type).increase, false);
  assert.equal(state.loadActiveProgramSession().adaptedExercises[0].amount, 5.5);
});

test("fatigue réduit la dose, douleur suspend le mouvement, le signal d’alerte bloque le parcours", () => {
  const { state, plan, coach } = boot();
  const draft = { programId: "eveil-heros", type: "program", exercises: [{ exerciseId: "chair_squat" }] };
  const workout = { exercises: [{ exerciseId: "chair_squat", amount: 6, unit: "répétitions" }, { exerciseId: "march_on_spot", amount: 1, unit: "min" }] };
  assert.equal(coach.record({ ...draft, sourceSessionId: "fatigue" }, { effort: 9 }).result, "reduce");
  assert.equal(plan.adaptWorkout(draft.programId, workout).minutes, 3.75);
  assert.equal(coach.record({ ...draft, sourceSessionId: "pain" }, { effort: 3, pain: "significant", exerciseId: "chair_squat" }).result, "pause");
  assert.equal(plan.adaptWorkout(draft.programId, workout).exercises.some((item) => item.exerciseId === "chair_squat"), false);
  assert.equal(coach.record({ ...draft, sourceSessionId: "alert" }, { alert: true, pain: "significant" }).result, "urgent");
  state.loadProfile();
  assert.equal(plan.adaptWorkout(draft.programId, workout).restricted, true);
  assert.match(coach.planningHtml(), /15 ou le 112/);
  assert.equal(state.getProfile().totalXp, 0);
});

test("le suivi fonctionne sans mesures et le crédit endurance survit à un aller-retour de sauvegarde", () => {
  const { state, plan, dashboard, backup } = boot();
  const dates = state.getWeekKeys();
  state.todayKey = () => dates[6];
  assert.doesNotMatch(dashboard.html(), /Mesures facultatives/);
  assert.equal(plan.saveActivity(dates[0], "walk", 18), true);
  assert.equal(plan.saveActivity(dates[1], "bike", 12), true);
  assert.equal(dashboard.stats().endurance, 30);
  assert.equal(dashboard.stats().active, 2);
  assert.equal(dashboard.claim("weight-traveler"), true);
  const balance = state.getProfile().camp.gold;
  assert.equal(dashboard.claim("weight-traveler"), false);
  assert.equal(state.getProfile().totalXp, 20);
  assert.equal(balance, 10);
  assert.equal(state.getAllEntries().length, 0);
  const persisted = backup.validateBackupObject(JSON.parse(JSON.stringify(backup.buildBackup())));
  assert.equal(persisted.valid, true, persisted.errors.join(", "));
  backup.applyRecordsTransaction(persisted.records);
  state.loadProfile();
  assert.equal(dashboard.claim("weight-traveler"), false);
  assert.equal(state.getProfile().camp.owned.filter((id) => id === "weight-traveler").length, 1);
  assert.equal(state.getJournal().filter((item) => item.type === "weight-milestone").length, 1);
});

test("le renforcement compte des jours distincts et le repos déclaré ne se cumule pas avec un entraînement", () => {
  const { state, dashboard } = boot();
  const dates = state.getWeekKeys();
  const log = (id, date) => state.addTrainingEntry({ id, date, type: "program", weightStrength: true, weightVariant: true });
  log("a", dates[0]);
  log("b", dates[0]);
  assert.equal(dashboard.stats().strength, 1);
  assert.equal(dashboard.claim("weight-strength"), false);
  log("c", dates[2]);
  assert.equal(dashboard.stats().strength, 2);
  assert.equal(dashboard.claim("weight-strength"), true);
  state.getProfile().weightRest = { [dates[0]]: true, [dates[1]]: true };
  assert.equal(dashboard.stats().rest, 1);
  assert.equal(dashboard.claim("weight-rest"), true);
  assert.equal(dashboard.claim("weight-phoenix"), false);
  assert.equal(dashboard.stats().usedVariant, true);
});

test("les priorités et les trois niveaux laissent le programme principal intact", () => {
  const { state, hero, rules } = boot();
  state.todayKey = () => state.getWeekKeys()[0];
  state.setActiveProgramId("marche-aventurier");
  state.updateSportProfile({ preferredDuration: 10, sessionsPerWeek: 5, trainingProfile: { activity: "regular" } });
  for (const focus of rules.goalIds) {
    state.getProfile().heroPlanning = { goalId: state.getGoalId(), focus };
    for (const level of ["beginner", "intermediate", "advanced"]) {
      state.updateSportProfile({ level });
      const summary = {};
      const grid = {};
      assert.equal(hero.render(summary, grid), true);
      assert.match(grid.innerHTML, /Marche de l’aventurier/);
      assert.equal((grid.innerHTML.match(/Essentielle ·/g) || []).length, 3);
      assert.equal((grid.innerHTML.match(/Complément facultatif/g) || []).length, 2);
      assert.match(summary.innerHTML, /Après les séances essentielles/);
      assert.equal(state.getActiveProgramId(), "marche-aventurier");
    }
  }
});

test("les jours indisponibles sont évités et le changement d’objectif conserve la séance adaptée", () => {
  const { state, hero } = boot();
  state.todayKey = () => state.getWeekKeys()[0];
  state.setActiveProgramId("marche-aventurier");
  state.getProfile().heroPlanning = { goalId: state.getGoalId(), focus: "endurance" };
  state.updateSportProfile({ preferredDuration: 7, trainingProfile: { activity: "regular", availableDays: ["wed", "fri"] } });
  const slots = hero.sessionSlots(state.getSportProfile());
  assert.equal(slots.essentials.join(","), "2,4");
  const grid = {};
  assert.equal(hero.render({}, grid), true);
  assert.equal((grid.innerHTML.match(/Essentielle ·/g) || []).length, 2);
  const session = state.startProgramSession("marche-aventurier", 1, 1);
  assert.equal(session.heroPlanningWorkout, true);
  assert.ok(session.adaptedExercises.length);
  const originalDose = JSON.stringify(session.adaptedExercises);
  state.setGoal("cardio");
  assert.equal(hero.render({}, {}), false);
  state.loadProfile();
  assert.equal(JSON.stringify(state.loadActiveProgramSession().adaptedExercises), originalDose);
});

test("les restrictions et le matériel filtrent les compléments", () => {
  const { state, hero, rules } = boot();
  const sport = { level: "beginner", equipment: ["chair"], trainingProfile: { limitations: [] } };
  const rule = rules.getRule("force", "beginner");
  assert.ok(hero.compatibleComplements(rule, sport).some((item) => item.id === "chair_squat"));
  assert.equal(hero.compatibleComplements(rule, { ...sport, equipment: [] }).some((item) => item.id === "chair_squat"), false);
  state.setActiveProgramId("eveil-heros");
  state.getProfile().heroPlanning = { goalId: state.getGoalId(), focus: "force" };
  state.updateSportProfile({ trainingProfile: { medicalRestriction: true } });
  assert.equal(hero.adaptWorkout("eveil-heros", { exercises: [] }).restricted, true);
});

test("les compléments standard gardent leur identité et sont adaptés aux restrictions", () => {
  const { state, hero, programs } = boot();
  const sport = state.updateSportProfile({level:"intermediate",preferredDuration:12,smallSpace:true,
    trainingProfile:{activity:"regular",limitations:["balance"]}});
  assert.equal(hero.saveSettings("endurance",sport),true);
  state.getProfile().heroPlanning.programId="coeur-dragon";
  const a=programs.getPlanningCalendar({personalized:false}), b=programs.getPlanningCalendar({personalized:true});
  const identity=m=>JSON.stringify(m.optional.map(s=>[s.programId,s.weekNumber,s.dayNumber,s.source]));
  assert.equal(identity(a),identity(b));
  assert.equal(b.optional.length,2);
  assert.equal(b.optional[0].programId,"coeur-dragon");
  assert.equal(b.optional[0].dayNumber,4);
  const other=b.optional[1];
  assert.notEqual(other.dayNumber,b.optional[0].dayNumber);
  assert.equal(other.programId,"coeur-dragon"); // Les deux compléments natifs restent en place.
  const result=hero.adaptWorkout(other.programId,other.workout,{planningSource:other.source,weekNumber:other.weekNumber});
  assert.ok(result && Array.isArray(result.exercises));
  assert.ok(result.minutes<=12);
});

test("la récupération est confirmée avant le départ, peut reporter et allège la séance", () => {
  const { state, hero, programs } = boot();
  programs.showMessage = () => {};
  state.setActiveProgramId("marche-aventurier");
  state.getProfile().heroPlanning = { goalId: state.getGoalId(), focus: "endurance" };
  const workout = { exercises: [{ exerciseId: "slow_walk", amount: 5, unit: "min" }] };
  assert.equal(hero.allowWorkout("marche-aventurier", workout), false);
  assert.equal(hero.saveRecovery("rest"), true);
  assert.equal(hero.allowWorkout("marche-aventurier", workout), false);
  assert.equal(hero.saveRecovery("tired"), true);
  state.loadProfile();
  assert.equal(hero.allowWorkout("marche-aventurier", workout), true);
  assert.equal(hero.adaptWorkout("marche-aventurier", workout).minutes, 3.75);
  state.todayKey = () => "2099-01-01";
  assert.equal(hero.allowWorkout("marche-aventurier", workout), false);
});

test("la progression de La Voie du Héros exige deux bilans du même objectif et un accord", () => {
  const { state, hero, coach } = boot();
  state.setActiveProgramId("marche-aventurier");
  state.getProfile().heroPlanning = { goalId: state.getGoalId(), focus: "endurance" };
  state.updateSportProfile({ preferredDuration: 15, trainingProfile: { activity: "regular" } });
  hero.saveRecovery("ready");
  const draft = { programId: "marche-aventurier", type: "program", heroPlanningFocus: "endurance", heroProgressionAllowed: true };
  const easy = { effort: 3, pain: "none", fatigue: "low", recovery: "good" };
  const workout = { exercises: [{ exerciseId: "walk", amount: 5, unit: "min" }] };
  assert.equal(coach.record({ ...draft, sourceSessionId: "a", heroPlanningFocus: "force" }, easy).result, "hold");
  assert.equal(coach.record({ ...draft, sourceSessionId: "b" }, easy).result, "hold");
  assert.equal(coach.record({ ...draft, sourceSessionId: "c" }, easy).result, "offer");
  assert.equal(hero.adaptWorkout("marche-aventurier", workout).increased, false);
  assert.equal(coach.choose("accepted"), true);
  assert.equal(hero.adaptWorkout("marche-aventurier", workout).exercises[0].amount, 5.5);
  state.startProgramSession("marche-aventurier", 1, 1);
  assert.equal(hero.adaptWorkout("marche-aventurier", workout).increased, false);
  assert.equal(coach.record({ ...draft, sourceSessionId: "d" }, { ...easy, alert: true }).result, "urgent");
  assert.equal(hero.adaptWorkout("marche-aventurier", workout).restricted, true);
});

test("La Voie du Héros partage le crédit unique des trophées avec Perte de poids", () => {
  const { state, hero, dashboard, plan } = boot();
  const dates = state.getWeekKeys();
  state.todayKey = () => dates[6];
  state.getProfile().heroPlanning = { goalId: state.getGoalId(), focus: "endurance" };
  assert.equal(hero.saveRecovery("rest"), true);
  assert.ok(hero.rewardEligibility().has("weight-rest"));
  assert.equal(dashboard.claim("weight-rest", "hero"), true);
  state.getProfile().weightRest = { [dates[6]]: true };
  state.saveProfile();
  state.loadProfile();
  assert.equal(dashboard.claim("weight-rest", "hero"), false);
  assert.equal(dashboard.claim("weight-rest"), false);
  assert.equal(state.getProfile().camp.owned.filter((id) => id === "weight-rest").length, 1);
  assert.equal(state.getProfile().totalXp, 15);
  assert.equal(state.getProfile().camp.gold, 5);
  assert.equal(plan.saveActivity(dates[6], "walk", 5), true);
  assert.equal(hero.rewardEligibility().has("weight-rest"), false);
});

test("régularité, progression et maîtrise reposent sur des séances validées", () => {
  const { state, hero, dashboard } = boot();
  const dates = state.getWeekKeys();
  state.getProfile().heroPlanning = { goalId: state.getGoalId(), focus: "force" };
  const complete = (dayNumber, date) => state.addTrainingEntry({
    id: "phase8-day-" + dayNumber, date, type: "program", dayNumber, weekNumber: 1,
    programId: "eveil-heros", heroPlanningFocus: "force", weightStrength: true, weightVariant: dayNumber === 1
  });
  complete(1, dates[0]);
  complete(2, dates[2]);
  assert.ok(hero.rewardEligibility().has("weight-strength"));
  assert.equal(hero.rewardEligibility().has("weight-traveler"), false);
  complete(3, dates[4]);
  assert.ok(hero.rewardEligibility().has("weight-traveler"));
  assert.equal(hero.rewardEligibility().has("weight-phoenix"), false);
  state.addTrainingEntry({ id: "phase8-boss", date: dates[5], type: "program-boss", weekNumber: 1, programId: "eveil-heros" });
  assert.ok(hero.rewardEligibility().has("weight-phoenix"));
  assert.equal(dashboard.claim("weight-phoenix", "hero"), true);
  assert.equal(dashboard.claim("weight-phoenix", "hero"), false);
});

test("le planning garde toute la semaine et affiche les séances sans créneau", () => {
  const { state, hero } = boot();
  state.setActiveProgramId("marche-aventurier");
  state.getProfile().heroPlanning = { goalId: state.getGoalId(), focus: "endurance" };
  state.todayKey = () => state.getWeekKeys()[3];
  state.updateSportProfile({ sessionsPerWeek: 1, trainingProfile: { activity: "regular" } });
  const summary = {};
  const grid = {};
  assert.equal(hero.render(summary, grid, {}), true);
  assert.match(grid.innerHTML.split("Jeudi")[0], /À rattraper/);
  assert.equal((grid.innerHTML.match(/Essentielle ·/g) || []).length, 1);
  assert.equal((summary.innerHTML.match(/Essentielle ·/g) || []).length, 2);
  assert.equal((grid.innerHTML.match(/Complément facultatif/g) || []).length, 2);
  state.updateSportProfile({ trainingProfile: { activity: "regular", availableDays: ["mon", "sat"] } });
  hero.render(summary, grid, {});
  assert.equal((grid.innerHTML.match(/Essentielle ·/g) || []).length, 1);
  assert.equal((summary.innerHTML.match(/Essentielle ·/g) || []).length, 2);
  assert.equal((grid.innerHTML.match(/Complément facultatif/g) || []).length, 1);
  assert.equal((summary.innerHTML.match(/Facultative · Sans créneau/g) || []).length, 1);
  assert.match(summary.innerHTML, /Séances sans créneau/);
  assert.match(summary.innerHTML, /Facultative · Sans créneau/);
});

test("le planning personnalisé calcule l’endurance du jour et de la semaine depuis les séances validées", () => {
  const { state, hero, plan } = boot();
  const keys = state.getWeekKeys();
  state.todayKey = () => keys[3];
  state.setActiveProgramId("marche-aventurier");
  state.getProfile().heroPlanning = { goalId: state.getGoalId(), focus: "endurance" };
  state.updateSportProfile({ preferredDuration: 10, trainingProfile: { activity: "regular" } });
  const walk = { id: "walk-now", date: keys[3], type: "exercise", exerciseId: "walk", amount: 8, unit: "min" };
  state.addTrainingEntry(walk);
  state.addTrainingEntry(walk);
  state.addTrainingEntry({ id: "bike-before", date: keys[1], type: "exercise", exerciseId: "bike", amount: 12, unit: "min" });
  assert.equal(plan.saveActivity(keys[3], "walk", 50), true);
  const summary = {};
  assert.equal(hero.render(summary, {}), true);
  assert.match(summary.innerHTML, /Endurance aujourd’hui · 8 min/);
  assert.match(summary.innerHTML, /Endurance cette semaine · 20 min/);
  assert.match(summary.innerHTML, /data-hero-plan="start-complement"/);
  assert.doesNotMatch(summary.innerHTML, /weightActivityMinutes/);
});

test("le passage en mode standard conserve les préférences personnalisées et les acquis", () => {
  const { state, hero, plan } = boot();
  const profile = state.getProfile();
  state.updateSportProfile({ level: "intermediate" });
  assert.equal(hero.saveSettings("force", state.getSportProfile()), true);
  const settings = JSON.stringify(profile.heroPlanning);
  const workout = { exercises: [{ exerciseId: "chair_squat", unit: "répétitions", amount: 12 }] };
  const programId = profile.heroPlanning.programId;
  assert.ok(hero.adaptWorkout(programId, workout));
  profile.planningMode = "standard";
  state.saveProfile();
  assert.equal(hero.adaptWorkout(programId, workout), null);
  assert.equal(plan.enabled(), false);
  state.loadProfile();
  assert.equal(hero.isPersonalized(), false);
  assert.equal(JSON.stringify(state.getProfile().heroPlanning), settings);
  state.getProfile().planningMode = "personalized";
  assert.ok(hero.adaptWorkout(programId, workout));
});

test("deux écritures historiques pour la même séance ne doublent pas l’endurance", () => {
  const { state, plan } = boot();
  const date = state.todayKey();
  state.getProfile().completedByDate[date] = [
    { id: "original", date, type: "program", programId: "marche-aventurier", weekNumber: 1,
      dayNumber: 1, enduranceByActivity: { walk: 8 } },
    { id: "doublon", date, type: "program", programId: "marche-aventurier", weekNumber: 1,
      dayNumber: 1, enduranceByActivity: { walk: 8 } },
    { id: "autre-séance", date, type: "program", programId: "marche-aventurier", weekNumber: 1,
      dayNumber: 2, enduranceByActivity: { walk: 10 } }
  ];
  assert.equal(plan.recordedDays([date], { includeManual: false }).get(date), 18);
  assert.equal(state.getAllEntries().length, 3);
});

test("une séance adaptée du Tour du Mage garde l’échauffement, ses deux cycles et le retour au calme", () => {
  const { state, hero, programs } = boot();
  state.setGoal("gainage");
  state.setActiveProgramId("tour-mage");
  const sport = state.updateSportProfile({
    level: "beginner", preferredDuration: 15, equipment: ["wall", "mat"],
    trainingProfile: { activity: "regular" }
  });
  assert.equal(hero.saveSettings("posture-stabilite", sport), true);
  assert.equal(hero.saveRecovery("ready"), true);

  const id = "tour-mage";
  const source = programs.getProgramDay(id, 1, 3);
  const original = JSON.stringify(source);
  const expectedPhases = ["Échauffement", "Centre et bassin · Cycle 1", "Centre et bassin · Cycle 2", "Retour au calme"];
  const phases = (items) => [...new Set(items.map((item) => item.phase))];
  const preview = hero.adaptWorkout(id, source);
  assert.deepEqual(phases(preview.exercises), expectedPhases);
  const positionByPhase = preview.exercises.map((item) => expectedPhases.indexOf(item.phase));
  assert.equal(positionByPhase.join(","), Array.from(positionByPhase).sort((a, b) => a - b).join(","));
  assert.equal(JSON.stringify(source), original);

  const session = state.startProgramSession(id, 1, 3);
  assert.equal(session.heroPlanningWorkout, true);
  assert.equal(JSON.stringify(session.adaptedExercises), JSON.stringify(preview.exercises));
  assert.deepEqual(phases(state.loadActiveProgramSession().adaptedExercises), expectedPhases);
});

test("l’aperçu conserve l’ordre et distingue la récupération d’un cycle du retour au calme", () => {
  const { programs } = boot();
  const phases = [
    "Échauffement", "Cardio et récupération · Cycle 1", "Récupération",
    "Cardio et récupération · Cycle 2", "Retour au calme"
  ];
  const exercises = phases.map((phase) => ({ phase }));
  const blocks = programs.getProgramExerciseBlocks(exercises);
  assert.equal(blocks.map((block) => block.type).join(","), "warmup,phase,phase,phase,cooldown");
  const displayed = blocks.flatMap((block) => block.cycles.flatMap((cycle) => cycle.items));
  assert.equal(displayed.map((item) => item.originalIndex).join(","), "0,1,2,3,4");
  assert.equal(programs.getProgramExerciseStepMeta(exercises, 1).cycleLabel, "Cycle 1");
  assert.equal(programs.getProgramExerciseStepMeta(exercises, 3).cycleLabel, "Cycle 2");
});

test("le planning Perte de poids place les ajouts après le travail principal et avant le retour au calme", () => {
  const { state, plan, programs } = boot();
  const sport = state.updateSportProfile({
    level: "beginner", preferredDuration: 12, equipment: ["chair", "wall"],
    trainingProfile: { activity: "regular", ageGroup: "18-39" }
  });
  const workout = programs.getProgramDay("coeur-dragon", 3, 1);
  const result = plan.adaptWorkout("coeur-dragon", workout, { dayNumber: 3, sport });
  const phases = [...new Set(result.exercises.map((item) => item.phase))];
  assert.deepEqual(phases, ["Échauffement", "Endurance", "Renforcement", "Retour au calme"]);
  assert.ok(result.exercises.some((item) => item.exerciseId === "chair_squat"));
});

test("l’ancien planning perte de poids respecte les jours disponibles et un repos demandé", () => {
  const { state, plan } = boot();
  const keys=state.getWeekKeys(), summary={},grid={},optional={};
  state.todayKey=()=>keys[1];
  state.updateSportProfile({sessionsPerWeek:1,personalization:{optionalCount:0},trainingProfile:{availableDays:["tue","fri"]}});
  plan.render(summary,grid,optional);
  let cards=grid.innerHTML.split('<article class="planning-day-card').slice(1);
  assert.match(cards[1],/Essentielle ·/);
  assert.equal((grid.innerHTML.match(/Essentielle ·/g)||[]).length,1);
  assert.doesNotMatch(grid.innerHTML,/Facultatif ·/);
  assert.match(summary.innerHTML,/Mission sans créneau imposé/);
  state.getProfile().weightRest={[keys[1]]:true};
  plan.render(summary,grid,optional);
  cards=grid.innerHTML.split('<article class="planning-day-card').slice(1);
  assert.match(cards[1],/<h2>Repos confirmé<\/h2>/);
  assert.match(cards[4],/Essentielle ·/);
  assert.doesNotMatch(cards[0],/Essentielle ·/);
  assert.match(summary.innerHTML,/Séances sans créneau/);
});

test("une activité libre historique reste enregistrée après rechargement sans prendre la place d'une facultative nommée",()=>{
  const {state,plan,hero,programs}=boot();
  const keys=state.getWeekKeys();state.todayKey=()=>keys[1];
  state.updateSportProfile({sessionsPerWeek:1,personalization:{optionalCount:2}});
  const before=JSON.stringify(programs.getPlanningCalendar().optional.map(s=>[s.programId,s.weekNumber,s.dayNumber]));
  state.addTrainingEntry({id:"historique-complément",type:"exercise",exerciseId:"slow_walk",
    title:"Marche lente",planningSource:"weight-optional",date:keys[1],amount:1,unit:"min",xp:0});
  state.loadProfile();
  assert.equal(hero.weeklyHistory(keys).optional.length,1);
  const summary={},grid={},optional={};plan.render(summary,grid,optional);
  assert.equal((grid.innerHTML.match(/Complément facultatif ·/g)||[]).length,2);
  assert.equal((optional.innerHTML.match(/data-optional-date=/g)||[]).length,2);
  assert.equal(JSON.stringify(programs.getPlanningCalendar().optional.map(s=>[s.programId,s.weekNumber,s.dayNumber])),before);
  assert.equal(state.getAllEntries().length,1);
});

test("le parcours historique prévoit les essentielles suivantes sans contourner le boss",()=>{
  const {state,plan,programs}=boot();
  const keys=state.getWeekKeys();state.todayKey=()=>keys[0];
  const old=new Date(keys[0]+"T12:00:00Z");old.setUTCDate(old.getUTCDate()-1);
  const date=old.toISOString().slice(0,10);
  for(const day of programs.getProgramDaysForWeek("eveil-heros",1).filter(day=>!day.optional)) {
    state.addTrainingEntry({id:"historic-old-"+day.day,type:"program",programId:"eveil-heros",weekNumber:1,dayNumber:day.day,date,xp:0});
  }
  assert.equal(programs.getProgramProgressDetails("eveil-heros").nextItem.type,"boss");
  const summary={},grid={},optional={};
  plan.render(summary,grid,optional);
  assert.equal((grid.innerHTML.match(/Essentielle · Prévision semaine 2/g)||[]).length,3);
  assert.match(summary.innerHTML,/Débloqué/);
  state.addTrainingEntry({id:"historic-boss",type:"program-boss",programId:"eveil-heros",weekNumber:1,date:keys[0],xp:0});
  plan.render(summary,grid,optional);
  assert.equal((grid.innerHTML.match(/Essentielle ·/g)||[]).length,3);
  assert.doesNotMatch(grid.innerHTML,/Prévision semaine/);
  assert.equal((grid.innerHTML.match(/Complément facultatif ·/g)||[]).length,2);
  assert.equal(programs.getPlanningCalendar().essential.every(s=>!s.forecast),true);
});
