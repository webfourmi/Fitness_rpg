// ============================================================
// Fitness RPG - app-navigation.js
// Version V5-clean
// ------------------------------------------------------------
// Rôle de ce fichier :
// - gérer la navigation entre les pages ;
// - brancher les boutons principaux ;
// - gérer création / modification du héros ;
// - ouvrir le programme recommandé depuis la quête du jour ;
// - centraliser les clics des programmes, séances et boss ;
// - gérer les boutons simples : journal, poids, coach, accueil.
//
// Règle importante :
// ce fichier ne contient aucune version.
// Il ne modifie jamais document.title.
// ============================================================

window.FitnessRpgNavigation = window.FitnessRpgNavigation || {};

// L’historique du navigateur suit les écrans affichés, y compris quand un
// programme ou le minuteur les ouvre sans passer par le menu.
window.FitnessRpgNavigation.browserHistory = (() => {
  const entryKey = "fitnessRpgView";
  let entry = null;
  const overlays = {
    mobileMorePanel: () => window.FitnessRpgNavigation.closeMobileMorePanel(),
    imageOverlay: () => window.FitnessRpgMedia?.closeImageOverlay?.(),
    exerciseTimerOverlay: () => window.FitnessRpgExercises?.stopTimer?.({ clearState: false }),
    rpgModalOverlay: () => window.FitnessRpgRender?.closeModal?.(),
    exerciseDetailOverlay: () => window.FitnessRpgExercises?.closeExerciseDetails?.(),
    sportExercisePerformanceOverlay: (node) => node.querySelector(".sport-exercise-performance-close")?.click(),
    workoutSummaryOverlay: () => window.FitnessRpgRender?.closeWorkoutSummaryOverlay?.(),
    levelUpOverlay: () => window.FitnessRpgRender?.closeLevelUpOverlay?.(),
    badgeRewardOverlay: () => window.FitnessRpgRender?.closeBadgeRewardOverlay?.(),
    badgeDetailOverlay: () => window.FitnessRpgRender?.closeBadgeModal?.(),
    chestRewardOverlay: () => window.FitnessRpgRender?.closeChestRewardModal?.(),
    familiarDetailOverlay: () => window.FitnessRpgRender?.closeFamiliarModal?.()
  };

  function getVisibleOverlay() {
    let front = null;
    let highest = -Infinity;
    for (const id of Object.keys(overlays)) {
      const node = document.getElementById(id);
      if (!node || node.classList.contains("hidden")) continue;
      const z = Number(window.getComputedStyle(node).zIndex) || 0;
      if (z >= highest) {
        front = node;
        highest = z;
      }
    }
    return front;
  }

  function getView() {
    const state = window.FitnessRpgState;
    const page = state.getPage();
    const view = { page, profileId: state.getProfile()?.id || null };
    if (page === "camp") {
      view.campView = window.FitnessRpgCampViews?.current();
      if (view.campView === "trophy") view.hall = window.FitnessRpgTrophies.snapshot();
      if (view.campView === "bag") view.bag = window.FitnessRpgWardrobe.snapshot();
      if (view.campView === "pet") view.companion = window.FitnessRpgCampRefuge.current();
      if (view.campView === "forge") view.forgeItem = document.querySelector("[data-forge-select]")?.value;
      if (view.campView === "shop") view.shop = window.FitnessRpgCampShop.snapshot();
    }
    if (page === "programs") {
      const detail = document.querySelector("#programDetail:not(.hidden)");
      if (detail?.dataset.programId) {
        view.programId = detail.dataset.programId;
        view.programOptions = window.FitnessRpgPrograms?.programBrowser || {};
      }
    } else if (page === "exercises") {
      const exercises = window.FitnessRpgExercises;
      if (document.querySelector("#exerciseList .exercise-category-detail-page")) {
        view.categoryId = exercises.currentCategoryId;
        view.exercisePage = exercises.currentExercisePage;
      } else if (document.querySelector("#exerciseList .custom-program-run-page")) {
        view.customProgramId = exercises.customProgramRun?.programId;
      }
    } else if (page === "hero-setup") {
      view.setupMode = window.FitnessRpgNavigation.heroSetupMode;
    }
    return view;
  }

  function viewKey(view) {
    return JSON.stringify([view.profileId, view.page, view.programId, view.categoryId, view.customProgramId, view.setupMode, view.campView, view.shop?.fromSets, view.shop?.item]);
  }

  function write(next, replace = false) {
    const method = replace ? "replaceState" : "pushState";
    window.history[method]({ ...window.history.state, [entryKey]: next }, "");
    entry = next;
  }

  function sync() {
    if (!entry) return;
    const view = getView();
    if (viewKey(view) !== viewKey(entry.view)) {
      const next = entry.overlay
        ? { ...entry, view, overlay: false, bagZoom:false }
        : { view, depth: entry.depth + 1, parent: viewKey(entry.view) };
      write(next, Boolean(entry.overlay));
    } else if (entry.bagZoom && !getVisibleOverlay()) {
      // Revenir à l'essayage quand on ferme la loupe avec son bouton ou Échap.
      window.history.back();
      return;
    } else if (view.bag?.open && !entry.view.bag?.open) {
      // Le bouton Retour ferme d’abord l’essayage. Aucun ordre d’écriture dans l’historique.
      write({ view, depth:entry.depth+1, parent:viewKey(entry.view) });
    } else if (entry.view.bag?.open && view.bag && !view.bag.open && !entry.overlay) {
      window.history.back();
      return;
    } else if (JSON.stringify(view) !== JSON.stringify(entry.view)) {
      write({ ...entry, view }, true);
    }

    const overlay = !entry.overlay && getVisibleOverlay();
    if (overlay) {
      // Une entrée temporaire permet à Retour de fermer un panneau sans changer de page.
      write({ ...entry, depth: entry.depth + 1, overlay: true,
        bagZoom: Boolean(view.bag && overlay.id==="imageOverlay") });
    }
  }

  function restore(view) {
    const state = window.FitnessRpgState;
    const sameProfile = view.profileId === (state.getProfile()?.id || null);
    const safePage = sameProfile && window.FitnessRpgConfig.pages.includes(view.page);
    const page = safePage ? view.page : state.hasProfile() ? "home" : "hero-setup";
    const navigation = window.FitnessRpgNavigation;
    const exercises = window.FitnessRpgExercises;
    if (page === "hero-setup") {
      navigation.heroSetupMode = safePage && view.setupMode ? view.setupMode : state.hasProfile() ? "edit-hero" : "create";
    }
    if (page === "camp") {
      window.FitnessRpgCampViews?.reset(view.campView,view.companion);
      if (view.campView === "trophy") window.FitnessRpgTrophies.reset(view.hall);
      if (view.campView === "bag") window.FitnessRpgWardrobe.reset(view.bag);
      if (view.campView === "shop") window.FitnessRpgCampShop.restore(view.shop);
      if (view.campView === "forge") window.FitnessRpgCampForge.reset(state.getProfile(),view.forgeItem);
    }
    state.setPage(page);
    navigation.render();

    if (page === "programs" && view.programId) {
      window.FitnessRpgPrograms?.openProgramDetail?.(view.programId, view.programOptions);
    }
    if (page === "exercises") {
      if (view.categoryId) {
        exercises.renderCategoryExercises(view.categoryId, view.exercisePage);
      } else if (view.customProgramId && exercises.customProgramRun?.programId === view.customProgramId) {
        exercises.renderCustomProgramGuided();
      } else {
        exercises.currentCategoryId = null;
        exercises.currentExercisePage = 0;
      }
    }
  }

  function onPopState(event) {
    const previous = entry;
    const target = event.state?.[entryKey];
    entry = target || null;
    if (!target) return;

    if (previous?.overlay && target.depth < previous.depth && viewKey(previous.view) === viewKey(target.view)) {
      const node = getVisibleOverlay();
      if (!node) {
        if (previous.bagZoom) return;
        // Le panneau avait déjà été fermé par son propre bouton.
        window.history.back();
        return;
      }
      overlays[node.id](node);
      sync();
      return;
    }

    if (previous?.view.bag?.open && !target.view.bag?.open && target.view.bag &&
        viewKey(target.view)===viewKey(previous.view) && !window.FitnessRpgWardrobe.snapshot().open) {
      // La confirmation ou l’annulation a déjà actualisé la grille et son annonce.
      write({ ...target, view:getView() },true);
      return;
    }
    restore(target.view);
    if (previous?.view.shop?.item && target.view.shop && !target.view.shop.item) {
      const card = [...document.querySelectorAll('#campContent [data-astral="shop-try"]')]
        .find(node=>node.dataset.value===previous.view.shop.item);
      card?.focus({preventScroll:true});
    }
    write({ ...target, view: getView() }, true);
    sync();
  }

  function start() {
    if (!window.history?.pushState || !window.MutationObserver) return;
    write({ view: getView(), depth: 0 }, true);
    window.addEventListener("popstate", onPopState);

    const observer = new window.MutationObserver(() => {
      observeOverlays();
      sync();
    });
    const observed = new WeakSet();
    function observeOverlays() {
      for (const id of Object.keys(overlays)) {
        const node = document.getElementById(id);
        if (!node || observed.has(node)) continue;
        observed.add(node);
        observer.observe(node, { attributes: true, attributeFilter: ["class"] });
      }
    }
    observer.observe(document.body, { childList: true, attributes: true, attributeFilter: ["data-page"] });
    const detail = document.getElementById("programDetail");
    if (detail) observer.observe(detail, { childList: true, attributes: true, attributeFilter: ["class", "data-program-id"] });
    const camp = document.getElementById("campContent");
    if (camp) observer.observe(camp, { childList: true });
    const library = document.getElementById("exerciseList");
    if (library) observer.observe(library, { childList: true, subtree: true });
    observeOverlays();
  }

  function back() {
    sync();
    if (!entry || entry.depth === 0) return false;
    window.history.back();
    return true;
  }

  function backToList(page) {
    sync();
    const list = { page, profileId: entry?.view.profileId };
    return entry?.parent === viewKey(list) && back();
  }

  function backToShelf() {
    sync();
    const view=entry?.view;
    if(!view?.shop?.item) return false;
    return entry.parent===viewKey({...view,shop:{...view.shop,item:undefined}}) && back();
  }
  return { start, back, backToList, backToShelf };
})();

