(() => {
  "use strict";

  const dragon = window.FitnessRpgDragon;
  const state = window.FitnessRpgState;
  const render = window.FitnessRpgRender;
  const data = window.FitnessRpgData;
  const planning = window.FitnessRpgWeightPlanning;
  const catalogue = window.FitnessRpgExerciseAdaptation;
  const escape = (text) => render.escapeHtml(text);
  const number = (value) => Number(value.toFixed(1)).toLocaleString("fr-FR");
  const plankPositions = { wall: "Gainage debout au mur", knees: "Gainage sur les genoux", floor: "Gainage sur les pointes des pieds" };
  const measureFields = [
    ["waist", "Tour de taille", "cm", 500], ["navel", "Tour abdominal au nombril", "cm", 500],
    ["hips", "Tour de hanches", "cm", 500], ["plank", "Gainage confortable", "s", 120]
  ];
  const floor = ["dead_bug_simplified", "side_plank_knees", "bird_dog"];

  function adaptWorkout(workout, sport, { minutes, focus, paused = [], light = false }) {
    const equipment = new Set(sport.equipment || []);
    const limitations = new Set(sport.trainingProfile?.limitations || []);
    const tier = { beginner: 0, intermediate: 1, advanced: 2 };
    if (sport.kneeFriendly) limitations.add("knees");
    const reduced = light || sport.trainingProfile?.activity === "inactive";
    const prescription = reduced ? dragon.gentleWorkout(workout) : workout;
    const source = dragon.selectStanding(prescription, state.getProfile()?.dragonStanding || !equipment.has("mat"));
    const compatible = (id) => {
      const metadata = catalogue.getMetadata(id);
      return metadata && !paused.includes(id)
        && (tier[metadata.difficulty] ?? 2) <= (tier[sport.level] ?? 0)
        && (!limitations.has("balance") || metadata.balance === "low")
        && (!sport.smallSpace || metadata.limitedSpace)
        && (!reduced || metadata.intensity === "light")
        && metadata.equipment.every((item) => item === "wall" || equipment.has(item))
        && metadata.joints.every((item) => !limitations.has(item))
        && (!source.standing || !floor.includes(id));
    };
    let substitutions = 0;
    const exercises = source.exercises.flatMap((item) => {
      const metadata = catalogue.getMetadata(item.exerciseId);
      const movement = data.getExerciseById(item.exerciseId)?.dragonMovement;
      const fallback = metadata?.family === "cardio" ? "march_on_spot" : "dragon_split_arm_reach";
      const choice = [item.exerciseId, movement?.fallback, ...(metadata?.variants || []), fallback].find(compatible);
      if (!choice) return [];
      if (choice === item.exerciseId) return [item];

      const alternate = data.getExerciseById(choice);
      const currentRate = planning.secondsPerUnit(item.unit);
      const unit = alternate.dragonMovement?.family === "trunk" || alternate.categoryId === "strength"
        ? alternate.unit : item.unit;
      const rate = planning.secondsPerUnit(unit);
      if (!rate || !currentRate) return [];
      substitutions += 1;
      return [{ ...item, exerciseId: choice, unit,
        amount: Math.max(1, Math.round(item.amount * currentRate / rate)),
        cue: alternate.dragonMovement?.easy || alternate.description || alternate.shortDescription || alternate.title }];
    });

    const cycles = (item) => Number(item.phase?.match(/Cycle (\d+)/)?.[1] || 0);
    const essential = workout.dragonProgramId && workout.day <= 3;
    const singleCycle = reduced || minutes < (essential ? 10 : 12);
    const cycleLimit = singleCycle ? 1 : minutes < 18 ? 2 : 3;
    const preferred = exercises.filter((item) => cycles(item) <= cycleLimit);
    // Lorsqu’un tour est retiré, le retour au calme prend la place de sa pause finale.
    const lastCycleItem = preferred.findLastIndex((item) => cycles(item) > 0);
    if (essential && preferred[lastCycleItem]?.exerciseId === "slow_breathing") preferred.splice(lastCycleItem, 1);
    const fit = planning.fitWorkout(preferred, minutes, 5);
    const main = (item) => !["Échauffement", "Retour au calme"].includes(item.phase) &&
      catalogue.getMetadata(item.exerciseId)?.family !== "breathing";
    return {
      exercises: fit.some(main) ? fit : [],
      minutes, focus, progressionAllowed: false, increased: false, substitutions, omitted: source.exercises.length - fit.length,
      coachNote: "Circuit conservé dans son ordre. Retrouve une respiration confortable avant de repartir."
    };
  }

  function saveMeasures(values, date = state.todayKey()) {
    const profile = state.getProfile();
    if (!profile || !window.FitnessRpgCamp.isDate(date) || date > state.todayKey()) return false;
    const updates = {};
    for (const [key, , , max] of measureFields) {
      if (values[key] === "" || values[key] == null) continue;
      const amount = Number(values[key]);
      if (!Number.isFinite(amount) || amount < 1 || amount > max) return false;
      updates[key] = amount;
    }
    if (!Object.keys(updates).length) return false;
    const { waist, ...extras } = updates;
    if (extras.plank && !Object.hasOwn(plankPositions, values.position)) return false;
    if (extras.plank) extras.position = values.position;
    const previous = { weightWaist: profile.weightWaist, dragonMeasures: profile.dragonMeasures, updatedAt: profile.updatedAt };
    if (waist !== undefined) profile.weightWaist = { ...profile.weightWaist, [date]: waist };
    if (Object.keys(extras).length) {
      profile.dragonMeasures = { ...profile.dragonMeasures, [date]: { ...profile.dragonMeasures?.[date], ...extras } };
    }
    try {
      state.saveProfile();
      return true;
    } catch (error) {
      Object.assign(profile, previous);
      console.error("Fitness RPG · carnet non enregistré", error);
      return false;
    }
  }

  function dateOffset(key, days) {
    const date = new Date(`${key}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }

  function dateLabel(key) {
    const [year, month, day] = key.split("-");
    return `${day}/${month}/${year}`;
  }

  function series() {
    const profile = state.getProfile();
    if (!profile) return {};
    const valid = window.FitnessRpgCamp.isDate;
    const chronological = (points) => points.filter(({ date, value }) =>
      valid(date) && Number.isFinite(value) && value >= 0).sort((a, b) => a.date.localeCompare(b.date));
    const values = Object.entries(profile.dragonMeasures || {});
    const sport = state.getSportProfile?.();
    const recordedDate = String(sport?.lastUpdatedAt || "").slice(0, 10);
    const body = sport?.trainingProfile;
    const useExisting = (points, value) => points.length ? points
      : typeof value === "number" && valid(recordedDate) ? [{ date: recordedDate, value }] : [];
    const waist = chronological(Object.entries(profile.weightWaist || {}).map(([date, value]) => ({ date, value: Number(value) })));
    const weight = chronological(state.getWeights().map(({ date, value }) => ({ date, value: Number(value) })));
    const start = state.getWeekKeys()[0];
    const weekDates = Array.from({ length: 56 }, (_, index) => dateOffset(start, index - 49));
    const recorded = planning.recordedDays(weekDates, { includeManual: false });
    const weeks = Array.from({ length: 8 }, (_, index) => {
      const dates = weekDates.slice(index * 7, index * 7 + 7);
      return { date: dates[0], value: dates.reduce((total, date) => total + (recorded.get(date) || 0), 0) };
    });
    return {
      waist: useExisting(waist, body?.waistCm), weight: useExisting(weight, body?.weightKg), endurance: weeks,
      navel: chronological(values.map(([date, row]) => ({ date, value: Number(row?.navel) }))),
      hips: chronological(values.map(([date, row]) => ({ date, value: Number(row?.hips) }))),
      plank: chronological(values.map(([date, row]) =>
        ({ date, value: Number(row?.plank), position: Object.hasOwn(plankPositions, row?.position) ? row.position : "wall" })))
    };
  }

  function reviews(programId, history) {
    const entries = state.getAllEntries().filter((entry) => entry.programId === programId && ["program", "program-boss"].includes(entry.type));
    const dates = entries.map(state.getEntryDateKey).filter(window.FitnessRpgCamp.isDate).sort();
    if (!dates.length) return [];
    return Array.from({ length: 4 }, (_, index) => {
      const start = dateOffset(dates[0], 14 * index);
      const datesInPeriod = Array.from({ length: 14 }, (_, day) => dateOffset(start, day));
      const end = datesInPeriod.at(-1);
      const counts = new Set(entries.filter((entry) => entry.type === "program" && Number(entry.dayNumber) <= 3
        && datesInPeriod.includes(state.getEntryDateKey(entry))).map((entry) => `${entry.weekNumber}-${entry.dayNumber}`));
      const endurance = [...planning.recordedDays(datesInPeriod, { includeManual: false }).values()].reduce((a, b) => a + b, 0);
      const latest = (key) => history[key].findLast((point) => point.date >= start && point.date <= end);
      return { start, end, completed: end < state.todayKey(), count: counts.size, endurance,
        waist: latest("waist"), plank: latest("plank") };
    });
  }

  function chart(title, unit, points) {
    const recent = points.slice(-8);
    if (!recent.length) return `<section class="dragon-chart"><h4>${title}</h4><p>Aucun relevé.</p></section>`;
    const max = Math.max(1, ...recent.map((point) => point.value));
    const latest = recent.at(-1);
    return `<section class="dragon-chart">
      <h4>${title} · ${number(latest.value)} ${unit}</h4>
      <ol class="dragon-chart-bars" style="--dragon-columns:${recent.length}" aria-label="${title}">
        ${recent.map(({ date, value }) => `<li aria-label="${dateLabel(date)} · ${number(value)} ${unit}">
          <span>${number(value)}</span><i style="--dragon-height:${100 * value / max}%" aria-hidden="true"></i>
          <small>${dateLabel(date).slice(0, 5)}</small>
        </li>`).join("")}
      </ol>
    </section>`;
  }

  function resultsHtml(id) {
    const history = series();
    const checkpoints = reviews(id, history);
    return `<div class="dragon-charts">
      ${chart("Tour de taille", "cm", history.waist)}
      ${chart("Tour abdominal", "cm", history.navel)}
      ${chart("Tour de hanches", "cm", history.hips)}
      ${chart("Poids facultatif", "kg", history.weight)}
      ${Object.entries(plankPositions).map(([id, title]) =>
        chart(title, "s", history.plank.filter((point) => point.position === id))).join("")}
      ${chart("Endurance par semaine", "min", history.endurance)}
    </div>
    <h4>Bilan toutes les deux semaines</h4>
    ${checkpoints.length ? `<ol>${checkpoints.map((period) =>
      `<li><strong>${dateLabel(period.start)} – ${dateLabel(period.end)}</strong> · ${period.start > state.todayKey() ? "À venir"
        : `${period.count} séance(s) essentielle(s) · ${number(period.endurance)} min d’endurance${period.completed ? "" : " · En cours"}
          ${period.plank ? ` · ${plankPositions[period.plank.position]} ${number(period.plank.value)} s` : ""}
          ${period.waist ? ` · Taille ${number(period.waist.value)} cm` : ""}`}</li>`).join("")}</ol>`
      : "<p>Le premier bilan commence à la validation de ta première séance.</p>"}`;
  }

  function programHtml(id) {
    const profile = state.getProfile();
    if (!dragon.levels.includes(id) || !profile) return "";
    const today = state.todayKey();
    const measures = profile.dragonMeasures?.[today] || {};
    const locked = state.getActiveProgramSession()?.programId === id;
    const standing = profile.dragonStanding === true;
    const waist = profile.weightWaist?.[today];
    const detail = data.getProgramDetail(id);
    return `<div class="dragon-program-tools">
      <button class="secondary-btn" type="button" aria-pressed="${standing}" data-dragon-action="standing"
        data-program-id="${id}" ${locked ? "disabled" : ""}>Variante entièrement debout${standing ? " · Activée" : ""}</button>
      ${locked ? "<small>Le choix est disponible entre les séances.</small>" : ""}
      <details class="card dragon-tracker">
        <summary>Repères et matériel</summary>
        <p>${escape(detail.subtitle)}</p>
        <p>${escape(detail.material)}</p>
        <ul>${detail.notes.map((note) => `<li>${escape(note)}</li>`).join("")}</ul>
      </details>
      <details class="card dragon-tracker">
        <summary>Carnet de métamorphose</summary>
        <p>Relève les mesures dans les mêmes conditions. Elles sont facultatives et servent uniquement à ton suivi.</p>
        <form data-dragon-measures="${id}">
          <div class="dragon-measure-fields">
            ${measureFields.map(([key, title, unit, max]) =>
              `<label>${title} (${unit})<input name="${key}" type="number" step="any" min="1" max="${max}" inputmode="decimal"
                value="${escape(key === "waist" ? waist ?? "" : measures[key] ?? "")}"></label>`).join("")}
            <label>Variante de gainage
              <select name="position">${Object.entries(plankPositions).map(([value, name]) =>
                `<option value="${value}" ${value === measures.position ? "selected" : ""}>${name}</option>`).join("")}</select>
            </label>
          </div>
          <button type="submit" class="secondary-btn">Enregistrer les mesures du jour</button>
          <button type="button" class="secondary-btn" data-dragon-action="weight">Poids facultatif · Ouvrir le suivi</button>
          <p role="status"></p>
        </form>
        <div class="dragon-results">${resultsHtml(id)}</div>
      </details>
    </div>`;
  }

  function handle(button) {
    if (button.dataset.dragonAction === "weight") {
      window.FitnessRpgNavigation.openWeight();
      return;
    }
    const id = button.dataset.programId;
    if (!dragon.levels.includes(id) || state.getActiveProgramSession()?.programId === id) return;
    const profile = state.getProfile();
    const previous = profile.dragonStanding;
    profile.dragonStanding = !previous;
    try {
      state.saveProfile();
    } catch (error) {
      profile.dragonStanding = previous;
      console.error("Fitness RPG · variante non enregistrée", error);
      return;
    }
    render.renderProgramDetail(id);
    document.querySelector('[data-dragon-action="standing"]')?.focus();
  }

  function handleMeasures(event) {
    const form = event.target.closest("[data-dragon-measures]");
    if (!form) return;
    event.preventDefault();
    const id = form.dataset.dragonMeasures;
    const saved = saveMeasures(Object.fromEntries(new FormData(form)));
    form.querySelector("[role=status]").textContent = saved ? "Mesures du jour enregistrées." : "Renseigne au moins une mesure valide.";
    if (saved) form.closest(".dragon-tracker").querySelector(".dragon-results").innerHTML = resultsHtml(id);
  }

  Object.assign(dragon, { adaptWorkout, saveMeasures, series, reviews, programHtml, handle, handleMeasures });
})();
