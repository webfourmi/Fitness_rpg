// ============================================================
// Fitness RPG - app-render.js
// Version V5-clean
// ------------------------------------------------------------
// Rôle de ce fichier :
// - afficher les pages ;
// - afficher l’accueil ;
// - afficher le héros et sa progression ;
// - afficher le coach ;
// - afficher la quête du jour ;
// - afficher les badges ;
// - afficher le journal ;
// - afficher le suivi du poids.
//
// Règle importante :
// ce fichier ne contient aucune version en dur.
// Il ne modifie jamais document.title directement.
// ============================================================

window.FitnessRpgRender = {};

// ============================================================
// Raccourcis DOM
// ============================================================

window.FitnessRpgRender.$ = function $(selector) {
  return document.querySelector(selector);
};

window.FitnessRpgRender.$$ = function $$(selector) {
  return Array.from(document.querySelectorAll(selector));
};

window.FitnessRpgRender.setText = function setText(selectorOrNode, value) {
  const node = typeof selectorOrNode === "string"
    ? document.querySelector(selectorOrNode)
    : selectorOrNode;

  if (node) node.textContent = value ?? "";
};

window.FitnessRpgRender.clear = function clear(selectorOrNode) {
  const node = typeof selectorOrNode === "string"
    ? document.querySelector(selectorOrNode)
    : selectorOrNode;

  if (node) node.innerHTML = "";
};

window.FitnessRpgRender.create = function create(tag, className = "", text = "") {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text) element.textContent = text;

  return element;
};
// ============================================================
// Modal RPG globale
// ============================================================

window.FitnessRpgRender.escapeHtml = function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
};

window.FitnessRpgRender.ensureModal = function ensureModal() {
  let overlay = document.querySelector("#rpgModalOverlay");

  if (overlay) return overlay;

  overlay = document.createElement("div");
  overlay.id = "rpgModalOverlay";
  overlay.className = "rpg-modal-overlay hidden";
  overlay.setAttribute("aria-hidden", "true");

  overlay.innerHTML = `
    <section class="rpg-modal-card card" role="dialog" aria-modal="true" aria-labelledby="rpgModalTitle">
      <div class="rpg-modal-icon" id="rpgModalIcon">⚔️</div>

      <div class="rpg-modal-content">
        <h2 id="rpgModalTitle">Message</h2>
        <div id="rpgModalMessage" class="rpg-modal-message"></div>

        <div id="rpgModalActions" class="rpg-modal-actions">
          <button id="rpgModalOkButton" class="primary-btn" type="button">OK</button>
        </div>
      </div>
    </section>
  `;

  document.body.appendChild(overlay);

  return overlay;
};

window.FitnessRpgRender.showModal = function showModal(options = {}) {
  const overlay = window.FitnessRpgRender.ensureModal();

  const icon = overlay.querySelector("#rpgModalIcon");
  const title = overlay.querySelector("#rpgModalTitle");
  const message = overlay.querySelector("#rpgModalMessage");
  const actions = overlay.querySelector("#rpgModalActions");

  const modalIcon = options.icon || "⚔️";
  const modalTitle = options.title || "Message du coach";
  const modalMessage = options.message || "";
  const okText = options.okText || "OK";
  const onOk = typeof options.onOk === "function" ? options.onOk : null;

  if (icon) icon.textContent = modalIcon;
  if (title) title.textContent = modalTitle;

  if (message) {
    if (message.style) message.style.textAlign = Array.isArray(options.sections) ? "left" : "";
    if (Array.isArray(options.sections)) {
      const escape = window.FitnessRpgRender.escapeHtml;
      message.innerHTML = options.sections.map(section => {
        const heading = section.title ? `<strong>${escape(section.title)}</strong>` : "";
        const content = [
          section.text ? `<p>${escape(section.text)}</p>` : "",
          Array.isArray(section.steps) ? `<ol>${section.steps.map(step => `<li>${escape(step)}</li>`).join("")}</ol>` : "",
          Array.isArray(section.lines) ? section.lines.map(line => `<p>${escape(line)}</p>`).join("") : ""
        ].join("");
        return section.collapsed
          ? `<details><summary>${heading}</summary>${content}</details>`
          : `<section>${heading}${content}</section>`;
      }).join("");
    } else if (Array.isArray(modalMessage)) {
      message.innerHTML = modalMessage
        .map((line) => `<p>${window.FitnessRpgRender.escapeHtml(line)}</p>`)
        .join("");
    } else {
      message.innerHTML = String(modalMessage)
        .split("\n")
        .map((line) => `<p>${window.FitnessRpgRender.escapeHtml(line)}</p>`)
        .join("");
    }
  }

  if (actions) {
    actions.innerHTML = `
      <button id="rpgModalOkButton" class="primary-btn" type="button">
        ${window.FitnessRpgRender.escapeHtml(okText)}
      </button>
    `;
  }

  overlay.classList.remove("hidden");
  overlay.setAttribute("aria-hidden", "false");

  const okButton = overlay.querySelector("#rpgModalOkButton");

  if (okButton) {
    if (Array.isArray(options.sections) && title?.focus) {
      // La fiche longue s'ouvre en haut, sans faire défiler jusqu'au bouton final.
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
      const card = overlay.querySelector(".rpg-modal-card");
      if (card) card.scrollTop = 0;
    } else {
      okButton.focus();
    }

    okButton.onclick = () => {
      window.FitnessRpgRender.closeModal();

      if (onOk) onOk();
    };
  }
};

window.FitnessRpgRender.closeModal = function closeModal() {
  const overlay = document.querySelector("#rpgModalOverlay");

  if (!overlay) return;

  overlay.classList.add("hidden");
  overlay.setAttribute("aria-hidden", "true");
};
// ============================================================
// Pages
// ============================================================

window.FitnessRpgRender.renderPages = function renderPages() {
  const currentPage = window.FitnessRpgState.getPage?.() || "home";
  const hasProfile = Boolean(window.FitnessRpgState.hasProfile?.());

  document.body.dataset.page = currentPage;
  if (currentPage !== "training") document.querySelector("#guildMission")?.replaceChildren();
  else document.querySelector("#planningToday")?.replaceChildren();

  document.querySelectorAll(".app-page").forEach((page) => {
    page.classList.toggle("hidden", page.dataset.page !== currentPage);
  });

  const header = document.querySelector("#appHeader");
  if (header) header.classList.remove("hidden");

  const homeButton = document.querySelector("#homeButton");
  const backButton = document.querySelector("#backButton");
  const headerProgramsButton = document.querySelector("#headerProgramsButton");
  const headerGoalButton = document.querySelector("#headerGoalButton");
  const headerPlanningButton = document.querySelector("#headerPlanningButton");
  const hideHeaderActions = currentPage === "home";

  homeButton?.classList.toggle("hidden", hideHeaderActions);
  backButton?.classList.toggle("hidden", hideHeaderActions);
  headerProgramsButton?.classList.toggle("hidden", hideHeaderActions);
  headerGoalButton?.classList.toggle("hidden", hideHeaderActions);
  headerPlanningButton?.classList.toggle("hidden", hideHeaderActions);

  window.FitnessRpgNavigation?.closeMobileMorePanel?.({
    restoreFocus: false
  });

  const mobileNav = document.querySelector("#mobilePrimaryNav");
  const showMobileNav = hasProfile && currentPage !== "hero-setup";
  mobileNav?.classList.toggle("hidden", !showMobileNav);

  const activeDestination = {
    training: "training",
    exercises: "exercises",
    programs: "programs",
    planning: "planning",
    "sport-settings": "planning"
  }[currentPage] || "more";

  const mobileButtons = {
    training: document.querySelector("#mobileNavTrainingButton"),
    exercises: document.querySelector("#mobileNavExercisesButton"),
    programs: document.querySelector("#mobileNavProgramsButton"),
    planning: document.querySelector("#mobileNavPlanningButton"),
    more: document.querySelector("#mobileNavMoreButton")
  };

  Object.entries(mobileButtons).forEach(([destination, button]) => {
    if (!button) return;

    const isActive = showMobileNav && currentPage !== "home" && destination === activeDestination;
    button.classList.toggle("active", isActive);

    if (isActive) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  });
};

window.FitnessRpgRender.renderVersion = function renderVersion() {
  window.FitnessRpgConfig?.setVersionLabels?.();
};

// ============================================================
// Images sûres
// ============================================================

window.FitnessRpgRender.setSafeImage = function setSafeImage(img, src, fallback = "") {
  if (!img) return;

  img.onerror = () => {
    img.onerror = null;

    if (fallback && img.src !== fallback) {
      img.src = fallback;
    }
  };

  img.src = src || fallback || "";
};

// ============================================================
// Accueil
// ============================================================

window.FitnessRpgRender.renderHome = function renderHome() {
  window.FitnessRpgRender.prepareHomeImageInfoToggle();
};

window.FitnessRpgRender.prepareHomeImageInfoToggle = function prepareHomeImageInfoToggle() {
  const image = document.querySelector("#homeSplashImage");
  const button = document.querySelector("#homeSplashButton");

  if (!image || !button) return;
  if (button.dataset.trainingLinkReady === "true") return;

  button.dataset.trainingLinkReady = "true";

  button.addEventListener("click", () => {
    window.FitnessRpgNavigation.goTraining();
  });
};

window.FitnessRpgRender.renderHeroMenu = function renderHeroMenu() {
  const summary = document.querySelector("#heroMenuSummary");
  const profile = window.FitnessRpgState.getProfile?.();

  if (!summary) return;

  if (!profile) {
    summary.textContent = "Aucun héros créé pour l’instant.";
    return;
  }

  const info = window.FitnessRpgProgress.getProfileLevelInfo?.()
    || window.FitnessRpgConfig.levelInfo(profile.totalXp || 0);

  summary.textContent = `${profile.name || "Héros"} · Niv. ${info.level} · ${info.rank}`;
  const goal = document.querySelector("#heroMenuGoal");
  if (goal) goal.textContent = "Objectif du héros · " + (window.FitnessRpgConfig.getGoalById(profile.goalId)?.title || "À choisir");
  const recent = document.querySelector("#heroRecentSessions");
  if (recent) {
    const history = window.FitnessRpgState.getPerformanceHistory();
    recent.innerHTML = `<h2>Dernières séances</h2>${history.length
      ? history.slice(0, 3).map(item => window.FitnessRpgSport.performanceRowHtml(item)).join("")
      : '<p class="muted">Tes performances apparaîtront ici après tes prochaines séances.</p>'}`;
  }
};
// ============================================================
// Création / modification du héros
// ============================================================

window.FitnessRpgRender.renderHeroSetup = function renderHeroSetup() {
  const profile = window.FitnessRpgState.getProfile?.();
  const mode = window.FitnessRpgNavigation.heroSetupMode || (profile ? "edit-hero" : "create");

  const title = document.querySelector("#heroSetupTitle");
  const help = document.querySelector("#heroSetupHelp");
  const saveButton = document.querySelector("#saveHeroButton");
  const formGrid = document.querySelector("#pageHeroSetup .form-grid");
  const coachSelection = document.querySelector("#pageHeroSetup .coach-selection");

  const isCreate = mode === "create" || !profile;
  const isEditHero = mode === "edit-hero" && profile;
  const isEditCoach = mode === "edit-coach" && profile;

  if (formGrid) {
    formGrid.classList.toggle("hidden", isEditCoach);
  }

  if (coachSelection) {
    coachSelection.classList.toggle("hidden", isEditHero);
  }

  if (isEditCoach) {
    window.FitnessRpgRender.setText(title, "Changer de coach");
    window.FitnessRpgRender.setText(help, "Découvre les membres de la guilde et leurs encouragements.");
    window.FitnessRpgRender.setText(saveButton, "Enregistrer le coach");
    window.FitnessRpgState.selectedCoachId = profile.coachId || "korvan";
    window.FitnessRpgRender.renderCoachChoices();
    return;
  }

  if (isEditHero) {
    window.FitnessRpgRender.setText(title, "Modifier ton héros");
    window.FitnessRpgRender.setText(help, "Tu peux ajuster le nom, l’âge ou le genre du héros.");
    window.FitnessRpgRender.setText(saveButton, "Enregistrer le héros");

    const nameInput = document.querySelector("#heroNameInput");
    const ageInput = document.querySelector("#heroAgeInput");

    if (nameInput && !nameInput.value) nameInput.value = profile.name || "";
    if (ageInput && !ageInput.value && profile.age) ageInput.value = profile.age;

    const genderInput = document.querySelector(`input[name="heroGender"][value="${profile.gender || "homme"}"]`);
    if (genderInput) genderInput.checked = true;

    return;
  }

  window.FitnessRpgRender.setText(title, "Créer ton héros");
  window.FitnessRpgRender.setText(help, "Choisis ton profil et ton coach pour commencer.");
  window.FitnessRpgRender.setText(saveButton, "Commencer l’aventure");

  window.FitnessRpgRender.renderCoachChoices();
};

window.FitnessRpgRender.renderCoachChoices = function renderCoachChoices() {
  const grid = document.querySelector("#coachChoiceGrid");
  if (!grid) return;

  const coaches = Object.values(window.FitnessRpgData.coaches || {});
  if (!coaches.length) {
    grid.innerHTML = "<p>Aucun coach disponible.</p>";
    return;
  }

  const selectedCoachId =
    window.FitnessRpgState.selectedCoachId
    || window.FitnessRpgState.getCoachId?.()
    || coaches[0].id;

  let selectedIndex = coaches.findIndex((coach) => coach.id === selectedCoachId);

  if (selectedIndex < 0) {
    selectedIndex = 0;
    window.FitnessRpgState.selectedCoachId = coaches[0].id;
  }

  const coach = coaches[selectedIndex];

  grid.className = "coach-choice-grid coach-carousel-root";
  grid.innerHTML = `
    <div class="coach-carousel">
      <button
        id="prevCoachButton"
        class="coach-carousel-btn ghost-btn"
        type="button"
        data-delta="-1"
        aria-label="Coach précédent"
      >
        ‹
      </button>

      <div class="coach-carousel-viewport">
        <label class="coach-choice-card coach-carousel-card active" data-coach-id="${coach.id}">
          <input type="radio" name="coachChoice" value="${coach.id}" checked />

          <img src="${coach.image}" alt="${coach.fullName}" />

          <div class="coach-carousel-text" aria-live="polite">
            <strong>${coach.name}</strong>
            <span>${coach.fullName.replace("Coach " + coach.name + " ", "")} · ${selectedIndex + 1}/${coaches.length}</span>
          </div>
        </label>
      </div>

      <button
        id="nextCoachButton"
        class="coach-carousel-btn ghost-btn"
        type="button"
        data-delta="1"
        aria-label="Coach suivant"
      >
        ›
      </button>
    </div>

    <p class="coach-motto">« ${window.FitnessRpgRender.escapeHtml(coach.start?.[0] || coach.fullName)} »</p>
    <div class="coach-carousel-dots" aria-label="Choix du coach">
      ${coaches.map((item, index) => {
        return `
          <button
            class="coach-carousel-dot${index === selectedIndex ? " active" : ""}"
            type="button"
            data-coach-id="${item.id}"
            aria-label="Choisir ${item.name}"
            aria-pressed="${index === selectedIndex}"
          >${item.name}</button>
        `;
      }).join("")}
    </div>
  `;

  const img = grid.querySelector("img");
  window.FitnessRpgRender.setSafeImage(img, coach.image, coach.fallbackImage);
};

window.FitnessRpgRender.changeCoachCarousel = function changeCoachCarousel(delta = 1) {
  const coaches = Object.values(window.FitnessRpgData.coaches || {});
  if (!coaches.length) return;

  const selectedCoachId =
    window.FitnessRpgState.selectedCoachId
    || window.FitnessRpgState.getCoachId?.()
    || coaches[0].id;

  const currentIndex = Math.max(
    0,
    coaches.findIndex((coach) => coach.id === selectedCoachId)
  );

  const nextIndex = (currentIndex + Number(delta || 0) + coaches.length) % coaches.length;
  const nextCoach = coaches[nextIndex];

  if (!nextCoach) return;

  window.FitnessRpgState.selectedCoachId = nextCoach.id;
  window.FitnessRpgRender.renderCoachChoices();
};

window.FitnessRpgRender.selectCoachFromCarousel = function selectCoachFromCarousel(coachId) {
  if (!coachId) return;

  window.FitnessRpgState.selectedCoachId = coachId;
  window.FitnessRpgRender.renderCoachChoices();
};
// ============================================================
// Page entraînement
// ============================================================

window.FitnessRpgRender.renderTraining = function renderTraining() {
  const profile = window.FitnessRpgState.getProfile?.();

  if (!profile) return;

  window.FitnessRpgRender.renderHeroPanel();
  window.FitnessRpgRender.renderCoachPanel();
  window.FitnessRpgRender.renderActiveSessionResumeCard();
  window.FitnessRpgRender.renderGuildMission();
};

// La Guilde réutilise la fiche et les actions du planning, y compris les
// restrictions de récupération, les jours facultatifs et les variantes.
window.FitnessRpgRender.renderGuildMission = function renderGuildMission() {
  const render = window.FitnessRpgRender;
  const state = window.FitnessRpgState;
  const programs = window.FitnessRpgPrograms;
  const mount = document.querySelector("#guildMission");
  if (!mount) return;
  const personalized = window.FitnessRpgHeroPlanning.isPersonalized();
  const mode = personalized ? "Personnalisé" : "Standard";
  const context = {};
  const day = render.renderPlanningPage({ guild: context });
  const previous = document.querySelector("#todayCard");
  mount.replaceChildren();
  previous.classList.toggle("hidden", personalized || Boolean(day));
  if (!personalized && !day) render.renderTodayCard();
  if (day) {
    const top = day.querySelector(".planning-day-top");
    if (top) {
      top.innerHTML = '<strong>Mission du jour</strong><button type="button" data-mobile-destination="planning"></button>';
      top.lastElementChild.textContent = "Planning · " + mode + " ›";
    }
    const action = day.querySelector("[data-planning-action]");
    if (action) {
      const { programId, source, scheduled, index } = action.dataset;
      const item = { programId, source, index: Number(index), weekNumber: Number(action.dataset.weekNumber),
        dayNumber: Number(action.dataset.dayNumber) };
      const weekNumber = scheduled === "true" ? item.weekNumber : programs.getSuggestedWeekNumberForPlanItem(item);
      const dayNumber = scheduled === "true" ? item.dayNumber : programs.getSuggestedDayNumberForPlanItem(item);
      const program = programs.getProgram(programId);
      const workout = dayNumber && programs.getProgramDay(programId, Number(dayNumber), Number(weekNumber));
      const info = document.createElement("span");
      info.className = "guild-info";
      const duration = /\d+\s*min/i.test(workout?.difficultyLabel) ? workout.difficultyLabel : program?.duration;
      const parts = [dayNumber && "Semaine " + weekNumber + " · Jour " + dayNumber, !personalized && render.roundSessionDurationLabel(duration)];
      if (day.classList.contains("done")) parts.push("Validée");
      else if (workout) {
        const xp = workout.optional && workout.xp === 0
          ? (state.canRewardProgramComplement(programId, weekNumber, dayNumber)
              ? window.FitnessRpgConfig.xpRules.optionalProgramComplement : 0)
          : window.FitnessRpgProgress.calculateProgramSessionXp(programId, dayNumber, weekNumber);
        if (xp > 0) parts.push(xp + " XP");
      }
      info.textContent = parts.filter(Boolean).join(" · ");
      if (info.textContent) action.parentElement.before(info);
    }
    mount.append(day);
    // La reprise existante est prioritaire sur le démarrage d’une autre séance.
    if (state.getActiveProgramSession()) {
      day.querySelectorAll('#startWeeklyCatchupButton,[data-planning-action="start"],[data-hero-plan="day"],[data-weight-plan="day"]')
        .forEach(button => { button.disabled = true; });
    }
  } else if (personalized) {
    mount.innerHTML = '<button type="button" class="secondary-btn" data-mobile-destination="sport-settings">Compléter mon profil sportif</button>';
  }
  const id = context.id || state.getActiveProgramId();
  const campaign = document.querySelector("#guildCampaign");
  campaign.hidden = true;
  if (!id) return;
  const progress = programs.getProgramProgressDetails(id);
  const number = context.weekNumber || programs.getRepeatWeek(id)?.weekNumber || programs.getPlanningBossWeekNumber(id);
  const week = progress?.weeks?.find(item => item.weekNumber === number);
  if (!week) return;
  const boss = week.boss;
  const image = campaign.querySelector("img");
  image.hidden = true;
  const badge = window.FitnessRpgData.badges.find(entry => entry.id === boss?.data?.badgeId);
  const art = boss?.data?.image || (badge && window.FitnessRpgProgress.getBadgeImagePath(badge));
  image.classList.toggle("guild-medal", !boss?.data?.image);
  if (art) {
    image.onerror = () => { image.hidden = true; };
    image.hidden = false;
    image.src = art;
  }
  const status = programs.getRepeatWeek(id) ? "Répétition" : boss?.defeated ? "Vaincu" : boss?.active ? "En cours"
    : boss?.unlocked ? "Débloqué" : boss?.data?.optional ? "Facultatif" : "";
  const name = programs.getProgram(id)?.title || "Programme";
  render.setText("#guildWeek", name + " · Semaine " + number + "/" + progress.weeks.length);
  render.setText("#guildBoss", boss?.data?.title || "Ma progression");
  render.setText("#guildCount", week.completedDays + "/" + week.totalDays + " séances essentielles" + (status ? " · " + status : ""));
  campaign.title = "Progression du programme · " + progress.completed + "/" + progress.total;
  campaign.setAttribute("aria-label", name + " · " + campaign.title + " · Voir le programme");
  campaign.querySelector("progress").max = Math.max(1, week.totalDays);
  campaign.querySelector("progress").value = week.completedDays;
  campaign.dataset.programId = id;
  campaign.hidden = false;
};

