// Recette du vestiaire dans un profil Chrome temporaire, sur une copie locale de l'application.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {spawn} = require("node:child_process");
const {until,connection,attach,closeChrome,clearTestProfile} = require("./chrome-pipe.cjs");

async function exerciseWardrobe() {
  for(let i=0; i<200 && !window.FitnessRpgApp?.ready; i++) await new Promise(resolve=>setTimeout(resolve,25));
  const check = (ok, label) => { if (!ok) throw Error(label); };
  try {
    const state = window.FitnessRpgState;
    const camp = window.FitnessRpgCamp;
    const render = window.FitnessRpgRender;
    const profilePrompt = document.querySelector("#sportProfilePrompt");
    window.FitnessRpgSport.promptForSportProfile();
    check(!profilePrompt.open, "Créer le héros avant de demander le profil sportif");
    state.createProfile({ name: "Test", gender: "femme" });
    camp.resolveOvernight();
    const rewardRoot=document.createElement("div");
    for(const place of ["pet","trophy"]){
      window.FitnessRpgCampViews.reset(place);
      rewardRoot.innerHTML=window.FitnessRpgCampViews.html(state.getProfile());
      check(!rewardRoot.querySelector(".refuge-card,.astral-statue,.hall-dragon,.hall-selectors"),
        "Pas de catalogue secret pour un nouveau héros : "+place);
    }
    window.FitnessRpgCampViews.reset("camp");
    const mystery=window.FitnessRpgRewards.getRewardFamiliars()[0];
    const chest={success:true,familiar:mystery,isNew:true,unlockedCount:1,totalCount:31};
    rewardRoot.innerHTML=render.renderChestRewardHtml(chest,false);
    check(!rewardRoot.textContent.includes(mystery.name) && !rewardRoot.querySelector(".reward-familiar-image"),"Coffre secret fermé");
    rewardRoot.innerHTML=render.renderChestRewardHtml(chest,true);
    check(rewardRoot.querySelector(".reward-discovery") && rewardRoot.textContent.includes(mystery.name) &&
      !rewardRoot.textContent.includes("1 / 31"),"Révélation du familier sans compteur");
    window.FitnessRpgSport.promptForSportProfile();
    check(profilePrompt.open, "Invitation affichée quand le profil sportif est vierge");
    const dismissed = new Promise(resolve => profilePrompt.addEventListener("close", resolve, { once: true }));
    profilePrompt.querySelector('[value="later"]').click();
    check(!profilePrompt.open && !state.getSportProfile().lastUpdatedAt, "Plus tard laisse le profil sportif vierge");
    await dismissed;
    window.FitnessRpgSport.promptForSportProfile();
    const openProfile = new Promise(resolve => profilePrompt.addEventListener("close", resolve, { once: true }));
    profilePrompt.querySelector('[value="edit"]').click();
    await openProfile;
    check(state.getPage() === "sport-settings" && document.querySelector('[name="sportAvailableDay"]').getClientRects().length,
      "Accès direct au formulaire unique et aux disponibilités");
    const nav = document.querySelector("#mobilePrimaryNav");
    const mobile = matchMedia("(max-width: 699px)").matches;
    const planning = document.querySelector("#pagePlanning");
    const checkCalendar = () => {
      const current = planning.querySelector("#planningToday .planning-day-card.today");
      const optional = planning.querySelector("#planningOptional");
      const week = planning.querySelector("#planningWeek");
      const tabs = [...week.querySelectorAll('[role="tab"]')];
      const keys = state.getWeekKeys();
      const selected = () => week.querySelector('[aria-selected="true"]');
      check(current?.dataset.date === state.todayKey() && current.getBoundingClientRect().height > 0,
        "La fiche du jour est affichée une seule fois en tête");
      check(current.getBoundingClientRect().bottom <= optional.getBoundingClientRect().top &&
        optional.getBoundingClientRect().bottom <= week.getBoundingClientRect().top, "Jour, facultatives, semaine");
      check(tabs.length === 7 && selected().getAttribute("aria-current") === "date", "Sept onglets et jour courant sélectionné");
      check(tabs.every(tab => tab.offsetTop === tabs[0].offsetTop && tab.offsetHeight >= 44), "Sept jours sur une ligne");
      check(planning.querySelectorAll(".planning-day-card").length === 7 &&
        !optional.querySelector('[data-optional-date="' + state.todayKey() + '"]'), "Pas de double fiche du jour");
      const before = JSON.stringify(state.getProfile());
      tabs.forEach((tab, index) => {
        tab.click();
        const panel = document.getElementById(tab.getAttribute("aria-controls"));
        check(selected() === tab && tab.dataset.date === keys[index] && tab.tabIndex === 0 &&
          panel.getAttribute("aria-labelledby") === tab.id && panel.getBoundingClientRect().height > 0 &&
          week.querySelectorAll('[role="tabpanel"]:not([hidden])').length === 1, "Un seul panneau visible pour " + keys[index]);
        check(keys[index] === state.todayKey() ? panel.querySelector("[data-planning-today]")
          : panel.querySelector(".planning-day-card").dataset.date === keys[index], "Fiche du bon jour");
      });
      for (const [key,index] of [["ArrowRight",0],["ArrowLeft",6],["Home",0],["End",6]]) {
        selected().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
        check(selected() === tabs[index] && document.activeElement === tabs[index], "Navigation clavier " + key);
      }
      tabs.find(tab => tab.hasAttribute("aria-current")).click();
      check(JSON.stringify(state.getProfile()) === before && !state.getActiveProgramSession(), "Navigation sans démarrage ni écriture");
    };
    const checkGuild = () => {
      const expected = [...document.querySelectorAll("#planningToday h2")].map(h => h.textContent);
      const mode = document.querySelector(".planning-modes [aria-pressed=true]").textContent;
      const profile = state.getProfile();
      const prior = [profile.totalXp, profile.camp.gold, state.getAllEntries().length];
      window.FitnessRpgNavigation.goTraining();
      const mission = document.querySelector("#guildMission");
      check(mission.innerText.includes(mode), "Mode actif indiqué sur la quête");
      if (window.FitnessRpgWeightPlanning.enabled() && !profile.heroPlanning) {
        check(document.querySelector("#guildCampaign").dataset.programId === window.FitnessRpgWeightPlanning.currentStage().id,
          "Campagne conforme au parcours historique Perte de poids");
      }
      check(JSON.stringify([...mission.querySelectorAll("h2")].map(h => h.textContent)) === JSON.stringify(expected),
        "Même activité sur la quête et dans le planning");
      check(document.querySelector("#guildName").textContent === profile.name &&
        document.querySelector("#guildGold").textContent === profile.camp.gold + " PO", "Identité et bourse réelles");
      check(document.querySelector("#heroImageFrame .camp-avatar") && document.querySelector("#homeButton svg"), "Portrait et navigation");
      check(mission.scrollWidth <= mission.clientWidth + 1, "Mission sans débordement");
      mission.querySelector('[data-mobile-destination="planning"]').click();
      check(!mission.childElementCount && state.getPage() === "planning", "Retour au calendrier sans action dupliquée");
      check(JSON.stringify(prior) === JSON.stringify([profile.totalXp, profile.camp.gold, state.getAllEntries().length]),
        "Consulter la quête ne donne aucune récompense");
    };
    const revealDay = (button) => {
      check(button, "Une séance datée reste accessible dans le calendrier");
      const panel = button.closest('[role="tabpanel"]');
      if (panel) document.getElementById(panel.getAttribute("aria-labelledby")).click();
      check(button.getBoundingClientRect().height > 0, "Bouton de séance visible");
    };
    const checkNavigation = (label) => {
      const bounds = nav.getBoundingClientRect();
      check(mobile ? bounds.height > 0 && bounds.bottom <= innerHeight : bounds.height === 0, label);
    };
    window.FitnessRpgNavigation.goHome();
    checkNavigation("Barre mobile visible à l’accueil avec un profil");
    window.FitnessRpgNavigation.openCoach();
    const previousCoach = state.getCoachId();
    for (const coach of Object.values(window.FitnessRpgData.coaches)) {
      document.querySelector(`.coach-carousel-dot[data-coach-id="${coach.id}"]`).click();
      check(document.querySelector(".coach-carousel-dot[aria-pressed=true]").textContent === coach.name &&
        document.querySelector(".coach-motto").textContent.includes(coach.start[0]) &&
        state.getCoachId() === previousCoach, "Aperçu du coach sans modification du profil");
    }
    document.querySelector("#cancelHeroSetupButton").click();
    check(state.getCoachId() === previousCoach, "Choix du coach annulé");
    const oldJournal = structuredClone(state.getJournal());
    const oldWeights = structuredClone(state.getWeights());
    const beforeArchiveXp = state.getProfile().totalXp;
    state.addJournalEntry({type:"exercise",title:"Chronique phase six",text:"Marche de test",xp:0});
    state.addWeight(82, state.todayKey());
    state.addWeight(81.5, state.todayKey());
    window.FitnessRpgNavigation.openMobileDestination("journal");
    check(document.querySelectorAll(".journal-filter-btn").length === 4, "Quatre filtres du journal");
    document.querySelector('[data-journal-filter="training"]').click();
    const journalSearch = document.querySelector("#journalSearchInput");
    journalSearch.value = "Chronique phase six";
    journalSearch.dispatchEvent(new Event("input",{bubbles:true}));
    check(document.querySelectorAll("#journalList .journal-entry").length === 1, "Recherche combinée au filtre");
    document.querySelector('[data-journal-filter="rewards"]').click();
    check(!document.querySelector("#journalList .journal-entry"), "Chronique exclue par le filtre récompenses");
    journalSearch.value = "";
    journalSearch.dispatchEvent(new Event("input",{bubbles:true}));
    document.querySelector('[data-journal-filter="all"]').click();
    window.FitnessRpgNavigation.openMobileDestination("statistics");
    document.querySelector(".statistics-details").open = true;
    for (const period of ["7","30","90","365","all"]) {
      document.querySelector(`[data-period="${period}"]`).click();
      check(document.querySelector(`[data-period="${period}"]`).getAttribute("aria-pressed") === "true" &&
        document.querySelector(".statistics-details").open && document.querySelector(".statistics-chart[role=img]"), "Période et détails conservés");
    }
    window.FitnessRpgNavigation.openMobileDestination("weight");
    for (const period of ["all","week","month"]) {
      const mode = document.querySelector("#weightView");
      mode.value = period;
      mode.dispatchEvent(new Event("change",{bubbles:true}));
      check(document.querySelectorAll("#weightHistory .delete-weight-btn").length >= 2 &&
        document.querySelector("#weightChart").getAttribute("aria-label").includes("mesure"), "Mesures et courbe accessibles");
    }
    const beforeDelete = state.getWeights().length;
    const originalConfirm = window.confirm;
    try {
      window.confirm = () => false;
      document.querySelector("#weightHistory .delete-weight-btn").click();
      check(state.getWeights().length === beforeDelete, "Annuler la suppression préserve les mesures");
      window.confirm = () => true;
      document.querySelector("#weightHistory .delete-weight-btn").click();
      check(state.getWeights().length === beforeDelete - 1, "Suppression limitée à une mesure du profil fictif");
    } finally { window.confirm = originalConfirm; }
    state.profile.journal = oldJournal;
    state.saveWeights(oldWeights);
    state.saveProfile();
    check(state.getProfile().totalXp === beforeArchiveXp, "Consultation des chroniques sans XP");
    window.FitnessRpgNavigation.openMobileDestination("programs");
    const programIds = new Set();
    for (const index of [1, 2, 0]) {
      const tabs = () => document.querySelectorAll(".program-level-tab");
      tabs()[index].click();
      check(tabs()[index].getAttribute("aria-pressed") === "true" &&
        document.activeElement === tabs()[index], "Niveau sélectionné et focus conservé");
      const cards = document.querySelectorAll("#programList .program-card");
      check(cards.length === Number(tabs()[index].querySelector("small").textContent), "Effectif du niveau");
      for (const card of cards) {
        check(card.querySelector(".program-emblem") && card.scrollWidth <= card.clientWidth + 1,
          "Programme illustré sans débordement");
        programIds.add(card.querySelector(".open-program-detail-btn").dataset.programId);
      }
    }
    check(programIds.size === window.FitnessRpgConfig.programs.length, "Catalogue complet");
    check(programIds.has("phenix-ardent"), "Le Phénix ardent est accessible dans le catalogue");
    const phenix = window.FitnessRpgData.exercises.filter(item => item.id.startsWith("phenix_"));
    check(phenix.length === 8, "Huit nouvelles fiches de mouvement");
    for (const exercise of phenix) {
      const img = new Image();
      img.src = exercise.images.female;
      await img.decode();
      check(img.naturalWidth === img.naturalHeight, "Illustration du Phénix carrée");
    }

    window.FitnessRpgNavigation.openMobileDestination("exercises");
    const search = document.querySelector("#exerciseSearchInput");
    search.value = "squat";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    check(document.querySelector("#exerciseSearchResults .toggle-exercise-favorite-btn"), "Favoris dans la recherche");
    document.querySelector("#clearExerciseSearchBtn").click();
    check(!search.value && document.querySelector(".exercise-category-card").offsetHeight, "Retour aux catégories");
    document.querySelector("#openCustomProgramBuilderBtn").click();
    check(document.querySelector("#customProgramNameInput"), "Création personnalisée disponible");
    document.querySelector("#backToExerciseCategoriesBtn").click();
    window.FitnessRpgNavigation.goHome();
    camp.resolveOvernight();
    const portraits = document.createElement("div");
    portraits.style.cssText = "position:absolute;left:0;top:0;width:180px";
    document.body.appendChild(portraits);
    for (const [gender, eyeLine] of [["homme", .087], ["femme", .119]]) {
      state.profile.gender = gender;
      for (const id of ["garnet-headband", "boss-gear-2", "trophy-sylph-ribbon", "trophy-campaign-grand-maitre-arcanes"]) {
        state.profile.camp.equipped.head = id;
        portraits.innerHTML = camp.avatar("Portrait de test", 'style="width:180px;height:279.27px"');
        const portrait = portraits.firstElementChild;
        const image = portrait.querySelector("img").getBoundingClientRect();
        const accessory = portrait.querySelector(".camp-avatar-headband").getBoundingClientRect();
        check(image.height > 0 && accessory.height > 0, "Portrait et coiffe visibles");
        check(accessory.bottom <= image.top + image.height * eyeLine, "Front dégagé au-dessus des yeux : " + gender + " / " + id);
        check(getComputedStyle(portrait, "::after").clipPath.startsWith("polygon"), "Blason à deux couches");
      }
    }
    delete state.profile.camp.equipped.head;
    state.profile.gender = "femme";
    portraits.remove();
    state.setGoal("pilates");
    window.FitnessRpgNavigation.openMobileDestination("goal");
    const goalList = document.querySelector("#goalChoiceList");
    check(goalList.textContent.includes("Tour du Mage") && goalList.textContent.includes("Prochaine étape"), "Parcours Pilates");
    check(goalList.querySelectorAll(".goal-choice-card").length === window.FitnessRpgConfig.goals.length &&
      goalList.querySelectorAll('.choose-goal-btn[aria-pressed="true"]').length === 1 &&
      goalList.querySelector('.choose-goal-btn[aria-pressed="true"]').dataset.goalId === "pilates",
      "Tous les objectifs et sélection explicite");

    state.profile.camp.claims[JSON.stringify(["campaign", "tour-mage"])] = true;
    render.renderGoalPage();
    check(state.getRecommendedProgram().id === "maitre-flux", "Recommandation après Tour du Mage");
    const catalog = goalList.querySelector("details");
    catalog.querySelector("summary").click();
    check(catalog.open && catalog.querySelectorAll("[data-program-id]").length === window.FitnessRpgConfig.programs.length
      && catalog.querySelector('[data-program-id="phenix-ardent"]'), "Catalogue complet incluant Le Phénix");
    catalog.querySelector('[data-program-id="cavalier-route"]').click();
    check(document.querySelector("#programDetail").dataset.programId === "cavalier-route", "Ouvrir un programme depuis le catalogue");
    for (const [page, selector, card] of [
      ["badges", "#badgeCarouselTrack", ".badge-card"],
      ["familiars", "#familiarCarouselTrack", ".familiar-card"]
    ]) {
      window.FitnessRpgNavigation.openMobileDestination(page);
      const track = document.querySelector(selector);
      if (page === "badges") {
        const visible=window.FitnessRpgProgress.getBadgeStatusList()
          .filter(badge=>badge.unlocked || !["program","program-boss"].includes(badge.type));
        check(track && track.querySelectorAll(card).length === visible.length &&
          [...track.querySelectorAll(".locked")].every(node => node.disabled), "Badges de trophées cachés, autres verrouillages conservés");
      } else {
        const count=window.FitnessRpgRewards.getUnlockedFamiliars().length;
        check((track?.querySelectorAll(card).length || 0) === count &&
          !document.querySelector(".familiar-mystery-card"), "Seulement les familiers acquis, même si collection vide");
        check(document.querySelector("[data-open-refuge]"), "Accès au refuge depuis la collection");
      }
      if(track) check([...track.querySelectorAll(card)].every(node => node.getBoundingClientRect().width <= track.clientWidth),
        "Fiches entièrement visibles dans leur colonne " + page);
    }
    window.FitnessRpgNavigation.openMobileDestination("backup");
    const backup = window.FitnessRpgBackup;
    const restoreButton = document.querySelector("#restoreBackupButton");
    check(restoreButton.disabled && !document.querySelector("#exportBackupButton").disabled, "Export accessible et restauration protégée");
    const savedRecords = JSON.stringify(backup.collectRecords());
    const fileInput = document.querySelector("#backupFileInput");
    const selectBackup = async (json, expected) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([json],"recette-phase7.json",{type:"application/json"}));
      fileInput.files = transfer.files;
      fileInput.dispatchEvent(new Event("change",{bubbles:true}));
      for (let i=0; i<100 && backup.importStatus.type === "loading"; i++) await new Promise(resolve=>setTimeout(resolve,25));
      check(backup.importStatus.type === expected, "Validation du fichier " + expected);
    };
    await selectBackup("{invalide", "error");
    check(restoreButton.disabled, "Fichier incorrect rejeté");
    await selectBackup(JSON.stringify(backup.buildBackup()), "success");
    check(!restoreButton.disabled && !document.querySelector("#backupPreview").classList.contains("hidden"), "Aperçu de restauration valide");
    document.querySelector("#clearBackupSelectionButton").click();
    check(restoreButton.disabled && JSON.stringify(backup.collectRecords()) === savedRecords, "Annulation sans modification des données");
    window.FitnessRpgNavigation.openMobileDestination("music");
    check(document.querySelector("#audioFileInput").accept === "audio/*" &&
      document.querySelector("#audioPlayer").controls &&
      document.querySelector("#pulseMusicButton") && document.querySelector("#stopMusicButton"),
      "Commandes audio existantes accessibles");
    window.FitnessRpgNavigation.openMobileDestination("programs");
    for (const [program, name, art] of [
      ["ballet-sylphes", "Ruban des Sylphes", "ribbon"],
      ["marche-aventurier", "Boussole des sentiers", "compass"],
      ["forge-guerrier", "Cape de la Forge", "ember"]
    ]) {
      render.renderProgramDetail(program);
      const preview = document.querySelector("#programDetail .program-trophy");
      const item=window.FitnessRpgCamp.campaignTrophy(program);
      if(!state.profile.camp.owned.includes(item.id)) {
        check(!preview, "Trophée non acquis caché : "+name);
        state.profile.camp.owned.push(item.id);
      }
      render.renderProgramDetail(program);
      const acquired=document.querySelector("#programDetail .program-trophy");
      check(acquired?.textContent.includes(name) && acquired.textContent.includes("Dans ton vestiaire"), name);
      const bounds = acquired.querySelector(".trophy-art--" + art).getBoundingClientRect();
      check(bounds.width > 0 && bounds.right <= innerWidth, "Illustration visible");
    }
    Object.assign(state.profile.camp, { gold: 100, owned: ["emerald-cloak", "trophy-trail-compass"],
      equipped: { cape: "emerald-cloak" } });
    state.saveProfile();
    window.FitnessRpgNavigation.openMobileDestination("camp");
    const wardrobe = document.querySelector("#campContent");
    const preview = wardrobe.querySelector('[data-fitting-action="preview"][data-camp-item="trophy-trail-compass"]');
    const slot = preview.closest("details");
    if (!slot.open) slot.querySelector("summary").click();
    check(preview.getClientRects().length, "Le bouton Essayer du vestiaire est visible");
    preview.click();
    check(wardrobe.querySelector(".camp-fitting .camp-avatar--trophee-sentiers"), "Aperçu au camp");
    wardrobe.querySelector('[data-fitting-action="cancel"]').click();
    check(!wardrobe.querySelector(".camp-fitting") && state.profile.camp.equipped.cape === "emerald-cloak", "Annulation");
    render.queueWorkoutSummary({ type: "program-boss", title: "Victoire", rewards: [
      { text: "Trophée obtenu · Boussole des sentiers", trophyId: "trophy-trail-compass" }] });
    render.renderWorkoutSummaryOverlay();
    const card = document.querySelector("#workoutSummaryCard");
    card.querySelector('[data-fitting-action="preview"]').click();
    const fitting = card.querySelector(".camp-fitting");
    check(fitting.querySelector(".camp-avatar--trophee-sentiers"), "Aperçu dans le bilan");
    const bounds = fitting.getBoundingClientRect();
    check(bounds.width > 0 && bounds.right <= innerWidth && bounds.left >= 0, "Largeur de l’essayage");
    fitting.querySelector('[data-fitting-action="confirm"]').click();
    state.loadProfile();
    check(state.profile.camp.equipped.broche === "trophy-trail-compass", "Équipement persistant");
    check(state.profile.camp.gold === 100 && state.profile.totalXp === 0, "Soldes conservés");
    check(!card.querySelector(".camp-fitting") && card.querySelector('[data-fitting-action="preview"]').disabled, "Bilan confirmé");
    state.setGoal("perte-poids");
    window.FitnessRpgNavigation.openMobileDestination("hero-menu");
    check(document.querySelector('#pageHeroMenu [data-mobile-destination="goal"]'), "Objectif du héros accessible depuis sa fiche");
    check(!document.querySelector("#pageHeroMenu #sportProfilePanel"), "Aucun formulaire en double dans la fiche");
    document.querySelector('#pageHeroMenu [data-mobile-destination="sport-settings"]').click();
    const panel = document.querySelector("#sportProfilePanel");
    panel.querySelector("#sportTrainingFields summary").click();
    const fields = panel.querySelector("#sportTrainingFields");
    check(fields.querySelector("#sportAgeGroup").getClientRects().length, "Formulaire sportif visible");
    check(fields.getBoundingClientRect().right <= innerWidth && fields.scrollWidth <= fields.clientWidth + 1,
      "Formulaire dans la largeur disponible");
    panel.querySelector("#sportLevelSelect").value = "advanced";
    panel.querySelector("#sportAgeGroup").value = "65+";
    panel.querySelector("#sportHabitualActivity").value = "inactive";
    panel.querySelector("#sportUsualRecovery").value = "variable";
    panel.querySelector('[name="sportAvailableDay"][value="fri"]').checked = true;
    check(!panel.querySelector('[data-mobile-destination="goal"]'), "Objectif du héros distinct de la priorité sportive");
    panel.querySelector("#sportDurationInput").value = "7";
    panel.querySelector("#sportMeasure-weightKg").value = "82.5";
    panel.querySelector("#saveSportProfileButton").click();
    state.loadProfile();
    window.FitnessRpgSport.promptForSportProfile();
    check(!profilePrompt.open, "Aucune invitation après enregistrement et rechargement");
    const sport = state.getSportProfile();
    const recommendation = window.FitnessRpgSport.getTrainingRecommendation(sport);
    check(sport.trainingProfile.recovery === "variable" && sport.trainingProfile.availableDays.includes("fri"),
      "Récupération et disponibilités conservées après rechargement");
    check(sport.trainingProfile.weightKg === 82.5 && recommendation.level === "advanced", "Profil sportif persistant");
    check(recommendation.initialMinutes === 7 && recommendation.includeBalance, "Reprise fractionnée et équilibre");
    check(panel.querySelector('[role="status"]').textContent.includes("enregistré"), "Confirmation d’enregistrement");
    panel.querySelector("#sportLevelSelect").value = "beginner";
    const equipment = panel.querySelector('input[name="sportEquipment"][value="wall"]');
    equipment.closest("details").open = true;
    equipment.click();
    panel.querySelector("#saveSportProfileButton").click();
    state.loadProfile();
    check(state.getSportProfile().equipment.includes("wall"), "Mur enregistré dans le matériel");
    window.FitnessRpgExercises.openExerciseDetails("pushups");
    check(document.querySelector("#rpgModalMessage").textContent.includes("Option selon ton profil · Pompes murales"),
      "Variante issue du profil affichée dans le grimoire");
    document.querySelector("#rpgModalOkButton").click();
    window.confirm = () => false;
    panel.querySelector("#clearTrainingProfileButton").click();
    check(state.getSportProfile().trainingProfile !== null, "Annulation de l’effacement");
    window.confirm = () => true;
    panel.querySelector("#clearTrainingProfileButton").click();
    state.loadProfile();
    check(state.getSportProfile().trainingProfile === null && state.profile.camp.gold === 100, "Effacement ciblé et acquis conservés");
    check(state.profile.planningMode === "standard", "L’édition du profil seule ne déclenche pas le planning personnalisé");
    window.FitnessRpgNavigation.openPlanning();
    checkCalendar();
    checkGuild();
    // Restaurer la configuration antérieure au Coach pour le parcours historique.
    delete state.profile.heroPlanning;
    delete state.profile.planningMode;
    state.getProfile().weightPlanningEnabled = true;
    state.saveProfile();
    window.FitnessRpgNavigation.openMobileDestination("planning");
    check(document.querySelector('[data-hero-plan="mode-personalized"]').getAttribute("aria-pressed") === "true",
      "Le parcours Perte de poids existant reste accessible");
    checkCalendar();
    checkGuild();
    check(planning.querySelectorAll('[data-planning-action="start"][data-source="active-program"]').length === 3, "Trois séances essentielles ouvertes");
    document.querySelector("#weightActivityMinutes").value = "12";
    document.querySelector('[data-weight-plan="log"]').click();
    check(document.querySelector("#planningFollowup").textContent.includes("12 min d’endurance"), "Minutes externes reportées");
    const weightStart = planning.querySelector('.planning-day-card [data-planning-action="start"][data-source="active-program"][data-day-number="1"]');
    revealDay(weightStart);
    window.FitnessRpgHeroPlanning.saveRecovery("ready");
    weightStart.click();
    check(state.getActiveProgramSession()?.weightPlanningWorkout, "Ouverture d’une séance adaptée du planning");
    check(state.loadActiveProgramSession()?.adaptedExercises.length, "Séance adaptée conservée à la reprise");
    const xpBeforeStop = state.getProfile().totalXp;
    const goldBeforeStop = state.getProfile().camp.gold;
    const stopButton = document.querySelector('[data-coach-stop="pain"]');
    check(stopButton, "Arrêt pour douleur accessible en séance");
    stopButton.click();
    check(!state.getActiveProgramSession(), "La séance s’arrête immédiatement");
    check(state.getProfile().totalXp === xpBeforeStop && state.getProfile().camp.gold === goldBeforeStop,
      "L’arrêt de sécurité conserve les acquis");
    state.loadProfile();
    check(state.getProfile().adaptiveCoach.safety.paused.length === 1, "Mouvement suspendu après rechargement");
    const originalToday = state.todayKey();
    state.todayKey = () => state.getWeekKeys()[originalToday === state.getWeekKeys()[6] ? 3 : 6];
    window.FitnessRpgNavigation.openMobileDestination("planning");
    const planningInfo = document.querySelector("#weightPlanningInfo");
    check(planningInfo.open, "La suspension reste visible au retour dans le planning");
    planningInfo.querySelector("summary").click();
    const measures = planningInfo.nextElementSibling.querySelector('[data-weight-plan="dashboard-measures"]');
    check(measures?.textContent.includes("Afficher mes mesures"), "Mesures juste sous les informations");
    measures.click();
    check(document.querySelector('[aria-label="Mesures facultatives"]'), "Affichage des mesures");
    document.querySelector('[data-weight-plan="dashboard-measures"]').click();
    check(!document.querySelector('[aria-label="Mesures facultatives"]'), "Masquage des mesures");
    const dashboard = document.querySelector('[aria-label="Suivi du parcours"]');
    check(dashboard && !dashboard.querySelector('[aria-label="Mesures facultatives"]'), "Suivi visible, mesures masquées par défaut");
    dashboard.querySelector('[data-weight-plan="dashboard-rest"]').click();
    const restReward = document.querySelector('[data-milestone="weight-rest"]');
    check(restReward, "Le repos prévu ouvre le trophée");
    restReward.click();
    const balance = state.getProfile().camp.gold;
    restReward.click();
    state.loadProfile();
    check(state.getProfile().camp.owned.filter(id => id === "weight-rest").length === 1, "Trophée enregistré une seule fois");
    check(state.getProfile().camp.gold === balance, "Bourse inchangée au second clic");
    window.FitnessRpgNavigation.openMobileDestination("camp");
    check(document.querySelector("#campContent").textContent.includes("Sage du campement"), "Récompense visible dans le vestiaire");
    const titles = () => document.querySelector("#campTitles");
    check(!titles().open, "Titres repliés par défaut");
    titles().querySelector("summary").click();
    const titleCard = () => titles().querySelector(".camp-item strong").textContent;
    const firstTitle = titleCard();
    titles().querySelector('[data-camp-title-step="1"]').click();
    check(titles().open && titleCard() !== firstTitle, "Le titre suivant est affiché sans replier la section");
    check(document.activeElement.dataset.campTitleStep === "1", "Focus conservé sur la flèche");
    titles().querySelector('[data-camp-title-step="-1"]').click();
    check(titleCard() === firstTitle, "Retour au titre précédent");
    titles().querySelector("summary").click();
    check(!titles().open, "La section Titres peut être repliée");
    window.FitnessRpgNavigation.openMobileDestination("planning");
    check(planning.querySelector("#planningToday h2").textContent === "Repos confirmé" &&
      !planning.querySelector('#planningToday [data-planning-action="start"][data-source="active-program"]'), "Le repos enregistré ne propose aucune séance datée");
    // Reprendre à la semaine suivante, sans annuler le repos ni ses récompenses.
    const advanceWeek = () => {
      const next = state.getWeekKeys().map(key => {
        const date = new Date(key + "T12:00:00Z");
        date.setUTCDate(date.getUTCDate() + 7);
        return date.toISOString().slice(0,10);
      });
      state.getWeekKeys = () => next;
      state.todayKey = () => next[0];
    };
    advanceWeek();
    window.FitnessRpgNavigation.openMobileDestination("planning");
    const resumeWeight = planning.querySelector('.planning-day-card [data-planning-action="start"][data-source="active-program"][data-day-number="1"]');
    revealDay(resumeWeight);
    window.FitnessRpgHeroPlanning.saveRecovery("ready");
    resumeWeight.click();
    const guided = state.getActiveProgramSession();
    checkNavigation("Barre mobile visible pendant la séance guidée");
    if (mobile) {
      const dock = document.querySelector(".guided-action-dock").getBoundingClientRect();
      const bar = nav.getBoundingClientRect();
      check(dock.height > 0 && dock.bottom < bar.top && dock.right <= innerWidth,
        "Commandes de séance visibles au-dessus de la barre mobile");
    }
    const programs = window.FitnessRpgPrograms;
    const movements = programs.getActiveProgramWorkout(guided).exercises;
    movements.forEach((item, index) => state.completeProgramSessionExercise(`${index}-${item.exerciseId}`));
    programs.finishProgramSession();
    const earnedXp = state.getProfile().totalXp;
    const earnedGold = state.getProfile().camp.gold;
    programs.finishProgramSession();
    check(state.getAllEntries().filter(item => item.id === guided.id).length === 1, "Une seule entrée après double validation");
    check(state.getJournal().filter(item => item.sessionId === guided.id).length === 1, "Une seule ligne de journal");
    check(state.getProfile().totalXp === earnedXp && state.getProfile().camp.gold === earnedGold, "Récompenses de séance uniques");
    advanceWeek();
    state.todayKey = () => state.getWeekKeys()[6];
    state.setActiveProgramId("marche-aventurier");
    state.updateSportProfile({ preferredDuration: 7, sessionsPerWeek: 3, trainingProfile: { activity: "regular" } });
    window.FitnessRpgNavigation.openMobileDestination("planning");
    document.querySelector('[data-hero-plan="edit-profile"]').click();
    check(state.getPage() === "sport-settings", "Les paramètres s’ouvrent sur une page dédiée");
    document.querySelector("#heroPlanningFocus").value = "endurance";
    document.querySelector("#saveSportProfileButton").click();
    check(document.querySelector("#planningWeekQuota").textContent.includes("Marche de l’aventurier"), "Programme principal préservé");
    const originalGoal = state.getGoalId();
    document.querySelector('[data-hero-plan="edit-profile"]').click();
    const priority = document.querySelector("#heroPlanningFocus");
    priority.value = "souplesse";
    priority.dispatchEvent(new Event("change", { bubbles: true }));
    document.querySelector('#pageSportSettings [data-mobile-destination="planning"]').click();
    state.loadProfile();
    check(state.getProfile().heroPlanning.focus === "souplesse", "La priorité choisie est enregistrée avant le retour au planning");
    check(state.getGoalId() === originalGoal, "La priorité du planning est enregistrée avec l’objectif initial du héros");
    check(document.querySelector("#planningFollowup").textContent.includes("Priorité sportive · Souplesse"), "Le planning affiche la priorité enregistrée");
    document.querySelector('[data-hero-plan="edit-profile"]').click();
    check(document.querySelector("#heroPlanningFocus").value === "souplesse", "Le réglage enregistré est sélectionné à la réouverture");
    window.FitnessRpgNavigation.openPlanning();
    const hero = window.FitnessRpgHeroPlanning;
    const originalSport = state.getSportProfile();
    const originalXp = state.getProfile().totalXp;
    const originalEntries = state.getAllEntries().length;
    hero.saveSettings("endurance", { ...originalSport, level: "intermediate" });
    check(state.getProfile().heroPlanning.programId !== "marche-aventurier", "Le niveau change le programme personnalisé");
    hero.saveSettings("souplesse", { ...originalSport, level: "beginner" });
    check(state.getProfile().heroPlanning.programId !== "marche-aventurier", "La priorité change le programme personnalisé");
    hero.saveSettings("endurance", originalSport);
    render.renderPlanningPage();
    check(state.getProfile().totalXp === originalXp && state.getAllEntries().length === originalEntries, "Les changements préservent les acquis");
    checkCalendar();
    checkGuild();
    check(planning.querySelectorAll('.planning-day-card [data-hero-plan="day"]:not([data-optional-program])').length === 3,
      "Trois séances essentielles du programme actif, même le dimanche");
    const options = [...planning.querySelectorAll('.planning-day-card [data-hero-plan="day"][data-optional-program]')];
    check(options.length === 2, "Deux séances facultatives du catalogue dans le calendrier");
    check(options.every(button => programs.getProgramDay(button.dataset.optionalProgram, Number(button.dataset.day),
      Number(button.dataset.weekNumber))?.exercises.length), "Les séances facultatives existent dans leur programme source");
    const regular = programs.getPlanningCalendar({personalized:false});
    check(JSON.stringify(regular.optional.map(s=>[s.programId,s.weekNumber,s.dayNumber])) ===
      JSON.stringify(options.map(button=>[button.dataset.optionalProgram,Number(button.dataset.weekNumber),Number(button.dataset.day)])
        .sort((a,b)=>regular.optional.findIndex(s=>s.programId===a[0]&&s.weekNumber===a[1]&&s.dayNumber===a[2])-regular.optional.findIndex(s=>s.programId===b[0]&&s.weekNumber===b[1]&&s.dayNumber===b[2]))),
      "Les facultatives sont les mêmes qu'en standard");
    if (mobile) {
      const rightEdge = document.documentElement.clientWidth;
      const overflowing = [...document.querySelectorAll("#pagePlanning *, #appHeader, #mobilePrimaryNav")]
        .filter(node => node.getBoundingClientRect().right > rightEdge + 1)
        .slice(0, 8)
        .map(node => node.id || node.getAttribute("class") || node.tagName);
      check(document.documentElement.scrollWidth <= rightEdge + 1,
        "Planning personnalisé sans débordement horizontal (" + overflowing.join(", ") + ")");
    }
    check(window.FitnessRpgHeroPlanning.saveRecovery("ready"), "Récupération confirmée");
    state.addTrainingEntry({ id: "endurance-browser", type: "exercise", title: "Marche", exerciseId: "walk",
      date: state.todayKey(), amount: 8, unit: "min" });
    render.renderPlanningPage();
    check([...document.querySelectorAll('#planningToday [aria-label="Activités réalisées"]')].some(node => node.textContent.includes("Marche")), "La marche du journal apparaît dans le planning");
    const totals = document.querySelector("#planningEnduranceTotals");
    check(totals.textContent.includes("Endurance aujourd’hui · 8 min") &&
      totals.textContent.includes("Endurance cette semaine · 8 min"), "Le planning reprend automatiquement les minutes du journal");
    const complement = document.querySelector('#planningFollowup [data-hero-plan="start-complement"]');
    check(complement?.textContent.includes(" min"), "Le complément libre indique sa durée hors calendrier");
    complement.click();
    const timer = state.getActiveTimerSession();
    check(timer?.exerciseId === complement.dataset.exercise && timer.durationSeconds > 0 && timer.durationSeconds <= 7 * 60,
      "Le complément lance le minuteur avec une durée adaptée au planning");
    window.FitnessRpgExercises.stopTimer();

    const optionalStart = planning.querySelector('.planning-day-card [data-hero-plan="day"][data-optional-program]');
    revealDay(optionalStart);
    const sourceId = optionalStart.dataset.optionalProgram;
    const sourceDay = Number(optionalStart.dataset.day);
    const sourceWeek = Number(optionalStart.dataset.weekNumber);
    const sourceDate = optionalStart.dataset.dateKey;
    const originalWorkout = JSON.stringify(programs.getProgramDay(sourceId, sourceDay, sourceWeek));
    optionalStart.click();
    const optionalSession = state.getActiveProgramSession();
    check(sourceId !== "marche-aventurier" && optionalSession?.programId === sourceId
      && optionalSession.heroPlanningWorkout && optionalSession.adaptedExercises.length,
      "Le complément d’un autre programme démarre en version adaptée");
    check(optionalSession.adaptation.estimatedDurationMinutes <= 7, "Le complément respecte la durée du profil");
    check(JSON.stringify(programs.getProgramDay(sourceId, sourceDay, sourceWeek)) === originalWorkout,
      "La séance source du complément ne change pas");
    optionalSession.adaptedExercises.forEach((item, index) => state.completeProgramSessionExercise(`${index}-${item.exerciseId}`));
    programs.finishProgramSession();
    const optionalXp = state.getProfile().totalXp;
    const optionalGold = state.getProfile().camp.gold;
    programs.finishProgramSession();
    check(state.getProfile().totalXp === optionalXp && state.getProfile().camp.gold === optionalGold,
      "Le complément n’est récompensé qu’une fois");
    check(!programs.isProgramBossUnlocked("marche-aventurier", 1), "Le complément ne valide pas les séances essentielles");
    check(state.getActiveProgramId() === "marche-aventurier", "Le complément ne change pas le programme principal");
    window.FitnessRpgNavigation.openPlanning();
    check([...planning.querySelectorAll(`.planning-day-card[data-date="${sourceDate}"] p`)].some(node =>
      node.textContent.includes("Complément facultatif") && node.textContent.includes("Séance validée")),
      "Le complément validé apparaît à la date enregistrée");

    const sessionPreview = planning.querySelector('.planning-day-card [data-hero-plan="preview"]:not([data-optional-program])');
    const sessionStart = planning.querySelector('.planning-day-card [data-hero-plan="day"]:not([data-optional-program])');
    revealDay(sessionPreview);
    check(sessionPreview.getBoundingClientRect().top === sessionStart.getBoundingClientRect().top, "Les deux boutons sont sur la même ligne");
    sessionPreview.click();
    const previewItem = document.querySelector("#programDetail .program-cycle-preview li");
    check(previewItem?.querySelector("span")?.textContent.trim()
      && /\d/.test(previewItem.querySelector("strong")?.textContent || ""), "L’aperçu affiche les exercices et leurs quantités");
    check(!state.getActiveProgramSession(), "Voir la séance ne démarre pas de séance");
    window.FitnessRpgNavigation.openPlanning();
    const startAfterPreview = planning.querySelector('.planning-day-card [data-hero-plan="day"]:not([data-optional-program])');
    revealDay(startAfterPreview);
    startAfterPreview.click();
    const heroSession = state.getActiveProgramSession();
    check(heroSession?.heroPlanningWorkout && heroSession.adaptedExercises.length, "Séance lancée depuis La Voie du Héros");
    check(state.loadActiveProgramSession().heroPlanningWorkout, "Séance personnalisée conservée après rechargement");
    check(document.querySelector('[data-coach-stop="pain"]'), "Arrêt de sécurité disponible dans La Voie du Héros");
    document.body.dataset.wardrobeTest = "passed";
  } catch (error) {
    document.body.dataset.wardrobeTest = String(error);
  }
}