// ============================================================
// Raccourcis
// ============================================================

window.FitnessRpgNavigation.render = function render() {
  window.FitnessRpgRender?.renderAll?.();
};

window.FitnessRpgNavigation.setPage = function setPage(pageId) {
  const config = window.FitnessRpgConfig;
  const allowedPages = config?.pages || [];
  const safePage = allowedPages.includes(pageId) ? pageId : "home";

  window.FitnessRpgState.setPage(safePage);
  window.FitnessRpgNavigation.render();
};

window.FitnessRpgNavigation.getInputValue = function getInputValue(selector) {
  return document.querySelector(selector)?.value?.trim() || "";
};

window.FitnessRpgNavigation.getCheckedValue = function getCheckedValue(name, fallback = "") {
  return document.querySelector(`input[name="${name}"]:checked`)?.value || fallback;
};

window.FitnessRpgNavigation.showMessage = function showMessage(options = {}) {
  if (window.FitnessRpgRender?.showModal) {
    window.FitnessRpgRender.showModal(options);
    return;
  }

  window.alert(options.message || options.title || "Message");
};

window.FitnessRpgNavigation.stopEvent = function stopEvent(event) {
  event.preventDefault();
  event.stopPropagation();

  if (typeof event.stopImmediatePropagation === "function") {
    event.stopImmediatePropagation();
  }
};

window.FitnessRpgNavigation.closeMobileMorePanel = function closeMobileMorePanel(options = {}) {
  const panel = document.querySelector("#mobileMorePanel");
  const backdrop = document.querySelector("#mobileMoreBackdrop");
  const moreButton = document.querySelector("#mobileNavMoreButton");
  const wasOpen = Boolean(panel && !panel.classList.contains("hidden"));

  panel?.classList.add("hidden");
  panel?.setAttribute("aria-hidden", "true");
  backdrop?.classList.add("hidden");
  moreButton?.setAttribute("aria-expanded", "false");

  if (wasOpen && options.restoreFocus !== false) {
    moreButton?.focus?.();
  }
};

window.FitnessRpgNavigation.toggleMobileMorePanel = function toggleMobileMorePanel() {
  const panel = document.querySelector("#mobileMorePanel");
  const backdrop = document.querySelector("#mobileMoreBackdrop");
  const moreButton = document.querySelector("#mobileNavMoreButton");

  if (!panel || !backdrop || !moreButton) return;

  const willOpen = panel.classList.contains("hidden");
  panel.classList.toggle("hidden", !willOpen);
  panel.setAttribute("aria-hidden", String(!willOpen));
  backdrop.classList.toggle("hidden", !willOpen);
  moreButton.setAttribute("aria-expanded", String(willOpen));

  if (willOpen) {
    panel.querySelector("button")?.focus?.();
  }
};

window.FitnessRpgNavigation.openMobileDestination = function openMobileDestination(destination) {
  const routes = {
    training: () => window.FitnessRpgNavigation.goTraining(),
    exercises: () => window.FitnessRpgNavigation.openExercises(),
    programs: () => window.FitnessRpgNavigation.openPrograms(),
    planning: () => window.FitnessRpgNavigation.openPlanning(),
    goal: () => window.FitnessRpgNavigation.openGoal(),
    progression: () => window.FitnessRpgNavigation.openProgression(),
    statistics: () => window.FitnessRpgNavigation.openStatistics(),
    badges: () => window.FitnessRpgNavigation.openBadges(),
    familiars: () => window.FitnessRpgNavigation.openFamiliars(),
    journal: () => window.FitnessRpgNavigation.openJournal(),
    camp: () => {
      window.FitnessRpgCampViews?.reset();
      window.FitnessRpgNavigation.setPage(window.FitnessRpgState.hasProfile() ? "camp" : "hero-setup");
    },
    "hero-menu": () => window.FitnessRpgNavigation.openHeroMenu(),
    "sport-settings": () => window.FitnessRpgNavigation.setPage(window.FitnessRpgState.hasProfile() ? "sport-settings" : "hero-setup"),
    coach: () => window.FitnessRpgNavigation.openCoach(),
    weight: () => window.FitnessRpgNavigation.openWeight(),
    music: () => window.FitnessRpgNavigation.openMusic(),
    backup: () => window.FitnessRpgNavigation.openBackup()
  };

  const route = routes[destination];
  if (!route) return;

  window.FitnessRpgNavigation.closeMobileMorePanel({
    restoreFocus: false
  });
  route();
};

// ============================================================
// Navigation principale
// ============================================================

window.FitnessRpgNavigation.goBack = function goBack() {
  if (window.FitnessRpgNavigation.browserHistory.back()) return;

  const currentPage = window.FitnessRpgState.getPage();

  if (currentPage === "home") {
    return;
  }

  if (currentPage === "training") {
    window.FitnessRpgNavigation.goHome();
    return;
  }

  if (currentPage === "hero-menu") {
  window.FitnessRpgNavigation.goTraining();
  return;
}

if (currentPage === "hero-setup") {
  if (window.FitnessRpgState.hasProfile()) {
    window.FitnessRpgNavigation.openHeroMenu();
  } else {
    window.FitnessRpgNavigation.goHome();
  }

  return;
}

  window.FitnessRpgNavigation.goTraining();
};

window.FitnessRpgNavigation.goHome = function goHome() {
  window.FitnessRpgState.setPose("idle");
  window.FitnessRpgNavigation.setPage("home");
};

window.FitnessRpgNavigation.goTraining = function goTraining() {
  if (!window.FitnessRpgState.hasProfile()) {
    window.FitnessRpgNavigation.openHeroSetup();
    return;
  }

  window.FitnessRpgState.setPose("idle");
  window.FitnessRpgNavigation.setPage("training");
};

window.FitnessRpgNavigation.heroSetupMode = "create";

window.FitnessRpgNavigation.openHeroSetup = function openHeroSetup(mode = null) {
  const hasProfile = window.FitnessRpgState.hasProfile();

  window.FitnessRpgNavigation.heroSetupMode = mode || (hasProfile ? "edit-hero" : "create");
  window.FitnessRpgNavigation.setPage("hero-setup");
};