window.FitnessRpgRender.renderHeroPanel = function renderHeroPanel() {
  const profile = window.FitnessRpgState.getProfile?.();

  if (!profile) return;

  const info = window.FitnessRpgProgress.getProfileLevelInfo();
  const heroPath = window.FitnessRpgProgress.getHeroImagePath();
  const heroFrame = document.querySelector("#heroImageFrame");

  const pendingLevelUp = window.FitnessRpgProgress.peekLevelUpModal?.();
  const levelUpClass = pendingLevelUp ? " level-up-pulse" : "";

  const heroName = window.FitnessRpgRender.escapeHtml(profile.name || "Héros");
  window.FitnessRpgRender.setText("#guildName", profile.name || "Héros");
  window.FitnessRpgRender.setText("#guildGold", (profile.camp?.gold ?? 0) + " PO");
  if (heroFrame) {
    heroFrame.innerHTML = window.FitnessRpgCamp?.avatar(heroName, 'id="heroImage"', `hero-image${levelUpClass}`)
      || `<img id="heroImage" class="hero-image${levelUpClass}" src="${heroPath}" alt="${heroName}">`;
  }

  window.FitnessRpgRender.setText(
    "#xpTitle",
    `Niv. ${info.level} · ${info.rank}`
  );

  window.FitnessRpgRender.setText(
    "#xpText",
    window.FitnessRpgProgress.getXpText()
  );

  const xpBar = document.querySelector("#xpBar");
  if (xpBar) {
    xpBar.style.width = `${window.FitnessRpgProgress.getXpPercent()}%`;
  }

  const weekly = window.FitnessRpgState.getWeeklyActivityStats?.() || { activeDays: 0 };
  const remainingXp = Math.max(0, Number(info.nextXp || 0) - Number(info.currentXp || 0));

  window.FitnessRpgRender.setText("#streakLabel", profile.streak || 0);
  window.FitnessRpgRender.setText("#todayEntriesLabel", window.FitnessRpgState.getTodayEntries().length);
  window.FitnessRpgRender.setText("#weeklyActiveDaysLabel", (weekly.activeDays || 0) + "/7");
  window.FitnessRpgRender.setText("#heroWeeklyBadge", `${weekly.activeDays || 0}/7 jours`);
  window.FitnessRpgRender.setText(
    "#xpNextText",
    remainingXp > 0
      ? `${remainingXp} XP avant le niveau suivant`
      : "Niveau suivant atteint"
  );
};

 
window.FitnessRpgRender.renderCoachPanel = function renderCoachPanel() {
  const profile = window.FitnessRpgState.getProfile?.();

  if (!profile) return;

  const coachId = window.FitnessRpgState.getCoachId();
  const coach = window.FitnessRpgData.getCoach(coachId);
  const pose = window.FitnessRpgState.getPose();
  const img = document.querySelector("#coachImage");

  const src = window.FitnessRpgData.getCoachImage(coachId, pose);

  window.FitnessRpgRender.setSafeImage(img, src, coach.fallbackImage);
  if (img) img.alt = coach.fullName;

  window.FitnessRpgRender.setText("#coachName", coach.fullName);

  const messageNode = document.querySelector("#coachMessage");

  if (messageNode && !messageNode.textContent.trim()) {
    messageNode.textContent = window.FitnessRpgData.getCoachMessage(coachId, "start");
  }
};

window.FitnessRpgRender.renderActiveSessionResumeCard = function renderActiveSessionResumeCard() {
  const card = document.querySelector("#activeSessionResumeCard");
  if (!card) return;

  const session = window.FitnessRpgState.getActiveProgramSession?.();

  if (!session) {
    card.classList.add("hidden");
    card.innerHTML = "";
    return;
  }

  const program = window.FitnessRpgPrograms.getProgram?.(session.programId)
    || window.FitnessRpgConfig.getProgramById?.(session.programId);
  const workout = window.FitnessRpgPrograms.getActiveProgramWorkout?.(session);
  const exercises = Array.isArray(workout?.exercises) ? workout.exercises : [];
  const total = exercises.length;
  const done = Math.min(
    total,
    window.FitnessRpgState.getProgramSessionCompletedCount?.() || 0
  );
  const remaining = Math.max(0, total - done);
  const progress = total ? Math.round((done / total) * 100) : 0;
  const isBoss = session.type === "program-boss";
  const position = isBoss
    ? `Boss · Semaine ${Number(session.weekNumber || 1)}`
    : `Semaine ${Number(session.weekNumber || 1)} · Jour ${Number(session.dayNumber || 1)}`;

  card.innerHTML = `
    <div class="active-session-resume-header">
      <div>
        <p class="eyebrow">${isBoss ? "🐉 Boss en cours" : "⚔️ Séance en cours"}</p>
        <h2>${window.FitnessRpgRender.escapeHtml(program?.title || "Programme")}</h2>
      </div>
      <strong>${done}/${total}</strong>
    </div>

    <p class="active-session-resume-position">${position}</p>
    <p class="active-session-resume-title">
      ${window.FitnessRpgRender.escapeHtml(
        workout?.title || workout?.subtitle || "Séance en cours"
      )}
    </p>

    <div
      class="active-session-resume-progress"
      role="progressbar"
      aria-label="Progression de la séance"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow="${progress}"
    >
      <span style="width: ${progress}%"></span>
    </div>

    <div class="active-session-resume-meta">
      <span>${done} validé${done > 1 ? "s" : ""}</span>
      <span>${remaining} restant${remaining > 1 ? "s" : ""}</span>
    </div>

    <div class="active-session-resume-actions">
      <button id="resumeActiveProgramSessionButton" class="primary-btn" type="button">
        Reprendre la séance
      </button>
      <button id="abandonActiveProgramSessionButton" class="ghost-btn" type="button">
        Abandonner
      </button>
    </div>
  `;

  card.classList.remove("hidden");
};

window.FitnessRpgRender.renderTodayCard = function renderTodayCard() {
  const quest = window.FitnessRpgPrograms.getTodayPlanningQuest?.()
    || window.FitnessRpgPrograms.getTodayQuest?.();
  const todayCard = document.querySelector("#todayCard");
  const openButton = document.querySelector("#openTodayProgramButton");
  const status = document.querySelector("#todayQuestStatus");
  const progressBlock = document.querySelector("#todayQuestProgressBlock");
  const progressBar = document.querySelector("#todayQuestProgressBar");
  const progressTrack = progressBar?.closest(".today-quest-progress");

  if (!quest) {
    window.FitnessRpgRender.setText("#todayProgramTitle", "Éveil du héros");
    window.FitnessRpgRender.setText(
      "#todayProgramDescription",
      "Séance douce pour reprendre l’aventure."
    );
    window.FitnessRpgRender.setText("#todayQuestPosition", "Semaine 1 · Jour 1");
    window.FitnessRpgRender.setText("#todayQuestDuration", "10 à 15 min");
    window.FitnessRpgRender.setText("#todayQuestXp", "20 XP");
    return;
  }

  const program = quest.program
    || window.FitnessRpgPrograms.getProgram?.(quest.programId)
    || window.FitnessRpgConfig.getProgramById?.(quest.programId);
  const activeSession = window.FitnessRpgState.getActiveProgramSession?.();
  const activeForQuest = Boolean(
    activeSession
    && activeSession.programId === quest.programId
    && Number(activeSession.weekNumber || 1) === Number(quest.weekNumber || 1)
    && (
      activeSession.type === "program-boss"
      || Number(activeSession.dayNumber || 1) === Number(quest.dayNumber || 1)
    )
  );
  const isRest = quest.type === "rest" || (!quest.programId && quest.source !== "boss-locked");
  const isLocked = quest.source === "boss-locked" || quest.type === "boss-locked";
  const isBoss = quest.type === "program-boss" || quest.source === "program-boss";

  window.FitnessRpgRender.setText("#todayProgramTitle", quest.title);
  window.FitnessRpgRender.setText(
    "#todayProgramDescription",
    window.FitnessRpgRender.roundSessionDurationLabel(quest.description || program?.objective || "Prépare ta prochaine séance.")
  );

  const position = isBoss
    ? `Boss · Semaine ${Number(quest.weekNumber || 1)}`
    : isRest
      ? (quest.subtitle || "Récupération")
      : `Semaine ${Number(quest.weekNumber || 1)} · Jour ${Number(quest.dayNumber || 1)}`;
  const isComplement = quest.day?.optional && quest.day.xp === 0;
  const duration = isRest
    ? "Récupération"
    : (quest.programId === "coeur-dragon" && quest.day?.difficultyLabel)
      || program?.duration || quest.day?.duration || "Séance guidée";
  const xp = isComplement && !isRest
    ? (window.FitnessRpgState.canRewardProgramComplement(quest.programId, quest.weekNumber || 1, quest.dayNumber)
        ? window.FitnessRpgConfig.xpRules.optionalProgramComplement : 0)
    : !isRest && quest.programId
    ? Number(
        window.FitnessRpgProgress.calculateProgramSessionXp?.(
          quest.programId,
          quest.dayNumber || 1,
          quest.weekNumber || 1
        ) || program?.xp || 0
      )
    : 0;

  window.FitnessRpgRender.setText("#todayQuestPosition", position);
  window.FitnessRpgRender.setText("#todayQuestDuration", window.FitnessRpgRender.roundSessionDurationLabel(duration));
  window.FitnessRpgRender.setText("#todayQuestXp", xp > 0 ? `${xp} XP` : "Sans XP");

  if (status) {
    status.className = "status-chip";

    if (activeForQuest) {
      status.textContent = "En cours";
      status.classList.add("status-active");
    } else if (isLocked) {
      status.textContent = "Verrouillé";
      status.classList.add("status-locked");
    } else if (isBoss) {
      status.textContent = "Boss";
      status.classList.add("status-boss");
    } else if (isRest) {
      status.textContent = "Repos";
      status.classList.add("status-neutral");
    } else {
      status.textContent = "À venir";
      status.classList.add("status-next");
    }
  }

  let progress = null;
  if (quest.programId) {
    progress = window.FitnessRpgPrograms.getProgramProgressDetails?.(quest.programId) || null;
  }

  if (progress && progress.total > 0) {
    progressBlock?.classList.remove("hidden");
    window.FitnessRpgRender.setText(
      "#todayQuestProgressText",
      `${progress.completed}/${progress.total} · ${progress.percent}%`
    );
    if (progressBar) progressBar.style.width = `${progress.percent}%`;
    if (progressTrack) progressTrack.setAttribute("aria-valuenow", String(progress.percent));
  } else {
    progressBlock?.classList.add("hidden");
    if (progressBar) progressBar.style.width = "0%";
    if (progressTrack) progressTrack.setAttribute("aria-valuenow", "0");
  }

  if (todayCard) {
    todayCard.dataset.programId = quest.programId || "";
    todayCard.dataset.weekNumber = quest.weekNumber || 1;
    todayCard.dataset.dayNumber = quest.dayNumber || 1;
    todayCard.dataset.source = quest.source || "planning";
    todayCard.dataset.questAction = isRest ? "none" : "open";
    todayCard.classList.toggle("is-rest", isRest);
    todayCard.classList.toggle("is-boss", isBoss);
    todayCard.setAttribute("aria-disabled", isRest ? "true" : "false");
    todayCard.tabIndex = isRest ? -1 : 0;
  }

  if (openButton) {
    openButton.dataset.programId = quest.programId || "";
    openButton.dataset.weekNumber = quest.weekNumber || 1;
    openButton.dataset.dayNumber = quest.dayNumber || 1;
    openButton.disabled = isRest;

    if (activeForQuest) {
      openButton.textContent = "Reprendre cette séance";
    } else if (isLocked) {
      openButton.textContent = "Rattraper une séance";
    } else if (isBoss) {
      openButton.textContent = "Préparer le combat";
    } else if (isRest) {
      openButton.textContent = "Jour de repos";
    } else {
      openButton.textContent = "Voir la séance du jour";
    }
  }
};

// ============================================================
// Objectif personnel
// ============================================================

  window.FitnessRpgRender.renderGoalPage = function renderGoalPage() {
    const list = document.querySelector("#goalChoiceList");
    if (!list) return;
  
    const goals = window.FitnessRpgConfig.goals || [];
    const selectedGoalId = window.FitnessRpgState.getGoalId?.() || "reprise-douce";
  
    list.innerHTML = "";
  
    goals.forEach((goal) => {
      const program = window.FitnessRpgState.getRecommendedProgram(goal.id);
  
      const card = document.createElement("article");
      card.className = `goal-choice-card card${goal.id === selectedGoalId ? " selected" : ""}`;
      card.dataset.goalId = goal.id;
  
      card.innerHTML = `
        <div class="goal-icon" aria-hidden="true">${program ? window.FitnessRpgRender.programEmblem(program) : goal.icon}</div>
        <div>
          <h2>${goal.title}</h2>
          <p>${goal.rhythm}</p>
          <p class="goal-program">
            ${program ? `Programme conseillé · <strong>${program.title}</strong>` : "Parcours terminés"}
          </p>
         <button class="primary-btn choose-goal-btn" type="button" data-goal-id="${goal.id}" aria-pressed="${goal.id === selectedGoalId}">
            ${goal.id === selectedGoalId ? "Objectif actuel" : "Choisir cet objectif"}
         </button>
        </div>
      `;
  
      list.appendChild(card);
    });
    const config = window.FitnessRpgConfig;
    const state = window.FitnessRpgState;
    const escape = window.FitnessRpgRender.escapeHtml;
    const paths = state.getGoalPaths(selectedGoalId);
    const programButton = (program, label) => `<button type="button" class="secondary-btn open-program-detail-btn"
      data-program-id="${escape(program.id)}">${escape(label)}</button>`;
    const routes = paths.map(path => `<section class="card goal-route">
      <h3>${escape(path.name)}</h3>
      <ol>${path.programs.map(program => `<li>
        ${programButton(program, program.title)}
        <small>${escape(program.level)}${program.completed ? " · Terminé" : program.id === path.next?.id ? " · Prochaine étape" : ""}</small>
      </li>`).join("")}</ol>
      ${path.next ? "" : "<p>Parcours terminé</p>"}
    </section>`).join("");
    const catalog = ["beginner", "intermediate", "advanced"].map((tier, index) => `<section class="goal-route">
      <h3>${["Débutant", "Intermédiaire", "Avancé"][index]}</h3>
      <ul>${config.programs.filter(program => config.getProgramTier(program) === tier).map(program => `<li>
        ${programButton(program, program.title)}
        <small>${escape(program.objective)}${program.unlockLevel > 1 ? ` · Niveau de héros requis ${program.unlockLevel}` : ""}</small>
      </li>`).join("")}</ul>
    </section>`).join("");
    const panel = document.createElement("section");
    panel.className = "goal-paths";
    panel.innerHTML = `<h2>Parcours pour ${escape(config.getGoalById(selectedGoalId)?.title || "ton objectif")}</h2>
      ${routes}
      <details class="card goal-route"><summary>Tous les programmes (${config.programs.length})</summary>${catalog}</details>`;
    list.appendChild(panel);
  };

// ============================================================
// Séance de programme active
// ============================================================

window.FitnessRpgRender.renderBossBattlePanel = function renderBossBattlePanel(session, boss, battle) {
  const render = window.FitnessRpgRender;
  const battleId = session.id || session;
  const { hp, maxHp } = battle;
  const previousHp = render.bossBattleView?.id === battleId ? render.bossBattleView.hp : hp;
  const newBattle = render.pendingBossIntroId === battleId && hp === maxHp;
  if (render.pendingBossIntroId === battleId) render.pendingBossIntroId = null;
  render.bossBattleView = { id: battleId, hp };

  const damage = previousHp - hp;
  let animation = "";
  if (newBattle) animation = "is-entering";
  else if (damage > 0) animation = hp === 0 ? "is-defeated" : "is-hit";

  return `
    <section class="guided-boss-battle ${animation}" data-boss-defeated="${hp === 0}" aria-label="Combat du boss">
      <div class="guided-boss-portrait" aria-hidden="true">
        🐉
        ${boss?.image ? `<img src="${render.escapeHtml(boss.image)}" alt="" onerror="this.hidden=true">` : ""}
      </div>
      <div class="guided-boss-hp">
        <div class="guided-boss-hp-heading">
          <strong>${newBattle ? "Le combat commence" : hp === 0 ? "Boss à terre" : "PV du boss"}</strong>
          <strong>${hp} / ${maxHp} PV</strong>
        </div>
        <div class="guided-boss-hp-track" role="progressbar" aria-label="Points de vie du boss"
          aria-valuemin="0" aria-valuemax="${maxHp}" aria-valuenow="${hp}">
          <span style="--boss-hp-start: ${previousHp / maxHp}; --boss-hp-end: ${hp / maxHp}"></span>
        </div>
        ${damage > 0 ? `<span class="guided-boss-damage">−${damage} PV</span>` : ""}
      </div>
    </section>
  `;
};