// Rejouer le vestiaire sur le profil temporaire, une fois le scénario sportif terminé.
async function checkClassicEquipment(gender) {
  const profile = window.FitnessRpgState.getProfile();
  profile.gender = gender;
  profile.camp.owned = ["garnet-headband", "boss-gear-2", "boss-gear-7", "indigo-tunic", "boss-gear-3", "boss-gear-8"];
  profile.camp.equipped = { head: "boss-gear-7", outfit: "indigo-tunic" };
  window.FitnessRpgNavigation.openMobileDestination("camp");
  const button = (action, value) => document.querySelector('.astral [data-astral="' + action + '"][data-value="' + value + '"]');
  button("view", "bag").click();
  for (const slot of ["head", "outfit"]) {
    button("bag-slot", slot).click();
    const cards = [...document.querySelectorAll('.astral [data-astral="bag-try"]')];
    if (cards.length !== 3) throw Error("Trois objets attendus pour " + slot);
    for (const card of [button("bag-slot", slot), ...cards]) {
      const svg = card.querySelector(".bag-icon svg.classic-" + slot);
      if (!svg?.querySelector("use")) throw Error("Dessin absent pour " + card.dataset.value);
      const item = svg.getBoundingClientRect(), box = card.getBoundingClientRect();
      const offset = (item.left + item.right - box.left - box.right) / 2;
      if (item.width <= 0 || item.height <= 0 || item.left < box.left || item.right > box.right ||
          item.top < box.top || item.bottom > box.bottom || Math.abs(offset) > 1)
        throw Error("Objet décentré ou hors cadre " + card.dataset.value + " (" + offset + " px)");
    }
  }
  document.querySelector('.astral [data-astral="bag-zoom"]').click();
  const image = document.querySelector("#imageOverlayImg");
  await image.decode();
  const portrait = image.getBoundingClientRect();
  const tunic = document.querySelector("#imageOverlayAvatar .classic-outfit").getBoundingClientRect();
  if (!portrait.width || ["left","right","top","bottom"].some(side => Math.abs(tunic[side] - portrait[side]) > 1))
    throw Error("Tunique décalée dans la loupe pour " + gender);
  const head = document.querySelector("#imageOverlayAvatar .classic-head").getBoundingClientRect();
  if (!head.width || head.bottom > portrait.top + portrait.height * (gender === "femme" ? .119 : .087))
    throw Error("Diadème absent ou trop bas pour " + gender);
}