window.FitnessRpgNavigation.openHeroMenu = function openHeroMenu() {
  if (!window.FitnessRpgState.hasProfile()) {
    window.FitnessRpgNavigation.openHeroSetup("create");
    return;
  }

  window.FitnessRpgNavigation.setPage("hero-menu");
};

window.FitnessRpgNavigation.openHeroEdit = function openHeroEdit() {
  if (!window.FitnessRpgState.hasProfile()) {
    window.FitnessRpgNavigation.openHeroSetup("create");
    return;
  }

  window.FitnessRpgNavigation.openHeroSetup("edit-hero");
};

window.FitnessRpgNavigation.openPrograms = function openPrograms(programId = null) {
  window.FitnessRpgNavigation.setPage("programs");
  if (programId) {
    window.FitnessRpgPrograms?.openProgramDetail?.(programId);
  } else {
    window.FitnessRpgPrograms?.openProgramList?.();
  }
};

window.FitnessRpgNavigation.openExercises = function openExercises() {
  window.FitnessRpgExercises.currentCategoryId = null;
  window.FitnessRpgNavigation.setPage("exercises");
};

window.FitnessRpgNavigation.openMusic = function openMusic() {
  window.FitnessRpgNavigation.setPage("music");
};

window.FitnessRpgNavigation.openBadges = function openBadges() {
  window.FitnessRpgNavigation.setPage("badges");
};

window.FitnessRpgNavigation.openFamiliars = function openFamiliars() {
  window.FitnessRpgNavigation.setPage("familiars");
};

window.FitnessRpgNavigation.openJournal = function openJournal() {
  window.FitnessRpgNavigation.setPage("journal");
};

window.FitnessRpgNavigation.openWeight = function openWeight() {
  window.FitnessRpgNavigation.setPage("weight");
};

window.FitnessRpgNavigation.openGoal = function openGoal() {
  window.FitnessRpgNavigation.setPage("goal");
};

window.FitnessRpgNavigation.openPlanning = function openPlanning() {
  window.FitnessRpgNavigation.setPage("planning");
};

window.FitnessRpgNavigation.openProgression = function openProgression() {
  window.FitnessRpgRender.heroEvolutionLevel = null;
  window.FitnessRpgNavigation.setPage("progression");
};

window.FitnessRpgNavigation.openStatistics = function openStatistics() {
  window.FitnessRpgNavigation.setPage("statistics");
};

window.FitnessRpgNavigation.openBackup = function openBackup() {
  window.FitnessRpgNavigation.setPage("backup");
};

window.FitnessRpgNavigation.openCoach = function openCoach() {
  const coachId = window.FitnessRpgState.getCoachId?.() || "korvan";

  window.FitnessRpgState.selectedCoachId = coachId;
  window.FitnessRpgState.setPose?.("explain");

  window.FitnessRpgNavigation.openHeroSetup("edit-coach");
};
// ============================================================
// Quête du jour → programme recommandé
// ============================================================

window.FitnessRpgNavigation.openRecommendedProgram = function openRecommendedProgram() {
  if (window.FitnessRpgPrograms?.openTodayProgram) {
    window.FitnessRpgPrograms.openTodayProgram();
    return;
  }

  window.FitnessRpgNavigation.openPrograms("eveil-heros");
};

// ============================================================
// Création / modification du héros
// ============================================================

window.FitnessRpgNavigation.readHeroForm = function readHeroForm() {
  const name = window.FitnessRpgNavigation.getInputValue("#heroNameInput") || "Héros";
  const ageRaw = window.FitnessRpgNavigation.getInputValue("#heroAgeInput");
  const age = ageRaw ? Number(ageRaw) : null;
  const gender = window.FitnessRpgNavigation.getCheckedValue("heroGender", "homme");
  const coachId = window.FitnessRpgNavigation.getCheckedValue(
    "coachChoice",
    window.FitnessRpgState.selectedCoachId || "korvan"
  );

  return {
    name,
    age: Number.isFinite(age) && age > 0 ? age : null,
    gender,
    coachId
  };
};

window.FitnessRpgNavigation.saveHeroFromForm = function saveHeroFromForm() {
  const mode = window.FitnessRpgNavigation.heroSetupMode || "create";
  const hasProfile = window.FitnessRpgState.hasProfile();
  const data = window.FitnessRpgNavigation.readHeroForm();

  if (mode === "edit-coach" && hasProfile) {
    window.FitnessRpgState.updateProfile({
      coachId: data.coachId
    });

    window.FitnessRpgState.addJournalEntry({
      type: "profile",
      title: "Coach mis à jour",
      text: "Le coach du héros a été modifié.",
      xp: 0
    });

    window.FitnessRpgState.setPose("welcome");
    window.FitnessRpgNavigation.setPage("training");
    return;
  }

  if (mode === "edit-hero" && hasProfile) {
    window.FitnessRpgState.updateProfile({
      name: data.name,
      age: data.age,
      gender: data.gender
    });

    window.FitnessRpgState.addJournalEntry({
      type: "profile",
      title: "Héros mis à jour",
      text: `Profil mis à jour pour ${data.name}.`,
      xp: 0
    });

    window.FitnessRpgState.setPose("welcome");
    window.FitnessRpgNavigation.setPage("training");
    return;
  }

  if (hasProfile) {
    window.FitnessRpgState.updateProfile(data);

    window.FitnessRpgState.addJournalEntry({
      type: "profile",
      title: "Profil mis à jour",
      text: `Profil mis à jour pour ${data.name}.`,
      xp: 0
    });
  } else {
    window.FitnessRpgState.createProfile(data);
  }

  window.FitnessRpgState.setPose("welcome");
  window.FitnessRpgNavigation.setPage("training");
  if (!hasProfile) window.FitnessRpgSport?.promptForSportProfile?.();
};

window.FitnessRpgNavigation.startNewHero = function startNewHero() {
  const hasProfile = window.FitnessRpgState.hasProfile();

  if (hasProfile) {
    const ok = window.confirm("Créer un nouveau héros ? L’ancien profil sera supprimé de cet appareil.");

    if (!ok) return;

    window.FitnessRpgState.clearProfile();
  }

  const nameInput = document.querySelector("#heroNameInput");
  const ageInput = document.querySelector("#heroAgeInput");
  const maleInput = document.querySelector('input[name="heroGender"][value="homme"]');

  if (nameInput) nameInput.value = "";
  if (ageInput) ageInput.value = "";
  if (maleInput) maleInput.checked = true;

  window.FitnessRpgState.selectedCoachId = "korvan";
window.FitnessRpgNavigation.heroSetupMode = "create";
window.FitnessRpgState.setPose("idle");
window.FitnessRpgNavigation.setPage("hero-setup");
};

window.FitnessRpgNavigation.cancelHeroSetup = function cancelHeroSetup() {
  if (window.FitnessRpgState.hasProfile()) {
    window.FitnessRpgNavigation.goHome();
  } else {
    window.FitnessRpgNavigation.setPage("hero-setup");
  }
};

// ============================================================
// Coach
// ============================================================

window.FitnessRpgNavigation.selectCoachCard = function selectCoachCard(card) {
  if (!card) return;

  const coachId = card.dataset.coachId;
  if (!coachId) return;

  window.FitnessRpgState.selectedCoachId = coachId;

  const input = card.querySelector('input[name="coachChoice"]');
  if (input) input.checked = true;

  document.querySelectorAll(".coach-choice-card").forEach((item) => {
    item.classList.toggle("active", item.dataset.coachId === coachId);
  });
};

window.FitnessRpgNavigation.newCoachMessage = function newCoachMessage() {
  const profile = window.FitnessRpgState.getProfile?.();
  if (!profile) return;

  const coachId = window.FitnessRpgState.getCoachId();
  const message = window.FitnessRpgData.getCoachMessage(coachId, "start");

  window.FitnessRpgState.setPose("motivate");

  const messageNode = document.querySelector("#coachMessage");
  if (messageNode) messageNode.textContent = message;

  window.FitnessRpgRender.renderCoachPanel();
};

// ============================================================
// Journal
// ============================================================