window.FitnessRpgRender.renderActiveProgramSession = function renderActiveProgramSession() {
  const detail = document.querySelector("#programDetail");
  const session = window.FitnessRpgState.getActiveProgramSession?.();

  document.body.classList.toggle("guided-session-active", Boolean(detail && session));

  if (!detail || !session) {
    detail?.querySelector("#activeProgramSession")?.remove();
    return;
  }

  const program = window.FitnessRpgConfig.getProgramById(session.programId);
  const workout = window.FitnessRpgPrograms.getActiveProgramWorkout?.(session);
  const exercises = Array.isArray(workout?.exercises) ? workout.exercises : [];

  if (!program || !workout || !exercises.length) {
    document.body.classList.remove("guided-session-active");
    detail.querySelector("#activeProgramSession")?.remove();
    return;
  }

  const isBoss = session.type === "program-boss";
  const battle = isBoss ? window.FitnessRpgPrograms.getBossBattleProgress(session, workout) : null;
  const complete = battle ? battle.hp === 0 : window.FitnessRpgState.isProgramSessionComplete();
  const isRepeat = !isBoss && Boolean(window.FitnessRpgPrograms.getRepeatWeek(session.programId));
  const isComplement = workout.optional && workout.xp === 0;
  const complementReward = isComplement && window.FitnessRpgState.canRewardProgramComplement(
    session.programId, session.weekNumber || 1, session.dayNumber
  );
  const isDragonReplay = session.programId === "coeur-dragon"
    && window.FitnessRpgState.getAllEntries().some((entry) =>
      entry.programId === session.programId
      && Number(entry.weekNumber || 1) === Number(session.weekNumber || 1)
      && (isBoss ? entry.type === "program-boss"
        : entry.type === "program" && Number(entry.dayNumber) === Number(session.dayNumber))
    );

  const xp = isBoss
    ? Number(workout.xp || workout.boss?.xp || 50)
    : (
        window.FitnessRpgProgress.calculateProgramSessionXp
          ? window.FitnessRpgProgress.calculateProgramSessionXp(
              session.programId,
              session.dayNumber,
              session.weekNumber || 1
            )
          : Number(workout.xp || 20)
      );

  const completedKeys = battle?.completedKeys ?? window.FitnessRpgPrograms.getCompletedExerciseKeys?.(session) ?? [];
  const totalCount = exercises.length;
  const doneCount = battle?.completedKeys.length ?? Math.min(
    totalCount,
    window.FitnessRpgState.getProgramSessionCompletedCount?.() || 0
  );

  const currentIndex = exercises.findIndex((item, index) => {
    const key = `${index}-${item.exerciseId}`;
    return !completedKeys.includes(key) && !completedKeys.includes(item.exerciseId);
  });

  const activeIndex = currentIndex >= 0 ? currentIndex : Math.max(0, totalCount - 1);
  const activeItem = exercises[activeIndex];
  const activeExercise = window.FitnessRpgExercises.getExercise?.(activeItem.exerciseId);
  const activeExerciseKey = `${activeIndex}-${activeItem.exerciseId}`;
  const activeDone = battle
    ? completedKeys.includes(activeExerciseKey)
    : window.FitnessRpgState.isProgramSessionExerciseDone(activeExerciseKey);
  const normalizedUnit = String(activeItem.unit || "").toLowerCase();
  const canUseTimer = [
    "min",
    "minute",
    "minutes",
    "sec",
    "seconde",
    "secondes"
  ].includes(normalizedUnit) || activeExercise?.hasTimer;

  const stepMeta = window.FitnessRpgPrograms.getProgramExerciseStepMeta?.(
    exercises,
    activeIndex
  );

  const guidedProgress = Math.round((doneCount / totalCount) * 100);
  const nextIndex = complete ? -1 : Math.min(totalCount - 1, activeIndex + 1);
  const nextItem = nextIndex > activeIndex ? exercises[nextIndex] : null;
  const nextExercise = nextItem
    ? window.FitnessRpgExercises.getExercise?.(nextItem.exerciseId)
    : null;

  const actionsHtml = complete
    ? `
      <button id="finishProgramSessionButton" class="primary-btn guided-finish-btn" type="button">
        ${isRepeat ? "Terminer la séance de révision"
          : isComplement
            ? (complementReward ? `Terminer · +${window.FitnessRpgConfig.xpRules.optionalProgramComplement} XP et 5 PO` : "Terminer")
            : isDragonReplay ? "Terminer" : `Terminer · +${xp} XP`}
      </button>
    `
    : `
      ${
        canUseTimer && !activeDone
          ? `<button
              class="secondary-btn start-program-exercise-timer-btn"
              type="button"
              data-exercise-id="${activeItem.exerciseId}"
              data-exercise-key="${activeExerciseKey}"
            >
              <span aria-hidden="true">⏱️</span>
              <span>Timer</span>
            </button>`
          : ""
      }
      <button
        class="primary-btn validate-program-exercise-btn"
        type="button"
        data-exercise-id="${activeItem.exerciseId}"
        data-exercise-key="${activeExerciseKey}"
        ${activeDone ? "disabled" : ""}
      >
        ${activeIndex >= totalCount - 1 ? "Valider" : "Valider et continuer"}
      </button>
    `;

  const exerciseCardHtml = window.FitnessRpgExercises.programExerciseCardHtml?.(
    activeItem,
    activeIndex,
    {
      done: activeDone,
      actionsHtml: "",
      exerciseKey: activeExerciseKey
    }
  ) || `<p class="muted">Impossible d’afficher cet exercice.</p>`;

  const shortSessionTitle = isBoss
    ? workout.title
    : workout.title || `Jour ${workout.day}`;

  const nextHtml = nextItem
    ? `<p class="guided-next-line">
        Ensuite : <strong>${window.FitnessRpgRender.escapeHtml(nextExercise?.title || nextItem.exerciseId)}</strong>
      </p>`
    : `<p class="guided-next-line guided-next-finish">Dernier exercice de la séance</p>`;

  const sessionHtml = `
    <section id="activeProgramSession" class="active-program-session card session-focus-shell">
      <header class="guided-session-header">
        <div>
          <p class="guild-kicker">${isBoss ? "Combat de boss" : "Séance guidée"}</p>
          <h2>${window.FitnessRpgRender.escapeHtml(shortSessionTitle)}</h2>
        </div>

        <button id="abandonGuidedProgramSessionButton" class="danger-link-btn guided-quit-btn" type="button" aria-label="Quitter la séance">
          Quitter
        </button>
      </header>

      ${battle ? window.FitnessRpgRender.renderBossBattlePanel(session, workout.boss, battle) : ""}

      ${(program.id === "tour-mage" || program.id === "coeur-dragon" || program.id === "bras-heros") && workout.instructions
        ? `<details><summary>Consignes de la séance</summary>
            <p>${window.FitnessRpgRender.escapeHtml(workout.instructions)}</p></details>` : ""}

      <section class="guided-progress-panel" aria-label="Progression de la séance">
        <div class="guided-progress-numbers">
          <strong>Exercice ${Math.min(activeIndex + 1, totalCount)} / ${totalCount}</strong>
          <span>${guidedProgress}%</span>
        </div>
        <div
          class="program-guided-progress-bar session-focus-progress-bar"
          role="progressbar"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-label="Exercices validés" aria-valuenow="${guidedProgress}"
        >
          <span style="width: ${guidedProgress}%"></span>
        </div>
        <div class="guided-step-strip">
          <strong>${stepMeta?.blockLabel || "⚔️ Étape"}</strong>
          ${stepMeta?.cycleLabel ? `<span>${stepMeta.cycleLabel}</span>` : ""}
        </div>
      </section>

      <main class="guided-exercise-stage">
        <div class="program-session-list session-focus-card-wrap">
          ${exerciseCardHtml}
        </div>
        ${nextHtml}
      </main>

      <footer class="guided-action-dock" aria-label="Actions de la séance">
        ${actionsHtml}
        ${(session.weightPlanningWorkout || session.heroPlanningWorkout) ? `<details><summary>Arrêter en cas de douleur ou de malaise</summary>
          <button type="button" class="ghost-btn" data-coach-stop="pain" data-exercise-id="${activeItem.exerciseId}">Arrêter · douleur liée au mouvement</button>
          <button type="button" class="ghost-btn" data-coach-stop="urgent">Arrêter · douleur thoracique, malaise ou essoufflement marqué</button>
        </details>` : ""}
      </footer>
    </section>
  `;

  detail.querySelector("#activeProgramSession")?.remove();
  detail.insertAdjacentHTML("afterbegin", sessionHtml);
};

// ============================================================
// Planning hebdomadaire
// ============================================================

  
  
window.FitnessRpgRender.roundSessionDurationLabel = function roundSessionDurationLabel(label) {
  return String(label ?? "").replace(/(\d+)\s*min\s+(\d+)\s*(?:sec(?:ondes?)?|s)\b/gi,
    (_,minutes,seconds) => `${Math.round(Number(minutes)+Number(seconds)/60)} min`)
    .replace(/(\d+)[,.](\d+)\s*min\b/gi, (_,whole,fraction)=>`${Math.round(Number(whole+"."+fraction))} min`);
};

window.FitnessRpgRender.planningActionsHtml = function planningActionsHtml(attributes, { canStart = true } = {}) {
  return `<div class="planning-session-actions">
    <button type="button" class="secondary-btn" ${attributes("preview")}>Voir la séance</button>
    <button type="button" class="primary-btn" ${attributes("start")} ${canStart ? "" : "disabled"}>Démarrer</button>
  </div>`;
};

window.FitnessRpgRender.planningEnduranceHtml = function planningEnduranceHtml() {
  const state = window.FitnessRpgState;
  const totals = window.FitnessRpgWeightPlanning.recordedDays(state.getWeekKeys(), { includeManual: false });
  const format = (value) => value.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
  return `<p id="planningEnduranceTotals">Endurance aujourd’hui · ${format(totals.get(state.todayKey()) || 0)} min<br>
    Endurance cette semaine · ${format([...totals.values()].reduce((sum, value) => sum + value, 0))} min</p>`;
};

window.FitnessRpgRender.selectPlanningTab = function selectPlanningTab(tab, { reveal = false } = {}) {
  for (const button of tab.parentElement.children) {
    const active = button === tab;
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
    document.getElementById(button.getAttribute("aria-controls")).hidden = !active;
  }
  if (reveal && !tab.hasAttribute("aria-current")) {
    // Dégager les actions de la barre mobile sans cacher les onglets.
    const week = tab.closest("#planningWeek").getBoundingClientRect();
    const nav = document.querySelector("#mobilePrimaryNav")?.getBoundingClientRect();
    const header = document.querySelector("#appHeader")?.getBoundingClientRect();
    const bottom = nav?.height ? nav.top : window.innerHeight;
    const delta = Math.min(week.bottom - bottom + 8, week.top - (header?.bottom || 0) - 8);
    if (delta > 0) window.scrollBy({ top: delta, behavior: "instant" });
  }
};

// Les trois modes fournissent les sept fiches dans l’ordre du calendrier.
// Déplacer celle du jour conserve ses actions, ses données et son journal.
window.FitnessRpgRender.renderPlanningDays = function renderPlanningDays(grid, optional, weekKeys, todayKey) {
  const today = document.querySelector("#planningToday");
  const tabs = document.querySelector("#planningDayTabs");
  const cards = [...grid.children];
  const current = weekKeys.indexOf(todayKey);
  const previous = tabs.querySelector('[aria-selected="true"]')?.dataset.date;
  const selected = tabs.querySelector('[aria-current="date"]')?.dataset.date === todayKey
    ? weekKeys.indexOf(previous) : -1;
  const ready = current >= 0 && cards.length === weekKeys.length;
  tabs.replaceChildren();
  today.replaceChildren();
  document.querySelector("#planningWeek").hidden = !ready;
  document.querySelector("#planningOptional").hidden = !ready;
  if (!ready) {
    today.textContent = "Enregistre tes paramètres sportifs pour générer ton planning.";
    return;
  }
  const dates = weekKeys.map(key => new Date(key + "T12:00:00"));
  const range = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });
  document.querySelector("#planningWeekDates").textContent = range.formatRange
    ? range.formatRange(dates[0], dates.at(-1)) : `${range.format(dates[0])} – ${range.format(dates.at(-1))}`;
  const format = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  cards.forEach((card, index) => {
    const date = dates[index];
    const fullDate = format.format(date);
    const label = fullDate[0].toUpperCase() + fullDate.slice(1);
    const tab = document.createElement("button");
    tab.type = "button";
    tab.id = `planningTab${index}`;
    tab.dataset.date = weekKeys[index];
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-label", label);
    tab.innerHTML = `<span>${label.slice(0, 3)}</span><strong>${date.getDate()}</strong>`;
    tabs.appendChild(tab);
    const panel = document.createElement("div");
    panel.id = `planningPanel${index}`;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    tab.setAttribute("aria-controls", panel.id);
    card.dataset.date = weekKeys[index];
    card.replaceWith(panel);
    const heading = card.querySelector(".planning-day-top");
    if (index === current) {
      tab.setAttribute("aria-current", "date");
      heading.innerHTML = `<strong>Aujourd’hui</strong><time datetime="${todayKey}">${label}</time>`;
      today.appendChild(card);
      panel.innerHTML = '<button type="button" class="planning-return" data-planning-today>↑ Revenir à l’activité du jour</button>';
    } else {
      heading.querySelector("strong").textContent = label;
      panel.tabIndex = 0;
      panel.appendChild(card);
    }
  });
  window.FitnessRpgRender.selectPlanningTab(tabs.children[selected < 0 ? current : selected]);
  // Une séance facultative déjà présentée en tête ne doit pas être proposée deux fois.
  optional.querySelectorAll(`[data-optional-date="${todayKey}"]`).forEach(item => item.remove());
  if (!optional.childElementCount) optional.textContent = "Aucune autre activité facultative prévue.";
};

// A single card template for both modes; only dates, adapted dose and
// personalization controls depend on the profile. The source session never changes.
window.FitnessRpgRender.renderSharedPlanning = function renderSharedPlanning(summary, grid, optional, model) {
  const R = window.FitnessRpgRender, state = window.FitnessRpgState, programs = window.FitnessRpgPrograms;
  const hero = window.FitnessRpgHeroPlanning, weight = window.FitnessRpgWeightPlanning;
  const esc = R.escapeHtml;
  const format = (n) => Math.round(Number(n));
  const sessionPresentation = new Map();
  const view = (session) => {
    if (sessionPresentation.has(session)) return sessionPresentation.get(session);
    const program = programs.getProgram(session.programId);
    const adapted = model.personalized && session.workout && !session.completedThisWeek
      ? hero.adaptWorkout(session.programId, session.workout, { weekNumber:session.weekNumber, planningSource:session.source })
        || weight.adaptWorkout(session.programId, session.workout, { dayNumber:session.dayNumber, weekNumber:session.weekNumber })
      : null;
    const sourceDuration = session.workout?.difficultyLabel;
    const duration = adapted ? (adapted.exercises?.length ? format(adapted.actualMinutes ?? adapted.minutes) + " min" : "À adapter")
      : R.roundSessionDurationLabel(/\d+\s*min/i.test(sourceDuration) ? sourceDuration : program?.duration || "");
    const result = { program, adapted, duration };
    sessionPresentation.set(session,result);
    return result;
  };
  const actions = (session, day) => {
    if (session.source === "boss-optional") return "";
    const { adapted } = view(session);
    const canStart = !session.completed && !session.forecast && !day.rest && !day.unavailable
      && (!adapted || adapted.exercises?.length > 0) && !hero.declaredRest(model.today);
    const attrs = (action) => `data-planning-action="${action}" data-program-id="${esc(session.programId)}"
      data-source="${session.source}" data-week-number="${session.weekNumber}" data-day-number="${session.dayNumber}"
      data-scheduled="true" data-date-key="${day.dateKey}" data-index="${day.index}"
      data-forecast="${Boolean(session.forecast)}"${model.personalized ? ` data-hero-plan="${action === "start" ? "day" : action}" data-day="${session.dayNumber}"${session.source !== "active-program" ? ` data-optional-program="${session.programId}"` : ""}` : ""}`;
    return R.planningActionsHtml(attrs,{canStart}) + (model.personalized && !session.completed && !session.forecast && window.FitnessRpgPersonalization && hero.savedSelection()
      ? `<button type="button" class="ghost-btn" data-hero-plan="customize" data-day="${session.dayNumber}"
        data-calendar-program="${esc(session.programId)}" data-calendar-week="${session.weekNumber}" data-calendar-source="${session.source}">Personnaliser cette séance</button>` : "");
  };
  const section = (session,day) => {
    if (session.source === "boss-optional") return `<h2>${esc(session.title)}</h2><p>Boss vaincu · Complément facultatif · Séance validée</p>`;
    const v = view(session), done = session.completed, essential = session.source === "active-program";
    const status = done ? (session.completedThisWeek ? "Séance validée" : session.repeat ? "Révision effectuée" : "Déjà validée")
      : session.forecast ? "Prévision semaine " + session.weekNumber + " · après la progression requise" : day.dateKey < model.today ? "À rattraper" : v.duration;
    return `<h2>${esc(session.title)}</h2>
      <p>${esc(v.program?.title || "")} · ${essential ? "Essentielle" : "Complément facultatif"} · ${esc(status)}</p>
      ${done && session.actualDate ? `<small>Validée le ${new Date(session.actualDate+"T12:00:00").toLocaleDateString("fr-FR")}</small>` : ""}
      ${v.adapted && !v.adapted.exercises?.length ? "<p>Séance conservée : aucun mouvement compatible actuellement. Vérifie tes réglages.</p>" : ""}
      ${actions(session,day)}`;
  };
  const bossButton = boss => `<button class="secondary-btn planning-program-btn" type="button" data-program-id="${esc(boss.programId)}" data-source="program-boss" data-week-number="${boss.weekNumber}">Voir la mission du boss</button>`;
  const bossReminderHtml = boss => `<h2>Boss ou repos</h2>
    <p>${esc(boss.title)} · ${boss.unlocked ? "Boss débloqué. Si tu as suffisamment récupéré, tu peux le faire ; sinon repose-toi." : "Boss verrouillé : valide les trois séances essentielles pour le débloquer."}</p>
    ${boss.unlocked ? bossButton(boss) : ""}`;
  const optionalHtml = [];
  grid.innerHTML = model.days.map(day => {
    const done = day.sessions.length && day.sessions.every(s => s.completed);
    const classes = ["planning-day-card","card",day.dateKey===model.today?"today":"",
      done?"done":"",day.sessions.length?"":"rest-day",
      day.sessions.some(s=>s.source==="active-program")?"active-program-day":"",
      day.sessions.some(s=>s.source==="goal")?"goal-day":""].filter(Boolean).join(" ");
    for (const session of day.sessions.filter(s=>s.source!=="active-program")) {
      optionalHtml.push(`<details data-optional-date="${day.dateKey}">
        <summary>${esc(session.title)} <small>${session.completed ? "Validée" : esc(view(session).duration)}</small></summary>${actions(session,day)}
        ${day.bossChoice && !session.completed ? `<p>Ou affronter le boss à la place</p>${bossButton(day.bossChoice)}` : ""}</details>`);
    }
    const bossChoice = day.bossChoice ? `<div data-boss-choice="true"><p>Au choix : cette séance facultative ou le boss. Le boss terminé occupe une place facultative.</p>${bossButton(day.bossChoice)}</div>` : "";
    const entries = state.getEntriesForDate(day.dateKey);
    const pastBlocked = !day.unavailable && day.dateKey < model.today && hero.calendarBlocked(state.getWeekKeys()).includes(day.index);
    const restTitle = day.rest ? "Repos confirmé" : pastBlocked ? "Jour passé" : "Repos";
    const restText = day.rest ? "Récupération prévue." : day.unavailable ? "Jour non disponible." : pastBlocked ? "Séances redistribuées sur les jours restants." : "Repos ou récupération douce.";
    return `<article class="${classes}" data-program-id="${esc(day.sessions[0]?.programId || "")}"${day.bossReminder ? ' data-boss-reminder="true"' : ""}>
      <div class="planning-day-top"><strong>${day.label}</strong><span>${done ? "Fait" : day.dateKey < model.today ? "Passé" : "À venir"}</span></div>
      ${day.sessions.length ? day.sessions.map(session=>section(session,day)).join("") : day.bossReminder ? bossReminderHtml(day.bossReminder) : `<h2>${restTitle}</h2><p>${restText}</p><span class="rest-label">Repos</span>`}
      ${bossChoice}
      ${entries.length ? `<details aria-label="Activités réalisées"><summary>${entries.length} activité${entries.length > 1 ? "s" : ""} réalisée${entries.length > 1 ? "s" : ""} ce jour</summary>${entries.map(entry=>`<p>✓ ${esc(entry.title || entry.programTitle || "Activité")}</p>`).join("")}</details>` : ""}
      ${model.personalized && day.dateKey===model.today && day.rest ? '<button type="button" class="secondary-btn" data-hero-plan="review-recovery">Revoir ma récupération</button>' : ""}
    </article>`;
  }).join("");
  optional.innerHTML = optionalHtml.join("");
  const stats = state.getWeeklyActivityStats(), bonus = window.FitnessRpgProgress?.getWeeklyPlanningBonusStatus() || {earned:false,activeDays:0,target:3,xp:0};
  summary.innerHTML = `<section class="planning-week-progress">
    <div><strong>${stats.activeDays}/7</strong><span>jours actifs</span></div>
    <div><strong>${stats.totalEntries}</strong><span>entrées cette semaine</span></div>
    <div><strong>${bonus.earned ? "OK" : `${Math.min(bonus.activeDays,bonus.target)}/${bonus.target}`}</strong><span>${bonus.earned ? "bonus obtenu" : `bonus +${bonus.xp} XP`}</span></div>
    </section>
    ${model.boss ? `<p>${esc(model.boss.title)} · ${model.boss.defeated ? "Vaincu" : model.boss.unlocked ? "Débloqué" : "Après les séances essentielles"}. Mission sans créneau imposé.${model.boss.unlocked && !model.boss.defeated && model.optionalRemaining > 0 && !model.repeat ? " Le boss peut remplacer une facultative restante." : ""}</p>
      ${model.boss.unlocked && !model.boss.defeated && !model.repeat ? bossButton(model.boss) : ""}` : ""}
    ${model.unplaced.length ? `<details><summary>Séances sans créneau</summary><p>Elles restent dans le programme, sans être transformées en repos.</p>
      ${model.unplaced.map(s=>`<p>${esc(s.title)} · ${s.source === "active-program" ? "Essentielle" : "Facultative"} · Sans créneau</p>`).join("")}</details>` : ""}
    ${model.nextVoluntary ? `<section><h3>Prochaine séance · à ton rythme</h3><p>${esc(model.nextVoluntary.title)} · Semaine ${model.nextVoluntary.weekNumber}</p>
      ${actions(model.nextVoluntary,{dateKey:model.today,index:model.days.find(d=>d.dateKey===model.today)?.index,rest:hero.declaredRest(model.today),unavailable:model.days.find(d=>d.dateKey===model.today)?.unavailable})}</section>` : ""}
    ${model.campaignComplete ? "<p>Programme terminé. Tu peux reprendre une semaine ou choisir un autre programme.</p>" : ""}
    ${model.personalized ? hero.followupHtml(model) || (weight.enabled() ? weight.followupHtml(model) : "") : ""}`;
};

