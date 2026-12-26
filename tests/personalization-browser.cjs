"use strict";
const assert = require("node:assert/strict");

module.exports = async function verifyPersonalization({ run, click, width, page, until, checkNav }) {
  const saved = await run("JSON.stringify(window.FitnessRpgState.getProfile())");
  await width(390);
  await run(`(() => {
    const state = window.FitnessRpgState;
    state.clearActiveProgramSession();
    const {id,camp}=state.getProfile();
    state.setProfile({ ...state.createDefaultProfile({ name: "Recette Coach", gender: "femme", goalId: "affinement-silhouette" }), id, camp });
    state.updateSportProfile({ preferredDuration: 20, trainingProfile: { activity: "regular", limitations: ["knees"] } });
    window.FitnessRpgHeroPlanning.saveSettings("affinement-silhouette", state.getSportProfile());
    window.FitnessRpgHeroPlanning.saveRecovery("ready");
    window.FitnessRpgNavigation.openPlanning();
  })()`);
  await click('[data-hero-plan="edit-profile"]');
  assert.equal(await run('Boolean(document.querySelector("#personalizationFields"))'), true);
  assert.equal(await run('document.querySelector("#sportKneeFriendlyInput").checked'), true);
  await click('#sportKneeFriendlyInput');
  assert.equal(await run(`(() => {
    const form = document.querySelector("#sportProfilePanel");
    const field = id => form.querySelector("#" + id);
    field("sportSessionsInput").value = "2";
    field("personalOptional").value = "0";
    form.querySelector('[name="sportAvailableDay"][value="tue"]').click();
    if (!field("sportWeekPreview").textContent.includes("Pas assez de jours")) return false;
    form.querySelector('[name="sportAvailableDay"][value="fri"]').click();
    const preview = field("sportWeekPreview").textContent;
    field("sportMedicalRestriction").click();
    if (!field("sportWeekPreview").textContent.includes("avis professionnel")) return false;
    field("sportMedicalRestriction").click();
    return preview.includes("mar · ven") && !preview.includes("Facultatives")
      && preview.includes("Prochaine séance") && window.FitnessRpgState.getSportProfile().sessionsPerWeek === 3;
  })()`), true);
  await click("#saveSportProfileButton");
  assert.deepEqual(await run(`(() => {
    window.FitnessRpgState.loadProfile();
    const s = window.FitnessRpgState.getSportProfile();
    const cards = [...document.querySelectorAll('#pagePlanning .planning-day-card')];
    const week = window.FitnessRpgState.getWeekKeys();
    return [s.kneeFriendly, s.trainingProfile.limitations.includes("knees"), s.sessionsPerWeek,
      cards.flatMap(card => card.querySelector('[data-hero-plan="day"]') ? [week.indexOf(card.dataset.date)] : []).sort()];
  })()`), [false, false, 2, [1,4]]);
  assert.equal(await run(`(() => {
    const state=window.FitnessRpgState, hero=window.FitnessRpgHeroPlanning;
    const originalToday=state.todayKey, keys=state.getWeekKeys();
    const snapshot=structuredClone(state.getProfile());
    try {
      state.todayKey=()=>keys[1];
      hero.saveRecovery("rest");
      window.FitnessRpgRender.renderPlanningPage();
      const cards=[...document.querySelectorAll('#pagePlanning .planning-day-card')];
      const rested=cards.find(card=>card.dataset.date===keys[1]);
      const friday=cards.find(card=>card.dataset.date===keys[4]);
      return rested.querySelector("h2")?.textContent==="Repos confirmé" &&
        !rested.querySelector('[data-hero-plan="day"]') &&
        Boolean(friday.querySelector('[data-hero-plan="day"]')) &&
        cards.filter(card=>card.querySelector('[data-hero-plan="day"]')).length===1 &&
        document.querySelector("#planningFollowup").textContent.includes("Mission sans créneau imposé");
    } finally {
      state.todayKey=originalToday;
      state.setProfile(snapshot);state.saveProfile();window.FitnessRpgRender.renderPlanningPage();
    }
  })()`),true);
  await click('[data-hero-plan="edit-profile"]');
  assert.equal(await run(`(() => {
    const form = document.querySelector("#sportProfilePanel");
    const search = form.querySelector("#personalSearch");
    search.value = "genou";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    const results = [...form.querySelectorAll("#personalExcluded label:not([hidden])")];
    return results.length > 0 && results.every(row => /genou/i.test(row.textContent))
      && form.querySelectorAll('input[value="knees"]').length === 1
      && form.querySelector('#personalSecondary option[value="affinement-silhouette"]').disabled
      && document.querySelectorAll('#pagePlanning [data-hero-plan="edit-profile"]').length === 1;
  })()`), true);
  await run(`(() => {
    const set = (id, value) => document.querySelector(id).value = value;
    set("#sportSessionsInput", "3");
    set("#sportLevelSelect", "beginner");
    set("#personalPhysical", "intermediate");
    set("#personalIntensity", "dynamic");
    set("#personalPosition", "standing");
    set("#personalSecondary", "souplesse");
    set("#personalOptional", "2");
    document.querySelector('[name="personalStyle"][value="mobility"]').checked = true;
    document.querySelector('#personalExcluded input[value="dragon_knee_clap"]').checked = true;
    document.querySelectorAll('[name="sportAvailableDay"]').forEach(input => input.checked = true);
  })()`);
  await click("#saveSportProfileButton");
  assert.equal(await run(`(() => {
    const sport = window.FitnessRpgState.getSportProfile(), pref = sport.personalization;
    return sport.level === "beginner" && pref.physicalLevel === "intermediate" && pref.intensity === "dynamic"
      && pref.secondaryGoal === "souplesse" && pref.excludedExerciseIds.includes("dragon_knee_clap");
  })()`), true);
  assert.equal(await run(`document.querySelectorAll('#pagePlanning [data-hero-plan="customize"]').length >= 5`), true);
  assert.equal(await checkNav(true), true);
  await click('[data-hero-plan="customize"][data-day="1"]');
  await run(`(() => {
    document.querySelector("#sessionMinutes").value = "12";
    document.querySelector("#sessionIntensity").value = "normal";
    document.querySelector("#sessionNoEquipment").checked = true;
  })()`);
  await click('[data-hero-plan="personal-preview"]');
  assert.match(await run('document.querySelector("#personalSessionPreview").textContent'), /Échauffement[\s\S]*Cycle 1[\s\S]*Retour au calme/);
  assert.equal(await run('document.documentElement.scrollWidth <= innerWidth + 1'), true);
  await click('[data-hero-plan="personal-save"]');
  assert.equal(await run('window.FitnessRpgPersonalization.getOverride("dragon-apprenti", 1, 1).minutes'), 12);
  await click('[data-hero-plan="day"][data-day="1"]');
  const prescription = await run('JSON.stringify(window.FitnessRpgState.getActiveProgramSession().adaptedExercises)');
  assert.equal(await run(`(() => {
    const active = window.FitnessRpgState.getActiveProgramSession();
    return active.heroPlanningWorkout && active.adaptation.personalizationVersion === 1
      && active.adaptation.durationLimitMinutes === 12
      && !active.adaptedExercises.some(item => item.exerciseId === "dragon_knee_clap");
  })()`), true);
  await page.send("Page.reload");
  await until(() => run('document.readyState === "complete" && Boolean(window.FitnessRpgPersonalization) && Boolean(window.FitnessRpgState.getActiveProgramSession())'), "Reprise de la séance personnalisée");
  assert.equal(await run('JSON.stringify(window.FitnessRpgState.getActiveProgramSession().adaptedExercises)'), prescription);
  await run('window.FitnessRpgState.clearActiveProgramSession(); window.FitnessRpgNavigation.openPlanning()');
  await run('document.querySelector("#personalProgress-planning").open = true');
  await click('[data-hero-plan="progress-8"][data-progress-location="planning"]');
  assert.equal(await run('document.querySelectorAll("#personalProgress-planning tbody tr").length'), 8);
  assert.equal(await run('document.documentElement.scrollWidth <= innerWidth + 1'), true);
  await width(1280);
  assert.equal(await run('document.documentElement.scrollWidth <= innerWidth + 1'), true);
  await width(390);
  assert.equal(await checkNav(true), true);
  console.log("Coach personnalisé vérifié dans Chrome à 390 et 1 280 px, formulaire sauvegardé, aperçu, ajustement, démarrage, reprise et bilan huit semaines.");
  await run(`window.FitnessRpgState.setProfile(${saved}); window.FitnessRpgState.saveProfile(); window.FitnessRpgNavigation.openPlanning()`);
};