window.FitnessRpgNavigation.clearJournal = function clearJournal() {
  const ok = window.confirm(
    "⚠️ Vider définitivement le journal narratif du héros ?\n\n" +
    "Les séances, l’XP, les badges et la progression ne seront pas supprimés. " +
    "Seules les chroniques affichées dans le journal seront effacées."
  );

  if (!ok) return;

  window.FitnessRpgState.clearJournal();
  window.FitnessRpgRender.journalQuery = "";
  window.FitnessRpgRender.journalFilter = "all";
  window.FitnessRpgRender.renderJournal();
};

// ============================================================
// Poids
// ============================================================

window.FitnessRpgNavigation.saveWeight = function saveWeight() {
  const input = document.querySelector("#weightInput");
  if (!input) return;

  const value = Number(input.value);

  if (!Number.isFinite(value) || value <= 0) {
    window.FitnessRpgNavigation.showMessage({
      icon: "⚖️",
      title: "Poids invalide",
      message: "Entre un poids valide en kg.",
      okText: "Compris"
    });
    return;
  }

  const entry = window.FitnessRpgState.addWeight(value);

  if (!entry) {
    window.FitnessRpgNavigation.showMessage({
      icon: "⚠️",
      title: "Enregistrement impossible",
      message: "Impossible d’enregistrer ce poids.",
      okText: "Compris"
    });
    return;
  }

  input.value = "";

  if (window.FitnessRpgState.hasProfile()) {
    window.FitnessRpgState.addJournalEntry({
      type: "weight",
      title: "Poids enregistré",
      text: `Poids du jour : ${value} kg.`,
      xp: 0
    });
  }

  window.FitnessRpgRender.renderWeight();
};

// ============================================================
// Suppression d'une seule pesée, avec confirmation de sa valeur et de sa date.
// ============================================================

window.FitnessRpgNavigation.deleteWeight = function deleteWeight(button) {
  const index = Number(button.dataset.weightIndex);
  const expectedEntry = button.dataset.weightEntry;
  const entry = window.FitnessRpgState.getWeights()?.[index];
  if (!entry || JSON.stringify(entry) !== expectedEntry) {
    window.FitnessRpgRender.renderWeight();
    window.FitnessRpgNavigation.showMessage({
      title: "Historique actualisé",
      message: "Les mesures ont changé. Sélectionne à nouveau celle à supprimer."
    });
    return;
  }

  const value = Number(entry.value).toLocaleString("fr-FR", { maximumFractionDigits: 1 });
  const date = window.FitnessRpgRender.formatWeightDate(entry.date || entry.at);
  if (!window.confirm(`Supprimer la mesure de ${value} kg du ${date} ?`)) return;

  const buttonIndex = Array.from(document.querySelectorAll("#weightHistory .delete-weight-btn")).indexOf(button);
  let removed;
  try {
    removed = window.FitnessRpgState.deleteWeightAt(index, expectedEntry);
  } catch {
    window.FitnessRpgNavigation.showMessage({
      title: "Suppression impossible",
      message: "La mesure a été conservée : le navigateur n’a pas pu enregistrer la modification."
    });
    return;
  }

  window.FitnessRpgRender.renderWeight();
  if (!removed) {
    window.FitnessRpgNavigation.showMessage({
      title: "Historique actualisé",
      message: "Les mesures ont changé. Sélectionne à nouveau celle à supprimer."
    });
  } else {
    const buttons = document.querySelectorAll("#weightHistory .delete-weight-btn");
    const nextButton = buttons[Math.min(Math.max(0, buttonIndex), buttons.length - 1)];
    (nextButton || document.querySelector("#weightInput"))?.focus();
  }
};

// ============================================================
// Clics : overlays et modales
// ============================================================

window.FitnessRpgNavigation.handleOverlayClick = function handleOverlayClick(event, target) {
  if (target.closest("#sessionSummaryContinueButton")) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgRender?.closeWorkoutSummaryOverlay?.();
    return true;
  }

  if (target.closest("#sessionSummaryHomeButton")) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgRender?.closeWorkoutSummaryOverlay?.("home");
    return true;
  }

  if (target.closest("#sessionSummaryProgressButton")) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgRender?.closeWorkoutSummaryOverlay?.("progression");
    return true;
  }

  if (target.closest("#rpgModalOkButton")) {
    window.FitnessRpgRender?.closeModal?.();
    return true;
  }

  if (target.id === "rpgModalOverlay") {
    window.FitnessRpgRender?.closeModal?.();
    return true;
  }

  if (target.closest("#closeLevelUpButton")) {
    window.FitnessRpgRender?.closeLevelUpOverlay?.();
    return true;
  }

    if (target.closest("#closeBadgeRewardButton")) {
    window.FitnessRpgRender.closeBadgeRewardOverlay();
    return;
  }

  if (target.id === "badgeRewardOverlay") {
    window.FitnessRpgRender.closeBadgeRewardOverlay();
    return;
  }

  if (target.id === "levelUpOverlay") {
    window.FitnessRpgRender?.closeLevelUpOverlay?.();
    return true;
  }

  return false;
};

// ============================================================
// Clics : programmes, séances, boss
// ============================================================

