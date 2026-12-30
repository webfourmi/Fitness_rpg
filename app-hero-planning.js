(() => {
  "use strict";

  const State = window.FitnessRpgState;
  const Programs = window.FitnessRpgPrograms;
  const Render = window.FitnessRpgRender;
  const Data = window.FitnessRpgData;
  const Rules = window.FitnessRpgGoalRules;
  const Catalogue = window.FitnessRpgExerciseAdaptation;
  const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  const labels = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
  const optionalActivityLabels = {
    walk: "Marche", cardio: "Cardio", mobility: "Mobilité",
    stability: "Équilibre et stabilité", strength: "Renforcement doux"
  };
  const complementPool = [
    "march_on_spot", "slow_walk", "bike", "chair_squat", "wall_pushups", "bridge",
    "dead_bug_simplified", "arm_circles", "hip_circles", "cat_cow", "ballet_weight_transfer", "slow_calf_raises",
    ...Data.exercises.filter((exercise) => exercise.dragonMovement).map((exercise) => exercise.id)
  ];
  const escape = (value) => Render.escapeHtml(value);
  const planning = () => window.FitnessRpgWeightPlanning;

  function primaryProgramId() {
    const saved = selection();
    if (saved?.programId) {
      const sport = State.getSportProfile();
      const config = window.FitnessRpgConfig;
      const program = config.getProgramById(saved.programId);
      // A legacy saved choice may predate the technical-level setting.
      // Resolve it for display/workouts without deleting the old campaign or saving during render.
      return program && config.getProgramTier(program) === sport.level
        ? program.id : programFor(saved.focus, sport);
    }
    return State.getActiveProgramId() || State.getRecommendedProgram()?.id || null;
  }

  function selection() {
    const profile = State.getProfile();
    const saved = profile?.heroPlanning;
    return profile?.planningMode !== "standard" && saved && (saved.programId || saved.goalId === State.getGoalId())
      && Rules.goalIds.includes(saved.focus) ? saved : null;
  }

  function isPersonalized() {
    const profile = State.getProfile();
    return Boolean(profile && (profile.planningMode === "personalized" || selection() || planning().enabled()));
  }

  function programFor(focus, sport) {
    const profile = State.getProfile();
    if (!profile || !Rules.goalIds.includes(focus)) return null;
    const groups = {
      "perte-poids": "perte-poids", "remise-en-forme": "reprise-douce", endurance: "cardio",
      force: "renforcement", "prise-muscle": "renforcement", entretien: "regularite",
      "posture-stabilite": "gainage", souplesse: "mobilite", "equilibre-autonomie": "pilates",
      "affinement-silhouette": "affinement-silhouette"
    };
    const config = window.FitnessRpgConfig;
    const goal = config.getGoalById(groups[focus]);
    const candidates = (goal?.programProgression || [])
      .map((id) => config.getProgramById(id)).filter(Boolean);
    const additional = {
      "perte-poids": ["champion-arenes"], "remise-en-forme": ["coeur-dragon", "champion-arenes"],
      force: ["eveil-heros"], "prise-muscle": ["eveil-heros"],
      entretien: ["coeur-dragon", "champion-arenes"],
      "posture-stabilite": ["maitre-flux", "archimage-corps"],
      souplesse: ["grand-maitre-arcanes"], "equilibre-autonomie": ["maitre-flux", "archimage-corps"]
    };
    const pool = [...new Map([...candidates, ...(additional[focus] || []).map(id => config.getProgramById(id)).filter(Boolean)]
      .map(program => [program.id, program])).values()];
    const dragonLevels = window.FitnessRpgDragon?.levels || [];
    const available = pool.filter((program) => config.getProgramTier(program) === sport.level
      && !dragonLevels.includes(program.id)
      && (program.id !== "epreuves-forge" || Programs.isForgeAccessible()));
    const previous = profile.heroPlanning;
    const active = State.getActiveProgramId();
    const dragonSelected = focus === "affinement-silhouette"
      || (["perte-poids", "posture-stabilite"].includes(focus) && dragonLevels.includes(active));
    const dragonNext = dragonSelected && dragonLevels.find(id => {
      const program = config.getProgramById(id);
      return program && config.getProgramTier(program) === sport.level;
    });
    const priorProgram = previous?.focus === focus && config.getProgramById(previous.programId);
    // Un premier choix de priorité peut précéder le réglage du niveau. Ne pas
    // figer ce premier calcul tant que la campagne n'a pas commencé.
    const personal = window.FitnessRpgPersonalization;
    const continuing = personal && priorProgram
      && config.getProgramTier(priorProgram) === sport.level
      && (!dragonSelected || dragonLevels.includes(previous.programId))
      && (dragonSelected || Programs.getRepeatWeek(previous.programId)
        || State.getActiveProgramSession()?.programId === previous.programId
        || State.getAllEntries().some(entry => entry.programId === previous.programId))
      && !State.isGoalProgramComplete(previous.programId) && previous.programId;
    const legacyId = personal && !previous && planning().enabled() && focus === "perte-poids"
      ? planning().currentStage().id : null;
    const legacyProgram = legacyId && config.getProgramById(legacyId);
    const legacyStage = legacyProgram && config.getProgramTier(legacyProgram) === sport.level ? legacyId : null;
    const retained = continuing || legacyStage || dragonNext;
    if (retained) return retained;
    const pending = available.filter(program => !Programs.getProgramProgressDetails(program.id).campaignComplete);
    if (personal && pending.length > 1) {
      // À priorité et niveau équivalents, préférer une première séance réalisable
      // avec les contraintes réelles, sans toucher aux exercices du catalogue.
      const styles = personal.preferences(sport).styles;
      const score = program => (focus === "perte-poids" && program.id === "phenix-ardent" ? 4 : 0)
        + (program.id === "cavalier-route" && !sport.equipment.includes("bicycle") ? -2 : 0)
        + Number(styles.includes(personal.programStyle(program.id)));
      pending.sort((a,b) => score(b) - score(a));
      const compatible = pending.find(({id}) => {
        const { weekNumber, pending: days } = programWeek(id);
        return days.length && personal.adapt(id, days[0], { focus, sport, weekNumber })?.exercises.length;
      });
      if (compatible) return compatible.id;
    }
    return pending[0]?.id || available.at(-1)?.id || null;
  }

  function saveSettings(focus, sport, { saveSport = false, activate = true, explicitProgram = null } = {}) {
    const profile = State.getProfile();
    // Seule la sélection explicite du nouveau parcours peut remplacer le parcours
    // personnalisé en cours ; les entrées, trophées et séances sauvegardées restent intacts.
    const chosenPhenix = explicitProgram === "phenix-ardent" && focus === "perte-poids"
      && sport.level === "advanced" && Programs.getProgram(explicitProgram);
    const programId = chosenPhenix ? explicitProgram : programFor(focus, sport);
    if (!programId) return false;
    const previous = profile.heroPlanning;
    const previousSettings = {
      heroPlanning: previous, planningMode: profile.planningMode,
      weightPlanningEnabled: profile.weightPlanningEnabled, updatedAt: profile.updatedAt, sportProfile: profile.sportProfile
    };
    // Un seul enregistrement pour le formulaire et le calcul du programme.
    if (saveSport) profile.sportProfile = { ...sport, lastUpdatedAt: State.nowIso() };
    profile.heroPlanning = {
      goalId: State.getGoalId(), focus, programId,
      ...(previous?.focus === focus && previous.complements && { complements: previous.complements }),
      ...(previous?.focus === focus && previous.dragonComplements && { dragonComplements: previous.dragonComplements })
    };
    profile.planningMode = activate ? "personalized" : "standard";
    if (activate) profile.weightPlanningEnabled = false;
    try {
      State.saveProfile();
      return true;
    } catch (error) {
      Object.assign(profile, previousSettings);
      console.error("Fitness RPG · priorité sportive non enregistrée", error);
      return false;
    }
  }

  function updatePriority(focus) {
    const sport = State.getSportProfile();
    if (!sport.lastUpdatedAt) return "Enregistre le profil sportif pour appliquer cette priorité.";
    return saveSettings(focus, sport)
      ? "Priorité sportive enregistrée."
      : "La priorité sportive n’a pas pu être enregistrée. Réessaie.";
  }

  function assess(sport = State.getSportProfile()) {
    const saved = selection();
    return saved && Rules.assess(saved.focus, sport);
  }

  const recoveryChoices = {
    ready: "Bien récupéré", tired: "Encore fatigué", rest: "Reporter la séance", unknown: "Je préfère ne pas répondre"
  };

  function recovery() {
    const current = State.getProfile()?.heroPlanningRecovery;
    return current?.date === State.todayKey() && Object.hasOwn(recoveryChoices, current.choice) ? current.choice : null;
  }

  function saveRecovery(choice) {
    const profile = State.getProfile();
    if (!profile || !Object.hasOwn(recoveryChoices, choice)) return false;
    const previous = profile.heroPlanningRecovery;
    const previousRest = profile.heroPlanningRest;
    profile.heroPlanningRest = { ...previousRest, [State.todayKey()]: choice === "rest" };
    profile.heroPlanningRecovery = { date: State.todayKey(), choice };
    try {
      State.saveProfile();
      return true;
    } catch (error) {
      profile.heroPlanningRecovery = previous;
      profile.heroPlanningRest = previousRest;
      console.error("Fitness RPG · récupération non enregistrée", error);
      return false;
    }
  }

  function rewardEligibility() {
    const available = new Set();
    if (!selection()) return available;
    const keys = State.getWeekKeys();
    const week = new Set(keys);
    const profile = State.getProfile();
    const all = State.getAllEntries();
    const entries = all.filter((entry) => Rules.goalIds.includes(entry.heroPlanningFocus)
      && ["program", "program-boss"].includes(entry.type));
    const weekly = entries.filter((entry) => week.has(State.getEntryDateKey(entry)));
    const adapted = (entry) => entry.weightVariant || entry.heroProgressed;
    if (new Set(weekly.map(State.getEntryDateKey)).size >= 3) available.add("weight-traveler");
    const strength = weekly.filter((entry) => entry.weightStrength);
    if (new Set(strength.map(State.getEntryDateKey)).size >= 2 && strength.some(adapted)) available.add("weight-strength");
    const endurance = planning().recordedDays(keys);
    if (keys.some((key) => (profile.heroPlanningRest?.[key] || profile.camp?.lastPlannedRest === key)
      && !endurance.get(key) && !all.some((entry) => State.getEntryDateKey(entry) === key))) {
      available.add("weight-rest");
    }

    const passed = entries.some((entry) => {
      if (!adapted(entry) || entry.type !== "program") return false;
      const program = entry.programId;
      const weekNumber = Number(entry.weekNumber || 1);
      const essential = Programs.getProgramDaysForWeek(program, weekNumber).filter((day) => !day.optional);
      const completed = new Set(entries.filter((item) => item.type === "program"
        && item.programId === program && Number(item.weekNumber || 1) === weekNumber).map((item) => Number(item.dayNumber)));
      const boss = Programs.getProgramBoss(program, weekNumber);
      return essential.length > 0 && essential.every((day) => completed.has(Number(day.day)))
        && (!boss || boss.optional || all.some((item) => item.type === "program-boss" && item.programId === program
          && Number(item.weekNumber || 1) === weekNumber));
    });
    if (passed) available.add("weight-phoenix");
    return available;
  }

  function recoveryHtml() {
    return `<section aria-label="Récupération avant la séance">
      <label>Comment as-tu récupéré aujourd’hui ?
        <select id="heroRecovery"><option value="">Choisir une réponse</option>
          ${Object.entries(recoveryChoices).map(([id, label]) => `<option value="${id}" ${recovery() === id ? "selected" : ""}>${label}</option>`).join("")}
        </select>
      </label>
      <button type="button" class="secondary-btn">Confirmer ma récupération</button>
      <p id="heroRecoveryStatus" role="status">${recovery() === "rest" ? "Séances reportées pour aujourd’hui. Tu peux modifier ce choix." : ""}</p>
    </section>`;
  }

  // A declared recovery/rest is a calendar constraint, not a workout.
  function declaredRest(key) {
    const profile = State.getProfile();
    return Boolean(profile?.heroPlanningRest?.[key] || profile?.weightRest?.[key]
      || profile?.camp?.lastPlannedRest === key);
  }

  function calendarBlocked(weekKeys) {
    const rest = weekKeys.map((key, index) => declaredRest(key) ? index : -1).filter(index => index >= 0);
    // Reallocate reported sessions only to dates that are still possible.
    return rest.length ? weekKeys.map((key, index) => rest.includes(index) || key < State.todayKey() ? index : -1)
      .filter(index => index >= 0) : rest;
  }

  function weeklyHistory(weekKeys) {
    const essential = [], optional = [], boss = [], seen = new Set();
    const add = (kind, key, date) => {
      const index = weekKeys.indexOf(date);
      if (index < 0 || seen.has(key)) return;
      seen.add(key);
      kind.push(index);
    };
    for (const entry of State.getAllEntries()) {
      const date = State.getEntryDateKey(entry);
      if (!weekKeys.includes(date)) continue;
      if (entry.type === "exercise" && ["weight-optional", "hero-optional"].includes(entry.planningSource)) {
        add(optional, entry.planningSource + ":" + entry.id, date);
        continue;
      }
      if (!["program", "program-boss"].includes(entry.type)) continue;
      const { weekNumber, dayNumber } = Programs.getProgramEntryPosition(entry);
      const key = `${entry.programId}:${weekNumber}:${dayNumber}`;
      if (entry.type === "program-boss") { add(boss, "boss:" + entry.programId + ":" + weekNumber, date); continue; }
      const day = Programs.getProgramDaysForWeek(entry.programId, weekNumber).find(day => Number(day.day) === dayNumber);
      if (day) add(day.optional ? optional : essential, key, date);
    }
    for (const [program, completions] of Object.entries(State.getProfile()?.programComplements || {})) {
      for (const [position, completion] of Object.entries(completions || {})) {
        const [week, day] = position.split("-");
        add(optional, `${program}:${week}:${day}`, completion?.date);
      }
    }
    return { essential, optional, boss, used: [...new Set([...essential, ...optional, ...boss])] };
  }

  // The totals in the real calendar (not the ideal preview) must explain every shortfall.
  function weekQuotaHtml({ history, slots, essentialTarget, optionalTarget, sport, weekKeys, program, blocked = false }) {
    const essentialTotal = history.essential.length + slots.essentials.length;
    const optionalTotal = history.optional.length + slots.extras.length;
    const bossIncluded = Math.min(history.boss.length, Math.max(0, optionalTarget - optionalTotal));
    const shortage = essentialTotal < essentialTarget || optionalTotal + bossIncluded < optionalTarget;
    const availableDays = sport.trainingProfile?.availableDays || [];
    const reasons = [];
    if (blocked) reasons.push("Le profil ou la récupération nécessite une vérification.");
    if (availableDays.length && availableDays.length < 7) reasons.push("Certains jours ne sont pas disponibles.");
    if (weekKeys.some(declaredRest)) reasons.push("Un repos a été confirmé ; les séances non réalisées ne sont pas replacées dans le passé.");
    if (shortage && !reasons.length) reasons.push("Il manque des séances compatibles ou accessibles à cette étape du programme.");
    const level = program && window.FitnessRpgConfig.getProgramTier(program);
    const levelLabel = { beginner: "Débutant", intermediate: "Intermédiaire", advanced: "Avancé" }[level];
    return `<section data-planning-week-quota aria-label="Bilan de la semaine" role="status">
      ${program ? `<p><strong>${escape(program.title)} · ${levelLabel || ""}</strong></p>` : ""}
      <p>Cette semaine · <strong>${history.essential.length} réalisées + ${slots.essentials.length} prévues / ${essentialTarget} essentielles</strong><br>
      <strong>${history.optional.length} réalisées + ${slots.extras.length} prévues / ${optionalTarget} facultatives</strong>${history.boss.length ? ` · ${history.boss.length} boss réalisé(s), à la place d’un complément si possible` : ""}.</p>
      ${history.essential.length || history.optional.length ? "<p>Les séances déjà réalisées cette semaine comptent aussi, même dans un autre programme ou en mode standard.</p>" : ""}
      ${shortage ? `<p><strong>Quota non atteint.</strong> ${reasons.join(" ")}</p>` : ""}
    </section>`;
  }

  function emptyDayHtml(key, index, history, sport, weekKeys, blocked = false) {
    if (history.used.includes(index)) {
      return "<h2>Activité réalisée</h2>" +
        (history.essential.includes(index) ? "<p>Essentielle · Séance validée</p>" : "") +
        (history.optional.includes(index) ? "<p>Facultatif · Séance validée</p>" : "") +
        (history.boss.includes(index) ? "<p>Boss réalisé</p>" : "");
    }
    if (declaredRest(key)) return "<h2>Repos confirmé</h2>";
    const availability = sport.trainingProfile?.availableDays || [];
    if (availability.length && !availability.includes(days[index])) return "<h2>Repos</h2><p>Jour non disponible.</p>";
    if (blocked) return "<h2>Planning en attente</h2><p>Vérifie ton profil sportif.</p>";
    if (key < State.todayKey() && calendarBlocked(weekKeys).includes(index)) return "<h2>Jour passé</h2><p>Les séances ont été redistribuées sur les jours restants.</p>";
    return "<h2>Repos</h2><p>Aucune séance prévue ce jour.</p>";
  }

  function sessionSlots(sport, { essentialCount = 3, optionalCount = 2, used = [], essentialUsed = [], optionalUsed = [], blocked = [] } = {}) {
    const availableDays = sport.trainingProfile?.availableDays || [];
    const candidates = days.map((_, index) => index).filter(index => !used.includes(index) && !blocked.includes(index)
      && (!availableDays.length || availableDays.includes(days[index])));
    const target = Math.min(3, sport.sessionsPerWeek || 3);
    const count = Math.min(essentialCount, candidates.length, Math.max(0, target - essentialUsed.length));
    const extrasTarget = window.FitnessRpgPersonalization?.preferences(sport).optionalCount ?? sport.personalization?.optionalCount ?? 2;
    const essentials = [];
    let best = -Infinity;
    const choose = (start, selected) => {
      if (selected.length === count) {
        const all = [...new Set([...essentialUsed, ...selected])].sort((a,b) => a-b);
        const distance = all.length > 1 ? Math.min(7 - all.at(-1) + all[0], ...all.slice(1).map((value,index) => value - all[index])) : 7;
        const score = distance * 100 - selected.reduce((sum,index) => sum + index, 0);
        if (score > best) { best = score; essentials.splice(0, essentials.length, ...selected); }
        return;
      }
      for (let index = start; index < candidates.length; index++) choose(index + 1, [...selected, candidates[index]]);
    };
    choose(0, []);
    const extras = candidates.filter(index => !essentials.includes(index))
      .slice(0, Math.min(optionalCount, Math.max(0, extrasTarget - optionalUsed.length)));
    return { essentials, extras };
  }

  function optionalActivity(exercises) {
    const movements = exercises.flatMap((item) => {
      const family = Catalogue.getMetadata(item.exerciseId)?.family;
      return !family || family === "breathing" || (family === "cardio" && item.excludeEndurance)
        ? [] : [{ item, family }];
    });
    const main = movements.filter(({ item }) => {
      const { type } = Programs.parseProgramPhase(item.phase);
      return type !== "warmup" && type !== "cooldown";
    });
    const work = main.length ? main : movements;
    const totals = new Map();
    for (const { item, family } of work) {
      const activity = family === "cardio" ? "cardio"
        : family.endsWith("Mobility") ? "mobility"
        : ["trunk", "balance", "sequence"].includes(family) ? "stability" : "strength";
      const seconds = item.amount * planning().secondsPerUnit(item.unit);
      totals.set(activity, (totals.get(activity) || 0) + seconds);
    }
    const activity = [...totals].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (activity !== "cardio") return activity;
    const { walk, bike, other } = planning().enduranceByActivity(work.map(({ item }) => item));
    return walk && !bike && !other ? "walk" : "cardio";
  }

  function optionalSessions(programId, weekNumber, sport, rule, weekKeys) {
    if (!programId || !rule) return [];
    const config = window.FitnessRpgConfig;
    const levels = ["beginner", "intermediate", "advanced"];
    const level = levels.indexOf(sport.level);
    const completedDays = new Map(State.getAllEntries().filter((entry) => entry.type === "program")
      .map((entry) => {
        const { weekNumber, dayNumber } = Programs.getProgramEntryPosition(entry);
        return [`${entry.programId}:${weekNumber}:${dayNumber}`, State.getEntryDateKey(entry)];
      }));
    const candidates = config.programs.flatMap((program) => {
      const primary = program.id === programId;
      const weeks = Programs.getProgramWeeks(program.id);
      const week = primary ? weekNumber : Number(weeks[Math.min(weekNumber, weeks.length) - 1]?.week);
      if (!week) return [];
      return Programs.getProgramDaysForWeek(program.id, week).filter((day) => day.optional).flatMap((day) => {
        const completion = State.getProgramComplementCompletion(program.id, week, day.day);
        const done = completion?.date || completedDays.get(`${program.id}:${week}:${day.day}`);
        const completedThisWeek = weekKeys.includes(done);
        if (done && !completedThisWeek) return [];
        const workout = Programs.getProgramDay(program.id, day.day, week);
        const adapted = adaptWorkout(program.id, workout, { sport, planningSource: "hero-optional", weekNumber: week });
        if (!adapted?.exercises.length && !done) return [];
        const exercises = adapted?.exercises || [];
        const families = new Set(exercises.map((item) => Catalogue.getMetadata(item.exerciseId)?.family));
        return [{
          program, day, week, done, adapted, primary, completedThisWeek,
          activity: optionalActivity(exercises),
          tierDistance: Math.abs(levels.indexOf(config.getProgramTier(program)) - level),
          relevance: rule.families.filter((family) => families.has(family)).length
        }];
      });
    });
    const history = weeklyHistory(weekKeys);
    const completedCount = history.optional.length + history.boss.length;
    const target = window.FitnessRpgPersonalization?.preferences(sport).optionalCount ?? sport.personalization?.optionalCount ?? 2;
    const remaining = Math.max(0, target - completedCount);
    if (window.FitnessRpgPersonalization) return window.FitnessRpgPersonalization.rankOptionals(candidates, sport, rule, { remaining });
    const ranked = candidates.sort((a, b) => Number(b.completedThisWeek) - Number(a.completedThisWeek)
      || Number(b.primary) - Number(a.primary)
      || Number(Boolean(b.done)) - Number(Boolean(a.done))
      || a.tierDistance - b.tierDistance || b.relevance - a.relevance);
    const selected = ranked.filter(candidate => candidate.completedThisWeek);
    const pending = ranked.filter(candidate => !candidate.done);
    for (let count = 0; count < remaining && pending.length; count++) {
      const different = pending.findIndex(candidate => selected.every(previous => previous.activity !== candidate.activity));
      selected.push(pending.splice(different < 0 ? 0 : different, 1)[0]);
    }
    return selected;
  }

  function compatibleComplements(rule, sport, light = false) {
    if (!rule) return [];
    const coach = window.FitnessRpgAdaptiveCoach?.adjustment();
    if (coach?.blocked) return [];
    return complementPool.flatMap((id) => {
      const exercise = Data.getExerciseById(id);
      const metadata = Catalogue.getMetadata(id);
      if (!exercise || !metadata || !rule.families.includes(metadata.family) || coach?.paused.includes(id)) return [];
      const personal = window.FitnessRpgPersonalization;
      if (personal && !personal.alternatives({ exerciseId: id, unit: exercise.unit }, sport, personal.preferences(sport), coach?.paused || []).includes(id)) return [];
      const result = Catalogue.resolveMovement({ exerciseId: id, unit: exercise.unit }, sport, {
        maxIntensity: light || rule.effortMax <= 4 || recovery() === "tired" ? "light" : "moderate"
      });
      return result.status === "keep" ? [exercise] : [];
    });
  }

  function complementWorkout(exercise) {
    return { exercises: [{ exerciseId: exercise.id, amount: exercise.defaultValue || exercise.min, unit: exercise.unit }] };
  }

  function plannedComplement(programId, exercise, sport = State.getSportProfile()) {
    if (!exercise) return null;
    const item = adaptWorkout(programId, { ...complementWorkout(exercise), optional: true }, { sport, allowIncrease: false, planningSource: "hero-optional" })?.exercises[0];
    if (!item || item.exerciseId !== exercise.id || item.amount < (exercise.min || 1)) return null;
    const rate = planning().secondsPerUnit(item.unit);
    return rate
      ? { exercise, amount: item.amount, seconds: Math.round(item.amount * rate) }
      : null;
  }

  // If all compatible campaign complements have already been credited, use
  // a compatible free exercise instead of silently turning the slot into rest.
  // Free completions enter weekly history, never campaign progression.
  function fallbackOptionals(programId, sport, rule, weekKeys, count) {
    if (count <= 0 || !rule) return [];
    const completed = new Set(State.getAllEntries().filter(entry => entry.type === "exercise"
      && ["weight-optional", "hero-optional"].includes(entry.planningSource) && weekKeys.includes(State.getEntryDateKey(entry)))
      .map(entry => entry.exerciseId));
    return compatibleComplements(rule, sport, true).filter(exercise => !completed.has(exercise.id))
      .map(exercise => plannedComplement(programId, exercise, sport)).filter(Boolean)
      .slice(0, count).map(complement => ({ complement }));
  }

  function adaptWorkout(id, workout, {
    boss = false, sport = State.getSportProfile(), allowIncrease = true, planningSource, weekNumber
  } = {}) {
    const optional = Boolean(workout?.optional && planningSource === "hero-optional");
    if (!selection() || (!optional && primaryProgramId() !== id) || !workout) return null;
    if (window.FitnessRpgPersonalization) return window.FitnessRpgPersonalization.adapt(id, workout, { boss, sport, allowIncrease, planningSource, weekNumber });
    const checked = assess(sport);
    const focus = selection().focus;
    const coach = window.FitnessRpgAdaptiveCoach?.adjustment(id, boss ? "program-boss" : "program", focus);
    const readiness = recovery();
    if (!checked?.rule || coach?.blocked) return { exercises: [], restricted: true };
    const { rule } = checked;
    const profileCap = window.FitnessRpgSport.getTrainingRecommendation(sport)?.initialMinutes ?? sport.preferredDuration;
    const minutes = Math.min(profileCap, rule.volume.kind.endsWith("Minutes") ? rule.volume.range[1] : profileCap)
      * Math.min(coach?.factor ?? 1, readiness === "tired" ? 0.75 : readiness === "unknown" ? 0.85 : 1);
    const dragon = window.FitnessRpgDragon;
    if (dragon?.levels.includes(id) && dragon.adaptWorkout) {
      return dragon.adaptWorkout(workout, sport, {
        minutes, focus, paused: coach?.paused, light: optional || readiness === "tired" || checked.status === "adapt"
      });
    }
    const levelFactor = selection().programId ? ({ beginner: 0.75, intermediate: 1, advanced: 1.15 }[sport.level] || 1) : 1;
    const matchesTrainingFocus = (item) => {
      const phase = Programs.parseProgramPhase(item.phase);
      return phase.type !== "warmup" && phase.type !== "cooldown"
        && rule.families.includes(Catalogue.getMetadata(item.exerciseId)?.family);
    };
    const moves = (workout.exercises || []).map(item => {
      if (boss || !matchesTrainingFocus(item)) return item;
      if (!["répétitions", "min", "sec"].includes(item.unit)) return item;
      const factor = Math.min(levelFactor, readiness === "ready" ? 1.15 : 1, coach?.factor ?? 1);
      return { ...item, amount: Math.max(item.unit === "min" ? 0.5 : 1,
        item.unit === "min" ? Math.round(item.amount * factor * 2) / 2 : Math.round(item.amount * factor)) };
    });
    const options = { maxIntensity: optional || rule.effortMax <= 4 || readiness === "tired" ? "light" : "moderate", paused: coach?.paused };
    // Les variantes et les ajustements de dose suivent l’ordre des phases du programme.
    const results = moves.map((item) => Catalogue.resolveMovement(item, sport, options));
    const sets = new Map();
    const pieces = results.flatMap((result) => {
      const item = result.item;
      if (!item || coach?.paused.includes(item.exerciseId)) return [];
      if (!boss && rule.volume.kind === "setsPerMovement" && matchesTrainingFocus(item)
        && item.unit === "répétitions") {
        const count = sets.get(item.exerciseId) || 0;
        if (count >= rule.volume.range[1]) return [];
        sets.set(item.exerciseId, count + 1);
      }
      return [item];
    });
    const overhead = rule.recovery === "sameMuscles" ? 30 : 15;
    const exercises = planning().fitWorkout(pieces, minutes, overhead);
    const step = rule.advance;
    const progressionAllowed = !boss && !optional && ["duration", "repetitions"].includes(step?.parameter);
    let increased = false;
    if (allowIncrease && progressionAllowed && coach?.increase && coach.factor === 1 && readiness === "ready"
      && !Programs.getRepeatWeek(id)) {
      const isTimed = step.parameter === "duration";
      const item = exercises.find((move) => matchesTrainingFocus(move)
        && (isTimed ? move.unit === "min" && move.amount >= 1 : move.unit === "répétitions" && move.amount >= 5));
      if (item) {
        const total = exercises.reduce((sum, move) => sum + overhead + move.amount * planning().secondsPerUnit(move.unit), 0);
        const extra = isTimed ? Math.min(step.step, Math.floor(item.amount) / 10) : 1;
        if (total + extra * planning().secondsPerUnit(item.unit) <= minutes * 60) {
          item.amount = Math.round((item.amount + extra) * 10) / 10;
          increased = true;
        }
      }
    }
    const usable = exercises.some((item) => Catalogue.getMetadata(item.exerciseId)?.family !== "breathing");
    return {
      exercises: usable ? exercises : [],
      minutes, focus, progressionAllowed, increased, substitutions: results.filter((result) => result.status === "replace").length,
      omitted: moves.length - exercises.length,
      coachNote: increased ? "Progression acceptée sur un seul mouvement."
        : readiness === "tired" || readiness === "unknown" || coach?.factor < 1 ? "Séance raccourcie par prudence."
        : "Séance ajustée aux mouvements compatibles et au temps disponible."
    };
  }

  function requestRecovery(retry) {
    if (recovery() && recovery() !== "rest") return true;
    Render.showModal({
      title: "Avant de démarrer",
      okText: "Fermer"
    });
    const modalBody = document.querySelector("#rpgModalMessage");
    if (!modalBody) return false;
    modalBody.innerHTML = recoveryHtml();
    const confirm = modalBody.querySelector("button");
    confirm.removeAttribute("data-hero-plan");
    modalBody.querySelector("select").focus();
    confirm.addEventListener("click", () => {
      const choice = modalBody.querySelector("select").value;
      if (!saveRecovery(choice)) {
        modalBody.querySelector("[role=status]").textContent = "Choisis une réponse pour continuer.";
        return;
      }
      Render.closeModal();
      if (choice !== "rest") retry();
      else if (State.getPage() === "training") Render.renderGuildMission();
      else Render.renderPlanningPage();
    });
    return false;
  }

  function allowWorkout(id, workout, options) {
    const result = adaptWorkout(id, workout, options);
    if (!result) return true;
    const readiness = recovery();
    if (!result.restricted && result.exercises.length && readiness && readiness !== "rest" && !declaredRest(State.todayKey())) return true;
    Programs.showMessage({
      title: "Séance à adapter",
      message: result.restricted ? "Demande un avis professionnel avant de reprendre le parcours personnalisé."
        : readiness === "rest" || declaredRest(State.todayKey()) ? "Tu as choisi le repos aujourd’hui. Les séances restent disponibles un autre jour."
        : !readiness ? "Confirme ta récupération dans Planning avant de démarrer."
        : "Aucun mouvement principal compatible avec ton profil et le temps disponible pour cette séance.",
      okText: "Compris"
    });
    return false;
  }

  function controlsHtml() {
    if (!State.getProfile()) return "";
    const options = Rules.goalOptions(State.getGoalId());
    const preferred = State.getProfile()?.heroPlanning?.focus || (options.length === 1 ? options[0] : "");
    return `
      <label>Priorité sportive <select id="heroPlanningFocus" aria-describedby="heroPlanningStatus">
      <option value="" disabled ${preferred ? "" : "selected"}>Choisir une priorité</option>
      ${Rules.goalIds.map((id) => `<option value="${id}" ${id === preferred ? "selected" : ""}>${escape(Rules.getRule(id, "beginner").title)}</option>`).join("")}
      </select></label>`;
  }

  function programWeek(id) {
    const repeat = id && Programs.getRepeatWeek(id);
    const bossWeek = id ? Programs.getPlanningBossWeekNumber(id) : 1;
    // An optional boss must not hold the main campaign on a completed week.
    const suggested = id && Programs.getSuggestedProgramPosition(id);
    const optionalBoss = id && Programs.getProgramBoss(id, bossWeek)?.optional;
    const weekNumber = repeat?.weekNumber || (optionalBoss && suggested?.weekNumber > bossWeek
      ? suggested.weekNumber : bossWeek);
    const done = id ? Programs.getCompletedProgramWeekDays(id, weekNumber) : new Set();
    const essential = id ? Programs.getProgramDaysForWeek(id, weekNumber).filter((day) => !day.optional)
      .map((day) => Programs.getProgramDay(id, day.day, weekNumber)) : [];
    const pending = essential.filter((day) => repeat ? Number(day.day) >= Number(repeat.nextDay) : !done.has(Number(day.day)));
    return { repeat, weekNumber, done, essential, pending };
  }

  // Calendar quotas and campaign weeks are different. Preview the next
  // unfinished campaign week without unlocking it or recording any progress.
  function upcomingEssentials(id, weekNumber, count) {
    if (!id || count <= 0 || Programs.getRepeatWeek(id)) return [];
    for (const week of Programs.getProgramWeeks(id)) {
      const number = Number(week.week);
      if (number <= weekNumber) continue;
      const done = Programs.getCompletedProgramWeekDays(id, number);
      const pending = Programs.getProgramDaysForWeek(id, number)
        .filter(day => !day.optional && !done.has(Number(day.day)));
      if (pending.length) return pending.slice(0, count).map(day => ({ day, weekNumber: number }));
    }
    return [];
  }

  function upcomingEssentialHtml({ day, weekNumber }) {
    return `<h2>${escape(day.title)}</h2><p>Essentielle · Prévision semaine ${weekNumber} du programme.
      Disponible après validation des séances et du boss requis de la semaine en cours.</p>`;
  }

  function previewSettings(focus, sport) {
    const id = programFor(focus, sport);
    if (!id) return null;
    const { weekNumber, pending } = programWeek(id);
    const next = pending[0];
    return {
      title: Programs.getProgram(id)?.title,
      workout: next && window.FitnessRpgPersonalization.adapt(id, next, { focus, sport, weekNumber })
    };
  }

  function render(summary, grid, optionalSection, campaign) {
    const saved = selection();
    if (!saved) return false;
    const sport = State.getSportProfile();
    const checked = assess(sport);
    const id = primaryProgramId();
    const program = Programs.getProgram(id);
    const { repeat, weekNumber, done, essential, pending } = programWeek(id);
    if (campaign) Object.assign(campaign, { id, weekNumber });
    const bossWeek = id ? Programs.getPlanningBossWeekNumber(id) : weekNumber;
    const boss = id && Programs.getProgramBoss(id, bossWeek);
    const bossUnlocked = boss && !repeat && Programs.isProgramBossUnlocked(id, bossWeek);
    const bossDefeated = boss && State.getAllEntries().some((entry) => entry.type === "program-boss"
      && entry.programId === id && Programs.getProgramEntryPosition(entry).weekNumber === bossWeek);
    const weekKeys = State.getWeekKeys();
    const today = State.todayKey();
    const completedThisWeek = new Map();
    for (const entry of State.getAllEntries()) {
      if (entry.type !== "program" || entry.programId !== id) continue;
      const position = Programs.getProgramEntryPosition(entry);
      const index = weekKeys.indexOf(State.getEntryDateKey(entry));
      if (index >= 0 && position.weekNumber === weekNumber) {
        const day = essential.find((item) => Number(item.day) === position.dayNumber);
        if (day) completedThisWeek.set(index, day);
      }
    }
    const history = weeklyHistory(weekKeys);
    const blockedDays = calendarBlocked(weekKeys);
    const restToday = declaredRest(today);
    const essentialTarget = Math.min(3, sport.sessionsPerWeek || 3);
    const essentialRemaining = Math.max(0, essentialTarget - history.essential.length);
    const optionalTarget = window.FitnessRpgPersonalization?.preferences(sport).optionalCount ?? sport.personalization?.optionalCount ?? 2;
    const optionalUsed = [...history.optional, ...history.boss];
    const forecast = checked.rule ? upcomingEssentials(id, weekNumber, essentialRemaining - pending.length) : [];
    const weeklyOptional = optionalSessions(id, weekNumber, sport, checked.rule, weekKeys);
    const missingOptional = Math.max(0, optionalTarget - optionalUsed.length - weeklyOptional.filter(session => !session.done).length);
    weeklyOptional.push(...fallbackOptionals(id, sport, checked.rule, weekKeys, missingOptional));
    const optionalByDate = new Map();
    const pendingOptional = [];
    for (const session of weeklyOptional) {
      const index = weekKeys.indexOf(session.done);
      if (index >= 0) optionalByDate.set(index, [...(optionalByDate.get(index) || []), session]);
      else if (!session.done) pendingOptional.push(session);
    }
    const slots = sessionSlots(sport, {
      essentialCount: checked.rule ? pending.length + forecast.length : 0,
      optionalCount: pendingOptional.length,
      essentialUsed: history.essential,
      optionalUsed,
      used: history.used,
      blocked: blockedDays
    });
    const isDragon = window.FitnessRpgDragon?.levels.includes(id);
    const complements = compatibleComplements(checked.rule, sport);
    const selectionKey = isDragon ? "dragonComplements" : "complements";
    const two = [0, 1].map((index) => complements.find((item) => item.id === saved[selectionKey]?.[index])
      || (isDragon ? null : complements[index % complements.length]));
    const scheduledExerciseIds = new Set(pendingOptional.map(session => session.complement?.exercise.id).filter(Boolean));
    const usableOptional = optionalTarget ? [...new Map(two.map((exercise) => plannedComplement(id, exercise))
      .filter(item => item && !scheduledExerciseIds.has(item.exercise.id))
      .map((item) => [item.exercise.id, item])).values()] : [];
    const endurance = planning().recordedDays(weekKeys, { includeManual: false });
    const minutes = (value) => (Math.round(value * 10) / 10).toLocaleString("fr-FR");
    const complementButton = ({ exercise, amount, seconds }) => {
      const dose = exercise.unit === "répétitions" ? `${amount} répétitions` : `${minutes(seconds / 60)} min`;
      return `<button type="button" class="secondary-btn" data-hero-plan="start-complement" data-exercise="${exercise.id}">Démarrer ${escape(exercise.title)} · ${dose}</button>`;
    };

    const optionalCard = ({ program: source, day, week, done: completed, adapted, activity, complement }, compact = false) => {
      if (complement) {
        const { exercise, seconds } = complement;
        return `<${compact ? "summary" : "h2"}>${escape(exercise.title)}</${compact ? "summary" : "h2"}>
          <p>Complément facultatif · ${minutes(seconds / 60)} min estimées</p>
          <button type="button" class="secondary-btn" data-hero-plan="weekly-complement" data-exercise="${escape(exercise.id)}" ${restToday || recovery() === "rest" ? "disabled" : ""}>Démarrer</button>`;
      }
      const duration = completed ? "Séance validée" : `${minutes(adapted.actualMinutes ?? adapted.minutes)} min`;
      const title = compact
        ? `<summary>${escape(day.title)} <small>${duration}</small></summary>`
        : `<h2>${escape(day.title)}</h2>`;
      return `${title}<p>Complément facultatif${activity ? ` · ${optionalActivityLabels[activity]}` : ""}
        · ${escape(source.title)}
        ${compact ? "" : ` · ${duration}${completed ? "" : " estimées"}`}</p>
        ${completed ? "" : Render.planningActionsHtml((action) =>
          `data-hero-plan="${action === "start" ? "day" : action}" data-day="${day.day}" data-optional-program="${escape(source.id)}" data-week="${week}"`, {
            canStart: !repeat && !Programs.getRepeatWeek(source.id) && !restToday && recovery() !== "rest"
          })}
        ${!completed && window.FitnessRpgPersonalization ? `<button type="button" class="ghost-btn" data-hero-plan="customize" data-day="${day.day}" data-optional-program="${escape(source.id)}" data-week="${week}">Personnaliser cette séance</button>` : ""}`;
    };
    const essentialCard = (day, missed = false) => {
      const adapted = adaptWorkout(id, day, { weekNumber });
      const adjustments = [
        adapted.substitutions && `${adapted.substitutions} variante${adapted.substitutions > 1 ? "s" : ""}`,
        adapted.omitted && `${adapted.omitted} ${adapted.omitted > 1 ? "mouvements écartés" : "mouvement écarté"}`
      ].filter(Boolean);
      return `<h2>${escape(day.title)}</h2><p>Essentielle · ${missed ? "À rattraper · " : ""}${adapted.exercises.length
        ? [`${minutes(adapted.actualMinutes ?? adapted.minutes)} min estimées`, ...adjustments].join(" · ") : "à adapter"}</p>
        ${Render.planningActionsHtml((action) => `data-hero-plan="${action === "start" ? "day" : action}" data-day="${day.day}"`, {
          canStart: adapted.exercises.length > 0 && !restToday && recovery() !== "rest" && (!repeat || Number(day.day) === repeat.nextDay)
        })}
        ${window.FitnessRpgPersonalization ? `<button type="button" class="ghost-btn" data-hero-plan="customize" data-day="${day.day}">Personnaliser cette séance</button>` : ""}`;
    };
    const optionalHtml = weeklyOptional.map(session => {
      const date = session.done || weekKeys[slots.extras[pendingOptional.indexOf(session)]];
      return date ? `<details data-optional-date="${escape(date)}">${optionalCard(session, true)}</details>` : "";
    }).join("")
      + (usableOptional.length ? `<details><summary>Exercices au choix (hors planning)</summary>${usableOptional.map(complementButton).join("")}</details>` : "");
    const withoutSlot = checked.rule ? pending.slice(slots.essentials.length).map((day) => `<div>${essentialCard(day)}</div>`).join("")
      + pendingOptional.slice(slots.extras.length).map((session) => `<div>${optionalCard(session)}</div>`).join("") : "";
    if (optionalSection) optionalSection.innerHTML = optionalHtml;
    const priority = Rules.getRule(saved.focus, "beginner").title;
    const goal = window.FitnessRpgConfig.getGoalById(State.getGoalId())?.title;
    const secondary = window.FitnessRpgPersonalization?.preferences(sport).secondaryGoal;
    const secondaryTitle = secondary && Rules.getRule(secondary, sport.level).title;
    summary.innerHTML = `<div class="planning-compact-header"><strong>${escape(program?.title || "Aucun programme actif")}</strong>
      <span>Priorité sportive · ${escape(priority)}</span>
      ${goal && goal !== priority && window.FitnessRpgPersonalization ? `<span>Objectif du héros · ${escape(goal)}</span>` : ""}
      ${secondaryTitle && secondaryTitle !== goal ? `<span>Objectif secondaire · ${escape(secondaryTitle)}</span>` : ""}
      <span>Semaine ${weekNumber} · ${essential.filter((day) => done.has(Number(day.day))).length}/${essential.length} séances essentielles validées</span></div>
       ${weekQuotaHtml({ history, slots, essentialTarget, optionalTarget, sport, weekKeys, program, blocked: !checked.rule })}
      ${checked.rule && pending.length + forecast.length < essentialRemaining
        ? "<p>Le programme ne contient plus assez de séances essentielles non validées à cette étape. Termine la mission du boss si elle est requise, ou choisis de recommencer la semaine.</p>" : ""}
      ${optionalSection ? "" : `<p id="heroEnduranceTotals">Endurance aujourd’hui · ${minutes(endurance.get(today) || 0)} min<br>
        Endurance cette semaine · ${minutes([...endurance.values()].reduce((total, value) => total + value, 0))} min</p>`}
      ${!optionalSection && optionalHtml ? `<section aria-label="Exercices facultatifs"><h2>Exercices facultatifs</h2>
        ${optionalHtml}</section>` : ""}
      ${optionalSection ? "" : recoveryHtml()}
      ${window.FitnessRpgAdaptiveCoach?.planningHtml("data-hero-plan", saved.focus) || ""}
      <details><summary>Repères d’entraînement</summary>${window.FitnessRpgSport.trainingRecommendationHtml(sport)}</details>
      <p>${checked.rule ? `Temps disponible · ${sport.preferredDuration} min par séance. Les compléments sont facultatifs.`
        : "Le planning personnalisé attend un profil compatible ou un avis professionnel."}</p>
      ${checked.rule && pendingOptional.length < Math.max(0, optionalTarget - optionalUsed.length)
        ? "<p>Le catalogue ne propose pas assez de séances facultatives compatibles pour atteindre ton quota cette semaine.</p>" : ""}
      ${checked.rule && pending.length && (!optionalSection || !window.FitnessRpgPersonalization)
        ? '<button type="button" class="secondary-btn" data-hero-plan="edit-profile">Mes paramètres sportifs</button>' : ""}
      ${withoutSlot ? `<details><summary>Séances sans créneau</summary>
        <p>Ton rythme, tes disponibilités ou tes repos laissent ces séances sans date. Elles restent accessibles pour une prochaine semaine.</p>${withoutSlot}</details>` : ""}
      ${boss ? `<p>${escape(boss.title)} · ${bossDefeated ? "Vaincu" : bossUnlocked ? "Débloqué" : "Après les séances essentielles"}. Mission sans créneau imposé.</p>` : ""}
      ${bossUnlocked && !bossDefeated && checked.rule ? '<button type="button" class="secondary-btn" data-hero-plan="boss">Voir la mission du boss</button>' : ""}
      ${essential.length && pending.length === 0 && checked.rule ? '<button type="button" class="secondary-btn" data-hero-plan="repeat">Recommencer cette semaine</button>' : ""}
      ${complements.length ? `<details><summary>Changer les exercices facultatifs</summary>
        ${two.map((selected, index) => `<label>${isDragon ? "Exercice au choix" : "Complément"} ${index + 1} <select id="heroComplement${index}">
          ${isDragon ? '<option value="">Aucun exercice au choix</option>' : ""}
          ${complements.map((item) => `<option value="${item.id}" ${item.id === selected?.id ? "selected" : ""}>${escape(item.title)}</option>`).join("")}</select></label>`).join("")}
        <button type="button" class="secondary-btn" data-hero-plan="complements">Enregistrer les compléments</button></details>`
        : isDragon ? "" : "<p>Compléments facultatifs · aucune suggestion compatible pour le moment.</p>"}
      ${window.FitnessRpgHeroDashboard?.html(checked.rule) || ""}
      ${window.FitnessRpgPersonalization?.progressHtml() || ""}
      ${window.FitnessRpgWeightDashboard?.heroRewardsHtml(rewardEligibility()) || ""}`;

    const journalByDay = new Map(weekKeys.map((key) => [key, []]));
    const trainingById = new Map(State.getAllEntries().map(entry => [entry.id, entry]));
    for (const journalEntry of State.getJournal()) {
      const training = trainingById.get(journalEntry.sessionId);
      const entry = training ? { ...journalEntry, ...training, title: journalEntry.title || training.title } : journalEntry;
      if (Render.getJournalGroup(entry.type) !== "training" && !["challenge", "program-complement"].includes(entry.type)) continue;
      const key = training ? State.getEntryDateKey(training) : entry.at ? State.dateKeyFromDate(new Date(entry.at)) : State.getEntryDateKey(entry);
      const rows = journalByDay.get(key);
      if (rows) rows.push(entry);
    }
    const activityHtml = (key) => {
      const rows = (journalByDay.get(key) || []).filter((entry) => {
        const completed = completedThisWeek.get(weekKeys.indexOf(key));
        return !(completed && entry.type === "program" && entry.programId === id
          && Number(Programs.getProgramEntryPosition(entry).dayNumber) === Number(completed.day)
          && Programs.getProgramEntryPosition(entry).weekNumber === weekNumber);
      });
      return rows.length ? '<section aria-label="Activités réalisées"><h3>Activités réalisées</h3>' +
        rows.map((entry) => '<p>✓ ' + escape(entry.title || "Entraînement") + '</p>').join("") + '</section>' : "";
    };
    grid.innerHTML = labels.map((label, index) => {
      const position = slots.essentials.indexOf(index);
      const day = pending[position];
      const next = position >= pending.length ? forecast[position - pending.length] : null;
      const extra = pendingOptional[slots.extras.indexOf(index)];
      const completed = completedThisWeek.get(index);
      const content = [
        completed ? `<h2>${escape(completed.title)}</h2><p>Essentielle · Séance validée</p>` : "",
        day ? essentialCard(day, weekKeys[index] < today) : "",
        next ? upcomingEssentialHtml(next) : "",
        extra ? optionalCard(extra) : "",
        ...(optionalByDate.get(index) || []).map((session) => optionalCard(session))
      ].join("") || emptyDayHtml(weekKeys[index], index, history, sport, weekKeys, !checked.rule);
      const review = weekKeys[index] === today && restToday && recovery() === "rest"
        ? '<p>Séances redistribuées sur les créneaux compatibles.</p><button type="button" class="secondary-btn" data-hero-plan="review-recovery">Revoir ma récupération</button>' : "";
      return `<article class="planning-day-card card${weekKeys[index] === today ? " today" : ""}"><div class="planning-day-top"><strong>${label}</strong>${weekKeys[index] === today ? "<span>Aujourd’hui</span>" : ""}</div>${content}${review}${activityHtml(weekKeys[index])}</article>`;
    }).join("");
    return true;
  }

  function handle(button) {
    const profile = State.getProfile();
    const action = button.dataset.heroPlan;
    if (window.FitnessRpgPersonalization?.handleProgress(action, button)) return;
    if (window.FitnessRpgPersonalization?.handleEditor(action)) return;
    if (action === "mode-standard" || action === "mode-personalized" || action === "edit-profile") {
      const navigation = window.FitnessRpgNavigation;
      if (!profile) {
        if (action !== "mode-standard") navigation.openHeroSetup();
        return;
      }
      if (action === "edit-profile") {
        navigation.setPage("sport-settings");
        return;
      }
      profile.planningMode = action === "mode-standard" ? "standard" : "personalized";
      State.saveProfile();
      if (action === "mode-personalized" && (!State.getSportProfile().lastUpdatedAt || (!selection() && !planning().enabled()))) {
        navigation.setPage("sport-settings");
      } else {
        Render.renderPlanningPage();
        document.querySelector(`[data-hero-plan="${action}"]`)?.focus();
      }
      return;
    }
    if (!profile) return;
    if (action === "review-recovery") {
      requestRecovery(() => Render.renderPlanningPage());
      return;
    }
    if (declaredRest(State.todayKey()) && recovery() !== "rest" && ["day","boss","repeat","start-complement","weekly-complement"].includes(action)) {
      Programs.showMessage({ title: "Repos confirmé", message: "Tes séances restent disponibles pour un prochain jour d’entraînement.", okText: "Compris" });
      return;
    }
    if (action.startsWith("coach-")) {
      if (selection()) window.FitnessRpgAdaptiveCoach?.handlePlanning(action);
      return;
    } else if (action === "claim-reward") {
      const claimed = window.FitnessRpgWeightDashboard?.claim(button.dataset.milestone, "hero");
      Render.renderPlanningPage();
      const panel = document.querySelector("#heroPlanningRewards");
      if (panel) {
        panel.open = true;
        panel.querySelector("#heroPlanningRewardStatus").textContent = claimed ? "Trophée, XP et pièces ajoutés." : "Récompense indisponible.";
      }
      return;
    } else if (action === "dashboard-save") {
      if (selection()) window.FitnessRpgHeroDashboard?.handle(assess()?.rule, button);
      return;
    } else if (["start-complement", "weekly-complement"].includes(action)) {
      if (State.getActiveProgramSession()) {
        Programs.showMessage({ title: "Séance en cours", message: "Termine ou reprends la séance en cours avant de démarrer un complément.", okText: "Compris" });
        return;
      }
      const candidates = compatibleComplements(assess()?.rule, State.getSportProfile(), action === "weekly-complement");
      const exercise = candidates.find((item) => item.id === button.dataset.exercise);
      const id = primaryProgramId();
      if (action === "weekly-complement") {
        const keys = State.getWeekKeys(), sport = State.getSportProfile();
        const history = weeklyHistory(keys);
        const quota = window.FitnessRpgPersonalization?.preferences(sport).optionalCount ?? sport.personalization?.optionalCount ?? 2;
        if (history.optional.length + history.boss.length >= quota || State.getAllEntries().some(entry => entry.type === "exercise"
          && ["weight-optional", "hero-optional"].includes(entry.planningSource) && entry.exerciseId === exercise?.id
          && keys.includes(State.getEntryDateKey(entry)))) return;
      }
      if (exercise && !requestRecovery(() => handle(button))) return;
      if (!exercise || !allowWorkout(id, { ...complementWorkout(exercise), optional: true }, { allowIncrease: false, planningSource: "hero-optional" })) return;
      const planned = plannedComplement(id, exercise);
      if (!planned) return;
      window.FitnessRpgExercises.runTimer({
        exercise,
        title: exercise.unit === "répétitions" ? `${exercise.title} · ${planned.amount} répétitions` : exercise.title,
        seconds: planned.seconds,
        context: { kind: "free", amount: planned.amount, ...(action === "weekly-complement" && { planningSource: "hero-optional" }) }
      });
      return;
    } else {
      const saved = selection();
      if (!saved) return;
      if (action === "complements") {
        const compatible = compatibleComplements(assess()?.rule, State.getSportProfile());
        const ids = [0, 1].map((index) => document.querySelector(`#heroComplement${index}`).value);
        const isDragon = window.FitnessRpgDragon?.levels.includes(primaryProgramId());
        if (!ids.every((id) => (isDragon && !id) || compatible.some((item) => item.id === id))) return;
        saved[isDragon ? "dragonComplements" : "complements"] = ids;
      } else if (action === "exercise") {
        window.FitnessRpgNavigation.openExercises();
        window.FitnessRpgExercises.openExerciseDetails(button.dataset.exercise);
        return;
      } else {
        const day = Number(button.dataset.day || 1);
        const primary = primaryProgramId();
        const primaryWeek = action === "boss" ? Programs.getPlanningBossWeekNumber(primary) : programWeek(primary).weekNumber;
        const optionalId = button.dataset.optionalProgram;
        const id = optionalId || primary;
        const week = optionalId ? Number(button.dataset.week) : primaryWeek;
        const workout = Programs.getProgramDay(id, day, week);
        if (!workout || Number(workout.day) !== day || (optionalId && !workout.optional)) return;
        const context = { weekNumber: week, ...(optionalId ? { planningSource: "hero-optional" } : {}) };
        if (action === "customize") {
          window.FitnessRpgPersonalization?.openEditor(id, week, day, context.planningSource);
          return;
        }
        if (action === "preview") {
          const exercises = adaptWorkout(id, workout, context)?.exercises || [];
          Render.showModal({
            icon: "📋",
            title: workout.title,
            message: exercises.length ? "" : "Aucun exercice compatible pour cette séance.",
            okText: "Fermer",
            onOk: () => button.focus()
          });
          const content = document.querySelector("#rpgModalMessage");
          if (content && exercises.length) content.innerHTML = Render.renderProgramExerciseBlocksHtml(exercises);
          return;
        }
        if (["day", "boss", "repeat"].includes(action) && !requestRecovery(() => handle(button))) return;
        Programs.openProgramDetail(id, { weekNumber: week, dayNumber: day, ...context });
        if (action === "day") Programs.validateProgramDay(id, day, week, context);
        if (action === "repeat") Programs.startRepeatWeek(id, week);
        if (action === "boss") document.querySelector(".program-boss-choice")?.scrollIntoView({ block: "start" });
        return;
      }
    }
    State.saveProfile();
    Render.renderPlanningPage();
  }

  window.FitnessRpgHeroPlanning = { optionalSessions, controlsHtml, isPersonalized, programFor, previewSettings, saveSettings, updatePriority, render, handle, adaptWorkout, allowWorkout, saveRecovery, rewardEligibility, sessionSlots, weekQuotaHtml, emptyDayHtml, compatibleComplements, declaredRest, calendarBlocked, weeklyHistory, upcomingEssentials, upcomingEssentialHtml };
})();