window.FitnessRpgRender.renderPlanningPage = function renderPlanningPage({ resetDay = false, guild = false } = {}) {
  const part = selector => guild ? document.createElement("div") : document.querySelector(selector);
  const header = part("#planningSummary"), followup = part("#planningFollowup"), grid = part("#planningWeekGrid");
  if (!header || !grid || !followup) return;
  if (resetDay) part("#planningDayTabs").replaceChildren();
  const state = window.FitnessRpgState, render = window.FitnessRpgRender, hero = window.FitnessRpgHeroPlanning;
  const programs = window.FitnessRpgPrograms;
  const personalized = hero.isPersonalized();
  const action = (mode,label,pressed) => `<button type="button" data-hero-plan="mode-${mode}" aria-pressed="${pressed}">${label}</button>`;
  header.innerHTML = `<h1>Planning</h1><div class="planning-modes" role="group" aria-label="Mode du planning">
    ${action("standard","Standard",!personalized)}${action("personalized","Personnalisé",personalized)}</div>`;
  part("#planningTools").innerHTML = `${personalized ? '<button type="button" class="secondary-btn" data-hero-plan="edit-profile">Mes paramètres sportifs</button>'
    : '<button type="button" class="secondary-btn" data-mobile-destination="programs">Mon programme</button>'}
    <button type="button" class="secondary-btn" data-open-hero-challenges>Épreuves du Héros</button>`;
  const optional = part("[data-planning-optional]");
  optional.replaceChildren(); grid.replaceChildren();
  followup.innerHTML = render.planningEnduranceHtml();
  const quota = guild ? null : document.querySelector("#planningWeekQuota");
  if (quota) { quota.replaceChildren(); quota.hidden = true; }
  const summary = document.createElement("div");
  if (!personalized || state.getSportProfile().lastUpdatedAt) {
    const model = programs.getPlanningCalendar({ personalized });
    if (guild) Object.assign(guild, { id:model.programId, weekNumber:model.weekNumber });
    render.renderSharedPlanning(summary,grid,optional,model);
    if (quota) {
      const title = programs.getProgram(model.programId)?.title || "";
      const essential = model.days.flatMap(d=>d.sessions).filter(s=>s.source==="active-program");
      const extras = model.days.flatMap(d=>d.sessions).filter(s=>s.source!=="active-program");
      quota.innerHTML = `<p><strong>${render.escapeHtml(title)} · Semaine ${model.weekNumber}</strong><br>${essential.length}/${model.targets.essential} essentielles · ${extras.length}/${model.targets.optional} facultatives</p>`;
      quota.hidden = false;
    }
  }
  followup.appendChild(summary);
  const weekKeys = state.getWeekKeys(), todayKey = state.todayKey();
  if (guild) return grid.children[weekKeys.indexOf(todayKey)];
  render.renderPlanningDays(grid,optional,weekKeys,todayKey);
};

// ============================================================
// Programmes
// ============================================================

window.FitnessRpgRender.selectedProgramTier = window.FitnessRpgRender.selectedProgramTier || "beginner";

window.FitnessRpgRender.getProgramProgressStatusLabel = function getProgramProgressStatusLabel(status) {
  const labels = {
    completed: "Terminée",
    active: "En cours",
    next: "Prochaine",
    upcoming: "À venir",
    defeated: "Vaincu",
    unlocked: "Débloqué",
    locked: "Verrouillé",
    current: "En cours"
  };

  return labels[status] || "À venir";
};

window.FitnessRpgRender.renderProgramProgressOverviewHtml = function renderProgramProgressOverviewHtml(
  progress,
  options = {}
) {
  if (!progress) return "";

  const compact = options.compact === true;
  const bossText = progress.bossTotal
    ? `${progress.bossesDefeated}/${progress.bossTotal} boss`
    : "Sans boss";
  const lastText = progress.lastEntry
    ? progress.lastSessionLabel
    : "Pas encore commencée";

  if (compact) {
    return `
      <section class="program-progress-compact" aria-label="Progression ${progress.program?.title || "programme"}">
        <div class="program-progress-compact-line">
          <strong>${progress.completed}/${progress.total} séances</strong>
          <span>${progress.percent}%</span>
        </div>
        <div class="program-progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress.percent}">
          <span style="width: ${progress.percent}%"></span>
        </div>
        <div class="program-progress-compact-meta">
          <span>${bossText}</span>
          <span>${progress.totalXp} XP</span>
        </div>
      </section>
    `;
  }

  const weeksHtml = progress.weeks.map((week) => {
    const daysHtml = week.days.map((day) => {
      const label = window.FitnessRpgRender.getProgramProgressStatusLabel(day.status);
      const icon = day.status === "completed"
        ? "✓"
        : day.status === "active"
          ? "▶"
          : day.status === "next"
            ? "➜"
            : "○";

      return `
        <button
          class="program-progress-session-btn status-${day.status}"
          type="button"
          data-program-id="${progress.programId}"
          data-week-number="${day.weekNumber}"
          data-day-number="${day.dayNumber}"
          aria-label="Semaine ${day.weekNumber}, jour ${day.dayNumber}, ${label}"
        >
          <span class="program-progress-status-icon">${icon}</span>
          <span>
            <strong>${day.day?.optional ? "Facultatif" : `Jour ${day.dayNumber}`}</strong>
            <small>${day.day?.title || "Séance"}</small>
          </span>
          <em>${label}</em>
        </button>
      `;
    }).join("");

    const bossHtml = week.boss
      ? `
        <button
          class="program-progress-boss-btn status-${week.boss.status}"
          type="button"
          data-program-id="${progress.programId}"
          data-week-number="${week.weekNumber}"
          ${week.boss.status === "locked" ? "disabled" : ""}
        >
          <span class="program-progress-status-icon">🐉</span>
          <span>
            <strong>${week.boss.data?.title || `Boss semaine ${week.weekNumber}`}${week.boss.data?.optional ? " · facultatif" : ""}</strong>
            <small>${window.FitnessRpgRender.getProgramProgressStatusLabel(week.boss.status)}</small>
          </span>
        </button>
      `
      : "";

    return `
      <article class="program-progress-week status-${week.status}">
        <header>
          <div>
            <strong>Semaine ${week.weekNumber}</strong>
            <span>${week.completedDays}/${week.totalDays} séances</span>
          </div>
          <span class="program-progress-week-state">
            ${week.status === "completed" ? "✓ Complète" : week.status === "active" ? "▶ En cours" : week.status === "current" ? "➜ Actuelle" : "À venir"}
          </span>
        </header>
        <div class="program-progress-session-list">
          ${daysHtml}
          ${bossHtml}
        </div>
      </article>
    `;
  }).join("");

  return `
    <section class="program-progress-dashboard card">
      <div class="program-progress-heading">
        <div>
          <p class="eyebrow">🗺️ Campagne du programme</p>
          <h3>${progress.completed}/${progress.total} séances terminées</h3>
        </div>
        <strong>${progress.percent}%</strong>
      </div>

      <div class="program-progress-bar large" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress.percent}">
        <span style="width: ${progress.percent}%"></span>
      </div>

      <div class="program-progress-stats">
        <div><strong>${progress.completed}</strong><span>Séances</span></div>
        <div><strong>${bossText}</strong><span>Boss</span></div>
        <div><strong>${progress.totalXp}</strong><span>XP gagnée</span></div>
        <div><strong>${lastText}</strong><span>Dernière séance</span></div>
      </div>

      <div class="program-progress-weeks">
        ${weeksHtml}
      </div>
    </section>
  `;
};

// Les emblèmes servent d’illustrations, indépendamment des trophées acquis.
window.FitnessRpgRender.programEmblem = function programEmblem(program) {
  const emblems = {
    "eveil-heros": "heroseveille", "coeur-dragon": "coeurdudragon",
    "ballet-sylphes": "reinedessylphes", "cavalier-route": "cavalierdelaroute",
    "champion-arenes": "championdesarenes", "forge-guerrier": "seigneurdelaforge",
    "rempart-heros": "rempartduheros", "bras-heros": "brasduheros",
    "sanctuaire-voyageur": "serenitedumage", "tour-mage": "tourdumage",
    "maitre-flux": "courantinterieur", "archimage-corps": "archimageducorps",
    "grand-maitre-arcanes": "grandmaitredesarcanes", "marche-aventurier": "marcheurdelaventure",
    "dragon-apprenti": "dragon_bronze", "dragon-disciple": "dragon_argent",
    "dragon-maitre": "dragon_or", "epreuves-forge": "aciertrempe", "phenix-ardent": "phenix"
  };
  const key = emblems[program.id];
  if (!key) return program.icon || "✦";
  return `<img class="program-emblem" alt="" src="assets/badges/badge_${key}.webp"
    loading="lazy" decoding="async" onerror="this.replaceWith(this.nextElementSibling.textContent)">
    <span hidden>${program.icon || "✦"}</span>`;
};

window.FitnessRpgRender.renderProgramList = function renderProgramList() {
  const list = document.querySelector("#programList");
  const detail = document.querySelector("#programDetail");
  const tabs = document.querySelector("#programLevelTabs");

  if (!list) return;

  list.classList.remove("hidden");

  if (tabs) tabs.classList.remove("hidden");

  if (detail) {
    detail.classList.add("hidden");
    detail.innerHTML = "";
  }

  list.innerHTML = "";

  const programs = window.FitnessRpgConfig.programs || [];
  const activeProgramId = window.FitnessRpgHeroPlanning?.primaryProgramId?.() || window.FitnessRpgState.getActiveProgramId?.();

  const tiers = [
    { id: "beginner", label: "Débutant" },
    { id: "intermediate", label: "Intermédiaire" },
    { id: "advanced", label: "Avancé" }
  ];

  const selectedTier = window.FitnessRpgRender.selectedProgramTier || "beginner";
  const getTier = (program) => {
    return window.FitnessRpgConfig.getProgramTier?.(program) || program.tier || "beginner";
  };

  if (tabs) {
    tabs.innerHTML = tiers.map((tier) => {
      const active = tier.id === selectedTier;
      const count = programs.filter((program) => getTier(program) === tier.id).length;

      return `
        <button
          class="program-level-tab ${active ? "active" : ""}"
          type="button"
          data-program-tier="${tier.id}"
          aria-pressed="${active ? "true" : "false"}"
        >
          <strong>${tier.label}</strong>
          <small>${count}</small>
        </button>
      `;
    }).join("");
  }

  const filteredPrograms = programs.filter((program) => {
    return getTier(program) === selectedTier;
  });

  if (!filteredPrograms.length) {
    list.innerHTML = `
      <article class="program-empty-state card">
        <span>🧭</span>
        <div>
          <h2>Aucun programme dans ce niveau</h2>
          <p>Cette catégorie est vide pour l’instant.</p>
        </div>
      </article>
    `;
    return;
  }

  filteredPrograms.forEach((program) => {
    const selected = program.id === activeProgramId;
    const forgeLocked = program.id === 'epreuves-forge' && !window.FitnessRpgPrograms.isForgeAccessible?.();
    const progress = window.FitnessRpgPrograms.getProgramProgressDetails(program.id);
    const nextStatus = forgeLocked ? "🔒 Verrouillé" : progress.action?.type === "resume"
      ? "En cours"
      : progress.campaignComplete && progress.total > 0
        ? "Terminée"
        : progress.completed > 0
          ? "En progression"
          : "Nouvelle";

    const statusClass = selected
      ? "status-active"
      : nextStatus === "Terminée"
        ? "status-completed"
        : progress.completed > 0
          ? "status-next"
          : "status-info";

    const card = document.createElement("article");
    card.className = `program-card card${selected ? " selected" : ""}`;
    card.dataset.programId = program.id;

    card.innerHTML = `
      <header class="program-card-header">
        <div class="program-icon" aria-hidden="true">${window.FitnessRpgRender.programEmblem(program)}</div>
        <div class="program-card-heading">
          <div class="program-card-title-line">
            <h2>${program.title}</h2>
            <span class="status-chip ${statusClass}">${selected ? "Programme actuel" : nextStatus}</span>
          </div>
          <p>${program.objective}</p>
        </div>
      </header>

      <div class="program-card-meta">
        <span>${program.level}</span>
        <span>${program.duration}</span>
        <span>${program.frequency}</span>
      </div>

      ${window.FitnessRpgRender.renderProgramProgressOverviewHtml(progress, { compact: true })}

      ${forgeLocked ? '<p class="program-card-lock">Termine un programme débutant et son boss final pour débloquer la Forge.</p>' : ""}

      <p class="program-card-coach">Coach conseillé · <strong>${program.coachAdvice || "Libre"}</strong></p>

      <div class="program-card-actions">
        <button
          class="primary-btn program-primary-action-btn"
          type="button"
          ${forgeLocked ? "disabled aria-disabled=\"true\"" : ""}
          data-program-id="${program.id}"
        >
          ${forgeLocked ? "🔒 Programme verrouillé" : progress.action.label}
        </button>

        <button
          class="secondary-btn open-program-detail-btn"
          type="button"
          data-program-id="${program.id}"
        >
          Voir les détails
        </button>

        <button
          class="${selected ? "secondary-btn" : "ghost-btn"} choose-program-btn"
          type="button"
          ${forgeLocked ? "disabled aria-disabled=\"true\"" : ""}
          data-program-id="${program.id}"
        >
          ${forgeLocked ? "🔒 Indisponible" : selected ? "Sélectionné" : "Sélectionner"}
        </button>
      </div>
    `;

    list.appendChild(card);
  });
};

window.FitnessRpgRender.renderProgramBossChoiceHtml = function renderProgramBossChoiceHtml(programId, weekNumber = 1) {
  const boss = window.FitnessRpgPrograms.getProgramBoss?.(programId, weekNumber);

  if (!boss) return "";

  const progress = window.FitnessRpgPrograms.getProgramProgressDetails?.(programId);
  const weekProgress = progress?.weeks?.find((item) => {
    return Number(item.weekNumber) === Number(weekNumber);
  });
  const bossProgress = weekProgress?.boss || null;
  const defeated = Boolean(bossProgress?.defeated);
  const unlocked = defeated || window.FitnessRpgPrograms.isProgramBossUnlocked?.(programId, weekNumber);
  const variants = boss.variants || {};
  const variantList = Object.values(variants);

  if (!variantList.length && Array.isArray(boss.exercises)) {
    variantList.push({
      id: "single",
      label: "⚔️ Boss",
      title: boss.title,
      mission: boss.coachLine || boss.subtitle || "",
      difficultyLabel: boss.difficultyLabel || "",
      exercises: boss.exercises
    });
  }

  const bossImageHtml = boss.image
    ? `<div class="program-boss-image-frame">
        <img class="program-boss-image" src="${boss.image}" alt="${window.FitnessRpgRender.escapeHtml(boss.title || "Boss")}" onerror="this.closest('.program-boss-image-frame')?.remove()">
      </div>`
    : "";

  const variantsHtml = variantList.map((variant) => {
    const exercisesPreview = (variant.exercises || [])
      .slice(0, 4)
      .map((item) => {
        const exercise = window.FitnessRpgData.getExerciseById(item.exerciseId);
        return `<li>${exercise?.title || item.exerciseId} · ${item.amount} ${item.unit}</li>`;
      })
      .join("");

    return `
      <article class="program-boss-variant-card">
        <h4>${variant.label || variant.title || "Boss"}</h4>
        <p>${variant.mission || ""}</p>
        <p><strong>${window.FitnessRpgRender.roundSessionDurationLabel(variant.difficultyLabel || boss.difficultyLabel || "")}</strong></p>
        ${programId === "coeur-dragon" && variant.instructions
          ? `<p>${window.FitnessRpgRender.escapeHtml(variant.instructions)}</p>` : ""}
        <ul>${exercisesPreview}</ul>

        <button
          class="secondary-btn start-program-boss-btn"
          type="button"
          data-program-id="${programId}"
          data-week-number="${weekNumber}"
          data-variant-id="${variant.id || "single"}"
          ${unlocked ? "" : "disabled"}
        >
          ${defeated ? "Rejouer cette mission" : unlocked ? "Démarrer cette mission" : "Boss verrouillé"}
        </button>
      </article>
    `;
  }).join("");

  return `
    <section class="program-boss-choice card">
      <p class="eyebrow">🐉 ${boss.optional ? "Complément facultatif · " : ""}Boss de la semaine ${weekNumber}</p>
      <h3>${boss.title}</h3>
      ${bossImageHtml}
      <p>${boss.subtitle || boss.instructions || ""}</p>
      ${
        defeated
          ? `<p class="success-text">Boss déjà vaincu. Tu peux rejouer la mission.</p>`
          : unlocked
            ? `<p class="success-text">Boss débloqué. Choisis ta mission.</p>`
            : `<p class="planning-coach-warning">${boss.lockedMessage || "Termine les 3 séances de la semaine pour débloquer le boss."}</p>`
      }
      <div class="program-boss-variants">
        ${variantsHtml}
      </div>
    </section>
  `;
};
window.FitnessRpgRender.getProgramBlockIcon = function getProgramBlockIcon(label) {
  const text = String(label || "").toLowerCase();

  if (text.includes("échauffement") || text.includes("echauffement")) return "🔥";
  if (text.includes("défi") || text.includes("defi")) return "⚔️";
  if (text.includes("retour")) return "🧘";
  if (text.includes("respiration")) return "🌬️";
  if (text.includes("boss")) return "🐉";
  if (text.includes("cycle") || text.includes("circuit")) return "🔁";

  return "✨";
};

window.FitnessRpgRender.getProgramBlockTitle = function getProgramBlockTitle(phase) {
  const raw = String(phase || "Exercices").trim();

  if (!raw) return "Exercices";

  const cleaned = raw
    .replace(/\s*·\s*Cycle\s+\d+\s*$/i, "")
    .replace(/\s*-\s*Cycle\s+\d+\s*$/i, "")
    .replace(/^\s*Cycle\s+\d+\s*$/i, "")
    .trim();

  if (cleaned) return cleaned;
  if (/cycle/i.test(raw)) return "Circuit";

  return "Exercices";
};

window.FitnessRpgRender.getProgramCycleNumber = function getProgramCycleNumber(phase) {
  const match = String(phase || "").match(/cycle\s*(\d+)/i);
  return match ? Number(match[1]) : 1;
};

window.FitnessRpgRender.buildProgramExerciseBlocksFallback = function buildProgramExerciseBlocksFallback(exercises = []) {
  const blocks = [];

  (exercises || []).forEach((item) => {
    const title = window.FitnessRpgRender.getProgramBlockTitle(item.phase);
    const cycleNumber = window.FitnessRpgRender.getProgramCycleNumber(item.phase);

    let block = blocks.find((entry) => entry.title === title);

    if (!block) {
      block = {
        title,
        icon: window.FitnessRpgRender.getProgramBlockIcon(title),
        cycles: []
      };

      blocks.push(block);
    }

    let cycle = block.cycles.find((entry) => Number(entry.number) === Number(cycleNumber));

    if (!cycle) {
      cycle = {
        number: cycleNumber,
        items: []
      };

      block.cycles.push(cycle);
    }

    cycle.items.push(item);
  });

  blocks.forEach((block) => {
    block.cycles.sort((a, b) => Number(a.number || 1) - Number(b.number || 1));
    block.cycleCount = block.cycles.length;
  });

  return blocks;
};

window.FitnessRpgRender.renderProgramExerciseBlocksHtml = function renderProgramExerciseBlocksHtml(exercises = []) {
  const externalBlocks = window.FitnessRpgPrograms.getProgramExerciseBlocks?.(exercises);
  const blocks = Array.isArray(externalBlocks) && externalBlocks.length
    ? externalBlocks
    : window.FitnessRpgRender.buildProgramExerciseBlocksFallback(exercises);

  if (!blocks.length) {
    return `<p class="muted">Aucun exercice dans cette séance.</p>`;
  }

  return blocks.map((block, blockIndex) => {
    const cycleCount = Number(block.cycleCount || block.cycles?.length || 1);
    const cycleText = cycleCount > 1
      ? ` · ${cycleCount} cycles`
      : "";

    const cyclesHtml = (block.cycles || []).map((cycle) => {
      const titleHtml = cycle.explicit || cycleCount > 1
        ? `<h4>🔁 Cycle ${cycle.number}</h4>`
        : "";

      const itemsHtml = (cycle.items || []).map((item) => {
        const exercise = window.FitnessRpgData.getExerciseById?.(item.exerciseId);
        const safeTitle = window.FitnessRpgRender.escapeHtml(exercise?.title || item.exerciseId || "Exercice");
        const safeAmount = window.FitnessRpgRender.escapeHtml(
          window.FitnessRpgPrograms.formatExerciseAmount?.(item) || `${item.amount ?? ""} ${item.unit || ""}`.trim()
        );

        return `
          <li>
            <span>${safeTitle}</span>
            <strong>${safeAmount}</strong>
          </li>
        `;
      }).join("");

      return `
        <div class="program-cycle-preview">
          ${titleHtml}
          <ul>${itemsHtml}</ul>
        </div>
      `;
    }).join("");

    return `
      <details class="program-phase-block" ${blockIndex === 0 ? "open" : ""}>
        <summary>
          <span>${block.icon || window.FitnessRpgRender.getProgramBlockIcon(block.title)}</span>
          <strong>${window.FitnessRpgRender.escapeHtml(block.title || "Exercices")}${cycleText}</strong>
          <small>Ouvrir</small>
        </summary>

        <div class="program-phase-block-body">
          ${cyclesHtml}
        </div>
      </details>
    `;
  }).join("");
};

