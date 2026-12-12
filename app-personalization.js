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
    return normalize(sport.personalization, sport.level);
  }

  function profileHtml(sport) {
    const saved = preferences(sport);
    const options = (choices, value) => Object.entries(choices).map(([id, label]) =>
      `<option value="${id}" ${value === id ? "selected" : ""}>${escape(label)}</option>`).join("");
    const exercises = Data.exercises || [];
    return `<details class="sport-equipment-details" id="personalizationFields" open>
      <summary>Personnalisation du programme</summary>
      <p>Le niveau technique choisit les mouvements accessibles. La condition physique et l’intensité ajustent le travail proposé.</p>
      <div class="sport-profile-grid">
        <label>Condition physique <select id="personalPhysical">${options(levels, saved.physicalLevel)}</select></label>
        <label>Intensité souhaitée <select id="personalIntensity">${options(intensities, saved.intensity)}</select></label>
        <label>Positions <select id="personalPosition">${options(positions, saved.position)}</select></label>
        <label>Objectif secondaire <select id="personalSecondary"><option value="">Aucun</option>
          ${options(Object.fromEntries(Rules.goalIds.map(id => [id, Rules.getRule(id, "beginner").title])), saved.secondaryGoal)}</select></label>
        <label>Séances facultatives par semaine <select id="personalOptional">${options({ 0: "Aucune", 1: "Une", 2: "Deux" }, String(saved.optionalCount))}</select></label>
      </div>
      <fieldset><legend>Activités préférées</legend>${Object.entries(styles).map(([id, label]) =>
        `<label><input type="checkbox" name="personalStyle" value="${id}" ${saved.styles.includes(id) ? "checked" : ""}> ${label}</label>`).join(" ")}</fieldset>
      <p><label><input id="personalFavorites" type="checkbox" ${saved.useFavorites ? "checked" : ""}> Favoriser mes exercices favoris parmi les variantes compatibles</label></p>
      <label>Exercices à exclure <select id="personalExcluded" multiple size="5" aria-describedby="personalExcludedHint">
        ${exercises.map(exercise => `<option value="${escape(exercise.id)}" ${saved.excludedExerciseIds.includes(exercise.id) ? "selected" : ""}>${escape(exercise.title)}</option>`).join("")}</select></label>
      <p id="personalExcludedHint" class="muted">Plusieurs choix possibles. Une exclusion est prise en compte dans les nouvelles séances personnalisées.</p>
    </details>`;
  }

  function readProfile(panel) {
    if (!panel.querySelector("#personalizationFields")) return preferences();
    return normalize({
      physicalLevel: panel.querySelector("#personalPhysical").value,
      intensity: panel.querySelector("#personalIntensity").value,
      position: panel.querySelector("#personalPosition").value,
      secondaryGoal: panel.querySelector("#personalSecondary").value,
      optionalCount: Number(panel.querySelector("#personalOptional").value),
      useFavorites: panel.querySelector("#personalFavorites").checked,
      styles: [...panel.querySelectorAll('[name="personalStyle"]:checked')].map(field => field.value),
      excludedExerciseIds: [...panel.querySelector("#personalExcluded").selectedOptions].map(field => field.value)
    }, panel.querySelector("#sportLevelSelect").value);
  }

  window.FitnessRpgPersonalization = { normalize, preferences, profileHtml, readProfile };
})();