// Une capture --dump-dom pouvait se terminer avant les événements de
// fermeture des dialogues. Attendre la promesse du scénario dans Chrome.
async function runWardrobe(url,width,profile) {
  const chrome = spawn(process.env.CHROME_BIN || "google-chrome", [
    "--headless","--disable-gpu","--no-sandbox","--no-first-run","--disable-dev-shm-usage",
    "--hide-scrollbars","--remote-debugging-pipe","--disable-background-networking",
    `--user-data-dir=${profile}`,"about:blank"
  ],{stdio:["ignore","ignore","pipe","pipe","pipe"]});
  let stderr = "", launchError;
  chrome.stderr.on("data",chunk=>{stderr=(stderr+chunk).slice(-2000);});
  chrome.on("error",error=>{launchError=error;});
  const browser = connection(chrome.stdio[3],chrome.stdio[4]);
  try {
    const {targetInfos} = await browser.send("Target.getTargets");
    const page = await attach(browser,targetInfos.find(target=>target.type==="page").targetId);
    await page.send("Emulation.setDeviceMetricsOverride",{width,height:850,deviceScaleFactor:1,mobile:false});
    await page.send("Page.navigate",{url});
    const evaluate = async expression=>{
      const response = await page.send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
      if (response.exceptionDetails) throw Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
      return response.result.value;
    };
    await until(()=>evaluate("document.readyState==='complete' && window.FitnessRpgApp?.ready"),
      "Démarrage du vestiaire incomplet");
    assert.equal(await evaluate("innerWidth"),width);
    const result = await evaluate(`(${exerciseWardrobe.toString()})().then(()=>document.body.dataset.wardrobeTest)`);
    assert.equal(result,"passed");
    await evaluate(`(${checkClassicEquipment.toString()})("${width < 700 ? "femme" : "homme"}")`);
  } catch (error) {
    if (launchError) throw launchError;
    if (chrome.exitCode !== null && stderr) throw new Error(stderr,{cause:error});
    throw error;
  } finally {
    await closeChrome(chrome,browser);
  }
}

async function main() {
  const server = require("./camp-server.cjs");
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    for (const width of [360, 1280]) {
      const profile = fs.mkdtempSync(path.join(os.tmpdir(), "fitness-wardrobe-"));
      try {
        await runWardrobe(`http://127.0.0.1:${server.address().port}/`,width,profile);
        console.log(`Vestiaire, trophées, profil sportif et variante du grimoire validés dans Chrome (fenêtre ${width} px).`);
      } finally {
        await clearTestProfile(profile);
      }
    }
  } finally {
    server.close();
  }
}
if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = exerciseWardrobe;