window.FitnessRpgNavigation.handleProgramClick = function handleProgramClick(event, target) {
  const backToProgramListButton = target.closest("#backToProgramListBtn");

  if (backToProgramListButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    if (window.FitnessRpgNavigation.browserHistory.backToList("programs")) return true;
    window.FitnessRpgPrograms?.openProgramList?.();
    return true;
  }

  const programLevelTab = target.closest(".program-level-tab");

  if (programLevelTab) {
    window.FitnessRpgNavigation.stopEvent(event);
  
    const tier = programLevelTab.dataset.programTier || "beginner";
    window.FitnessRpgRender.selectedProgramTier = tier;
    window.FitnessRpgRender.renderProgramList?.();
  
    document.querySelector(".program-level-tab.active")?.focus({ preventScroll: true });
    return true;
  }
  
  const startProgramPlanningButton = target.closest("#startProgramPlanningButton");

  if (startProgramPlanningButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgNavigation.openPlanning();
    return true;
  }

  const programPrimaryActionButton = target.closest(".program-primary-action-btn");

  if (programPrimaryActionButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    const programId = programPrimaryActionButton.dataset.programId;
    if (programId) {
      window.FitnessRpgPrograms?.runProgramPrimaryAction?.(programId);
    }

    return true;
  }

  const progressSessionButton = target.closest(".program-progress-session-btn");

  if (progressSessionButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    window.FitnessRpgPrograms?.openProgramProgressSession?.(
      progressSessionButton.dataset.programId,
      Number(progressSessionButton.dataset.weekNumber || 1),
      Number(progressSessionButton.dataset.dayNumber || 1)
    );

    return true;
  }

  const progressBossButton = target.closest(".program-progress-boss-btn");

  if (progressBossButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    if (!progressBossButton.disabled) {
      window.FitnessRpgPrograms?.openProgramProgressBoss?.(
        progressBossButton.dataset.programId,
        Number(progressBossButton.dataset.weekNumber || 1)
      );
    }

    return true;
  }

  const openProgramDetailButton = target.closest(".open-program-detail-btn");

  if (openProgramDetailButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    const programId = openProgramDetailButton.dataset.programId;

    if (programId) {
      window.FitnessRpgPrograms?.openProgramDetail?.(programId);
    }

    return true;
  }

  const chooseProgramButton = target.closest(".choose-program-btn");

  if (chooseProgramButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    const programId = chooseProgramButton.dataset.programId;

    if (programId) {
      window.FitnessRpgPrograms?.chooseProgram?.(programId);
    }

    return true;
  }

  

  const weekCarouselButton = target.closest(".program-week-carousel-btn");

  if (weekCarouselButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    const delta = Number(weekCarouselButton.dataset.delta || 0);
    window.FitnessRpgPrograms?.changeProgramWeek?.(delta);

    return true;
  }

  const dayCarouselButton = target.closest(".program-day-carousel-btn");

  if (dayCarouselButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    const delta = Number(dayCarouselButton.dataset.delta || 0);
    window.FitnessRpgPrograms?.changeProgramDay?.(delta);

    return true;
  }

  const resetProgramButton = target.closest(".reset-program-progress-btn");

if (resetProgramButton) {
  window.FitnessRpgNavigation.stopEvent(event);

  const programId = resetProgramButton.dataset.programId;

  if (programId) {
    window.FitnessRpgPrograms?.resetProgramProgress?.(programId);
  }

  return true;
}

  const repeatWeekButton = target.closest(".repeat-program-week-btn");
  if (repeatWeekButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgPrograms?.startRepeatWeek?.(
      repeatWeekButton.dataset.programId, Number(repeatWeekButton.dataset.week || 1)
    );
    return true;
  }
  const cancelRepeatButton = target.closest(".cancel-repeat-week-btn");
  if (cancelRepeatButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgPrograms?.cancelRepeatWeek?.(cancelRepeatButton.dataset.programId);
    return true;
  }

  const startProgramDayButton = target.closest(".start-program-day-btn");

  if (startProgramDayButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    const programId = startProgramDayButton.dataset.programId;
    const weekNumber = Number(
      startProgramDayButton.dataset.week
      || startProgramDayButton.dataset.weekNumber
      || 1
    );
    const dayNumber = Number(
      startProgramDayButton.dataset.day
      || startProgramDayButton.dataset.dayNumber
      || 1
    );

    window.FitnessRpgPrograms?.validateProgramDay?.(
      programId,
      dayNumber,
      weekNumber
    );

    return true;
  }

  const startBossButton = target.closest(".start-program-boss-btn");

  if (startBossButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    const programId = startBossButton.dataset.programId;
    const weekNumber = Number(startBossButton.dataset.weekNumber || 1);
    const variantId = startBossButton.dataset.variantId || "indoor";

    window.FitnessRpgPrograms?.startProgramBossSession?.(
      programId,
      weekNumber,
      variantId
    );

    return true;
  }

  const programTimerButton = target.closest(".start-program-exercise-timer-btn");

  if (programTimerButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    const exerciseId = programTimerButton.dataset.exerciseId;
    const exerciseKey = programTimerButton.dataset.exerciseKey;

    window.FitnessRpgPrograms?.openProgramExerciseTimer?.(
      exerciseId,
      exerciseKey
    );

    return true;
  }

  const validateProgramExerciseButton = target.closest(".validate-program-exercise-btn");

  if (validateProgramExerciseButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    const exerciseId = validateProgramExerciseButton.dataset.exerciseId;
    const exerciseKey = validateProgramExerciseButton.dataset.exerciseKey;

    window.FitnessRpgPrograms?.validateProgramExercise?.(
      exerciseId,
      exerciseKey
    );

    return true;
  }

  const finishProgramSessionButton = target.closest("#finishProgramSessionButton");

  if (finishProgramSessionButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgPrograms?.finishProgramSession?.();
    return true;
  }

  const programCard = target.closest(".program-card");

  if (
    programCard
    && !target.closest("button")
    && !target.closest("a")
    && !target.closest("input")
    && !target.closest("select")
    && !target.closest("textarea")
  ) {
    window.FitnessRpgNavigation.stopEvent(event);

    const programId = programCard.dataset.programId;

    if (programId) {
      window.FitnessRpgPrograms?.openProgramDetail?.(programId);
    }

    return true;
  }

  return false;
};

// ============================================================
// Clics : planning
// ============================================================

window.FitnessRpgNavigation.handlePlanningClick = function handlePlanningClick(event, target) {
  const tab = target.closest('#planningDayTabs [role="tab"]');
  if (tab) {
    window.FitnessRpgRender.selectPlanningTab(tab, { reveal: true });
    return true;
  }
  if (target.closest("[data-planning-today]")) {
    const today = document.querySelector("#planningToday");
    today.focus({ preventScroll: true });
    today.scrollIntoView({ block: "start" });
    return true;
  }
  const sessionButton = target.closest("[data-planning-action]");
  if (sessionButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    const { programId, source, weekNumber, dayNumber, dateKey, index, planningAction, scheduled, forecast } = sessionButton.dataset;
    window.FitnessRpgPrograms.openPlanningProgram({
      programId, weekNumber: Number(weekNumber), dayNumber: Number(dayNumber),
      planningDateKey: dateKey, planningSource: source, planningIndex: Number(index),
      start: planningAction === "start", scheduled: scheduled === "true", forecast: forecast === "true"
    });
    return true;
  }

  const heroPlan = target.closest("[data-hero-plan]");
  if (heroPlan) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgHeroPlanning?.handle(heroPlan);
    return true;
  }

  const weightPlan = target.closest("[data-weight-plan]");
  if (weightPlan) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgWeightPlanning?.handleClick(weightPlan);
    return true;
  }

  const startTodayPlanningButton = target.closest("#startTodayPlanningButton");

  if (startTodayPlanningButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgPrograms?.startTodayPlanningSession?.();
    return true;
  }

  const startWeeklyCatchupButton = target.closest("#startWeeklyCatchupButton");

  if (startWeeklyCatchupButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgPrograms?.startWeeklyCatchupSession?.();
    return true;
  }

const planningButton = target.closest(".planning-program-btn");

if (planningButton) {
  window.FitnessRpgNavigation.stopEvent(event);

  const programId = planningButton.dataset.programId;
  const source = planningButton.dataset.source || "planning";
  const weekNumber = Number(planningButton.dataset.weekNumber || 1);

  if (!programId) return true;

  if (source === "program-boss") {
    window.FitnessRpgPrograms?.openProgramDetail?.(programId, {
      weekNumber,
      dayNumber: 1
    });

    window.setTimeout(() => {
      document.querySelector(".program-boss-choice")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }, 120);

    return true;
  }

  window.FitnessRpgPrograms?.openPlanningProgram?.({
    programId,
    weekNumber,
    dayNumber: Number(planningButton.dataset.dayNumber || 0),
    planningDateKey: planningButton.dataset.dateKey || "",
    planningSource: source
  });

  return true;
}

  return false;
};

// ============================================================
// Clics : exercices libres
// ============================================================

window.FitnessRpgNavigation.handleExerciseClick = function handleExerciseClick(event, target) {
  const favoriteButton = target.closest(".toggle-exercise-favorite-btn");
  if (favoriteButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgExercises.toggleExerciseFavorite(favoriteButton.dataset.exerciseId, favoriteButton);
    return true;
  }

  const clearSearchButton = target.closest("#clearExerciseSearchBtn");

  if (clearSearchButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgExercises?.clearExerciseSearch?.();
    return true;
  }

  const searchPageButton = target.closest(".exercise-search-page-btn");

  if (searchPageButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    const delta = Number(searchPageButton.dataset.delta || 0);
    const currentPage = Number(window.FitnessRpgExercises.currentSearchPage || 0);

    window.FitnessRpgExercises?.renderExerciseSearchResults?.(
      window.FitnessRpgExercises.searchQuery,
      currentPage + delta
    );

    document.querySelector("#exerciseSearchResults")?.scrollIntoView?.({
      behavior: "smooth",
      block: "start"
    });

    return true;
  }

  // Ouvrir une catégorie
  const categoryButton = target.closest(".exercise-category-card, .v3-category-card");

  if (categoryButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    const categoryId = categoryButton.dataset.categoryId;

    if (categoryId) {
      window.FitnessRpgExercises?.renderCategoryExercises?.(categoryId, 0);
    }

    return true;
  }

  // Retour aux catégories
  const backToCategoriesButton = target.closest("#backToExerciseCategoriesBtn");

  if (backToCategoriesButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    if (window.FitnessRpgNavigation.browserHistory.backToList("exercises")) return true;

    window.FitnessRpgExercises.currentCategoryId = null;
    window.FitnessRpgExercises.currentExercisePage = 0;
    window.FitnessRpgExercises?.renderCategories?.();

    return true;
  }

  // Pagination / carrousel des exercices
  const exercisePageButton = target.closest(".exercise-page-btn");

  if (exercisePageButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    const delta = Number(exercisePageButton.dataset.delta || 0);
    const categoryId = window.FitnessRpgExercises.currentCategoryId;
    const currentPage = Number(window.FitnessRpgExercises.currentExercisePage || 0);
    const nextPage = currentPage + delta;

    if (categoryId) {
      window.FitnessRpgExercises?.renderCategoryExercises?.(categoryId, nextPage);
    }

    return true;
  }

  // Image d’exercice : fiche détail
  const exerciseImageButton = target.closest(
    ".exercise-image-button, .v3-exercise-image-button, .v3-program-exercise-image, .exercise-guide-button"
  );

  if (exerciseImageButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    const exerciseId = exerciseImageButton.dataset.exerciseId;

    if (exerciseId) {
      if (window.FitnessRpgExercises?.openExerciseDetails) {
        window.FitnessRpgExercises.openExerciseDetails(exerciseId, { target: exerciseImageButton.dataset.guideTarget, unit: exerciseImageButton.dataset.guideUnit, cue: exerciseImageButton.dataset.guideCue });
      } else {
        window.FitnessRpgExercises?.openExerciseImage?.(exerciseId);
      }
    }

    return true;
  }

  // Fermer fiche détail si tu utilises un overlay dédié
  if (target.closest("#closeExerciseDetailButton") || target.id === "exerciseDetailOverlay") {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgExercises?.closeExerciseDetails?.();
    return true;
  }

  // Timer exercice libre
  const timerButton = target.closest(".start-timer-btn");

  if (timerButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    const exerciseId = timerButton.dataset.exerciseId;

    if (exerciseId) {
      window.FitnessRpgExercises?.openTimer?.(exerciseId, {
        sourceElement: timerButton
      });
    }

    return true;
  }

  // Validation exercice libre
  const validateButton = target.closest(".validate-exercise-btn");

  if (validateButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    const exerciseId = validateButton.dataset.exerciseId;

    if (exerciseId) {
      window.FitnessRpgExercises?.validateExercise?.(exerciseId, {
        sourceElement: validateButton
      });
    }

    return true;
  }

  return false;
};
// ============================================================
// Délégation de clics principale
// ============================================================

