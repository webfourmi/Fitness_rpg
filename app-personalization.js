(() => {
  "use strict";
  const State = window.FitnessRpgState;
  const Render = window.FitnessRpgRender;
  const Data = window.FitnessRpgData;
  const Rules = window.FitnessRpgGoalRules;
  const Catalogue = window.FitnessRpgExerciseAdaptation;
  const Programs = window.FitnessRpgPrograms;
  const levels = { beginner: "Débutant", intermediate: "Intermédiaire", advanced: "Avancé" };
  const intensities = { gentle: "Douce", normal: "Normale", dynamic: "Dynamique", demanding: "Exigeante" };
  const positions = { mixed: "Debout et au sol", standing: "Entièrement debout", floor: "Préférence au sol" };
  const styles = { pilates: "Pilates", cardio: "Cardio", strength: "Renforcement", dance: "Danse", walk: "Marche", mobility: "Mobilité" };
  const escape = value => Render.escapeHtml(value);
  const known = (value, choices, fallback) => Object.hasOwn(choices, value) ? value : fallback;

  function normalize(value = {}, level = "beginner") {
    value = value && typeof value === "object" ? value : {};
    return {
      version: 1,
      physicalLevel: known(value.physicalLevel, levels, level),
      intensity: known(value.intensity, intensities, "normal"),
      position: known(value.position, positions, "mixed"),
      secondaryGoal: Rules.goalIds.includes(value.secondaryGoal) ? value.secondaryGoal : "",
      styles: Array.isArray(value.styles) ? [...new Set(value.styles.filter(id => Object.hasOwn(styles, id)))] : [],
      excludedExerciseIds: Array.isArray(value.excludedExerciseIds)
        ? [...new Set(value.excludedExerciseIds.filter(id => typeof id === "string" && Data.getExerciseById(id)))] : [],
      optionalCount: [0, 1, 2].includes(value.optionalCount) ? value.optionalCount : 2,
      useFavorites: value.useFavorites !== false
    };
  }

  function preferences(sport = State.getSportProfile()) {
    const result = normalize(sport.personalization, sport.level);
    if (result.secondaryGoal === State.getProfile()?.heroPlanning?.focus) result.secondaryGoal = "";
    return result;
  }

  function profileHtml(sport) {
    const saved = preferences(sport);
    const options = (choices, value) => Object.entries(choices).map(([id, label]) =>
      `<option value="${id}" ${value === id ? "selected" : ""}>${escape(label)}</option>`).join("");
    const excluded = new Set(saved.excludedExerciseIds);
    const exercises = [...Data.exercises].sort((a,b) => Number(excluded.has(b.id)) - Number(excluded.has(a.id))
      || a.title.localeCompare(b.title, "fr"));
    return {
      physical: `<label>Condition physique <select id="personalPhysical">
        ${options({ beginner: "En reprise", intermediate: "À l’aise", advanced: "Très à l’aise" }, saved.physicalLevel)}
      </select></label>`,
      intensity: `<label>Intensité <select id="personalIntensity">${options(intensities, saved.intensity)}</select></label>`,
      optional: `<label>Facultatives <select id="personalOptional">${options({ 0: "Aucune", 1: "1 séance", 2: "2 séances" }, String(saved.optionalCount))}</select></label>`,
      position: `<label>Position <select id="personalPosition">${options(positions, saved.position)}</select></label>`,
      affinities: `<div class="sport-profile-grid">
        <label>Objectif secondaire <select id="personalSecondary"><option value="">Aucun</option>
          ${options(Object.fromEntries(Rules.goalIds.map(id => [id, Rules.getRule(id, "beginner").title])), saved.secondaryGoal)}</select></label>
        </div>
        <p>L’objectif secondaire oriente les compléments. Tes activités préférées départagent les programmes compatibles avec ta priorité et ton niveau.</p>
        <fieldset><legend>Activités préférées</legend><div class="sport-choices">${Object.entries(styles).map(([id, label]) =>
          `<label><input type="checkbox" name="personalStyle" value="${id}" ${saved.styles.includes(id) ? "checked" : ""}> ${label}</label>`).join("")}</div></fieldset>
        <label class="sport-check"><input id="personalFavorites" type="checkbox" ${saved.useFavorites ? "checked" : ""}>Privilégier mes favoris parmi les mouvements compatibles</label>`,
      exclusions: `<label>Rechercher un exercice<input type="search" id="personalSearch" placeholder="Nom du mouvement" autocomplete="off"></label>
        <p>Les exercices cochés seront écartés des nouvelles séances personnalisées.</p>
        <div id="personalExcluded" class="sport-exclusions">${exercises.map(exercise =>
          `<label class="sport-check"><input type="checkbox" name="personalExcluded" value="${escape(exercise.id)}" ${excluded.has(exercise.id) ? "checked" : ""}>${escape(exercise.title)}</label>`).join("")}</div>
        <p id="personalNoResults" hidden>Aucun exercice trouvé.</p>`
    };
  }

  function readProfile(panel) {
    if (!panel.querySelector("#personalizationFields")) return preferences();
    const secondary = panel.querySelector("#personalSecondary").value;
    return normalize({
      physicalLevel: panel.querySelector("#personalPhysical").value,
      intensity: panel.querySelector("#personalIntensity").value,
      position: panel.querySelector("#personalPosition").value,
      secondaryGoal: secondary === panel.querySelector("#heroPlanningFocus").value ? "" : secondary,
      optionalCount: Number(panel.querySelector("#personalOptional").value),
      useFavorites: panel.querySelector("#personalFavorites").checked,
      styles: [...panel.querySelectorAll('[name="personalStyle"]:checked')].map(field => field.value),
      excludedExerciseIds: [...panel.querySelectorAll('[name="personalExcluded"]:checked')].map(field => field.value)
    }, panel.querySelector("#sportLevelSelect").value);
  }

  const rank = { beginner: 0, intermediate: 1, advanced: 2 };
  const seconds = item => Number(item.amount) * window.FitnessRpgWeightPlanning.secondsPerUnit(item.unit);
  const phaseType = item => Programs.parseProgramPhase(item.phase).type;
  const protectedPhase = item => ["warmup", "cooldown"].includes(phaseType(item));
  const recoveryMove = item => Catalogue.getMetadata(item.exerciseId)?.family === "breathing" || /récupération/i.test(item.phase || "");
  const working = item => !protectedPhase(item) && !recoveryMove(item);
  const estimate = (items, overhead = 5) => items.reduce((sum, item) => sum + seconds(item) + overhead, 0) / 60;
  const floorMove = id => Catalogue.getMetadata(id)?.supports?.includes("floor") ||
    ["pushups", "incline_pushups"].includes(id);

  function dose(item, factor) {
    const rate = window.FitnessRpgWeightPlanning.secondsPerUnit(item.unit);
    if (!rate || !Number.isFinite(Number(item.amount)) || item.amount <= 0) return null;
    const family = Catalogue.getMetadata(item.exerciseId)?.family;
    const hold = /plank|^core$|hollow/.test(item.exerciseId);
    const cap = rate === 4 ? 30 : hold ? 60 / rate
      : family === "cardio" ? 20 * 60 / rate : 120 / rate;
    const value = Math.min(cap, item.amount * factor);
    const amount = rate === 4 ? Math.floor(value) : Math.floor(value * 10) / 10;
    return amount >= (rate === 60 ? 0.1 : 1) ? { ...item, amount } : null;
  }

  function constrainedSport(sport, pref, light) {
    return { ...sport, personalization: pref,
      trainingProfile: { ...sport.trainingProfile,
        noImpact: Boolean(sport.trainingProfile?.noImpact),
        activity: light ? "inactive" : sport.trainingProfile?.activity } };
  }

  function alternatives(item, sport, pref, paused = [], light = false) {
    const source = Catalogue.getMetadata(item.exerciseId);
    if (!source?.automatic) return [];
    const favorites = pref.useFavorites ? State.getProfile()?.favoriteExerciseIds || [] : [];
    const maxIntensity = light ? "light" : pref.intensity === "demanding" && sport.level === "advanced" ? "vigorous" : "moderate";
    return [item.exerciseId, ...source.variants].filter((id, index, list) => list.indexOf(id) === index).filter(id => {
      const meta = Catalogue.getMetadata(id);
      const exercise = Data.getExerciseById(id);
      if (!meta || meta.family !== source.family || !exercise || pref.excludedExerciseIds.includes(id) || paused.includes(id)) return false;
      if (pref.position === "standing" && floorMove(id)) return false;
      const sourceRate = window.FitnessRpgWeightPlanning.secondsPerUnit(item.unit);
      const alternateRate = window.FitnessRpgWeightPlanning.secondsPerUnit(exercise.unit);
      if (id !== item.exerciseId && (!sourceRate || !alternateRate || (sourceRate === 4) !== (alternateRate === 4))) return false;
      return Catalogue.resolveMovement({ ...item, exerciseId: id }, sport, { paused, maxIntensity }).status === "keep";
    }).sort((a, b) => Number(favorites.includes(b)) - Number(favorites.includes(a)) ||
      (pref.position === "floor" ? Number(floorMove(b)) - Number(floorMove(a)) : 0));
  }

  function fit(items, minutes) {
    const budget = minutes * 60;
    let result = items.map(item => ({ ...item }));
    // Retirer d’abord un dernier tour complet, en conservant la préparation et la fin.
    const cycles = () => [...new Set(result.map(item => item.phase?.match(/Cycle (\d+)/)?.[1]).filter(Boolean))];
    while (estimate(result) * 60 > budget && cycles().length > 2) {
      const last = cycles().at(-1);
      result = result.filter(item => item.phase?.match(/Cycle (\d+)/)?.[1] !== last);
    }
    const fixed = result.filter(item => !working(item));
    const adjustable = result.filter(working);
    const reserve = fixed.reduce((sum, item) => sum + seconds(item) + 5, 0) + adjustable.length * 5;
    if (!adjustable.length || reserve + adjustable.length * 4 > budget) return [];
    const workSeconds = adjustable.reduce((sum, item) => sum + seconds(item), 0);
    const factor = Math.min(1, (budget - reserve) / workSeconds);
    result = result.flatMap(item => {
      const move = working(item) ? dose(item, factor) : item;
      return move ? [move] : [];
    });
    return result.some(working) && estimate(result) * 60 <= budget + 0.001 ? result : [];
  }

  function performanceSignal(exerciseId, unit, programId) {
    const seen = new Set();
    const samples = State.getPerformanceHistory().flatMap(record => {
      if (record.programId !== programId || !record.sourceSessionId || seen.has(record.sourceSessionId)) return [];
      const moves = (record.exercises || []).filter(item => item.exerciseId === exerciseId && item.unit === unit
        && !["warmup", "cooldown"].includes(Programs.parseProgramPhase(item.phase).type));
      const valid = moves.filter(item => Number.isFinite(item.actualAmount) && item.actualAmount >= 0
        && Number.isFinite(item.plannedAmount) && item.plannedAmount > 0);
      if (!valid.length) return [];
      seen.add(record.sourceSessionId);
      return [{ ratio: valid.reduce((sum, item) => sum + item.actualAmount, 0) /
        valid.reduce((sum, item) => sum + item.plannedAmount, 0), rpe: record.rpe }];
    }).slice(0, 2);
    if (samples.length === 2 && samples.every(sample => sample.ratio < 0.8 && sample.rpe >= 7)) return "reduce";
    return samples.length === 2 && samples.every(sample => sample.ratio >= 1.15 && sample.rpe >= 1 && sample.rpe <= 4) ? "progress" : "hold";
  }

  function advance(items, programId, coach, allowed, minutes, sport, pref) {
    if (!allowed || !coach?.increase) return null;
    const latest = State.getProfile()?.adaptiveCoach?.history?.[0];
    const permitted = new Set(latest?.movements || []);
    for (let index = 0; index < items.length; index++) {
      const item = items[index];
      if (!working(item) || !permitted.has(item.exerciseId) || item.amount < 1) continue;
      const current = Catalogue.getMetadata(item.exerciseId);
      if (current && performanceSignal(item.exerciseId, item.unit, programId) === "progress") {
        const harder = alternatives(item, sport, pref, coach.paused).find(id => {
          const meta = Catalogue.getMetadata(id);
          const effort = { light: 0, moderate: 1, vigorous: 2 };
          return id !== item.exerciseId &&
            (rank[meta.difficulty] > rank[current.difficulty] || effort[meta.intensity] > effort[current.intensity]) &&
            !meta.equipment.some(equipment => ["dumbbells", "kettlebell", "resistance-band"].includes(equipment) && !current.equipment.includes(equipment));
        });
        if (harder) {
          const alternate = Data.getExerciseById(harder);
          const replacement = { ...item, exerciseId: harder, cue: alternate.description || alternate.shortDescription || alternate.title };
          const next = items.map((move, position) => position === index ? replacement : move);
          if (estimate(next) <= minutes) return { exercises: next, title: alternate.title, variant: true };
        }
      }
      const rate = window.FitnessRpgWeightPlanning.secondsPerUnit(item.unit);
      const extra = rate === 4 ? item.amount >= 10 ? 1 : 0 :
        Math.floor(Math.min(item.amount * 0.1, 5 / rate) * 10) / 10;
      if (!extra) continue;
      const proposed = dose({ ...item, amount: item.amount + extra }, 1);
      if (!proposed || proposed.amount <= item.amount) continue;
      const next = items.map((move, position) => position === index ? proposed : move);
      if (estimate(next) > minutes) continue;
      return { exercises: next, title: Data.getExerciseById(item.exerciseId)?.title || item.exerciseId };
    }
    return null;
  }

  function adapt(id, workout, { boss = false, sport = State.getSportProfile(), planningSource, allowIncrease = true,
    focus = State.getProfile()?.heroPlanning?.focus, override = null, weekNumber = workout.dragonWeek || Programs.getPlanningBossWeekNumber(id) } = {}) {
    if (!focus) return null;
    const checked = Rules.assess(focus, sport);
    const coach = window.FitnessRpgAdaptiveCoach?.adjustment(id, boss ? "program-boss" : "program", focus);
    if (!checked.rule || coach?.blocked) return { exercises: [], restricted: true };
    override = override || getOverride(id, weekNumber, workout.day);
    const pref = { ...preferences(sport), ...override };
    if (override?.noEquipment) sport = { ...sport, equipment: [] };
    const todayRecovery = State.getProfile()?.heroPlanningRecovery;
    const readiness = todayRecovery?.date === State.todayKey() ? todayRecovery.choice : null;
    const optional = Boolean(workout.optional && planningSource === "hero-optional");
    const gradual = sport.trainingProfile?.activity === "inactive" || sport.trainingProfile?.recovery === "difficult";
    const light = gradual || pref.intensity === "gentle" || readiness === "tired" || coach?.factor < 1;
    const requested = Math.max(5, Math.min(180, Number(override?.minutes) || sport.preferredDuration));
    const minutes = Math.min(requested, gradual ? 10 : requested) *
      Math.min(coach?.factor ?? 1, readiness === "tired" ? 0.75 : readiness === "unknown" ? 0.85 : 1);
    const dragon = window.FitnessRpgDragon;
    let source = structuredClone(workout);
    if (dragon?.levels.includes(id)) {
      if (light) source = dragon.gentleWorkout(source);
      source = dragon.selectStanding(source, pref.position === "standing" || State.getProfile()?.dragonStanding || !sport.equipment.includes("mat"));
    }
    const routines = {
      advanced_standard_warmup: ["walk", "arm_circles", "squats", "bird_dog", "wall_pushups"],
      advanced_standard_cooldown: ["slow_walk", "thigh_calf_stretch", "hip_quad_stretch", "shoulder_arm_stretch", "slow_breathing"]
    };
    source.exercises = (source.exercises || []).flatMap(item => routines[item.exerciseId]
      ? routines[item.exerciseId].map(exerciseId => ({ ...item, exerciseId,
        amount: seconds(item) / 5, unit: "sec", excludeEndurance: true })) : [item]);
    const effectiveSport = constrainedSport(sport, pref, light);
    const paused = coach?.paused || [];
    let substitutions = 0;
    const omittedIds = [];
    let prepared = (source.exercises || []).flatMap(item => {
      const candidates = alternatives(item, effectiveSport, pref, paused, light);
      const requestedChoice = override?.replacements?.[item.exerciseId];
      const chosen = candidates.includes(requestedChoice) ? requestedChoice : candidates[0];
      if (!chosen) { omittedIds.push(item.exerciseId); return []; }
      if (chosen === item.exerciseId) return [{ ...item }];
      substitutions++;
      const { distanceKm, distanceOptional, ...move } = item;
      const alternate = Data.getExerciseById(chosen);
      return [{ ...move, exerciseId: chosen, cue: alternate.dragonMovement?.easy || alternate.description || alternate.title }];
    });
    if (optional && prepared.length >= 3) {
      const firstMeta = Catalogue.getMetadata(prepared[0].exerciseId);
      if (!prepared.some(item => phaseType(item) === "warmup") && firstMeta?.intensity === "light" &&
        ["cardio", "shoulderMobility", "hipMobility", "backMobility", "lowMobility"].includes(firstMeta.family)) {
        prepared[0] = { ...prepared[0], phase: "Échauffement", excludeEndurance: true };
      }
      if (!prepared.some(item => phaseType(item) === "cooldown") && recoveryMove(prepared.at(-1))) {
        prepared[prepared.length - 1] = { ...prepared.at(-1), phase: "Retour au calme", excludeEndurance: true };
      }
    }
    const technicalRank = rank[sport.level] ?? 0;
    const physicalDelta = (rank[pref.physicalLevel] ?? 0) - technicalRank;
    const intensityFactor = { gentle: 0.8, normal: 1, dynamic: 1.1, demanding: 1.2 }[pref.intensity];
    const factor = light ? 0.85 : Math.max(0.75, Math.min(optional ? 1 : 1.3, intensityFactor + physicalDelta * 0.05));
    let pieces = prepared.flatMap(item => {
      const reduction = working(item) && performanceSignal(item.exerciseId, item.unit, id) === "reduce" ? 0.85 : 1;
      const family = Catalogue.getMetadata(item.exerciseId)?.family;
      const emphasized = override?.emphasis === "cardio" ? family === "cardio"
        : override?.emphasis === "strength" ? ["trunk", "push", "pull", "squat", "hinge", "carry"].includes(family) : false;
      const scaled = protectedPhase(item) || recoveryMove(item) ? { ...item }
        : working(item) && !boss ? dose(item, Math.min(1.3, factor * (emphasized && !light ? 1.1 : 1)) * reduction) : dose(item, 1);
      return scaled ? [scaled] : [];
    });
    // Un tour supplémentaire réutilise la même séquence et ses récupérations.
    // La croissance par rapport au programme source reste plafonnée à 50 %.
    const main = pieces.filter(item => !protectedPhase(item));
    const sourceWork = prepared.filter(working).reduce((sum, item) => sum + seconds(item), 0);
    const cycleIds = [...new Set(main.map(item => item.phase?.match(/Cycle (\d+)/)?.[1]).filter(Boolean))];
    if (!light && !boss && !optional && cycleIds.length && estimate(pieces) < minutes * 0.8) {
      const lastCycle = cycleIds.at(-1);
      const extra = main.filter(item => item.phase?.match(/Cycle (\d+)/)?.[1] === lastCycle)
        .map(item => ({ ...item, phase: item.phase.replace(/Cycle \d+/, `Cycle ${Number(lastCycle) + 1}`) }));
      const newWork = pieces.concat(extra).filter(working).reduce((sum, item) => sum + seconds(item), 0);
      if (extra.some(working) && newWork <= sourceWork * 1.5 && estimate(pieces.concat(extra)) <= minutes) {
        const cooldown = pieces.findIndex(item => phaseType(item) === "cooldown");
        pieces.splice(cooldown < 0 ? pieces.length : cooldown, 0, ...extra);
      }
    }
    const missingPhase = ["warmup", "cooldown"].some(type => source.exercises.some(item => phaseType(item) === type)
      && !pieces.some(item => phaseType(item) === type));
    let exercises = missingPhase ? [] : fit(pieces, minutes);
    const progressionAllowed = !boss && !optional && !light && !sport.kneeFriendly &&
      !sport.trainingProfile?.limitations?.length && !Programs.getRepeatWeek(id) &&
      exercises.some(item => working(item) && (item.unit === "répétitions" ? item.amount >= 10 : seconds(item) >= 10));
    const acceptedKey = State.getProfile()?.adaptiveCoach?.history?.[0]?.comparisonKey;
    const sameSessionKind = !acceptedKey || acceptedKey === [id, boss ? "program-boss" : "program", workout.day].join("/");
    const progress = advance(exercises, id, coach,
      allowIncrease && progressionAllowed && sameSessionKind && readiness === "ready", minutes, effectiveSport, pref);
    if (progress) exercises = progress.exercises;
    const actualMinutes = estimate(exercises);
    const short = exercises.length && actualMinutes < requested * 0.7;
    const reason = progress ? `${progress.variant ? "Variante plus exigeante acceptée" : "Progression acceptée"} sur ${progress.title}. Les autres mouvements gardent leur prescription.`
      : !exercises.length ? "Aucune séance complète compatible avec ces contraintes et ce créneau. Choisis un créneau plus long ou un autre programme."
      : short ? "La séance reste plus courte que ton créneau pour respecter la progression du programme."
      : light ? "Séance allégée selon la récupération et le profil."
      : "Travail ajusté à ta condition physique et au temps disponible.";
    return { exercises, minutes, actualMinutes, focus, progressionAllowed, increased: Boolean(progress),
      substitutions, omitted: omittedIds.length, omittedIds, coachNote: reason,
      explanation: [intensities[pref.intensity], positions[pref.position], reason], personalizationVersion: 1 };
  }

  const overrideKey = (id, week, day) => [id, Number(week), Number(day)].join("/");
  function getOverride(id, week, day) {
    const value = State.getProfile()?.personalSessionOverrides?.[overrideKey(id, week, day)];
    return value?.date === State.todayKey() ? value : null;
  }

  function saveOverride(id, week, day, value) {
    const profile = State.getProfile();
    if (!profile || !Programs.getProgramDaysForWeek(id, week).some(item => Number(item.day) === Number(day))) return false;
    const previous = profile.personalSessionOverrides;
    const current = Object.fromEntries(Object.entries(previous || {}).filter(([, item]) => item?.date === State.todayKey()).slice(-19));
    const clean = {
      date: State.todayKey(), minutes: Math.max(5, Math.min(180, Number(value.minutes) || State.getSportProfile().preferredDuration)),
      intensity: known(value.intensity, intensities, preferences().intensity),
      position: known(value.position, positions, preferences().position),
      noEquipment: value.noEquipment === true,
      emphasis: ["cardio", "strength"].includes(value.emphasis) ? value.emphasis : "balanced",
      replacements: Object.fromEntries(Object.entries(value.replacements || {}).filter(([from, to]) => Data.getExerciseById(from) && Data.getExerciseById(to)))
    };
    profile.personalSessionOverrides = { ...current, [overrideKey(id, week, day)]: clean };
    try { State.saveProfile(); return true; }
    catch (error) { profile.personalSessionOverrides = previous; console.error("Ajustement non enregistré", error); return false; }
  }

  let editor = null;
  function editorValues() {
    const root = document.querySelector("#personalSessionEditor");
    if (!root || !root.querySelector("#sessionMinutes").checkValidity()) return null;
    return {
      minutes: Number(root.querySelector("#sessionMinutes").value),
      intensity: root.querySelector("#sessionIntensity").value,
      position: root.querySelector("#sessionPosition").value,
      noEquipment: root.querySelector("#sessionNoEquipment").checked,
      emphasis: root.querySelector("#sessionEmphasis").value,
      replacements: Object.fromEntries([...root.querySelectorAll("[data-session-replacement]")]
        .map(field => [field.dataset.sessionReplacement, field.value]))
    };
  }

  function openEditor(id, week, day, planningSource) {
    const workout = Programs.getProgramDay(id, day, week);
    if (!workout || State.getActiveProgramSession()) {
      Programs.showMessage({ title: "Séance en cours", message: "Termine ou quitte la séance en cours avant de préparer la suivante." });
      return;
    }
    editor = { id, week, day, workout, planningSource };
    const sport = State.getSportProfile();
    const pref = { ...preferences(sport), ...getOverride(id, week, day) };
    const options = (values, selected) => Object.entries(values).map(([key, label]) =>
      `<option value="${key}" ${selected === key ? "selected" : ""}>${escape(label)}</option>`).join("");
    const effectiveSport = pref.noEquipment ? { ...sport, equipment: [] } : sport;
    const paused = State.getProfile()?.adaptiveCoach?.safety?.paused || [];
    const moves = [...new Map(workout.exercises.filter(working).map(item => [item.exerciseId, item])).values()];
    Render.showModal({ icon: "⚙️", title: workout.title, okText: "Fermer" });
    document.querySelector("#rpgModalMessage").innerHTML = `<section id="personalSessionEditor">
      <p>Ces réglages s’appliquent à cette séance aujourd’hui. Elle conserve sa validation dans le programme.</p>
      <div class="sport-profile-grid">
        <label>Temps disponible en minutes <input id="sessionMinutes" type="number" min="5" max="180" step="1" value="${pref.minutes || sport.preferredDuration}"></label>
        <label>Intensité <select id="sessionIntensity">${options(intensities, pref.intensity)}</select></label>
        <label>Positions <select id="sessionPosition">${options(positions, pref.position)}</select></label>
        <label>Accent de la séance <select id="sessionEmphasis">${options({ balanced: "Équilibré", cardio: "Davantage de cardio", strength: "Davantage de renforcement" }, pref.emphasis || "balanced")}</select></label>
      </div>
      <label><input id="sessionNoEquipment" type="checkbox" ${pref.noEquipment ? "checked" : ""}> Sans matériel aujourd’hui</label>
      <details><summary>Remplacer un mouvement</summary><p>Les choix proposés respectent le profil enregistré. L’aperçu vérifie aussi les réglages ci-dessus.</p>
        ${moves.map(item => {
          const choices = alternatives(item, effectiveSport, pref, paused, pref.intensity === "gentle");
          return choices.length > 1 ? `<label>${escape(Data.getExerciseById(item.exerciseId)?.title || item.exerciseId)}
            <select data-session-replacement="${item.exerciseId}">${options(Object.fromEntries(choices.map(id => [id, Data.getExerciseById(id).title])), pref.replacements?.[item.exerciseId] || choices[0])}</select></label>` : "";
        }).join("") || "<p>Aucune variante supplémentaire compatible pour cette séance.</p>"}</details>
      <div class="planning-session-actions"><button type="button" class="secondary-btn" data-hero-plan="personal-preview">Actualiser l’aperçu</button>
        <button type="button" class="primary-btn" data-hero-plan="personal-save">Appliquer à cette séance</button></div>
      <button type="button" class="ghost-btn" data-hero-plan="personal-reset">Revenir aux réglages du profil</button>
      <p id="personalSessionStatus" role="status"></p><div id="personalSessionPreview"></div>
    </section>`;
    previewEditor();
  }

  function previewEditor() {
    const value = editorValues();
    if (!editor || !value) return null;
    const result = adapt(editor.id, editor.workout, { weekNumber: editor.week, planningSource: editor.planningSource, override: value });
    const status = document.querySelector("#personalSessionStatus");
    status.textContent = `${result.actualMinutes?.toLocaleString("fr-FR", { maximumFractionDigits: 1 }) || 0} min estimées. ${result.coachNote || "Profil à adapter."}`;
    document.querySelector("#personalSessionPreview").innerHTML = Render.renderProgramExerciseBlocksHtml(result.exercises);
    return result;
  }

  function handleEditor(action) {
    if (!action.startsWith("personal-")) return false;
    if (!editor) return true;
    if (action === "personal-reset") {
      const profile = State.getProfile();
      delete profile.personalSessionOverrides?.[overrideKey(editor.id, editor.week, editor.day)];
      State.saveProfile();
      openEditor(editor.id, editor.week, editor.day, editor.planningSource);
    } else if (action === "personal-save") {
      const result = previewEditor();
      if (result?.exercises.length && saveOverride(editor.id, editor.week, editor.day, editorValues())) {
        Render.closeModal();
        if (State.getPage() === "training") Render.renderGuildMission();
        else Render.renderPlanningPage();
      }
    } else previewEditor();
    return true;
  }

  function programStyle(id) {
    if (/mage|arcanes|flux|archimage/.test(id)) return "pilates";
    if (/danse|ballet/.test(id)) return "dance";
    if (/marche/.test(id)) return "walk";
    if (/coeur|souffle|cavalier/.test(id)) return "cardio";
    if (/sanctuaire/.test(id)) return "mobility";
    if (/forge|bras|arenes|rempart/.test(id)) return "strength";
    return null;
  }

  function accessible(program, sport) {
    const dragon = window.FitnessRpgDragon?.levels || [];
    const at = dragon.indexOf(program.id);
    return rank[window.FitnessRpgConfig.getProgramTier(program)] <= rank[sport.level]
      && (at < 1 || dragon.slice(0, at).every(id => State.isGoalProgramComplete(id)))
      && (program.id !== "epreuves-forge" || Programs.isForgeAccessible());
  }

  function rankOptionals(candidates, sport, rule) {
    const pref = preferences(sport);
    const secondary = Rules.getRule(pref.secondaryGoal, sport.level);
    const heroGoals = Rules.goalOptions(State.getGoalId()).flatMap(id => Rules.getRule(id, sport.level)?.families || []);
    const recent = State.getAllEntries().filter(entry => {
      const age = (Date.parse(State.todayKey()) - Date.parse(State.getEntryDateKey(entry))) / 86400000;
      return age >= 0 && age < 14;
    });
    const score = candidate => {
      const families = new Set(candidate.adapted?.exercises.filter(working).map(item => Catalogue.getMetadata(item.exerciseId)?.family));
      const style = programStyle(candidate.program.id);
      const liked = pref.styles.includes(style) || pref.styles.includes(candidate.activity === "stability" ? "pilates" : candidate.activity);
      const goals = (secondary?.families || []).filter(family => families.has(family)).length;
      const heroMatch = [...new Set(heroGoals)].filter(family => families.has(family)).length;
      const repetitions = recent.filter(entry => entry.programId === candidate.program.id &&
        Number(entry.dayNumber) === Number(candidate.day.day)).length;
      return (liked ? 5 : 0) + goals * 2 + heroMatch * 0.5 + candidate.relevance * 0.5 +
        (candidate.primary ? 1 : 0) - candidate.tierDistance - repetitions * 2;
    };
    const ranked = candidates.filter(candidate => candidate.completedThisWeek || accessible(candidate.program, sport))
      .sort((a, b) => Number(b.completedThisWeek) - Number(a.completedThisWeek) || score(b) - score(a) ||
        a.program.id.localeCompare(b.program.id) || a.day.day - b.day.day);
    const completed = ranked.filter(candidate => candidate.completedThisWeek);
    const selected = completed.slice(0, 2);
    const count = Math.max(selected.length, pref.optionalCount);
    const pending = ranked.filter(candidate => !candidate.completedThisWeek && candidate.adapted?.exercises.length);
    while (selected.length < count && pending.length) {
      const different = pending.findIndex(candidate => selected.every(previous => previous.activity !== candidate.activity));
      selected.push(pending.splice(different < 0 ? 0 : different, 1)[0]);
    }
    return selected;
  }

  function slots(sport, { essentialCount = 3, optionalCount = 2, used = [], essentialUsed = [] } = {}) {
    const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
    const availability = sport.trainingProfile?.availableDays || [];
    const available = days.map((_, index) => index).filter(index => !used.includes(index) &&
      (!availability.length || availability.includes(days[index])));
    // Les séances déjà réalisées utilisent une place du rythme hebdomadaire.
    // Les autres restent accessibles, même si elles n'ont pas de date cette semaine.
    const target = Math.min(3, sport.sessionsPerWeek || 3);
    const count = Math.min(essentialCount, available.length, Math.max(0, target - essentialUsed.length));
    const essentials = [];
    // Chercher parmi les combinaisons le meilleur espacement des essentielles.
    let best = -Infinity;
    const choose = (start, selected) => {
      if (selected.length === count) {
        const all = [...new Set([...essentialUsed, ...selected])].sort((a, b) => a - b);
        const distance = all.length > 1 ? Math.min(7 - all.at(-1) + all[0],
          ...all.slice(1).map((value, index) => value - all[index])) : 7;
        const score = distance * 100 - selected.reduce((sum, index) => sum + index, 0);
        if (score > best) { best = score; essentials.splice(0, essentials.length, ...selected); }
        return;
      }
      for (let index = start; index < available.length; index++) choose(index + 1, [...selected, available[index]]);
    };
    choose(0, []);
    const limit = Math.min(optionalCount, preferences(sport).optionalCount);
    const extras = available.filter(index => !essentials.includes(index)).slice(0, limit);
    return { essentials, extras };
  }

  function progressRows(count = 4) {
    count = count === 8 ? 8 : 4;
    const entries = [...new Map(State.getAllEntries().filter(entry => entry.id).map(entry => [entry.id, entry])).values()];
    const entryById = new Map(entries.map(entry => [entry.id, entry]));
    const history = State.getPerformanceHistory().filter(record => entryById.has(record.sourceSessionId));
    const unique = [...new Map(history.map(record => [record.sourceSessionId, record])).values()];
    const holds = unique.flatMap(record => (record.exercises || []).filter(item =>
      /plank|^core$|hollow/.test(item.exerciseId) && ["sec", "s", "secondes", "min", "minutes"].includes(item.unit)
      && Number.isFinite(item.actualAmount) && item.actualAmount > 0).map(item => ({ ...item, date: record.date })));
    const reference = [...holds].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0]?.exerciseId;
    const reps = unique.flatMap(record => (record.exercises || []).filter(item =>
      ["répétitions", "reps"].includes(item.unit) && Number.isFinite(item.actualAmount) && item.actualAmount > 0)
      .map(item => ({ ...item, date: record.date })));
    const repReference = [...reps].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0]?.exerciseId;
    const first = State.getWeekKeys()[0];
    const dateOffset = (key, days) => {
      const date = new Date(key + "T12:00:00Z"); date.setUTCDate(date.getUTCDate() + days); return date.toISOString().slice(0, 10);
    };
    const rows = Array.from({ length: count }, (_, index) => {
      const start = dateOffset(first, (index - count + 1) * 7);
      const keys = Array.from({ length: 7 }, (_, offset) => dateOffset(start, offset));
      const dates = new Set(keys);
      const weeklyEntries = entries.filter(entry => dates.has(State.getEntryDateKey(entry)));
      const weeklyIds = new Set(weeklyEntries.map(entry => entry.id));
      const records = unique.filter(record => weeklyIds.has(record.sourceSessionId));
      const endurance = [...window.FitnessRpgWeightPlanning.recordedDays(keys, { includeManual: false }).values()].reduce((sum, value) => sum + value, 0);
      const rpes = records.map(record => record.rpe).filter(value => Number.isFinite(value) && value >= 1 && value <= 10);
      const gainage = holds.filter(item => item.exerciseId === reference && dates.has(item.date))
        .map(item => item.actualAmount * window.FitnessRpgWeightPlanning.secondsPerUnit(item.unit));
      const comparable = reps.filter(item => item.exerciseId === repReference && dates.has(item.date));
      const loads = comparable.map(item => item.loadKg).filter(value => Number.isFinite(value) && value > 0);
      const reports = (State.getProfile()?.adaptiveCoach?.history || []).filter(item => weeklyIds.has(item.sessionId));
      return { start, endurance,
        activeDays: new Set(weeklyEntries.filter(entry => ["program", "program-boss", "exercise", "custom-program", "challenge", "program-complement"].includes(entry.type))
          .map(entry => State.getEntryDateKey(entry))).size,
        trainingMinutes: records.reduce((sum, record) => sum + (Number(record.durationMinutes) || 0), 0),
        effort: rpes.length ? rpes.reduce((sum, value) => sum + value, 0) / rpes.length : null,
        hold: gainage.length ? Math.max(...gainage) : null,
        reps: comparable.length ? Math.max(...comparable.map(item => item.actualAmount)) : null,
        load: loads.length ? Math.max(...loads) : null,
        recovery: reports.filter(item => item.recovery === "good").length,
        reports: reports.length };
    });
    return { rows, reference, repReference };
  }

  function progressHtml(location = "planning") {
    const count = State.getProfile()?.personalProgressWindow === 8 ? 8 : 4;
    const { rows, reference, repReference } = progressRows(count);
    const number = value => value == null ? "—" : Number(value).toLocaleString("fr-FR", { maximumFractionDigits: 1 });
    const date = key => new Date(key + "T12:00:00Z").toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
    const maximum = Math.max(1, ...rows.map(row => row.endurance));
    return `<details id="personalProgress-${location}" class="personal-progress"><summary>Mon évolution · ${count} semaines</summary>
      <div class="planning-session-actions">${[4, 8].map(period => `<button type="button" class="secondary-btn" data-hero-plan="progress-${period}" data-progress-location="${location}" aria-pressed="${period === count}">${period} semaines</button>`).join("")}</div>
      <p>Endurance enregistrée en minutes, semaine en cours incluse.</p>
      <div class="personal-progress-chart" role="img" aria-label="Endurance hebdomadaire. Les valeurs sont détaillées dans le tableau.">
        ${rows.map(row => `<div><span class="personal-progress-track"><span style="height:${Math.round(row.endurance / maximum * 100)}%"></span></span>
          <strong>${number(row.endurance)}</strong><small>${escape(date(row.start))}</small></div>`).join("")}</div>
      <div class="personal-progress-table" tabindex="0" role="region" aria-label="Détail de la progression sportive"><table>
        <caption>Comparaison des semaines enregistrées</caption><thead><tr><th>Semaine du</th><th>Jours actifs</th><th>Endurance min</th><th>Temps suivi min</th><th>Effort /10</th><th>Gainage s</th><th>Répétitions</th><th>Charge kg</th><th>Bonne récupération</th></tr></thead>
        <tbody>${rows.map(row => `<tr><th>${escape(date(row.start))}</th>${[row.activeDays, row.endurance, row.trainingMinutes, row.effort, row.hold, row.reps, row.load].map(value => `<td>${number(value)}</td>`).join("")}<td>${row.reports ? `${row.recovery}/${row.reports}` : "—"}</td></tr>`).join("")}</tbody></table></div>
      ${reference ? `<p>Gainage comparé à mouvement identique · ${escape(Data.getExerciseById(reference)?.title || reference)}.</p>` : ""}
      ${repReference ? `<p>Répétitions et charge · ${escape(Data.getExerciseById(repReference)?.title || repReference)}. Les charges et amplitudes peuvent varier.</p>` : ""}
      <p class="muted">Le temps suivi dépend du chronomètre des séances. Une valeur absente reste vide. La difficulté ressentie se lit avec le mouvement, la charge et la récupération.</p>
      <button type="button" class="ghost-btn" data-mobile-destination="camp">Mes mensurations au campement</button>
    </details>`;
  }

  function handleProgress(action, button) {
    if (!["progress-4", "progress-8"].includes(action)) return false;
    State.getProfile().personalProgressWindow = Number(action.slice(-1));
    State.saveProfile();
    Render.renderPlanningPage();
    window.FitnessRpgSport.renderPerformanceStatsCard();
    const panel = document.querySelector(`#personalProgress-${button.dataset.progressLocation || "planning"}`);
    if (panel) { panel.open = true; panel.querySelector(`[data-hero-plan="${action}"]`)?.focus(); }
    return true;
  }

  window.FitnessRpgPersonalization = { normalize, preferences, profileHtml, readProfile, programStyle, adapt, alternatives, estimate, fit,
    performanceSignal, getOverride, saveOverride, openEditor, handleEditor, rankOptionals, accessible, slots,
    progressRows, progressHtml, handleProgress };
})();
