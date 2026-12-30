(() => {
  "use strict";

  const State = window.FitnessRpgState;
  const Programs = window.FitnessRpgPrograms;
  const Render = window.FitnessRpgRender;
  const Adaptation = window.FitnessRpgExerciseAdaptation;
  const stages = [
    { label: "Débutant", id: "eveil-heros", minutes: [30, 40, 50, 60] },
    { label: "Intermédiaire", id: "marche-aventurier", minutes: [65, 80, 95, 110] },
    { label: "Avancé", id: "coeur-dragon", minutes: [120, 130, 140, 150] }
  ];
  const activityTypes = { walk: "Marche", bike: "Vélo", other: "Autre endurance" };
  const labels = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

  function enabled(goal = State.getGoalId()) {
    const profile = State.getProfile();
    return goal === "perte-poids" && profile?.planningMode !== "standard" && profile?.weightPlanningEnabled === true;
  }

  function currentStage() {
    return stages.find((stage) => !Programs.getProgramProgressDetails(stage.id).campaignComplete) || stages.at(-1);
  }

  function campaignWeek(id) {
    return Programs.getRepeatWeek(id)?.weekNumber || Programs.getSuggestedProgramPosition(id).weekNumber;
  }

  function secondsPerUnit(unit) {
    if (unit === "min" || unit === "minutes") return 60;
    if (["sec", "s", "secondes"].includes(unit)) return 1;
    if (["répétitions", "reps"].includes(unit)) return 4;
    return 0;
  }

  function fitWorkout(exercises, minutes, overhead = 10) {
    const prepared = exercises.map((item) => ({
      item, rate: secondsPerUnit(item.unit), seconds: Number(item.amount) * secondsPerUnit(item.unit)
    })).filter(({ seconds }) => Number.isFinite(seconds) && seconds > 0);
    const budget = Math.floor(minutes * 60) - overhead * prepared.length;
    if (budget <= 0) return [];
    const ratio = Math.min(1, budget / prepared.reduce((sum, item) => sum + item.seconds, 0));
    return prepared.flatMap(({ item, rate, seconds }) => {
      const amount = Math.floor(seconds * ratio / rate * 10) / 10;
      // Une répétition est entière, une durée peut être fractionnaire.
      const safeAmount = rate === 4 ? Math.floor(amount) : amount;
      return safeAmount >= (rate === 60 ? 0.1 : 1) ? [{ ...item, amount: safeAmount }] : [];
    });
  }

  function adaptWorkout(programId, workout, { boss = false, dayNumber = 0, sport = State.getSportProfile(), allowIncrease = true } = {}) {
    if (!enabled() || !stages.some((stage) => stage.id === programId)) return null;
    const advice = window.FitnessRpgSport.getTrainingRecommendation(sport);
    if (advice?.mode === "professional-review") return { exercises: [], restricted: true };
    const coach = window.FitnessRpgAdaptiveCoach?.adjustment(programId, boss ? "program-boss" : "program");
    if (coach?.blocked) return { exercises: [], restricted: true };
    const minutes = (advice?.initialMinutes ?? sport.preferredDuration) * (coach?.factor ?? 1);

    const source = [...(workout?.exercises || [])];
    const trainingDay = !boss && !workout?.optional;
    const additions = [];
    if (trainingDay && [1, 3].includes(dayNumber)) {
      const families = new Set(source.map((item) => Adaptation.getMetadata(item.exerciseId)?.family));
      const equipment = sport.equipment || [];
      const addition = (exerciseId) => ({ exerciseId, phase: "Renforcement", amount: 6, unit: "répétitions" });
      if (!families.has("squat")) {
        const legs = equipment.includes("chair") ? "chair_squat" : "squats";
        additions.push(addition(legs));
      }
      if (!families.has("push")) additions.push(addition("wall_pushups"));
    }
    if (trainingDay && advice?.includeBalance && sport.equipment.includes("wall")
      && !sport.trainingProfile?.limitations.includes("balance")) {
      additions.push({
        exerciseId: "single_leg_balance", phase: "Équilibre · garder la main près du mur",
        amount: 15, unit: "sec", instructions: "Garde la main près d’un appui stable et repose le pied dès que nécessaire."
      });
    }
    if (additions.length) {
      const cooldown = source.findIndex((item) => Programs.parseProgramPhase(item.phase).type === "cooldown");
      source.splice(cooldown >= 0 ? cooldown : source.length, 0, ...additions);
    }
    const rated = Adaptation.assessWorkout({ exercises: source }, sport, { paused: coach?.paused }).movements;
    const selected = rated.flatMap((movement) => movement.item && !coach?.paused.includes(movement.item.exerciseId)
      ? [movement.item] : []);
    const base = fitWorkout(selected, minutes);
    const usedSeconds = base.reduce((sum, item) => sum + 10 + item.amount * secondsPerUnit(item.unit), 0);
    const index = allowIncrease && coach?.increase
      ? base.findIndex((item) => {
        const { type } = Programs.parseProgramPhase(item.phase);
        return type !== "warmup" && type !== "cooldown"
          && Adaptation.getMetadata(item.exerciseId)?.family === "cardio" && item.unit === "min";
      })
      : -1;
    const extra = index >= 0 ? Math.min(1, Math.floor(base[index].amount) / 10, Math.floor((minutes * 60 - usedSeconds) / 6) / 10) : 0;
    if (extra > 0) base[index].amount = Math.round((base[index].amount + extra) * 10) / 10;
    const exercises = base;
    const scored = exercises.some((item) => ["cardio", "squat", "push", "trunk"]
      .includes(Adaptation.getMetadata(item.exerciseId)?.family));
    return {
      exercises: scored ? exercises : [],
      minutes,
      increased: extra > 0,
      coachNote: extra > 0 ? "Progression acceptée : un bloc d’endurance a été légèrement allongé."
        : coach?.factor < 1 ? "Durée réduite après un bilan difficile." : "",
      omitted: source.length - exercises.length,
      substitutions: rated.filter((movement) => movement.status === "replace" && exercises.some((item) =>
        item.exerciseId === movement.item.exerciseId && item.phase === movement.item.phase)).length
    };
  }

  function allowWorkout(programId, workout, options) {
    const result = adaptWorkout(programId, workout, options);
    if (!result) return true;
    if (window.FitnessRpgHeroPlanning?.declaredRest(State.todayKey())) {
      Programs.showMessage({ title: "Repos confirmé", message: "Tes séances restent accessibles un autre jour.", okText: "Compris" });
      return false;
    }
    if (result.exercises.length) return true;
    Programs.showMessage({
      title: "Séance à adapter",
      message: result.restricted ? "Demande un avis professionnel avant de reprendre ce parcours."
        : "Aucun mouvement principal ne correspond au profil et au temps disponible pour cette séance.",
      okText: "Compris"
    });
    return false;
  }

  function enduranceByActivity(items) {
    const totals = { walk: 0, bike: 0, other: 0 };
    for (const item of items || []) {
      if (item.excludeEndurance) continue;
      const family = Adaptation.getMetadata(item.exerciseId)?.family;
      const category = window.FitnessRpgData.getExerciseById(item.exerciseId)?.categoryId;
      if (family ? family !== "cardio" : category !== "cardio") continue;
      const rate = secondsPerUnit(item.unit);
      const kind = ["walk", "slow_walk", "dynamic_walk", "walk_acceleration", "march_on_spot", "phenix_treadmill_walk"].includes(item.exerciseId)
        ? "walk" : ["bike", "bike_acceleration"].includes(item.exerciseId) ? "bike" : "other";
      if (rate !== 4) totals[kind] += Math.max(0, Number(item.amount) * rate / 60 || 0);
    }
    return totals;
  }

  function recordedDays(keys = State.getWeekKeys(), { includeManual = true } = {}) {
    const days = new Map();
    const unique = new Set();
    const weekDays = new Set(keys);
    const complements = Object.entries(State.getProfile()?.programComplements || {}).flatMap(([programId, history]) =>
      Object.entries(history || {}).flatMap(([position, entry]) => {
        if (!entry?.enduranceByActivity) return [];
        const [weekNumber, dayNumber] = position.split("-").map(Number);
        return [{ ...entry, programId, weekNumber, dayNumber, type: "program" }];
      }));
    for (const entry of [...State.getAllEntries(), ...complements]) {
      if (!weekDays.has(State.getEntryDateKey(entry))) continue;
      const guided = entry.programId && (entry.type === "program-boss"
        || (entry.type === "program" && Number(entry.dayNumber) > 0));
      const identity = guided
        ? JSON.stringify([entry.type, entry.programId, Number(entry.weekNumber || 1), Number(entry.dayNumber || 0)])
        : entry.id || JSON.stringify([entry.type, entry.at, entry.exerciseId, entry.amount, entry.unit, State.getEntryDateKey(entry)]);
      if (unique.has(identity)) continue;
      unique.add(identity);
      const key = State.getEntryDateKey(entry);
      const day = days.get(key) || { walk: 0, bike: 0, other: 0 };
      const legacyWorkout = !entry.enduranceByActivity && entry.type === "program"
        && Programs.getProgramDay(entry.programId, entry.dayNumber, entry.weekNumber);
      const totals = entry.enduranceByActivity || enduranceByActivity(legacyWorkout?.exercises || [entry]);
      for (const kind of Object.keys(activityTypes)) day[kind] += Math.max(0, Number(totals[kind]) || 0);
      days.set(key, day);
    }

    const log = includeManual ? State.getProfile()?.weightActivity || {} : {};
    return new Map(keys.map((key) => {
      const manual = log[key] || {};
      const day = days.get(key) || {};
      // Une valeur manuelle représente le total de cette activité sur la journée.
      return [key, Object.keys(activityTypes).reduce((total, id) =>
        total + Math.max(day[id] || 0, Number(manual[id]) || 0), 0)];
    }));
  }

  function recordedMinutes() {
    return Math.floor([...recordedDays().values()].reduce((sum, minutes) => sum + minutes, 0));
  }

  function hasStrength(exercises) {
    return (exercises || []).some((item) => ["squat", "push", "trunk"].includes(Adaptation.getMetadata(item.exerciseId)?.family));
  }

  function saveActivity(date, kind, minutes) {
    const profile = State.getProfile();
    if (!profile || !State.getWeekKeys().includes(date) || date > State.todayKey()
      || !Object.hasOwn(activityTypes, kind) || !Number.isInteger(minutes) || minutes < 0 || minutes > 600) return false;
    const previous = profile.weightActivity;
    const day = { ...previous?.[date], [kind]: minutes };
    profile.weightActivity = { ...previous, [date]: day };
    try {
      State.saveProfile();
      return true;
    } catch (error) {
      profile.weightActivity = previous;
      console.error("Fitness RPG - activité non sauvegardée", error);
      return false;
    }
  }

  function activityFormHtml(actionAttribute = "data-weight-plan") {
    const keys = State.getWeekKeys();
    return `
      <details>
        <summary>Renseigner l’endurance du jour ou de la semaine</summary>
        <p>Indique le total quotidien par activité, journal compris. Ressaisir une valeur la remplace. Le planning retient le plus grand des deux totaux pour chaque activité.</p>
        <label>Date <select id="weightActivityDate">${keys.filter((key) => key <= State.todayKey()).reverse()
          .map((key) => `<option value="${key}">${key.split("-").reverse().join("/")}</option>`).join("")}</select></label>
        <label>Activité <select id="weightActivityKind">${Object.entries(activityTypes)
          .map(([id, name]) => `<option value="${id}">${name}</option>`).join("")}</select></label>
        <label>Minutes <input id="weightActivityMinutes" type="number" min="0" max="600" step="1" required></label>
        <button class="secondary-btn" type="button" ${actionAttribute}="log">Enregistrer le total</button>
      </details>
      <p id="weightActivityFeedback" role="status"></p>`;
  }

  function complement(exerciseId, sport) {
    const exercise = window.FitnessRpgData.getExerciseById(exerciseId);
    const coach = window.FitnessRpgAdaptiveCoach?.adjustment();
    const advice = window.FitnessRpgSport.getTrainingRecommendation(sport);
    if (!exercise || advice?.mode === "professional-review" || coach?.blocked || coach?.paused.includes(exerciseId)) return null;
    const movement = Adaptation.resolveMovement({ exerciseId, unit: exercise.unit }, sport, { maxIntensity: "light" });
    if (movement.status !== "keep") return null;
    const rate = secondsPerUnit(exercise.unit);
    if (!rate) return null;
    const maxSeconds = (advice?.initialMinutes ?? sport.preferredDuration) * (coach?.factor ?? 1) * 60;
    const amount = Math.min(exercise.defaultValue || exercise.min, Math.floor(maxSeconds / rate));
    return amount >= (exercise.min || 1) ? { exercise, amount, seconds: Math.round(amount * rate) } : null;
  }

  function render(summary, grid, optionalSection, campaign) {
    if (!enabled()) return false;
    const sport = State.getSportProfile();
    const advice = window.FitnessRpgSport.getTrainingRecommendation(sport);
    const stage = currentStage();
    const week = campaignWeek(stage.id);
    if (campaign) Object.assign(campaign, { id: stage.id, weekNumber: week });
    const program = Programs.getProgram(stage.id);
    const days = Programs.getProgramDaysForWeek(stage.id, week).filter((day) => !day.optional).slice(0, 3);
    const completed = Programs.getCompletedProgramWeekDays(stage.id, week);
    const repeat = Programs.getRepeatWeek(stage.id);
    const boss = Programs.getProgramBoss(stage.id, week);
    const bossDone = Programs.getProgramProgressDetails(stage.id).weeks
      .find((item) => item.weekNumber === week)?.boss?.defeated;
    const coachAdjustment = window.FitnessRpgAdaptiveCoach?.adjustment();
    const blocked = advice?.mode === "professional-review" || coachAdjustment?.blocked;
    const minutes = advice?.initialMinutes ?? sport.preferredDuration;
    const hero = window.FitnessRpgHeroPlanning;
    const optionalTarget = window.FitnessRpgPersonalization?.preferences(sport).optionalCount ?? sport.personalization?.optionalCount ?? 2;
    const weeklyCapacity = minutes * (Math.min(3, sport.sessionsPerWeek || 3) + optionalTarget);
    const campaignComplete = Programs.getProgramProgressDetails(stage.id).campaignComplete;
    const target = campaignComplete ? Math.min(300, Math.max(150, weeklyCapacity))
      : stage.minutes[Math.min(week - 1, 3)];
    const goalMinutes = Math.min(target, weeklyCapacity);
    const keys = State.getWeekKeys();
    const history = hero.weeklyHistory(keys);
    const restToday = hero.declaredRest(State.todayKey());
    const completedByDay = new Map();
    const recordedOptional = new Map();
    for (const entry of State.getAllEntries()) {
      const index = keys.indexOf(State.getEntryDateKey(entry));
      if (index < 0) continue;
      if (entry.type === "program" && entry.programId === stage.id) {
        const pos = Programs.getProgramEntryPosition(entry);
        const day = days.find(day => Number(day.day) === pos.dayNumber);
        if (pos.weekNumber === week && day) completedByDay.set(index, day);
      }
      if (entry.type === "exercise" && ["weight-optional", "hero-optional"].includes(entry.planningSource)) {
        recordedOptional.set(index, [...(recordedOptional.get(index) || []), entry]);
      }
    }
    const pending = days.filter(day => repeat ? Number(day.day) >= Number(repeat.nextDay) : !completed.has(Number(day.day)));
    const optionalDoneIds = new Set([...recordedOptional.values()].flat().map(entry => entry.exerciseId));
    const optional = ["slow_walk", "hip_circles"].filter(id => !optionalDoneIds.has(id))
      .map(id => complement(id, sport)).filter(Boolean);
    const optionalUsed = [...history.optional, ...history.boss];
    const essentialTarget = Math.min(3, sport.sessionsPerWeek || 3);
    const essentialRemaining = Math.max(0, essentialTarget - history.essential.length);
    const forecast = blocked ? [] : hero.upcomingEssentials(stage.id, week, essentialRemaining - pending.length);
    const expectedOptional = Math.max(0, optionalTarget - optionalUsed.length);
    const availableOptional = optional.slice(0, expectedOptional);
    const slots = hero.sessionSlots(sport, {
      essentialCount: blocked ? 0 : pending.length + forecast.length,
      optionalCount: availableOptional.length,
      essentialUsed: history.essential,
      optionalUsed,
      used: history.used,
      blocked: hero.calendarBlocked(keys)
    });
    const optionalButton = ({ exercise, seconds }) => `<button type="button" class="secondary-btn"
      data-weight-plan="complement" data-exercise="${exercise.id}" ${restToday ? "disabled" : ""}>Démarrer ${Render.escapeHtml(exercise.title)} ·
      ${(seconds / 60).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} min</button>`;
    if (optionalSection) {
      optionalSection.innerHTML = availableOptional.slice(0, slots.extras.length).map((item, index) =>
        `<div data-optional-date="${keys[slots.extras[index]]}">${optionalButton(item)}</div>`).join("");
    }
    const essentialCard = day => {
      const dose = adaptWorkout(stage.id, day, { dayNumber: Number(day.day), sport });
      const strength = dose.exercises.some(item => ["squat", "push"].includes(Adaptation.getMetadata(item.exerciseId)?.family));
      const canStart = dose.exercises.length && !restToday && (repeat ? Number(day.day) === repeat.nextDay : !completed.has(Number(day.day)));
      return `<h2>${day.title}</h2><p>Essentielle · ${dose.exercises.length
        ? `jusqu’à ${Math.round(dose.minutes * 10) / 10} min, fractionnables${strength ? " · renforcement" : ""}` : "à adapter"}.</p>
        ${Render.planningActionsHtml(action => `data-weight-plan="${action === "start" ? "day" : action}" data-day="${day.day}"`, { canStart })}`;
    };
    const withoutSlot = pending.slice(slots.essentials.length).map(essentialCard).join("")
      + availableOptional.slice(slots.extras.length).map(item => `<p>Facultatif · ${Render.escapeHtml(item.exercise.title)}</p>${optionalButton(item)}`).join("");
    const unlocked = boss && !blocked && !repeat && Programs.isProgramBossUnlocked(stage.id, week);

    summary.innerHTML = `
      <div class="planning-compact-header">
        <span class="eyebrow">Objectif Perte de poids</span>
        <strong>${stage.label} · ${program.title} · Semaine ${week}</strong>
      </div>
      <p>Cette semaine · ${history.essential.length} réalisées + ${slots.essentials.length} prévues / ${essentialTarget} essentielles ·
        ${history.optional.length} réalisées + ${slots.extras.length} prévues / ${optionalTarget} facultatives${history.boss.length ? ` · ${history.boss.length} boss réalisé(s), à la place d’un complément si possible` : ""}.</p>
      ${!blocked && pending.length + forecast.length < essentialRemaining
        ? "<p>Le programme ne contient plus assez de séances essentielles non validées à cette étape. Termine le boss requis ou choisis de recommencer la semaine.</p>" : ""}
      <details id="weightPlanningInfo" ${blocked || coachAdjustment?.paused.length || summary.querySelector?.("#weightPlanningInfo")?.open ? "open" : ""}>
        <summary>Informations et conseils</summary>
        ${window.FitnessRpgSport.trainingRecommendationHtml(sport)}
        ${window.FitnessRpgAdaptiveCoach?.planningHtml() || ""}
        <p>${recordedMinutes()} min d’endurance cette semaine${blocked ? "" : ` · repère souple ${goalMinutes} min`}. Le repère à long terme est de 150 à 300 min d’endurance modérée par semaine, selon ta tolérance. Les minutes des séances guidées sont estimées.</p>
        <p>Les trois séances essentielles peuvent s’étaler sur plusieurs semaines. Les compléments et le total de minutes restent facultatifs.</p>
        <button class="secondary-btn" type="button" data-mobile-destination="hero-menu">Ouvrir le profil sportif</button>
      </details>
      ${window.FitnessRpgWeightDashboard?.measuresHtml() || ""}
      ${window.FitnessRpgWeightDashboard?.html() || ""}
      ${!blocked && availableOptional.length < expectedOptional ? "<p>Pas assez de compléments compatibles pour atteindre ton quota cette semaine.</p>" : ""}
      ${withoutSlot ? `<details><summary>Séances sans créneau</summary><p>Elles restent accessibles pour une prochaine semaine.</p>${withoutSlot}</details>` : ""}
      ${boss ? `<p>${Render.escapeHtml(boss.title)} · ${bossDone ? "Boss vaincu" : unlocked ? "Boss débloqué" : "Boss après les trois séances essentielles"}. Mission sans créneau imposé.</p>` : ""}
      ${unlocked && !bossDone ? '<button class="secondary-btn" type="button" data-weight-plan="boss">Choisir la mission</button>' : ""}

      ${!blocked && !repeat && days.every((day) => completed.has(Number(day.day)))
        ? '<button class="secondary-btn" type="button" data-weight-plan="repeat">Recommencer cette semaine</button>' : ""}
      <details><summary>Saisir une activité extérieure</summary>${activityFormHtml()}</details>
    `;

    grid.innerHTML = labels.map((label, index) => {
      const position = slots.essentials.indexOf(index);
      const day = pending[position];
      const next = position >= pending.length ? forecast[position - pending.length] : null;
      const extra = availableOptional[slots.extras.indexOf(index)];
      const done = completedByDay.get(index);
      const content = [
        done ? `<h2>${Render.escapeHtml(done.title)}</h2><p>Essentielle · Séance validée</p>` : "",
        day ? essentialCard(day) : "",
        next ? hero.upcomingEssentialHtml(next) : "",
        extra ? `<h2>${Render.escapeHtml(extra.exercise.title)}</h2><p>Facultatif · Complément</p>${optionalButton(extra)}` : "",
        ...(recordedOptional.get(index) || []).map(entry => `<h2>${Render.escapeHtml(entry.title)}</h2><p>Facultatif · Séance validée</p>`)
      ].join("") || (history.used.includes(index) ? "<h2>Activité réalisée</h2>" : hero.declaredRest(keys[index]) ? "<h2>Repos confirmé</h2>" : "<h2>Repos</h2><p>Récupération.</p>");
      return `<article class="planning-day-card card${keys[index] === State.todayKey() ? " today" : ""}"><div class="planning-day-top"><strong>${label}</strong></div>${content}</article>`;
    }).join("");
    return true;
  }

  function handleActivityForm() {
    const amount = document.querySelector("#weightActivityMinutes");
    if (!amount?.reportValidity()) return;
    const date = document.querySelector("#weightActivityDate").value;
    const kind = document.querySelector("#weightActivityKind").value;
    const saved = saveActivity(date, kind, amount.valueAsNumber);
    if (saved) {
      Render.renderPlanningPage();
      document.querySelector("#weightActivityFeedback").textContent = "Total enregistré.";
    } else {
      document.querySelector("#weightActivityFeedback").textContent = "Total impossible à enregistrer.";
    }
  }

  function handleClick(button) {
    const profile = State.getProfile();
    if (!profile || State.getGoalId() !== "perte-poids") return;
    const action = button.dataset.weightPlan;
    if (action === "toggle") {
      profile.weightPlanningEnabled = !enabled();
      State.saveProfile();
      Render.renderPlanningPage();
      return;
    }
    if (!enabled()) return;
    if (action.startsWith("dashboard-")) {
      window.FitnessRpgWeightDashboard?.handle(button);
      return;
    }
    if (action.startsWith("coach-")) {
      window.FitnessRpgAdaptiveCoach?.handlePlanning(action);
      return;
    }
    if (action === "log") {
      handleActivityForm();
      return;
    }
    if (window.FitnessRpgHeroPlanning.declaredRest(State.todayKey()) && ["day","boss","repeat","complement"].includes(action)) {
      Programs.showMessage({ title: "Repos confirmé", message: "Tes séances restent accessibles un autre jour.", okText: "Compris" });
      return;
    }
    if (action === "complement") {
      const sport = State.getSportProfile();
      const keys = State.getWeekKeys(), history = window.FitnessRpgHeroPlanning.weeklyHistory(keys);
      const quota = window.FitnessRpgPersonalization?.preferences(sport).optionalCount ?? sport.personalization?.optionalCount ?? 2;
      if (State.getActiveProgramSession() || history.optional.length + history.boss.length >= quota
        || State.getAllEntries().some(entry => entry.type === "exercise"
          && ["weight-optional", "hero-optional"].includes(entry.planningSource)
          && entry.exerciseId === button.dataset.exercise && keys.includes(State.getEntryDateKey(entry)))) return;
      const item = complement(button.dataset.exercise, State.getSportProfile());
      if (item) window.FitnessRpgExercises.runTimer({ ...item, context: { kind: "free", amount: item.amount, planningSource: "weight-optional" } });
      return;
    }
    const stage = currentStage();
    const weekNumber = campaignWeek(stage.id);
    const dayNumber = Number(button.dataset.day || 1);
    Programs.openProgramDetail(stage.id, { weekNumber, dayNumber });
    if (action === "repeat") {
      Programs.startRepeatWeek(stage.id, weekNumber);
    } else if (action === "boss") {
      document.querySelector(".program-boss-choice")?.scrollIntoView({ block: "start" });
    } else if (action === "day") {
      Programs.validateProgramDay(stage.id, dayNumber, weekNumber);
    }
  }

  window.FitnessRpgWeightPlanning = { enabled, currentStage, adaptWorkout, allowWorkout, fitWorkout, secondsPerUnit, activityFormHtml, handleActivityForm, enduranceByActivity, recordedDays, recordedMinutes, hasStrength, saveActivity, render, handleClick };
})();