// Rappel de sécurité affiché uniquement sur les programmes de niveau avancé.
// Ajout non destructif : aucune donnée, XP ou sauvegarde n'est modifiée.
function getProgramSafetyNoticeHtml(program) {
  const tier = window.FitnessRpgConfig?.getProgramTier?.(program) || program?.tier;
  if (tier !== "advanced") return "";

  return `
    <aside class="program-safety-notice" role="note" aria-labelledby="programSafetyTitle">
      <p class="program-safety-title" id="programSafetyTitle">⚠️ Programme avancé : sécurité d'abord</p>
      <ul>
        <li>Demande l'avis d'un médecin avant de commencer ou de reprendre une activité intense.</li>
        <li>Arrête immédiatement l'exercice en cas de douleur vive, de gêne thoracique, de vertige ou d'essoufflement anormal.</li>
        <li>Si un exercice dépasse ton niveau, choisis une version plus simple ou reviens à un programme intermédiaire ou débutant.</li>
        <li>Respecte les temps de repos et prends une semaine allégée si la fatigue s'accumule.</li>
      </ul>
    </aside>`;
}

window.FitnessRpgRender.renderProgramDetail = function renderProgramDetail(programId) {
  const list = document.querySelector("#programList");
  const detail = document.querySelector("#programDetail");
  const tabs = document.querySelector("#programLevelTabs");

  if (!detail) return;

  const program = window.FitnessRpgConfig.getProgramById(programId);
  const programDetail = window.FitnessRpgData.getProgramDetail(programId);

  if (!program || !programDetail) {
    detail.classList.add("hidden");
    detail.innerHTML = "";
    if (list) list.classList.remove("hidden");
    if (tabs) tabs.classList.remove("hidden");
    return;
  }

  if (list) list.classList.add("hidden");
  if (tabs) tabs.classList.add("hidden");

  detail.classList.remove("hidden");
  detail.dataset.programId = programId;

  const selection = window.FitnessRpgPrograms.getProgramBrowserSelection
    ? window.FitnessRpgPrograms.getProgramBrowserSelection(programId)
    : { weekNumber: 1, dayNumber: 1 };

  const weeks = window.FitnessRpgPrograms.getProgramWeeks(programId);
  const week = window.FitnessRpgPrograms.getSelectedProgramWeek(programId);
  const days = window.FitnessRpgPrograms.getProgramDaysForWeek(
    programId,
    selection.weekNumber
  );
  const bossHtml = window.FitnessRpgRender.renderProgramBossChoiceHtml(
    programId,
    selection.weekNumber || 1
  );
  const day = window.FitnessRpgPrograms.getSelectedProgramDay(programId);

  const activeProgramId = window.FitnessRpgHeroPlanning?.primaryProgramId?.() || window.FitnessRpgState.getActiveProgramId?.();
  const isActiveProgram = activeProgramId === programId;
  const progress = window.FitnessRpgPrograms.getProgramProgressDetails(programId);
  const selectedWeekProgress = progress.weeks.find((item) => {
    return Number(item.weekNumber) === Number(selection.weekNumber);
  });
  const selectedDayProgress = selectedWeekProgress?.days.find((item) => {
    return Number(item.dayNumber) === Number(day?.day || selection.dayNumber);
  });
  const repeat = window.FitnessRpgPrograms.getRepeatWeek(programId);
  const isRepeatDay = repeat?.weekNumber === selection.weekNumber && repeat.nextDay === Number(day?.day);
  const isDragon = window.FitnessRpgDragon?.levels.includes(programId);
  const hasSpecificInstructions = isDragon || programId === "tour-mage" || programId === "coeur-dragon" || programId === "bras-heros";
  const isComplement = day?.optional && day.xp === 0;
  const selectedDayButtonLabel = selectedDayProgress?.active
    ? "Reprendre cette séance"
    : isRepeatDay
      ? "Démarrer la séance de révision"
      : selectedDayProgress?.completed
        ? "Refaire cette séance"
        : "Démarrer cette séance";
  const selectedDayButtonClass = selectedDayProgress?.completed
    ? "secondary-btn"
    : "primary-btn";

  if (!day) {
    detail.innerHTML = `
      <button id="backToProgramListBtn" class="ghost-btn" type="button">
        ← Choisir un autre programme
      </button>
      <p>Impossible d’afficher cette séance.</p>
    `;
    return;
  }

  const weekIndex = Math.max(
    0,
    weeks.findIndex((item) => Number(item.week) === Number(selection.weekNumber))
  );
  const dayIndex = Math.max(
    0,
    days.findIndex((item) => Number(item.day) === Number(selection.dayNumber))
  );

  const previousWeekDisabled = selection.weekNumber <= 1 ? "disabled" : "";
  const nextWeekDisabled = selection.weekNumber >= weeks.length ? "disabled" : "";
  const previousDayDisabled = dayIndex <= 0 ? "disabled" : "";
  const nextDayDisabled = dayIndex >= days.length - 1 ? "disabled" : "";

  const hero = window.FitnessRpgHeroPlanning;
  const session = window.FitnessRpgState.getActiveProgramSession();
  const matchingSession = session && session.type !== "program-boss" && session.programId === programId
    && Number(session.weekNumber) === Number(selection.weekNumber) && Number(session.dayNumber) === Number(day.day);
  const adaptedPreview = !matchingSession && hero?.isPersonalized?.()
    ? hero.adaptWorkout(programId, day, { weekNumber: selection.weekNumber, planningSource: selection.planningSource })
      || window.FitnessRpgWeightPlanning?.adaptWorkout(programId, day, { dayNumber: day.day, weekNumber: selection.weekNumber })
    : null;
  const previewExercises = matchingSession ? window.FitnessRpgPrograms.getActiveProgramWorkout(session)?.exercises || day.exercises
    : adaptedPreview ? adaptedPreview.exercises : day.exercises;
  const exercisesHtml = window.FitnessRpgRender.renderProgramExerciseBlocksHtml
    ? window.FitnessRpgRender.renderProgramExerciseBlocksHtml(previewExercises || [])
    : "";

  const progressionHtml = (programDetail.progression || [])
    .map((line) => `<li>${line}</li>`)
    .join("");
  const weekNote = week?.progression
    ? `<p class="program-week-note">${week.progression}</p>`
    : "";
  const exerciseCount = Array.isArray(previewExercises) ? previewExercises.length : 0;

  detail.innerHTML = `
    <div class="program-detail-topbar">
      <button id="backToProgramListBtn" class="ghost-btn" type="button">
        ← Programmes
      </button>
      <span class="status-chip ${isActiveProgram ? "status-active" : "status-info"}">
        ${isActiveProgram ? "Programme actuel" : program.level}
      </span>
    </div>

    <header class="program-detail-hero">
      <div class="program-detail-hero-icon" aria-hidden="true">${window.FitnessRpgRender.programEmblem(program)}</div>
      <div>
        <p class="eyebrow">${program.objective}</p>
        <h2>${program.title}</h2>
        <p>${program.duration} · ${program.frequency}</p>
        <div class="program-detail-hero-meta">
          <span>🎚️ ${program.level}</span>
          <span>🧙 ${program.coachAdvice || "Coach libre"}</span>
          <span>🏆 ${programId === "bras-heros" ? "20 à 40 XP par séance essentielle" : `${program.xp || 0} XP par séance`}</span>
        </div>
      </div>
    </header>

    ${getProgramSafetyNoticeHtml(program)}
    ${window.FitnessRpgCamp?.programTrophyHtml?.(programId) || ""}
    ${window.FitnessRpgDragon?.programHtml?.(programId) || ""}

    <div class="program-detail-layout">
      <main class="program-detail-main">
        <section class="program-browser-panel card">
          <div class="program-browser-heading">
            <div>
              <p class="eyebrow">🧭 Choisir une séance</p>
              <h3>Semaine ${selection.weekNumber} · Jour ${day.day}</h3>
            </div>
            <span>${weekIndex + 1}/${weeks.length} semaines</span>
          </div>

          <div class="program-browser-controls">
            <div class="program-browser-control">
              <span>Semaine</span>
              <div class="program-carousel-row">
                <button class="ghost-btn program-week-carousel-btn" type="button" data-delta="-1" ${previousWeekDisabled}>←</button>
                <div><strong>${selection.weekNumber}</strong><small>sur ${weeks.length}</small></div>
                <button class="ghost-btn program-week-carousel-btn" type="button" data-delta="1" ${nextWeekDisabled}>→</button>
              </div>
            </div>

            <div class="program-browser-control">
              <span>Séance</span>
              <div class="program-carousel-row">
                <button class="ghost-btn program-day-carousel-btn" type="button" data-delta="-1" ${previousDayDisabled}>←</button>
                <div><strong>Jour ${day.day}</strong><small>${dayIndex + 1}/${days.length}</small></div>
                <button class="ghost-btn program-day-carousel-btn" type="button" data-delta="1" ${nextDayDisabled}>→</button>
              </div>
            </div>
          </div>
          ${days.length ? `
            <div class="program-repeat-week">
              <p>🌅 Rejoue une semaine déjà terminée à ton rythme, sans perdre les XP, badges ou séances validées.</p>
              ${repeat
                ? `<p>Révision en cours : semaine ${repeat.weekNumber}, séance ${repeat.nextDay}.</p>
                   <button type="button" class="secondary-btn cancel-repeat-week-btn" data-program-id="${programId}">Arrêter la révision</button>`
                : `<button type="button" class="secondary-btn repeat-program-week-btn" data-program-id="${programId}" data-week="${selection.weekNumber}">Recommencer cette semaine</button>`}
            </div>
          ` : ""}
          ${weekNote}
        </section>

        <section class="program-days">
          <article class="program-day-card selected-program-day status-${selectedDayProgress?.status || "upcoming"}">
            <div class="selected-program-day-heading">
              <div>
                <p class="eyebrow">${day.optional ? "Complément facultatif" : "Séance sélectionnée"}</p>
                <h3>${day.title}</h3>
              </div>
              <span class="program-day-status status-${selectedDayProgress?.status || "upcoming"}">
                ${window.FitnessRpgRender.getProgramProgressStatusLabel(selectedDayProgress?.status)}
              </span>
            </div>

            <div class="selected-program-day-meta">
              <span>🧩 ${exerciseCount} exercice${exerciseCount > 1 ? "s" : ""}</span>
              <span>⏱️ ${matchingSession && Number.isFinite(session.adaptation?.estimatedDurationMinutes) ? Math.round(session.adaptation.estimatedDurationMinutes) + " min adaptées" : adaptedPreview?.exercises?.length ? Math.round(Number(adaptedPreview.actualMinutes ?? adaptedPreview.minutes)) + " min adaptées" : window.FitnessRpgRender.roundSessionDurationLabel(hasSpecificInstructions ? day.difficultyLabel : program.duration)}</span>
              <span>${isComplement
                ? (window.FitnessRpgState.canRewardProgramComplement(program.id, selection.weekNumber, day.day) && !isRepeatDay
                    ? `✨ ${window.FitnessRpgConfig.xpRules.optionalProgramComplement} XP et 5 PO` : "Sans récompense supplémentaire")
                : isRepeatDay || ((isDragon || programId === "coeur-dragon") && selectedDayProgress?.completed)
                  ? "Sans récompense supplémentaire" : `✨ ${programId === "bras-heros" || day.optional ? day.xp : program.xp || 0} XP`}</span>
            </div>

            ${hasSpecificInstructions && day.instructions
              ? `<p>${window.FitnessRpgRender.escapeHtml(day.instructions)}</p>` : ""}
            <div class="program-phase-block-list">${exercisesHtml}</div>

            <button
              class="${selectedDayButtonClass} start-program-day-btn selected-program-day-start"
              type="button"
              data-program-id="${programId}"
              data-week="${selection.weekNumber}"
              data-day="${day.day}" ${adaptedPreview && !adaptedPreview.exercises?.length ? "disabled" : ""}
            >
              ${selectedDayButtonLabel}
            </button>
          </article>
        </section>

        ${bossHtml}

        <details class="program-progression program-notes-card">
          <summary>Notes de progression</summary>
          <ul>${progressionHtml}</ul>
        </details>
      </main>

      <aside class="program-detail-sidebar">
        ${window.FitnessRpgRender.renderProgramProgressOverviewHtml(progress)}

        <section class="program-detail-actions card">
          <button
            class="${isActiveProgram ? "secondary-btn" : "primary-btn"} choose-program-btn"
            type="button"
            data-program-id="${programId}"
          >
            ${isActiveProgram ? "Programme actuel" : "Sélectionner"}
          </button>

          <button id="startProgramPlanningButton" class="secondary-btn" type="button">
            Planning
          </button>

          <button
            class="danger-btn reset-program-progress-btn"
            type="button"
            data-program-id="${programId}"
          >
            Réinitialiser la progression
          </button>
        </section>
      </aside>
    </div>
  `;

  window.FitnessRpgRender.renderActiveProgramSession();
};

// ============================================================
// Exercices
// ============================================================

window.FitnessRpgRender.renderExerciseList = function renderExerciseList() {
  const list = document.querySelector("#exerciseList");
  if (!list) return;

  list.innerHTML = `
    <div id="exercisesContent"></div>
  `;

  window.FitnessRpgExercises?.renderCategories?.();
};


// ============================================================
// Badges
// ============================================================

window.FitnessRpgRender.getBadgeImagePath = function getBadgeImagePath(badge) {
  if (badge?.image || badge?.imagePath) {
    return badge.image || badge.imagePath;
  }

  const rawName = String(badge?.imageId || badge?.title || badge?.id || "badge");

  const safeName = rawName
    .replace(/œ/gi, "oe")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\b-vaincu\b/g, "")
    .replace(/\bvaincu\b/g, "")
    .replace(/\blégendaire\b/g, "legendaire")
    .replace(/\blegendaire\b/g, "legendaire")
    .replace(/[^a-z0-9]/g, "")
    .trim();

  return `assets/badges/badge_${safeName}.webp`;
};
window.FitnessRpgRender.renderBadges = function renderBadges() {
  const summary = document.querySelector("#badgeCollectionSummary");
  const list = document.querySelector("#badgeList");

  if (!list) return;

 const rawBadges = window.FitnessRpgProgress.getBadgeStatusList();

const badges = rawBadges
  .filter(badge=>badge.unlocked || !["program","program-boss"].includes(badge.type))
  .map((badge, index) => {
    return {
      ...badge,
      originalIndex: index
    };
  })
  .sort((a, b) => {
    if (a.unlocked && !b.unlocked) return -1;
    if (!a.unlocked && b.unlocked) return 1;

    return a.originalIndex - b.originalIndex;
  });

const unlockedBadges = badges.filter((badge) => badge.unlocked);
  const unlockedCount = unlockedBadges.length;

  if (summary) {
    summary.innerHTML = `
      <h2>${unlockedCount} badge${unlockedCount !== 1 ? "s" : ""} débloqué${unlockedCount !== 1 ? "s" : ""}</h2>
      <p>
        Les badges gagnés apparaissent ici sous forme d’images.
        Touche un badge débloqué pour le voir en grand.
      </p>
    `;
  }

  if (!badges.length) {
    list.innerHTML = `
      <article class="card badge-empty-card">
        <h2>Aucun badge disponible</h2>
        <p>La salle des trophées est vide pour l’instant.</p>
      </article>
    `;
    return;
  }

  const badgeCardsHtml = badges.map((badge) => {
    const progress = window.FitnessRpgProgress.getBadgeProgress(badge);

    const safeId = window.FitnessRpgRender.escapeHtml(badge.id);
    const safeTitle = window.FitnessRpgRender.escapeHtml(badge.title || "Badge");
    const safeDescription = window.FitnessRpgRender.escapeHtml(badge.description || "");
    const safeIcon = window.FitnessRpgRender.escapeHtml(badge.icon || "🏅");
    const safeImage = window.FitnessRpgRender.escapeHtml(
      window.FitnessRpgRender.getBadgeImagePath(badge)
    );

    const statusText = badge.unlocked
      ? "Débloqué"
      : `${progress.current}/${progress.target}`;

    const percent = badge.unlocked ? 100 : progress.percent;

    return `
      <button
        class="badge-card ${badge.unlocked ? "unlocked" : "locked"}"
        type="button"
        data-badge-id="${safeId}"
        aria-label="${badge.unlocked ? `Voir ${safeTitle} en grand` : `${safeTitle} verrouillé`}"
        ${badge.unlocked ? "" : "disabled"}
      >
        <div class="badge-image-frame" data-icon="${safeIcon}">
          ${
            badge.unlocked
              ? `
                <img
                  src="${safeImage}"
                  alt="${safeTitle}"
                  class="badge-image"
                  onerror="this.parentElement.classList.add('is-missing'); this.remove();"
                />
              `
              : `
                <span class="badge-locked-sigil" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 14v4"/></svg></span>
              `
          }
        </div>

        <strong>${safeTitle}</strong>

        <span class="badge-card-status">
          ${statusText}
        </span>

        <p>${safeDescription}</p>

        <div class="badge-progress-bar">
          <div class="badge-progress-fill" style="width: ${percent}%"></div>
        </div>
      </button>
    `;
  }).join("");

  list.innerHTML = `
    <div class="badge-carousel-shell">
      <button
        class="badge-carousel-btn"
        type="button"
        data-direction="-1"
        aria-label="Badge précédent"
        ${badges.length <= 1 ? "disabled" : ""}
      >
        ‹
      </button>

      <div
        id="badgeCarouselTrack"
        class="badge-carousel-track"
        tabindex="0"
        aria-label="Carrousel des badges"
      >
        ${badgeCardsHtml}
      </div>

      <button
        class="badge-carousel-btn"
        type="button"
        data-direction="1"
        aria-label="Badge suivant"
        ${badges.length <= 1 ? "disabled" : ""}
      >
        ›
      </button>
    </div>

    <p class="badge-carousel-help">
      Glisse horizontalement pour parcourir les badges. Les images apparaissent quand le badge est débloqué.
    </p>
  `;
};

window.FitnessRpgRender.openBadgeModal = function openBadgeModal(badgeId) {
  const badges = window.FitnessRpgProgress.getBadgeStatusList();
  const badge = badges.find((item) => item.id === badgeId);

  if (!badge || !badge.unlocked) return;

  let overlay = document.querySelector("#badgeDetailOverlay");

  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "badgeDetailOverlay";
    overlay.className = "badge-detail-overlay hidden";
    overlay.setAttribute("aria-hidden", "true");
    document.body.appendChild(overlay);
  }

  const safeTitle = window.FitnessRpgRender.escapeHtml(badge.title || "Badge");
  const safeDescription = window.FitnessRpgRender.escapeHtml(badge.description || "");
  const safeImage = window.FitnessRpgRender.escapeHtml(
    window.FitnessRpgRender.getBadgeImagePath(badge)
  );
  const safeIcon = window.FitnessRpgRender.escapeHtml(badge.icon || "🏅");

  overlay.innerHTML = `
    <section class="badge-detail-modal" role="dialog" aria-modal="true">
      <button
        class="badge-detail-close"
        type="button"
        aria-label="Fermer"
      >
        ×
      </button>

      <div class="badge-detail-image-frame" data-icon="${safeIcon}">
        <img
          src="${safeImage}"
          alt="${safeTitle}"
          class="badge-detail-image"
          onerror="this.parentElement.classList.add('is-missing'); this.remove();"
        />
      </div>

      <h2>${safeTitle}</h2>
      <p>${safeDescription}</p>
      <strong>Badge débloqué</strong>
    </section>
  `;

  overlay.classList.remove("hidden");
  overlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
};

window.FitnessRpgRender.closeBadgeModal = function closeBadgeModal() {
  const overlay = document.querySelector("#badgeDetailOverlay");

  if (!overlay) return;

  overlay.classList.add("hidden");
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = "";
  document.body.classList.remove("modal-open");
};
// ============================================================
// Journal
// ============================================================

window.FitnessRpgRender.journalFilter = window.FitnessRpgRender.journalFilter || "all";
window.FitnessRpgRender.journalQuery = window.FitnessRpgRender.journalQuery || "";

window.FitnessRpgRender.getJournalGroup = function getJournalGroup(type) {
  const safeType = String(type || "note").toLowerCase();

  if (["exercise", "program", "program-boss", "custom-program", "workout"].includes(safeType)) {
    return "training";
  }

  if (["xp", "levelup", "badge", "bonus", "chest", "familiar", "reward"].includes(safeType)) {
    return "rewards";
  }

  return "life";
};