window.FitnessRpgNavigation.handleDocumentClick = function handleDocumentClick(event) {
  const target = event.target instanceof Element
    ? event.target
    : event.target?.parentElement;

  if (!target) return;

  if (window.FitnessRpgChallenges?.handleClick(target)) return;

  const astral = target.closest("#campContent [data-astral], #workoutSummaryCard [data-astral]");
  if (astral && window.FitnessRpgCampViews) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgCampViews.handle(astral);
    return;
  }
  const dragonButton = target.closest("[data-dragon-action]");
  if (dragonButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgDragon?.handle?.(dragonButton);
    return;
  }

  const fittingButton = target.closest("[data-fitting-action]");
  if (fittingButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    const scope = fittingButton.closest("#campContent, #workoutSummaryCard");
    const card = fittingButton.closest(".camp-item, .workout-summary-trophy-actions");
    const host = card?.querySelector(".camp-fitting-host");
    if (!scope || !host) return true;
    const trigger = card.querySelector('[data-fitting-action="preview"]');
    const camp = window.FitnessRpgCamp;
    const id = trigger.dataset.campItem;
    const action = fittingButton.dataset.fittingAction;
    if (action === "preview") {
      for (const other of scope.querySelectorAll(".camp-fitting-host")) other.replaceChildren();
      host.innerHTML = camp.fittingHtml(id);
      host.querySelector("button")?.focus();
    } else if (action === "cancel") {
      host.replaceChildren();
      trigger.focus();
    } else if (action === "confirm") {
      const result = camp.mutate("equip", id);
      if (!camp.isEquipped(id)) {
        host.querySelector("[role=status]").textContent = result;
      } else if (scope.id === "campContent") {
        camp.render(result);
        scope.querySelector(".camp-status")?.focus();
      } else {
        host.replaceChildren();
        trigger.textContent = "Équipé";
        trigger.setAttribute("aria-label", result);
        trigger.disabled = true;
        const status = card.querySelector(".workout-summary-trophy-status");
        status.textContent = result;
        status.focus();
      }
    }
    return true;
  }

  const campMeasureButton = target.closest("[data-camp-measure-save]");
  if (campMeasureButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgWeightDashboard?.handleCampMeasure(campMeasureButton);
    return true;
  }

  const campButton = target.closest("[data-camp-action]");
  if (campButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    const { campAction, campItem } = campButton.dataset;
    if (campAction === "open") {
      window.FitnessRpgNavigation.openMobileDestination("camp");
    } else {
      const camp = window.FitnessRpgCamp;
      if (campAction === "buy") {
        const item = camp.getPurchaseDetails(campItem);
        if (!item || !window.confirm(`Acheter « ${item.name} » pour ${item.price} PO ?`)) return true;
      }
      camp.render(camp.mutate(campAction, campItem));
      const nextButton = [...document.querySelectorAll("#campContent button:enabled")].find((button) =>
        button.getClientRects().length &&
        (campItem ? button.dataset.campItem === campItem : button.dataset.campAction === campAction)
      );
      if (nextButton) nextButton.focus();
      else document.querySelector("#campContent [role='status']")?.focus();
    }
    return true;
  }

  const titleStepButton = target.closest("[data-camp-title-step]");
  if (titleStepButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    const step = Number(titleStepButton.dataset.campTitleStep);
    const count = Number(titleStepButton.closest("[data-title-count]")?.dataset.titleCount);
    window.FitnessRpgCamp.stepTitle(step, count);
    document.querySelector(`#campTitles [data-camp-title-step="${step}"]`)?.focus();
    return true;
  }

  const shopStepButton = target.closest("[data-camp-shop-step]");
  if (shopStepButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    const slot = shopStepButton.closest(".camp-shop-category")?.dataset.campShopSlot;
    const step = Number(shopStepButton.dataset.campShopStep);
    if (!slot || (step !== -1 && step !== 1)) return true;

    window.FitnessRpgCamp.stepShop(slot, step);
    const category = [...document.querySelectorAll(".camp-shop-category")].find((item) =>
      item.dataset.campShopSlot === slot
    );
    const arrows = [...(category?.querySelectorAll("[data-camp-shop-step]:enabled") || [])];
    const nextArrow = arrows.find((arrow) => Number(arrow.dataset.campShopStep) === step) || arrows[0];
    nextArrow?.focus();
    return true;
  }

  const pwaActionButton = target.closest("[data-pwa-action]");

  if (pwaActionButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgPwa?.handleAction?.(pwaActionButton.dataset.pwaAction);
    return true;
  }

  // ============================================================
  // COFFRE RECOMPENSE FERMETURE
  // ============================================================
const levelUpChestButton = target.closest(".level-up-chest-button");

if (levelUpChestButton) {
  window.FitnessRpgNavigation.stopEvent(event);
  window.FitnessRpgRender?.openLevelUpChestReward?.();
  return true;
}

  
const openChestRewardButton = target.closest(".open-chest-reward-btn");

if (openChestRewardButton) {
  window.FitnessRpgNavigation.stopEvent(event);
  window.FitnessRpgRender?.openChestRewardModal?.();
  return true;
}

const closeChestRewardButton = target.closest(".close-chest-reward-modal-btn");

if (closeChestRewardButton || target.id === "chestRewardOverlay") {
  window.FitnessRpgNavigation.stopEvent(event);
  window.FitnessRpgRender?.closeChestRewardModal?.();
  return true;
}

  const badgeCarouselButton = target.closest(".badge-carousel-btn");

if (badgeCarouselButton) {
  window.FitnessRpgNavigation.stopEvent(event);

  const shell = badgeCarouselButton.closest(".badge-carousel-shell");
  const track = shell?.querySelector(".badge-carousel-track");
  const direction = Number(badgeCarouselButton.dataset.direction || 0);

  if (track && direction) {
    track.scrollBy({
      left: direction * Math.max(190, track.clientWidth * 0.78),
      behavior: "smooth"
    });
  }

  return true;
}

const badgeCard = target.closest(".badge-card[data-badge-id]");

if (badgeCard && !badgeCard.disabled) {
  window.FitnessRpgNavigation.stopEvent(event);

  const badgeId = badgeCard.dataset.badgeId;
  window.FitnessRpgRender?.openBadgeModal?.(badgeId);

  return true;
}