window.FitnessRpgRender.getJournalTypeMeta = function getJournalTypeMeta(entry) {
  const group = window.FitnessRpgRender.getJournalGroup(entry?.type);
  const type = String(entry?.type || "note").toLowerCase();

  const map = {
    exercise: ["⚔️", "Exercice"],
    program: ["📜", "Programme"],
    "program-boss": ["🐉", "Boss"],
    "custom-program": ["🧩", "Programme personnalisé"],
    xp: ["✨", "XP"],
    levelup: ["🏆", "Niveau"],
    badge: ["🏅", "Badge"],
    bonus: ["🎁", "Bonus"],
    familiar: ["🐾", "Familier"],
    weight: ["⚖️", "Poids"],
    goal: ["🎯", "Objectif"],
    profile: ["🧙", "Héros"],
    system: ["⚙️", "Système"]
  };

  const [icon, label] = map[type] || (group === "training"
    ? ["⚔️", "Entraînement"]
    : group === "rewards"
      ? ["✨", "Récompense"]
      : ["📖", "Aventure"]);

  return { group, icon, label };
};

window.FitnessRpgRender.setJournalFilter = function setJournalFilter(filter) {
  const allowed = ["all", "training", "rewards", "life"];
  window.FitnessRpgRender.journalFilter = allowed.includes(filter) ? filter : "all";
  window.FitnessRpgRender.renderJournal();
};

window.FitnessRpgRender.setJournalQuery = function setJournalQuery(query) {
  window.FitnessRpgRender.journalQuery = String(query || "").trim().toLowerCase();
  window.FitnessRpgRender.renderJournal();
};

window.FitnessRpgRender.renderJournal = function renderJournal() {
  const list = document.querySelector("#journalList");
  const summary = document.querySelector("#journalSummary");
  const title = document.querySelector("#journalResultsTitle");
  const countNode = document.querySelector("#journalResultCount");
  const searchInput = document.querySelector("#journalSearchInput");
  if (!list) return;

  const journal = window.FitnessRpgState.getJournal() || [];
  const filter = window.FitnessRpgRender.journalFilter || "all";
  const query = window.FitnessRpgRender.journalQuery || "";

  const counts = journal.reduce((acc, entry) => {
    const group = window.FitnessRpgRender.getJournalGroup(entry?.type);
    acc[group] += 1;
    return acc;
  }, { training: 0, rewards: 0, life: 0 });

  const filtered = journal.filter((entry) => {
    const group = window.FitnessRpgRender.getJournalGroup(entry?.type);
    if (filter !== "all" && group !== filter) return false;
    if (!query) return true;
    return `${entry?.title || ""} ${entry?.text || ""} ${entry?.type || ""}`
      .toLowerCase()
      .includes(query);
  });

  document.querySelectorAll(".journal-filter-btn").forEach((button) => {
    const active = button.dataset.journalFilter === filter;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  });

  if (searchInput && document.activeElement !== searchInput && searchInput.value !== window.FitnessRpgRender.journalQuery) {
    searchInput.value = window.FitnessRpgRender.journalQuery;
  }

  const lastDate = journal[0]?.at
    ? new Date(journal[0].at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })
    : "Aucune chronique";

  if (summary) {
    summary.innerHTML = `
      <article class="journal-summary-card"><span>📚</span><div><strong>${journal.length}</strong><small>entrées</small></div></article>
      <article class="journal-summary-card"><span>⚔️</span><div><strong>${counts.training}</strong><small>entraînements</small></div></article>
      <article class="journal-summary-card"><span>✨</span><div><strong>${counts.rewards}</strong><small>récompenses</small></div></article>
      <p class="journal-last-date">Dernière trace : ${window.FitnessRpgRender.escapeHtml(lastDate)}</p>
    `;
  }

  const labels = {
    all: "Toutes",
    training: "Entraînements",
    rewards: "Récompenses",
    life: "Aventure"
  };
  if (title) title.textContent = labels[filter] || labels.all;
  if (countNode) countNode.textContent = `${filtered.length} entrée${filtered.length > 1 ? "s" : ""}`;

  list.innerHTML = "";

  if (!filtered.length) {
    list.innerHTML = `
      <li class="journal-empty-state">
        <span aria-hidden="true">📭</span>
        <div>
          <strong>Aucune chronique trouvée</strong>
          <p>${journal.length ? "Modifie le filtre ou la recherche pour retrouver une trace." : "Les exploits du héros apparaîtront ici après les premières actions."}</p>
        </div>
      </li>
    `;
    return;
  }

  let previousDay = "";

  filtered.forEach((entry) => {
    const date = new Date(entry.at);
    const validDate = Number.isFinite(date.getTime());
    const dayKey = validDate ? date.toISOString().slice(0, 10) : "unknown";

    if (dayKey !== previousDay) {
      const divider = document.createElement("li");
      divider.className = "journal-date-divider";
      divider.textContent = validDate
        ? date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
        : "Date inconnue";
      list.appendChild(divider);
      previousDay = dayKey;
    }

    const meta = window.FitnessRpgRender.getJournalTypeMeta(entry);
    const item = document.createElement("li");
    item.className = `journal-entry journal-entry-${meta.group}`;

    const dateLabel = validDate
      ? date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
      : "Heure inconnue";

    item.innerHTML = `
      <span class="journal-entry-icon" aria-hidden="true">${meta.icon}</span>
      <div class="journal-entry-content">
        <div class="journal-entry-heading">
          <strong>${window.FitnessRpgRender.escapeHtml(entry.title || "Chronique")}</strong>
          <time>${window.FitnessRpgRender.escapeHtml(dateLabel)}</time>
        </div>
        <p>${window.FitnessRpgRender.escapeHtml(entry.text || "")}</p>
        <span class="journal-entry-type">${window.FitnessRpgRender.escapeHtml(meta.label)}${Number(entry.xp || 0) > 0 ? ` · +${Number(entry.xp)} XP` : ""}${Number.isFinite(entry.gold) ? ` · +${entry.gold} PO` : ""}</span>
      </div>
    `;

    list.appendChild(item);
  });
};

// ============================================================
// Poids
// ============================================================

window.FitnessRpgRender.getWeightDate = function getWeightDate(value) {
  if (value == null || value === "") return null;
  const isDateKey = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(isDateKey ? `${value}T12:00:00` : value);
  if (!Number.isFinite(date.getTime())) return null;
  if (isDateKey && window.FitnessRpgState.dateKeyFromDate(date) !== value) return null;
  return date;
};

window.FitnessRpgRender.formatWeightDate = function formatWeightDate(value, options = {}) {
  const date = window.FitnessRpgRender.getWeightDate(value);
  if (!date) return "Date inconnue";
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: options.short ? "short" : "long",
    year: options.year === false ? undefined : "numeric"
  });
};

window.FitnessRpgRender.getWeightPeriod = function getWeightPeriod(date, mode) {
  const render = window.FitnessRpgRender;
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const end = new Date(start);
  let label;
  if (mode === "week") {
    start.setDate(start.getDate() - (start.getDay() + 6) % 7);
    end.setTime(start.getTime());
    end.setDate(end.getDate() + 6);
    label = `Du ${render.formatWeightDate(start, { short: true, year: false })} au ${render.formatWeightDate(end, { short: true })}`;
  } else {
    start.setDate(1);
    end.setMonth(start.getMonth() + 1, 0);
    label = start.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  }
  return { key: window.FitnessRpgState.dateKeyFromDate(start), start, end, label };
};

window.FitnessRpgRender.selectWeightPeriod = function selectWeightPeriod(weights, mode, picker) {
  if (mode !== "week" && mode !== "month") return null;
  const render = window.FitnessRpgRender;
  const periods = new Map();
  const current = render.getWeightPeriod(new Date(), mode);
  const previousSelection = render.getWeightDate(picker?.value);
  const lastMeasureDate = weights.findLast((entry) => entry.measureDate)?.measureDate;
  periods.set(current.key, current);
  for (const entry of weights) {
    if (!entry.measureDate) continue;
    const period = render.getWeightPeriod(entry.measureDate, mode);
    periods.set(period.key, period);
  }
  const selected = previousSelection
    ? render.getWeightPeriod(previousSelection, mode)
    : lastMeasureDate ? render.getWeightPeriod(lastMeasureDate, mode) : current;
  periods.set(selected.key, selected);
  if (picker) {
    picker.innerHTML = [...periods.values()]
      .sort((a, b) => b.key.localeCompare(a.key))
      .map((period) => `<option value="${period.key}">${render.escapeHtml(period.label)}</option>`).join("");
    picker.value = selected.key;
  }
  return selected;
};