if (
  target.closest(".badge-detail-close")
  || target.id === "badgeDetailOverlay"
) {
  window.FitnessRpgNavigation.stopEvent(event);
  window.FitnessRpgRender?.closeBadgeModal?.();

  return true;
}

  const refugeLink = target.closest("[data-open-refuge]");
  if (refugeLink) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgRender.closeFamiliarModal();
    window.FitnessRpgCampViews.reset("pet",refugeLink.dataset.openRefuge);
    window.FitnessRpgNavigation.setPage("camp");
    return;
  }
  const familiarCarouselButton = target.closest(".familiar-carousel-btn");

if (familiarCarouselButton) {
  window.FitnessRpgNavigation.stopEvent(event);

  const shell = familiarCarouselButton.closest(".familiar-carousel-shell");
  const track = shell?.querySelector(".familiar-carousel-track");
  const direction = Number(familiarCarouselButton.dataset.direction || 0);

  if (track && direction) {
    track.scrollBy({
      left: direction * Math.max(190, track.clientWidth * 0.78),
      behavior: "smooth"
    });
  }

  return true;
}
const setActiveFamiliarButton = target.closest(".set-active-familiar-btn[data-familiar-id]");

if (setActiveFamiliarButton && !setActiveFamiliarButton.disabled) {
  window.FitnessRpgNavigation.stopEvent(event);

  const familiarId = setActiveFamiliarButton.dataset.familiarId;
  let familiar;
  try { familiar = window.FitnessRpgRewards?.setActiveFamiliar?.(familiarId); }
  catch {
    setActiveFamiliarButton.textContent = "Échec de sauvegarde · Réessayer";
    return;
  }

  if (familiar) {
    window.FitnessRpgRender?.renderFamiliarsPage?.();
    window.FitnessRpgRender?.openFamiliarModal?.(familiarId);
  }

  return true;
}

const familiarCard = target.closest(".familiar-card[data-familiar-id]");

if (familiarCard) {
  window.FitnessRpgNavigation.stopEvent(event);

  const familiarId = familiarCard.dataset.familiarId;
  window.FitnessRpgRender?.openFamiliarModal?.(familiarId);

  return true;
}

if (
  target.closest(".familiar-detail-close")
  || target.id === "familiarDetailOverlay"
) {
  window.FitnessRpgNavigation.stopEvent(event);
  window.FitnessRpgRender?.closeFamiliarModal?.();

  return true;
}
  const heroLevelCarouselButton = target.closest(".hero-level-carousel-btn");

  if (heroLevelCarouselButton) {
    window.FitnessRpgNavigation.stopEvent(event);

    const hadFocus = document.activeElement === heroLevelCarouselButton;
    const delta = Number(heroLevelCarouselButton.dataset.delta || 0);
    window.FitnessRpgRender?.changeHeroEvolutionLevel?.(delta);
    if (hadFocus) {
      const selector = "#heroEvolutionCarousel .hero-level-carousel-btn";
      const next = document.querySelector(`${selector}[data-delta="${delta}"]:enabled`)
        || document.querySelector(`${selector}:enabled`);
      next?.focus({ preventScroll: true });
    }

    return;
  }

  // ============================================================
  // Modales / overlays
  // ============================================================
 const stopForCoach = target.closest("[data-coach-stop]");