window.FitnessRpgRender.drawWeightChart = function drawWeightChart(canvas, weights, period = null) {
  const ctx = canvas?.getContext?.("2d");
  if (!ctx) return;

  const parentWidth = canvas.parentElement?.clientWidth || 760;
  const cssHeight = parentWidth < 520 ? 240 : 300;
  const ratio = Math.max(1, Math.min(2, window.devicePixelRatio || 1));

  canvas.width = Math.round(parentWidth * ratio);
  canvas.height = Math.round(cssHeight * ratio);
  canvas.style.width = `${parentWidth}px`;
  canvas.style.height = `${cssHeight}px`;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, parentWidth, cssHeight);

  const styles = getComputedStyle(document.documentElement);
  const textColor = styles.getPropertyValue("--text-muted").trim() || "#b8c0d0";
  const lineColor = styles.getPropertyValue("--accent").trim() || "#f1c968";
  const blue = styles.getPropertyValue("--blue").trim() || "#7cc8ff";

  const datedWeights = weights.filter((entry) => entry.measureDate);
  if (!datedWeights.length) {
    ctx.fillStyle = textColor;
    ctx.font = "600 14px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("Aucune mesure à afficher.", parentWidth / 2, cssHeight / 2);
    return;
  }

  const values = datedWeights.map((entry) => entry.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const paddingValue = Math.max(0.5, (rawMax - rawMin) * 0.18);
  const min = rawMin - paddingValue;
  const max = rawMax + paddingValue;
  const range = Math.max(1, max - min);

  const margin = { left: 52, right: 22, top: 24, bottom: 44 };
  const chartWidth = parentWidth - margin.left - margin.right;
  const chartHeight = cssHeight - margin.top - margin.bottom;

  ctx.lineWidth = 1;
  ctx.font = "600 11px system-ui";
  ctx.fillStyle = textColor;
  ctx.strokeStyle = "rgba(210,221,244,0.11)";

  for (let i = 0; i <= 4; i += 1) {
    const ratioY = i / 4;
    const y = margin.top + chartHeight * ratioY;
    const value = max - range * ratioY;
    ctx.beginPath();
    ctx.moveTo(margin.left, y);
    ctx.lineTo(parentWidth - margin.right, y);
    ctx.stroke();
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(value.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }), margin.left - 8, y);
  }

  const dayIndex = (date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  const startDate = period?.start || datedWeights[0].measureDate;
  const endDate = period?.end || datedWeights.at(-1).measureDate;
  const startDay = dayIndex(startDate);
  const spanDays = dayIndex(endDate) - startDay;
  const xForDate = (date) => margin.left + (spanDays ? (dayIndex(date) - startDay) / spanDays : .5) * chartWidth;
  const points = datedWeights.map((entry) => {
    const x = xForDate(entry.measureDate);
    const y = margin.top + chartHeight - ((Number(entry.value) - min) / range) * chartHeight;
    return { x, y };
  });

  const gradient = ctx.createLinearGradient(0, margin.top, 0, margin.top + chartHeight);
  gradient.addColorStop(0, "rgba(124,200,255,0.24)");
  gradient.addColorStop(1, "rgba(124,200,255,0.015)");
  ctx.beginPath();
  ctx.moveTo(points[0].x, margin.top + chartHeight);
  points.forEach((point) => ctx.lineTo(point.x, point.y));
  ctx.lineTo(points.at(-1).x, margin.top + chartHeight);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.beginPath();
  points.forEach((point, index) => index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y));
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();

  points.forEach((point, index) => {
    ctx.beginPath();
    ctx.arc(point.x, point.y, index === points.length - 1 ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = index === points.length - 1 ? lineColor : blue;
    ctx.fill();
    ctx.strokeStyle = "rgba(11,15,24,0.9)";
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  const labelDates = [startDate];
  if (spanDays > 3 && parentWidth >= 270) {
    const middle = new Date(startDate);
    middle.setDate(middle.getDate() + Math.floor(spanDays / 2));
    labelDates.push(middle);
  }
  if (spanDays) labelDates.push(endDate);
  ctx.fillStyle = textColor;
  ctx.font = "600 11px system-ui";
  ctx.textBaseline = "top";
  labelDates.forEach((date, index) => {
    ctx.textAlign = !spanDays ? "center" : index === 0 ? "left" : index === labelDates.length - 1 ? "right" : "center";
    ctx.fillText(
      window.FitnessRpgRender.formatWeightDate(date, { short: true, year: startDate.getFullYear() !== endDate.getFullYear() }),
      xForDate(date),
      margin.top + chartHeight + 13
    );
  });
};

window.FitnessRpgRender.renderWeight = function renderWeight() {
  const render = window.FitnessRpgRender;
  const canvas = document.querySelector("#weightChart");
  const summary = document.querySelector("#weightSummary");
  const history = document.querySelector("#weightHistory");
  const countNode = document.querySelector("#weightHistoryCount");
  const rangeNode = document.querySelector("#weightChartRange");
  if (!canvas) return;

  const allWeights = (window.FitnessRpgState.getWeights() || [])
    .map((entry, storageIndex) => ({ ...entry, storageIndex, storageEntry: JSON.stringify(entry) }))
    .filter((entry) => Number.isFinite(Number(entry?.value)))
    .map((entry) => ({
      ...entry,
      value: Number(entry.value),
      measureDate: render.getWeightDate(entry.date) || render.getWeightDate(entry.at)
    }))
    .sort((a, b) => (a.measureDate?.getTime() || 0) - (b.measureDate?.getTime() || 0));
  const mode = document.querySelector("#weightView")?.value;
  const period = render.selectWeightPeriod(allWeights, mode, document.querySelector("#weightPeriod"));
  document.querySelector("#weightPeriodPicker")?.classList.toggle("hidden", !period);
  const endExclusive = period && new Date(period.end.getFullYear(), period.end.getMonth(), period.end.getDate() + 1);
  const startInclusive = period && new Date(period.start.getFullYear(), period.start.getMonth(), period.start.getDate());
  const weights = period
    ? allWeights.filter((entry) => entry.measureDate && entry.measureDate >= startInclusive && entry.measureDate < endExclusive)
    : allWeights;

  const latest = weights.at(-1) || null;
  const first = weights[0] || null;
  const values = weights.map((entry) => entry.value);
  const min = values.length ? Math.min(...values) : null;
  const max = values.length ? Math.max(...values) : null;
  const delta = weights.length > 1 ? latest.value - first.value : null;
  const deltaText = delta === null
    ? "—"
    : `${delta > 0 ? "+" : ""}${delta.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} kg`;
  const evolutionLabel = period ? "évolution sur la période" : "évolution depuis la première mesure";

  if (summary) {
    summary.innerHTML = `
      <article class="weight-summary-card"><span>⚖️</span><div><strong>${latest ? `${latest.value.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} kg` : "—"}</strong><small>dernière mesure</small></div></article>
      <article class="weight-summary-card"><span>📈</span><div><strong>${render.escapeHtml(deltaText)}</strong><small>${evolutionLabel}</small></div></article>
      <article class="weight-summary-card"><span>↕️</span><div><strong>${min === null ? "—" : `${min.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} à ${max.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} kg`}</strong><small>amplitude observée</small></div></article>
      <article class="weight-summary-card"><span>🗓️</span><div><strong>${weights.length}</strong><small>mesure${weights.length > 1 ? "s" : ""} enregistrée${weights.length > 1 ? "s" : ""}</small></div></article>
    `;
  }

  if (rangeNode) {
    rangeNode.textContent = period?.label || (weights.length > 1
      ? `${render.formatWeightDate(first.measureDate, { short: true })} → ${render.formatWeightDate(latest.measureDate, { short: true })}`
      : weights.length === 1
        ? "Première mesure"
        : "Aucune mesure");
  }

  if (countNode) countNode.textContent = `${weights.length} mesure${weights.length > 1 ? "s" : ""}`;

  const chartDescription = weights.length
    ? `${weights.length} mesure${weights.length > 1 ? "s" : ""}. Dernière mesure ${latest.value.toLocaleString("fr-FR")} kg.${delta === null ? "" : ` Évolution ${deltaText}.`}`
    : "Aucune mesure.";
  canvas.setAttribute?.("aria-label", `Courbe d’évolution du poids. ${period ? `${period.label}. ` : ""}${chartDescription}`);
  render.drawWeightChart(canvas, weights, period);

  if (history) {
    if (!weights.length) {
      history.innerHTML = `
        <div class="weight-empty-state">
          <span aria-hidden="true">⚖️</span>
          <div>${period && allWeights.length
            ? "<strong>Aucune mesure sur cette période</strong><p>Choisis une autre période pour retrouver tes mesures.</p>"
            : "<strong>Aucune mesure enregistrée</strong><p>La première mesure créera la courbe d’évolution.</p>"}</div>
        </div>
      `;
    } else {
      history.innerHTML = weights.slice().reverse().map((entry, index) => {
        const previous = weights[weights.length - 2 - index];
        const change = previous ? entry.value - previous.value : null;
        const changeText = change === null
          ? "Point de départ"
          : `${change > 0 ? "+" : ""}${change.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} kg`;
        const changeClass = change === null || Math.abs(change) < 0.05
          ? "neutral"
          : change > 0 ? "up" : "down";

        return `
          <article class="weight-history-item">
            <time>${render.escapeHtml(render.formatWeightDate(entry.measureDate))}</time>
            <strong>${entry.value.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} kg</strong>
            <span class="weight-change ${changeClass}">${window.FitnessRpgRender.escapeHtml(changeText)}</span>
            <button class="ghost-btn delete-weight-btn" type="button"
              data-weight-index="${entry.storageIndex}"
              data-weight-entry="${window.FitnessRpgRender.escapeHtml(entry.storageEntry)}"
              aria-label="Supprimer la mesure de ${entry.value.toLocaleString("fr-FR")} kg du ${render.escapeHtml(render.formatWeightDate(entry.measureDate))}">
              Supprimer
            </button>
          </article>
        `;
      }).join("");
    }
  }
};

// ============================================================
// Bilan de séance

// ============================================================
// Bilan de séance
// ============================================================

window.FitnessRpgRender.pendingWorkoutSummary = null;
window.FitnessRpgRender.pendingSummaryChestReward = null;

window.FitnessRpgRender.captureBadgeIds = function captureBadgeIds() {
  const profile = window.FitnessRpgState?.getProfile?.();
  return Array.isArray(profile?.badges) ? [...profile.badges] : [];
};

window.FitnessRpgRender.getNewBadgeRewards = function getNewBadgeRewards(beforeIds = []) {
  const before = new Set(Array.isArray(beforeIds) ? beforeIds : []);
  const profile = window.FitnessRpgState?.getProfile?.();
  const current = Array.isArray(profile?.badges) ? profile.badges : [];
  const badges = Array.isArray(window.FitnessRpgData?.badges)
    ? window.FitnessRpgData.badges
    : [];

  return current
    .filter((badgeId) => !before.has(badgeId))
    .map((badgeId) => {
      const badge = badges.find((item) => item.id === badgeId);
      return {
        id: badgeId,
        title: badge?.title || badgeId,
        icon: badge?.icon || "🏅"
      };
    });
};

window.FitnessRpgRender.getLevelSnapshot = function getLevelSnapshot() {
  const info = window.FitnessRpgProgress?.getProfileLevelInfo?.()
    || window.FitnessRpgConfig?.levelInfo?.(
      window.FitnessRpgState?.getProfile?.()?.totalXp || 0
    )
    || {};

  return {
    level: Number(info.level || 1),
    rank: info.rank || window.FitnessRpgConfig?.getRankTitle?.(info.level || 1) || "Novice",
    currentXp: Number(info.currentXp || 0),
    nextXp: Number(info.nextXp || 0),
    totalXp: Number(info.totalXp || 0)
  };
};

window.FitnessRpgRender.getElapsedSeconds = function getElapsedSeconds(startedAt, endedAt = Date.now()) {
  const startedMs = typeof startedAt === "number"
    ? startedAt
    : Date.parse(startedAt || "");
  const endedMs = typeof endedAt === "number"
    ? endedAt
    : Date.parse(endedAt || "");

  if (!Number.isFinite(startedMs) || !Number.isFinite(endedMs) || endedMs < startedMs) {
    return null;
  }

  return Math.max(0, Math.round((endedMs - startedMs) / 1000));
};

window.FitnessRpgRender.formatWorkoutDuration = function formatWorkoutDuration(seconds) {
  if (seconds === null || seconds === undefined || seconds === "") {
    return "Non chronométrée";
  }

  const value = Number(seconds);
  if (!Number.isFinite(value) || value < 0) return "Non chronométrée";

  return `${Math.round(value / 60)} min`;
};

window.FitnessRpgRender.formatWorkoutItemAmount = function formatWorkoutItemAmount(item = {}) {
  const amount = item.amount ?? "";
  const unit = item.unit || "";
  const distance = Number(item.distanceKm);
  const base = `${amount} ${unit}`.trim();

  if (Number.isFinite(distance) && distance > 0) {
    return `${base}${base ? " · " : ""}${distance.toFixed(1)} km`;
  }

  return base || "Réalisé";
};

window.FitnessRpgRender.queueWorkoutSummary = function queueWorkoutSummary(summary = {}) {
  const items = Array.isArray(summary.items) ? summary.items.filter(Boolean) : [];
  const rewards = Array.isArray(summary.rewards) ? summary.rewards.filter(Boolean) : [];

  window.FitnessRpgRender.pendingWorkoutSummary = {
    type: summary.type || "workout",
    astralChest: summary.astralChest === true,
    icon: summary.icon || "✅",
    eyebrow: summary.eyebrow || "Quête accomplie",
    title: summary.title || "Séance terminée",
    subtitle: summary.subtitle || "",
    durationSeconds: summary.durationSeconds !== null
      && summary.durationSeconds !== undefined
      && summary.durationSeconds !== ""
      && Number.isFinite(Number(summary.durationSeconds))
        ? Math.max(0, Number(summary.durationSeconds))
        : null,
    xp: Math.max(0, Number(summary.xp || 0)),
    baseXp: Math.max(0, Number(summary.baseXp ?? summary.xp ?? 0)),
    bonusXp: Math.max(0, Number(summary.bonusXp || 0)),
    items,
    rewards,
    progress: summary.progress || null,
    coachMessage: summary.coachMessage || "Belle séance. La progression est en marche.",
    familiarReward: summary.familiarReward || null,
    levelBefore: summary.levelBefore || null,
    levelAfter: summary.levelAfter || window.FitnessRpgRender.getLevelSnapshot(),
    createdAt: new Date().toISOString()
  };

  if (summary.chestReward?.success) {
    window.FitnessRpgRender.pendingSummaryChestReward = summary.chestReward;
  }

  return window.FitnessRpgRender.pendingWorkoutSummary;
};

window.FitnessRpgRender.peekWorkoutSummary = function peekWorkoutSummary() {
  return window.FitnessRpgRender.pendingWorkoutSummary || null;
};

window.FitnessRpgRender.consumeWorkoutSummary = function consumeWorkoutSummary() {
  const summary = window.FitnessRpgRender.pendingWorkoutSummary || null;
  window.FitnessRpgRender.pendingWorkoutSummary = null;
  return summary;
};

window.FitnessRpgRender.isWorkoutSummaryVisible = function isWorkoutSummaryVisible() {
  const overlay = document.querySelector("#workoutSummaryOverlay");
  return Boolean(overlay && !overlay.classList.contains("hidden"));
};

window.FitnessRpgRender.renderWorkoutSummaryOverlay = function renderWorkoutSummaryOverlay() {
  const summary = window.FitnessRpgRender.peekWorkoutSummary();
  const overlay = document.querySelector("#workoutSummaryOverlay");
  const card = document.querySelector("#workoutSummaryCard");

  if (!overlay || !card || !summary) return false;

  const escape = window.FitnessRpgRender.escapeHtml;
  const levelAfter = summary.levelAfter || window.FitnessRpgRender.getLevelSnapshot();
  const levelBefore = summary.levelBefore || levelAfter;
  const levelChanged = Number(levelAfter.level) > Number(levelBefore.level);
  const durationText = window.FitnessRpgRender.formatWorkoutDuration(summary.durationSeconds);
  const progress = summary.progress;
  const progressPercent = progress
    ? Math.max(0, Math.min(100, Number(progress.percent || 0)))
    : 0;

  const itemsHtml = summary.items.length
    ? summary.items.map((item) => `
        <li class="workout-summary-exercise">
          <span class="workout-summary-exercise-icon">${escape(item.icon || "✓")}</span>
          <span class="workout-summary-exercise-copy">
            <small>${escape(item.phase || "Exercice")}</small>
            <strong>${escape(item.title || "Exercice")}</strong>
          </span>
          <em>${escape(window.FitnessRpgRender.formatWorkoutItemAmount(item))}</em>
        </li>
      `).join("")
    : `<li class="workout-summary-empty">Séance enregistrée dans le journal.</li>`;

  const rewardsHtml = summary.rewards.length
    ? `
      <section class="workout-summary-rewards">
        <h2>Récompenses et déblocages</h2>
        <ul>
          ${summary.rewards.map((reward) => {
            const icon = typeof reward === "string" ? "✨" : reward.icon || "✨";
            const text = typeof reward === "string" ? reward : reward.text || reward.title || "Récompense";
            const trophy = window.FitnessRpgCamp?.getTrophy(reward.trophyId);
            const equipped = trophy && window.FitnessRpgCamp.isEquipped(trophy.id);
            const action = trophy ? `
              <div class="workout-summary-trophy-actions">
                <button class="secondary-btn" type="button" data-fitting-action="preview" data-camp-item="${escape(trophy.id)}"
                  aria-label="${equipped ? "Équipé" : "Essayer le trophée"} · ${escape(trophy.name)}" ${equipped ? "disabled" : ""}>${equipped ? "Équipé" : "Essayer le trophée"}</button>
                <div class="camp-fitting-host"></div>
                <p class="workout-summary-trophy-status" role="status" tabindex="-1"></p>
              </div>` : "";
            return `<li${trophy ? ' class="workout-summary-trophy reward-discovery"' : ""}><span>${trophy?window.FitnessRpgCamp.itemArtwork(trophy):escape(icon)}</span><strong>${escape(text)}</strong>${action}</li>`;
          }).join("")}
        </ul>
      </section>
    `
    : "";

  const progressHtml = progress
    ? `
      <section class="workout-summary-progress">
        <div>
          <span>${escape(progress.label || "Progression")}</span>
          <strong>${escape(progress.text || `${progress.value || 0} / ${progress.max || 0}`)}</strong>
        </div>
        <div class="workout-summary-progress-track" aria-label="Progression ${Math.round(progressPercent)} %">
          <span style="width:${progressPercent}%"></span>
        </div>
      </section>
    `
    : "";

  const xpDetail = summary.bonusXp > 0
    ? `<small>${summary.baseXp} XP de séance + ${summary.bonusXp} XP bonus</small>`
    : "";

  const familiarReward = summary.familiarReward;
  const familiarRewardHtml = familiarReward?.familiar
    ? (() => {
        const familiar = familiarReward.familiar;
        const after = familiarReward.after || {};
        const levelUpText = familiarReward.leveledUp
          ? ` · Niveau d’Affinité ${after.level} atteint !`
          : "";
        return `
          <section class="workout-summary-familiar familiar-state-victory">
            <img src="${escape(familiar.image || "")}" alt="${escape(familiar.name || "Familier")}">
            <div>
              <p class="eyebrow">🐾 Ton compagnon fête la victoire</p>
              <strong>${escape(familiar.name || "Familier")} gagne +${Number(familiarReward.gain || 0)} Affinité</strong>
              <small>Affinité ${Number(after.points || 0)} · Niv. ${Number(after.level || 1)}${escape(levelUpText)}</small>
            </div>
          </section>
        `;
      })()
    : "";

  card.innerHTML = `
    <header class="workout-summary-header">
      <div class="workout-summary-sigil" aria-hidden="true">${escape(summary.icon)}</div>
      <p class="eyebrow">${escape(summary.eyebrow)}</p>
      <h1 id="workoutSummaryTitle">${escape(summary.title)}</h1>
      ${summary.subtitle ? `<p>${escape(summary.subtitle)}</p>` : ""}
    </header>

    <section class="workout-summary-stats" aria-label="Résumé de la séance">
      <article>
        <span>⏱️</span>
        <small>Durée</small>
        <strong>${escape(durationText)}</strong>
      </article>
      <article>
        <span>✨</span>
        <small>XP gagnée</small>
        <strong>+${summary.xp} XP</strong>
        ${xpDetail}
      </article>
      <article>
        <span>⚔️</span>
        <small>Exercices</small>
        <strong>${summary.items.length}</strong>
      </article>
      <article>
        <span>${levelChanged ? "🌟" : "🛡️"}</span>
        <small>${levelChanged ? "Nouveau niveau" : "Niveau"}</small>
        <strong>${escape(`Niv. ${levelAfter.level} · ${levelAfter.rank}`)}</strong>
      </article>
    </section>

    ${progressHtml}

    <section class="workout-summary-list-section">
      <h2>Exercices réalisés</h2>
      <ul class="workout-summary-exercises">${itemsHtml}</ul>
    </section>

    ${summary.astralChest && window.FitnessRpgAstral?.chest(window.FitnessRpgState.getProfile()?.camp)?.status === "pending"
      ? `<section class="workout-summary-rewards"><h2>Coffre du Dragon Astral</h2>
          <p>Un butin à choisir. Ton coffre t’attend au campement.</p>
          <div class="camp-actions"><button type="button" class="primary-btn" data-astral="open">Ouvrir le coffre</button>
          <button type="button" class="secondary-btn" data-astral="later">Plus tard</button></div></section>` : ""}
    ${rewardsHtml}

    ${familiarRewardHtml}

    <blockquote class="workout-summary-coach">
      <span>💬</span>
      <p>${escape(summary.coachMessage)}</p>
    </blockquote>

    <footer class="workout-summary-actions">
      <button id="sessionSummaryHomeButton" class="ghost-btn" type="button">Accueil</button>
      <button id="sessionSummaryProgressButton" class="secondary-btn" type="button">Voir ma progression</button>
      <button id="sessionSummaryContinueButton" class="primary-btn" type="button">Continuer</button>
    </footer>
  `;

  overlay.classList.remove("hidden");
  overlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("workout-summary-active");
  card.scrollTop = 0;
  return true;
};

window.FitnessRpgRender.renderPostCompletionRewards = function renderPostCompletionRewards() {
  if (window.FitnessRpgRender.isWorkoutSummaryVisible()) return;

  const levelPending = window.FitnessRpgProgress?.peekLevelUpModal?.();
  if (levelPending) {
    window.FitnessRpgRender.renderLevelUpOverlay?.();
    return;
  }

  const badgePending = window.FitnessRpgProgress?.peekBadgeRewardModal?.();
  if (badgePending) {
    window.FitnessRpgRender.renderBadgeRewardOverlay?.();
    return;
  }

  const chestReward = window.FitnessRpgRender.pendingSummaryChestReward;
  if (chestReward?.success) {
    window.FitnessRpgRender.pendingSummaryChestReward = null;
    window.FitnessRpgRender.showChestRewardModal?.(chestReward);
  }
};

window.FitnessRpgRender.closeWorkoutSummaryOverlay = function closeWorkoutSummaryOverlay(destination = null) {
  const overlay = document.querySelector("#workoutSummaryOverlay");

  if (overlay) {
    overlay.classList.add("hidden");
    overlay.setAttribute("aria-hidden", "true");
  }

  document.body.classList.remove("workout-summary-active");
  window.FitnessRpgRender.consumeWorkoutSummary();

  if (destination === "home") {
    window.FitnessRpgState?.setPose?.("idle");
    window.FitnessRpgState?.setPage?.("home");
    window.FitnessRpgRender.renderCurrentPage?.();
  } else if (destination === "progression") {
    window.FitnessRpgState?.setPage?.("progression");
    window.FitnessRpgRender.renderCurrentPage?.();
  }

  window.FitnessRpgRender.renderPostCompletionRewards();
};

// ============================================================
// Niveau supérieur
// ============================================================

window.FitnessRpgRender.renderLevelUpChestHtml = function renderLevelUpChestHtml(levelReward, familiar) {
 if (levelReward?.allCollected) {
  return `
    <div class="level-up-chest-slot is-open" id="levelUpChestSlot">
      <p class="level-up-chest-empty">
        🏆 Collection complète : tous les familiers sont déjà débloqués.
      </p>
    </div>
  `;
}

  if (!familiar) {
    return `
      <p class="level-up-chest-empty">
        Coffre de familier débloqué, mais aucun familier n’est disponible.
      </p>
    `;
  }

  return `
    <div class="level-up-chest-slot" id="levelUpChestSlot">
      <button
        class="level-up-chest-button"
        type="button"
        aria-label="Ouvrir le coffre de familier"
      >
        <div class="reward-chest-box is-closed">
          <div class="reward-chest-visual" aria-hidden="true">
            <div class="reward-chest-light"></div>
            <div class="reward-chest-lid"></div>
            <div class="reward-chest-base"></div>
            <div class="reward-chest-lock">✦</div>
          </div>
        </div>

        <span class="level-up-chest-hint">
          Toucher le coffre pour l’ouvrir
        </span>
      </button>

      <div class="level-up-chest-card hidden" id="levelUpChestCard" aria-live="polite"></div>
    </div>
  `;
};

window.FitnessRpgRender.openLevelUpChestReward = function openLevelUpChestReward() {
  const slot = document.querySelector("#levelUpChestSlot");
  const button = document.querySelector(".level-up-chest-button");
  const chestBox = document.querySelector("#levelUpChestSlot .reward-chest-box");
  const card = document.querySelector("#levelUpChestCard");
  const hint = document.querySelector(".level-up-chest-hint");

  if (!slot || !button || !chestBox || !card) return;
  if (slot.classList.contains("is-open")) return;

  slot.classList.add("is-open");
  button.classList.add("is-open");

  chestBox.classList.remove("is-closed");
  chestBox.classList.add("is-open");

  if (hint) {
    hint.textContent = "Coffre ouvert !";
  }

  const level=window.FitnessRpgProgress.peekLevelUpModal()?.newLevel;
  const reward=window.FitnessRpgState.getProfile()?.levelFamiliarRewards?.[String(level)];
  const familiar=window.FitnessRpgRewards?.getFamiliarById?.(reward?.familiarId) ||
    window.FitnessRpgState.getProfile()?.familiars?.find(item=>item?.id===reward?.familiarId);
  if (!familiar) return;
  const escape=window.FitnessRpgRender.escapeHtml;
  const reveal=()=>{
    card.innerHTML=`<img src="${escape(familiar.image)}" alt="${escape(familiar.name)}"><strong>${escape(familiar.name)}</strong><span>Nouveau familier débloqué</span>`;
    card.classList.remove("hidden");
    card.classList.add("is-visible");

    window.FitnessRpgRender.renderFamiliarsPage?.();
  };
  if(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) reveal();
  else window.setTimeout(reveal,950);
};
window.FitnessRpgRender.renderLevelUpOverlay = function renderLevelUpOverlay() {
  if (window.FitnessRpgRender.isWorkoutSummaryVisible?.()) return;

  const pending = window.FitnessRpgProgress.peekLevelUpModal?.();
  const overlay = document.querySelector("#levelUpOverlay");

  if (!overlay || !pending) return;

  const oldLevel = Number(pending.oldLevel || 1);
  const newLevel = Number(pending.newLevel || 1);
  const rank = window.FitnessRpgConfig.getRankTitle(newLevel);
  const hasChest = window.FitnessRpgProgress.hasChestReward(newLevel);
  const narrative = window.FitnessRpgProgress.getLevelUpNarrative?.(newLevel) || "";
  const profile = window.FitnessRpgState.getProfile?.();
  const levelReward = profile?.levelFamiliarRewards?.[String(newLevel)] || null;
  const familiar = levelReward?.familiarId
    ? window.FitnessRpgRewards?.getFamiliarById?.(levelReward.familiarId) || (profile.familiars || []).find((item) => item?.id === levelReward.familiarId)
    : null;

  const heroName = window.FitnessRpgRender.escapeHtml(profile?.name || "Ton personnage");
  const avatar = window.FitnessRpgCamp.avatar(heroName, "", "", newLevel);
  const unlockedItem = window.FitnessRpgCamp.getLevelItem(newLevel);
  const otherUnlocks = Math.max(0, newLevel - oldLevel - 1);

  const icon = document.querySelector("#levelUpIcon");
  const title = document.querySelector("#levelUpTitle");
  const text = document.querySelector("#levelUpText");
  const reward = document.querySelector("#levelUpReward");

  if (icon) {
    icon.textContent = "";
    icon.classList.add("hidden");
  }
  if (title) title.textContent = `Niveau ${newLevel} atteint !`;

  if (text) {
    text.innerHTML = `
      <div class="level-up-hero-stage">
        ${avatar}
        <span class="level-up-stage-label">
          Niv. ${oldLevel} → Niv. ${newLevel}
        </span>
      </div>

      <p>Rang <strong>${rank}</strong></p>
      ${pending.gold > 0
        ? `<p class="level-up-gold-reward">💰 Sac de pièces <strong>+${Number(pending.gold)} PO</strong></p>`
        : ""}
      ${unlockedItem ? `<p>Débloqué en boutique · <strong>${unlockedItem.name}</strong> · ${unlockedItem.price} PO${otherUnlocks ? ` + ${otherUnlocks} autre${otherUnlocks > 1 ? "s" : ""}` : ""}</p>` : ""}
      ${narrative ? `<p class="level-up-narrative">${narrative}</p>` : ""}
      ${hasChest ? window.FitnessRpgRender.renderLevelUpChestHtml(levelReward, familiar) : ""}
      <button class="secondary-btn open-progression-from-levelup-btn" type="button">
        Voir ma progression
      </button>
    `;
  }

  if (reward) {
    reward.textContent = window.FitnessRpgProgress.getLevelRewardText(newLevel);
    reward.classList.toggle("hidden", false);
  }

  overlay.classList.remove("hidden");
  overlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("level-up-active");
};

window.FitnessRpgRender.closeLevelUpOverlay = function closeLevelUpOverlay() {
  const overlay = document.querySelector("#levelUpOverlay");

  if (overlay) {
    overlay.classList.add("hidden");
    overlay.setAttribute("aria-hidden", "true");
  }

  document.body.classList.remove("level-up-active");
  window.FitnessRpgProgress.consumeLevelUpModal?.();
  window.FitnessRpgRender.renderHeroPanel?.();
  window.FitnessRpgRender.renderPostCompletionRewards?.();
};
// ============================================================
// Badge obtenu
// ============================================================

window.FitnessRpgRender.renderBadgeRewardOverlay = function renderBadgeRewardOverlay() {
  if (window.FitnessRpgRender.isWorkoutSummaryVisible?.()) return;

  const levelOverlay = document.querySelector("#levelUpOverlay");

  if (levelOverlay && !levelOverlay.classList.contains("hidden")) {
    return;
  }

  const badge = window.FitnessRpgProgress.peekBadgeRewardModal?.();
  const overlay = document.querySelector("#badgeRewardOverlay");

  if (!overlay || !badge) return;

  const image = document.querySelector("#badgeRewardImage");
  const title = document.querySelector("#badgeRewardTitle");
  const text = document.querySelector("#badgeRewardText");
  const fallbackIcon = document.querySelector("#badgeRewardFallbackIcon");

  if (image) {
    image.src = window.FitnessRpgProgress.getBadgeImagePath(badge);
    image.alt = badge.title || "Badge obtenu";
    image.classList.remove("hidden");

    image.onerror = function handleBadgeImageError() {
      image.classList.add("hidden");
      if (fallbackIcon) fallbackIcon.classList.remove("hidden");
    };

    image.onload = function handleBadgeImageLoad() {
      if (fallbackIcon) fallbackIcon.classList.add("hidden");
    };
  }

  if (fallbackIcon) {
    fallbackIcon.textContent = badge.icon || "🏅";
  }

  if (title) {
    title.textContent = badge.title || "Badge obtenu !";
  }

  if (text) {
    text.textContent = badge.description || "Une nouvelle récompense rejoint ta collection.";
  }

  overlay.classList.remove("hidden");
  overlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("badge-reward-active");
};

window.FitnessRpgRender.closeBadgeRewardOverlay = function closeBadgeRewardOverlay() {
  const overlay = document.querySelector("#badgeRewardOverlay");

  if (overlay) {
    overlay.classList.add("hidden");
    overlay.setAttribute("aria-hidden", "true");
  }

  document.body.classList.remove("badge-reward-active");
  window.FitnessRpgProgress.consumeBadgeRewardModal?.();

  window.FitnessRpgRender.renderCurrentPage?.();
  window.FitnessRpgRender.renderPostCompletionRewards?.();
};
// ============================================================
// Carrousel évolution du héros
// ============================================================

window.FitnessRpgRender.heroEvolutionLevel = null;

window.FitnessRpgRender.renderHeroEvolutionCarousel = function renderHeroEvolutionCarousel() {
  const container = document.querySelector("#heroEvolutionCarousel");

  if (!container) return;

  const profile = window.FitnessRpgState.getProfile?.();

  if (!profile) {
    container.innerHTML = "";
    return;
  }

  const currentLevel = window.FitnessRpgProgress.getProfileLevelInfo().level;
  const selectedLevel = Math.min(currentLevel, window.FitnessRpgRender.heroEvolutionLevel ?? currentLevel);
  const isCurrentLevel = selectedLevel === currentLevel;
  if (isCurrentLevel) window.FitnessRpgRender.heroEvolutionLevel = null;
  const rank = window.FitnessRpgConfig.getRankTitle(selectedLevel);
  const heroName = window.FitnessRpgRender.escapeHtml(profile.name || "Ton personnage");

  container.innerHTML = `
    <p class="eyebrow">Évolution du personnage</p>

    <div class="hero-level-carousel-row">
      <button
        class="ghost-btn hero-level-carousel-btn"
        type="button"
        data-delta="-1"
        aria-label="Palier précédent"
        ${selectedLevel <= 1 ? "disabled" : ""}
      >
        ←
      </button>

      <div class="hero-level-carousel-main">
        ${window.FitnessRpgCamp.avatar(heroName, "", "", selectedLevel)}
        <h2 aria-live="polite">Niveau ${selectedLevel}</h2>
        <p>${rank}</p>
        <span>${isCurrentLevel ? "Niveau actuel" : "Palier atteint · équipement actuel"}</span>
      </div>

      <button
        class="ghost-btn hero-level-carousel-btn"
        type="button"
        data-delta="1"
        aria-label="Palier suivant"
        ${isCurrentLevel ? "disabled" : ""}
      >
        →
      </button>
    </div>
  `;
};

window.FitnessRpgRender.changeHeroEvolutionLevel = function changeHeroEvolutionLevel(delta) {
  const profile = window.FitnessRpgState.getProfile?.();

  if (!profile) return;

  const currentLevel = window.FitnessRpgProgress.getProfileLevelInfo().level;
  const nextLevel = (window.FitnessRpgRender.heroEvolutionLevel ?? currentLevel) + delta;

  window.FitnessRpgRender.heroEvolutionLevel = Math.max(1, Math.min(currentLevel, nextLevel));
  window.FitnessRpgRender.renderHeroEvolutionCarousel();
};
// ============================================================
// Page progression RPG
// ============================================================


window.FitnessRpgRender.renderProgressionPage = function renderProgressionPage() {
  const summary = document.querySelector("#progressionSummary");
  const levelGrid = document.querySelector("#progressionLevelGrid");
  const badgeSummary = document.querySelector("#progressionBadgeSummary");

  if (!summary || !levelGrid || !badgeSummary) return;

  const stats = window.FitnessRpgProgress.getProgressionStats();
  const profile = stats.profile;
  const heroTitle = window.FitnessRpgCamp?.getHeroTitle?.();

  if (!profile) {
    summary.innerHTML = `
      <p class="eyebrow">Aucun héros</p>
      <h2>Crée ton héros pour voir ta progression.</h2>
    `;
    levelGrid.innerHTML = "";
    badgeSummary.innerHTML = "";

    const heroEvolution = document.querySelector("#heroEvolutionCarousel");
    if (heroEvolution) heroEvolution.innerHTML = "";
    
    return;
  }


  const percent = window.FitnessRpgProgress.getXpPercent();
  const milestones = window.FitnessRpgProgress.getLevelMilestones(20);

  summary.innerHTML = `
    <p class="eyebrow">🏆 Fiche de progression</p>

    <div class="progression-hero-line">
      <div>
        <h2>${window.FitnessRpgRender.escapeHtml(profile.name || "Héros")}</h2>
        ${heroTitle ? `<p><strong>${heroTitle}</strong></p>` : ""}
        <p>${stats.currentRank} · Niveau ${stats.currentLevel}</p>
      </div>
      <strong>${stats.totalXp} XP</strong>
    </div>

    <div class="progression-xp-block">
      <div class="progression-xp-top">
        <span>${stats.currentXp} / ${stats.nextXp} XP</span>
        <span>${stats.xpBeforeNextLevel} XP avant niveau suivant</span>
      </div>

      <div class="progress-bar">
        <div class="progress-fill" style="width: ${percent}%"></div>
      </div>
    </div>

    <div class="progression-stat-grid">
      <article>
        <strong>${stats.totalEntries}</strong>
        <span>entrées totales</span>
      </article>
      <article>
        <strong>${stats.programSessions}</strong>
        <span>séances terminées</span>
      </article>
      <article>
        <strong>${stats.streak}</strong>
        <span>série actuelle</span>
      </article>
      <article>
        <strong>${stats.unlockedBadgeCount}/${stats.totalBadgeCount}</strong>
        <span>badges</span>
      </article>
    </div>
  `;

  window.FitnessRpgRender.renderHeroEvolutionCarousel();

  levelGrid.innerHTML = milestones.map((item) => {
    return `
      <article class="level-milestone-card card ${item.unlocked ? "unlocked" : "locked"} ${item.current ? "current" : ""}">
        <strong>${item.chest ? "🎁" : "⭐"}</strong>
        <h3>Niv. ${item.level}</h3>
        <p>${item.rank}</p>
        <span>${item.current ? "Actuel" : item.unlocked ? "Atteint" : `${item.totalXpRequired} XP`}</span>
      </article>
    `;
  }).join("");

  const unlockedBadgesHtml = stats.unlockedBadges.length
    ? stats.unlockedBadges.map((badge) => {
        return `
          <article class="progression-mini-badge">
            <span>${badge.icon}</span>
            <div>
              <strong>${badge.title}</strong>
              <p>${badge.description}</p>
            </div>
          </article>
        `;
      }).join("")
    : `<p>Aucun badge débloqué pour l’instant. Le premier pas arrive vite.</p>`;

  badgeSummary.innerHTML = `
    <p class="eyebrow">🏅 Badges débloqués</p>
    <h2>${stats.unlockedBadgeCount}/${stats.totalBadgeCount}</h2>
    <div class="progression-badge-list">
      ${unlockedBadgesHtml}
    </div>
  `;
};
// ============================================================
// Coffre de récompense familier - version mobile
// ============================================================

window.FitnessRpgRender.currentChestReward = null;

window.FitnessRpgRender.renderChestRewardHtml = function renderChestRewardHtml(chestReward, isOpen = false) {
  if (!chestReward || !chestReward.success || !chestReward.familiar) {
    return `
      <div class="reward-chest-box">
        <h3>🎁 Coffre de récompense</h3>
        <p>Le coffre s’ouvre, mais aucun familier n’est disponible.</p>

        <button
          class="primary-btn close-chest-reward-modal-btn"
          type="button"
        >
          Continuer l’aventure
        </button>
      </div>
    `;
  }

  const familiar = chestReward.familiar;

  return `
    <div class="reward-chest-box ${isOpen ? "is-open" : "is-closed"}">
      <p class="eyebrow">🎁 Récompense</p>
      <h3>Coffre de récompense</h3>

      <div class="reward-chest-visual" aria-hidden="true">
        <div class="reward-chest-light"></div>
        <div class="reward-chest-lid"></div>
        <div class="reward-chest-base"></div>
        <div class="reward-chest-lock">✦</div>
      </div>

      ${
        !isOpen
          ? `
            <p class="reward-chest-intro">
              Un petit bruit gratte à l’intérieur du coffre...
            </p>

            <button
              class="primary-btn open-chest-reward-btn"
              type="button"
            >
              ✨ Ouvrir le coffre
            </button>
          `
          : `
            <div class="reward-familiar-card ${chestReward.isNew?"reward-discovery":""}">
              <img
                src="${familiar.image}"
                alt="${familiar.name}"
                class="reward-familiar-image"
              />

              <h4 class="reward-familiar-name">${familiar.name}</h4>

              <p class="reward-familiar-status">
                ${chestReward.isNew ? "✨ Nouveau familier débloqué !" : "🔁 Familier déjà obtenu !"}
              </p>



              ${
                chestReward.collectionComplete
                  ? `<p class="reward-familiar-complete">🏆 Collection complète !</p>`
                  : ""
              }
            </div>

            <button
              class="primary-btn close-chest-reward-modal-btn"
              type="button"
            >
              Continuer l’aventure
            </button>
          `
      }
    </div>
  `;
};

window.FitnessRpgRender.showChestRewardModal = function showChestRewardModal(chestReward) {
  let overlay = document.querySelector("#chestRewardOverlay");

  window.FitnessRpgRender.currentChestReward = chestReward;

  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "chestRewardOverlay";
    overlay.className = "reward-chest-overlay hidden";
    overlay.setAttribute("aria-hidden", "true");

    document.body.appendChild(overlay);
  }

  overlay.innerHTML = `
    <div class="reward-chest-modal" role="dialog" aria-modal="true">
      <button
        class="reward-chest-close close-chest-reward-modal-btn"
        type="button"
        aria-label="Fermer"
      >
        ×
      </button>

      <div id="chestRewardContent">
        ${window.FitnessRpgRender.renderChestRewardHtml(chestReward, false)}
      </div>
    </div>
  `;

  overlay.classList.remove("hidden");
  overlay.setAttribute("aria-hidden", "false");

  document.body.classList.add("modal-open");
};

window.FitnessRpgRender.openChestRewardModal = function openChestRewardModal() {
  const overlay = document.querySelector("#chestRewardOverlay");
  const content = document.querySelector("#chestRewardContent");
  const chestReward = window.FitnessRpgRender.currentChestReward;

  if (!overlay || !content || !chestReward) return;

  content.innerHTML = window.FitnessRpgRender.renderChestRewardHtml(chestReward, true);

  const modal = overlay.querySelector(".reward-chest-modal");
  if (modal) {
    modal.scrollTop = 0;
  }
};

window.FitnessRpgRender.closeChestRewardModal = function closeChestRewardModal() {
  const overlay = document.querySelector("#chestRewardOverlay");

  if (!overlay) return;

  overlay.classList.add("hidden");
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = "";

  window.FitnessRpgRender.currentChestReward = null;
  document.body.classList.remove("modal-open");
};
// ============================================================
// Page familiers
// ============================================================
window.FitnessRpgRender.renderFamiliarsPage = function renderFamiliarsPage() {
  const summary = document.querySelector("#familiarCollectionSummary");
  const grid = document.querySelector("#familiarCollectionGrid");

  if (!summary || !grid) return;

  window.FitnessRpgRewards?.ensureFamiliarProfileData?.();

  const allFamiliars = window.FitnessRpgRewards?.getRewardFamiliars?.() || [];
  const unlockedIds = window.FitnessRpgRewards?.getUnlockedFamiliarIds?.() || [];
  const unlockedFamiliars = allFamiliars.filter((familiar) => unlockedIds.includes(familiar.id));
  const unlockedCount = unlockedFamiliars.length;

  const activeFamiliar = window.FitnessRpgRewards?.getActiveFamiliar?.() || null;
  const activeInfo = activeFamiliar
    ? window.FitnessRpgRewards?.getFamiliarLevelInfo?.(activeFamiliar.id)
    : null;

  summary.innerHTML = `
    <h2>${unlockedCount} compagnon${unlockedCount===1?"":"s"} rencontré${unlockedCount===1?"":"s"}</h2>
    <button class="secondary-btn" data-open-refuge="" type="button">Le Refuge des familiers</button>
    ${activeFamiliar ? `
      <div class="familiar-active-summary">
        ${window.FitnessRpgCampRefuge?.supports(activeFamiliar.id)
          ? window.FitnessRpgCampRefuge.badge(window.FitnessRpgState.getProfile(),activeFamiliar)
          : `<img src="${window.FitnessRpgRender.escapeHtml(activeFamiliar.image)}" alt="${window.FitnessRpgRender.escapeHtml(activeFamiliar.name)}">`}
        <div>
          <small>Compagnon actif</small>
          <strong>${window.FitnessRpgRender.escapeHtml(window.FitnessRpgCampRefuge?.label(activeFamiliar) || activeFamiliar.name)}</strong>
          <span>Affinité ${activeInfo?.points || 0} · Niv. ${activeInfo?.level || 1} ${window.FitnessRpgRender.escapeHtml(activeInfo?.title || "Compagnon")}</span>
          <span>Passif · +${window.FitnessRpgRewards.getFamiliarPassiveXp(activeInfo?.level)} XP</span>
        </div>
      </div>
    ` : `<p>Tes compagnons apparaîtront ici au fil de tes aventures.</p>`}
  `;

  if (!unlockedFamiliars.length) {
    grid.innerHTML = `
      <article class="card familiar-empty-card">
        <h2>Aucun compagnon rencontré pour le moment</h2>
      </article>
    `;
    return;
  }

  const familiarCardsHtml = unlockedFamiliars.map((familiar) => {
    const safeId = window.FitnessRpgRender.escapeHtml(familiar.id);
    const safeName = window.FitnessRpgRender.escapeHtml(window.FitnessRpgCampRefuge?.label(familiar) || familiar.name);
    const safeImage = window.FitnessRpgRender.escapeHtml(familiar.image);
    const info = window.FitnessRpgRewards?.getFamiliarLevelInfo?.(familiar.id) || {};
    const isActive = activeFamiliar?.id === familiar.id;

    return `
      <button
        class="familiar-card unlocked ${isActive ? "active familiar-state-idle" : "familiar-state-sleep"}"
        type="button"
        data-familiar-id="${safeId}"
        aria-label="Voir ${safeName} en détail"
      >
        ${isActive ? `<span class="familiar-active-badge">À tes côtés</span>` : `<span class="familiar-sleep-badge" aria-hidden="true">💤</span>`}
        <div class="familiar-image-frame">
          <img src="${safeImage}" alt="${safeName}" class="familiar-image" />
        </div>
        <strong>${safeName}</strong>
        <span class="familiar-level-line">Niv. ${info.level || 1} · ${window.FitnessRpgRender.escapeHtml(info.title || "Compagnon")}</span>
        <span class="familiar-affinity-mini-track"><i style="width:${Number(info.progress || 0)}%"></i></span>
        <small>${Number(info.points || 0)} Affinité</small>
      </button>
    `;
  }).join("");

  const cardCount = unlockedFamiliars.length;

  grid.innerHTML = `
    <div class="familiar-carousel-shell">
      <button class="familiar-carousel-btn" type="button" data-direction="-1" aria-label="Familier précédent" ${cardCount <= 1 ? "disabled" : ""}>‹</button>
      <div id="familiarCarouselTrack" class="familiar-carousel-track" tabindex="0" aria-label="Familiers découverts">
        ${familiarCardsHtml}
      </div>
      <button class="familiar-carousel-btn" type="button" data-direction="1" aria-label="Familier suivant" ${cardCount <= 1 ? "disabled" : ""}>›</button>
    </div>
    <p class="familiar-carousel-help">Retrouve tes compagnons et leurs évolutions au Refuge.</p>
  `;
};

window.FitnessRpgRender.openFamiliarModal = function openFamiliarModal(familiarId) {
  const familiar = window.FitnessRpgRewards?.getFamiliarById?.(familiarId);
  if (!familiar || !window.FitnessRpgRewards?.hasFamiliar?.(familiarId)) return;

  let overlay = document.querySelector("#familiarDetailOverlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "familiarDetailOverlay";
    overlay.className = "familiar-detail-overlay hidden";
    overlay.setAttribute("aria-hidden", "true");
    document.body.appendChild(overlay);
  }

  const safeName = window.FitnessRpgRender.escapeHtml(window.FitnessRpgCampRefuge?.label(familiar) || familiar.name);
  const safeImage = window.FitnessRpgRender.escapeHtml(familiar.image);
  const description = window.FitnessRpgRewards?.getFamiliarDescription?.(familiar) || "Compagnon de route du héros.";
  const info = window.FitnessRpgRewards?.getFamiliarLevelInfo?.(familiar.id) || {};
  const isActive = window.FitnessRpgRewards?.getActiveFamiliarId?.() === familiar.id;
  const nextText = info.nextThreshold == null
    ? "Affinité maximale atteinte"
    : `Encore ${info.remaining} point${info.remaining > 1 ? "s" : ""} avant le niveau ${Number(info.level || 1) + 1}`;

  overlay.innerHTML = `
    <section class="familiar-detail-modal ${isActive ? "familiar-state-idle" : "familiar-state-sleep"}" role="dialog" aria-modal="true">
      <button class="familiar-detail-close" type="button" aria-label="Fermer">×</button>
      ${isActive ? `<span class="familiar-detail-active-chip">🐾 Compagnon actif</span>` : ""}
      <img src="${safeImage}" alt="${safeName}" class="familiar-detail-image" />
      <h2>${safeName}</h2>
      <button type="button" class="secondary-btn" data-open-refuge="${window.FitnessRpgRender.escapeHtml(familiar.id)}">Voir ses évolutions au Refuge</button>
      <p class="familiar-detail-description">${window.FitnessRpgRender.escapeHtml(description)}</p>

      <p class="familiar-detail-description"><strong>Passif · +${window.FitnessRpgRewards.getFamiliarPassiveXp(info.level)} XP</strong><br>
        Avec ce compagnon actif, le bonus s’applique à la première nouvelle séance de programme guidée validée dans la journée. Le bonus passe à +2 XP au niveau 3 et +3 XP au niveau 4.</p>

      <section class="familiar-affinity-card" aria-label="Progression d’Affinité">
        <div>
          <span>Affinité</span>
          <strong>${Number(info.points || 0)} points</strong>
        </div>
        <div>
          <span>Niveau</span>
          <strong>${Number(info.level || 1)} · ${window.FitnessRpgRender.escapeHtml(info.title || "Compagnon")}</strong>
        </div>
        <div class="familiar-affinity-track"><i style="width:${Number(info.progress || 0)}%"></i></div>
        <small>${window.FitnessRpgRender.escapeHtml(nextText)}</small>
      </section>

      <button
        class="${isActive ? "secondary-btn" : "primary-btn"} set-active-familiar-btn"
        type="button"
        data-familiar-id="${window.FitnessRpgRender.escapeHtml(familiar.id)}"
        ${isActive ? "disabled" : ""}
      >
        ${isActive ? "✓ À tes côtés" : "Choisir comme compagnon"}
      </button>
    </section>
  `;

  overlay.classList.remove("hidden");
  overlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
};

window.FitnessRpgRender.closeFamiliarModal = function closeFamiliarModal() {
  const overlay = document.querySelector("#familiarDetailOverlay");
  if (!overlay) return;

  overlay.classList.add("hidden");
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = "";
  document.body.classList.remove("modal-open");
};

// ============================================================
// Rendu global
// ============================================================


window.FitnessRpgRender.renderCurrentPage = function renderCurrentPage() {
  const page = window.FitnessRpgState.getPage();

  window.FitnessRpgCamp?.resolveOvernight();
  window.FitnessRpgRender.renderPages();
  window.FitnessRpgRender.renderVersion();

  switch (page) {
    case "home":
      window.FitnessRpgRender.renderHome();
      break;

    case "hero-setup":
      window.FitnessRpgRender.renderHeroSetup();
      break;
      
    case "hero-menu":
      window.FitnessRpgRender.renderHeroMenu();
      break;
      
    case "camp":
      window.FitnessRpgCamp.render();
      window.FitnessRpgCampOffline?.refresh();
      break;

    case "training":
      window.FitnessRpgRender.renderTraining();
      break;

    case "programs":
      window.FitnessRpgRender.renderProgramList();
      break;

    case "goal":
      window.FitnessRpgRender.renderGoalPage();
      break;
    
    case "sport-settings":
      window.FitnessRpgSport?.renderSportProfilePanel();
      break;

    case "planning":
      window.FitnessRpgRender.renderPlanningPage({ resetDay: true });
      break;

    case "exercises":
      window.FitnessRpgRender.renderExerciseList();
      break;

    case "badges":
      window.FitnessRpgProgress.checkBadges();
      window.FitnessRpgRender.renderBadges();
      break;

    case "familiars":
      window.FitnessRpgRender.renderFamiliarsPage();
      break;
      
    case "journal":
      window.FitnessRpgRender.renderJournal();
      break;

    case "weight":
      window.FitnessRpgRender.renderWeight();
      break;

    case "music":
      window.FitnessRpgRender.setText("#musicStatus", window.FitnessRpgState.musicStatus);
      break;

    case "progression":
      window.FitnessRpgProgress.checkBadges();
      window.FitnessRpgRender.renderProgressionPage();
      break;

    case "statistics":
      window.FitnessRpgStats?.renderPage?.();
      break;

    case "backup":
      window.FitnessRpgBackup?.renderPage?.();
      break;

    default:
      window.FitnessRpgState.setPage("home");
      window.FitnessRpgRender.renderHome();
      break;
  }
};

window.FitnessRpgRender.renderAll = function renderAll() {
  window.FitnessRpgRender.renderCurrentPage();
  window.FitnessRpgRender.renderWorkoutSummaryOverlay?.();
  window.FitnessRpgRender.renderPostCompletionRewards?.();
};