if (stopForCoach) {
  window.FitnessRpgNavigation.stopEvent(event);
  window.FitnessRpgAdaptiveCoach?.stopSession(stopForCoach.dataset.coachStop, stopForCoach.dataset.exerciseId);
  return;
}
if (window.FitnessRpgNavigation.handleOverlayClick(event, target)) return;
if (window.FitnessRpgNavigation.handleExerciseClick(event, target)) return;
if (window.FitnessRpgNavigation.handleProgramClick(event, target)) return;
if (window.FitnessRpgNavigation.handlePlanningClick(event, target)) return;

  const mobileDestinationButton = target.closest("[data-mobile-destination]");

  if (mobileDestinationButton) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgNavigation.openMobileDestination(
      mobileDestinationButton.dataset.mobileDestination
    );
    return;
  }

  if (target.closest("#mobileNavMoreButton")) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgNavigation.toggleMobileMorePanel();
    return;
  }

  if (
    target.closest("#mobileMoreBackdrop")
    || target.closest("#closeMobileMoreButton")
  ) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgNavigation.closeMobileMorePanel();
    return;
  }

  // Header
  if (target.closest("#headerProgramsButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openPrograms();
    return;
  }

  if (target.closest("#headerGoalButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openGoal();
    return;
  }

  if (target.closest("#headerPlanningButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openPlanning();
    return;
  }

  if (target.closest("#backButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.goBack();
    return;
  }

  if (target.closest("#homeButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.goTraining();
    return;
  }

  // Accueil
  if (target.closest("#startTrainingButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.goTraining();
    return;
  }

  if (target.closest("#chooseCoachButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openHeroSetup();
    return;
  }

  if (target.closest("#newHeroButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.startNewHero();
    return;
  }

  // Création héros
  if (target.closest("#saveHeroButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.saveHeroFromForm();
    return;
  }

  if (target.closest("#cancelHeroSetupButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.cancelHeroSetup();
    return;
  }

  if (target.closest("#openBackupFromSetupButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openBackup();
    return;
  }

  const coachCarouselButton = target.closest(".coach-carousel-btn");

  if (coachCarouselButton) {
    window.FitnessRpgNavigation.stopEvent(event);
  
    const delta = Number(coachCarouselButton.dataset.delta || 0);
    window.FitnessRpgRender?.changeCoachCarousel?.(delta);
    document.getElementById(coachCarouselButton.id)?.focus({ preventScroll: true });
  
    return;
  }
  
  const coachCarouselDot = target.closest(".coach-carousel-dot");
  
  if (coachCarouselDot) {
    window.FitnessRpgNavigation.stopEvent(event);
  
    const coachId = coachCarouselDot.dataset.coachId;
    window.FitnessRpgRender?.selectCoachFromCarousel?.(coachId);
    document.querySelector(".coach-carousel-dot.active")?.focus({ preventScroll: true });
  
    return;
  }
  const coachCard = target.closest(".coach-choice-card");

  if (coachCard) {
    window.FitnessRpgNavigation.selectCoachCard(coachCard);
    return;
  }

  // Entraînement
  if (target.closest("#resumeActiveProgramSessionButton")) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgPrograms?.resumeActiveProgramSession?.();
    return;
  }

  if (target.closest("#abandonActiveProgramSessionButton")) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgPrograms?.abandonActiveProgramSession?.();
    return;
  }

  if (target.closest("#abandonGuidedProgramSessionButton")) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgPrograms?.abandonActiveProgramSession?.();
    return;
  }

  if (target.closest("#newCoachMessageButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.newCoachMessage();
    return;
  }

  if (target.closest("#todayCard") || target.closest("#openTodayProgramButton")) {
    event.preventDefault();

    const card = document.querySelector("#todayCard");
    const button = target.closest("#openTodayProgramButton");

    if (button?.disabled || card?.dataset.questAction === "none") {
      return;
    }

    window.FitnessRpgNavigation.openRecommendedProgram();
    return;
  }

  // Barre outils entraînement
  if (target.closest("#openExercisesButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openExercises();
    return;
  }
  
  if (target.closest("#openHeroMenuButton")) {
  event.preventDefault();
  window.FitnessRpgNavigation.openHeroMenu();
  return;
}

if (target.closest("#editHeroProfileButton")) {
  event.preventDefault();
  window.FitnessRpgNavigation.openHeroEdit();
  return;
}

if (target.closest("#createNewHeroFromMenuButton")) {
  event.preventDefault();
  window.FitnessRpgNavigation.startNewHero();
  return;
}

if (target.closest("#openBackupFromHeroMenuButton")) {
  event.preventDefault();
  window.FitnessRpgNavigation.openBackup();
  return;
}  

  if (target.closest("#openFamiliarsButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openFamiliars();
    return;
  }

  if (target.closest("#openBackupButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openBackup();
    return;
  }
  if (target.closest(".open-progression-from-levelup-btn")) {
    window.FitnessRpgNavigation.stopEvent(event);
    window.FitnessRpgRender?.closeLevelUpOverlay?.();
    window.FitnessRpgNavigation.openProgression();
    return;
  }

  if (target.closest("#openProgramsButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openPrograms();
    return;
  }

  if (target.closest("#openCoachButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openCoach();
    return;
  }

  if (target.closest("#openGoalButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openGoal();
    return;
  }

  if (target.closest("#openPlanningButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openPlanning();
    return;
  }

  if (target.closest("#openMusicButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openMusic();
    return;
  }

  if (target.closest("#openBadgesButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openBadges();
    return;
  }

  if (target.closest("#openJournalButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openJournal();
    return;
  }

  if (target.closest("#openWeightButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openWeight();
    return;
  }

  if (target.closest("#openProgressionButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openProgression();
    return;
  }

  if (target.closest("#openStatisticsButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.openStatistics();
    return;
  }

  const statisticsPeriodButton = target.closest(".stats-period-btn");

  if (statisticsPeriodButton) {
    event.preventDefault();
    window.FitnessRpgStats?.setPeriod?.(statisticsPeriodButton.dataset.period);
    return;
  }

  const archiveButton = target.closest("#campArchives [data-camp-archive]");
  if (archiveButton) {
    event.preventDefault();
    const key = archiveButton.dataset.campArchive;
    const backup = window.FitnessRpgBackup;
    try {
      if (!window.FitnessRpgCampStorage.archives().includes(key)) throw new Error("Copie indisponible.");
      const records = JSON.parse(localStorage.getItem(key));
      backup.downloadJson(backup.buildBackup({records}), "avant-conversion");
    } catch {
      backup.setImportStatus("error", "Impossible de télécharger cette copie.");
    }
    return;
  }

  if (target.closest("#exportBackupButton")) {
    event.preventDefault();
    window.FitnessRpgBackup?.exportCurrentBackup?.();
    return;
  }

  if (target.closest("#clearBackupSelectionButton")) {
    event.preventDefault();
    window.FitnessRpgBackup?.clearPendingImport?.();
    return;
  }

  if (target.closest("#restoreBackupButton")) {
    event.preventDefault();
    window.FitnessRpgBackup?.restorePendingImport?.();
    return;
  }

  // Objectifs
  const goalButton = target.closest(".choose-goal-btn, .goal-choice-card");

  if (goalButton) {
    event.preventDefault();

    const goalId = goalButton.dataset.goalId
      || goalButton.closest(".goal-choice-card")?.dataset.goalId;

    if (goalId) {
      window.FitnessRpgState.setGoal(goalId);

      const goal = window.FitnessRpgConfig.getGoalById(goalId);
      const program = window.FitnessRpgState.getRecommendedProgram();

      if (window.FitnessRpgState.hasProfile()) {
        window.FitnessRpgState.addJournalEntry({
          type: "goal",
          title: "Objectif mis à jour",
          text: `Objectif choisi : ${goal?.title || goalId}. Programme recommandé : ${program?.title || "Parcours terminés"}.`,
          xp: 0
        });
      }

      window.FitnessRpgRender.renderGoalPage();
      window.FitnessRpgRender.renderTodayCard();
    }

    return;
  }

  // Journal
  const journalFilterButton = target.closest(".journal-filter-btn");
  if (journalFilterButton) {
    event.preventDefault();
    window.FitnessRpgRender?.setJournalFilter?.(journalFilterButton.dataset.journalFilter);
    return;
  }

  if (target.closest("#clearJournalButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.clearJournal();
    return;
  }

  // Poids
  const deleteWeightButton = target.closest(".delete-weight-btn");
  if (deleteWeightButton) {
    event.preventDefault();
    window.FitnessRpgNavigation.deleteWeight(deleteWeightButton);
    return;
  }

  if (target.closest("#saveWeightButton")) {
    event.preventDefault();
    window.FitnessRpgNavigation.saveWeight();
    return;
  }
};

window.FitnessRpgNavigation.handleDocumentInput = function handleDocumentInput(event) {
  const target = event.target;
  if (!(target instanceof Element)) return;

  if (target.matches("#campContent select[data-hall]")) {
    window.FitnessRpgCampViews.handle(target);
    return;
  }
  if (target.matches("#campContent [data-forge-select]")) {
    window.FitnessRpgCampViews.reset("forge");
    window.FitnessRpgCampForge.reset(window.FitnessRpgState.getProfile(),target.value);
    window.FitnessRpgCamp.render();
    document.querySelector("[data-forge-select]")?.focus({preventScroll:true});
    return;
  }
  if (target.matches("#campContent [data-market-filter]")) {
    window.FitnessRpgCampShop.filter(target);
    return;
  }
  if (target.matches("#exerciseSearchInput")) {
    window.FitnessRpgExercises?.renderExerciseSearchResults?.(target.value, 0);
    return;
  }

  if (target.matches("#weightView, #weightPeriod")) {
    const period = document.querySelector("#weightPeriod");
    if (target.id === "weightView" && period) period.value = "";
    window.FitnessRpgRender?.renderWeight?.();
    return;
  }

  if (target.matches("#journalSearchInput")) {
    window.FitnessRpgRender?.setJournalQuery?.(target.value);
  }
};

// ============================================================
// Clavier
// ============================================================

window.FitnessRpgNavigation.handleDocumentKeydown = function handleDocumentKeydown(event) {
  const target = event.target instanceof Element
    ? event.target
    : event.target?.parentElement;

  if (window.FitnessRpgChallenges?.handleKey(event)) return;

  if (event.key === "Escape") {
    if (event.defaultPrevented || document.querySelector("#imageOverlay:not(.hidden)")) return;
    const cancel=document.querySelector('#pageCamp:not(.hidden) :is([data-astral="forge-dismiss"],[data-astral="bag-cancel"],[data-astral="shop-cancel"],[data-astral="shop-back"])');
    if (cancel) { cancel.click(); return; }
    window.FitnessRpgNavigation.closeMobileMorePanel({
      restoreFocus: false
    });
    window.FitnessRpgRender?.closeModal?.();
    return;
  }

  if (!target) return;

  if (target.matches('#planningDayTabs [role="tab"]') && !event.altKey && !event.ctrlKey && !event.metaKey) {
    const tabs = [...target.parentElement.children];
    const index = tabs.indexOf(target);
    const next = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0, End: tabs.length - 1
    }[event.key];
    if (Number.isInteger(next)) {
      event.preventDefault();
      window.FitnessRpgRender.selectPlanningTab(tabs[next], { reveal: true });
      tabs[next].focus();
    }
    return;
  }

  if (target.id === "heroImageFrame" && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    target.click();
    return;
  }

  if (target.closest("#todayCard") && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();

    const card = target.closest("#todayCard");
    if (card?.dataset.questAction === "none") return;

    window.FitnessRpgNavigation.openRecommendedProgram();
  }
};

// ============================================================
// Initialisation navigation
// ============================================================

window.FitnessRpgNavigation.init = function initNavigation() {
  if (window.FitnessRpgNavigation.isInitialized) return;

  document.addEventListener("click", window.FitnessRpgNavigation.handleDocumentClick);
  document.addEventListener("input", window.FitnessRpgNavigation.handleDocumentInput);
  document.addEventListener("submit", (event) => window.FitnessRpgDragon?.handleMeasures?.(event));
  document.addEventListener("keydown", window.FitnessRpgNavigation.handleDocumentKeydown);
  let swipe;
  document.addEventListener("pointerdown", event => {
    const stage = event.target.closest('.astral[data-place="trophy"] .astral-stage');
    swipe = stage && !event.target.closest("button") && event.isPrimary && event.button===0
      ? {stage,id:event.pointerId,x:event.clientX,y:event.clientY} : null;
  });
  document.addEventListener("pointercancel", () => { swipe=null; });
  document.addEventListener("pointerup", event => {
    const start=swipe;
    swipe=null;
    if(!start?.stage.isConnected || event.pointerId!==start.id) return;
    const dx=event.clientX-start.x, dy=event.clientY-start.y;
    if(Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.5)
      start.stage.querySelector('.hall-arrow[data-value="'+(dx<0?1:-1)+'"]')?.click();
  });
  window.FitnessRpgNavigation.browserHistory.start();

  window.FitnessRpgNavigation.isInitialized = true;
};
