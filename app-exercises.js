// ============================================================
// Fitness RPG - app-exercises.js
// Version V5-clean
// ------------------------------------------------------------
// Rôle de ce fichier :
// - afficher les 9 catégories d’exercices ;
// - afficher les exercices d’une catégorie ;
// - gérer les images cliquables ;
// - valider temps / répétitions ;
// - gérer les distances km ;
// - gérer un timer simple ;
// - envoyer les XP vers l’état/progression.
//
// Règle importante :
// ce fichier ne contient aucune version.
// Il ne modifie jamais document.title.
// ============================================================

window.FitnessRpgExercises = {
  currentCategoryId: null,
  searchQuery: "",
  currentSearchPage: 0,
  activeTimer: null,
  countdownTimer: null,
  remainingSeconds: 0,
  timerExerciseId: null,
  lastCountdownValue: null,
  timerRestoreDone: false,

  customProgramRun: null,
  customStepTimer: null,
  customStepRemainingSeconds: 0
};
// ============================================================
// Helpers données
// ============================================================

window.FitnessRpgExercises.getData = function getData() {
  return window.FitnessRpgData || {};
};

window.FitnessRpgExercises.getCategories = function getCategories() {
  const data = window.FitnessRpgExercises.getData();
  return Array.isArray(data.exerciseCategories) ? data.exerciseCategories : [];
};

window.FitnessRpgExercises.getExercises = function getExercises() {
  const data = window.FitnessRpgExercises.getData();
  return Array.isArray(data.exercises) ? data.exercises : [];
};

window.FitnessRpgExercises.getCategory = function getCategory(categoryId) {
  return window.FitnessRpgExercises
    .getCategories()
    .find((category) => category.id === categoryId);
};

window.FitnessRpgExercises.getExercise = function getExercise(exerciseId) {
  const data = window.FitnessRpgExercises.getData();

  if (typeof data.getExerciseById === "function") {
    return data.getExerciseById(exerciseId);
  }

  return window.FitnessRpgExercises
    .getExercises()
    .find((exercise) => exercise.id === exerciseId);
};

window.FitnessRpgExercises.getExerciseCategory = function getExerciseCategory(exercise) {
  if (!exercise) return null;
  return window.FitnessRpgExercises.getCategory(exercise.categoryId);
};

window.FitnessRpgExercises.getContainer = function getContainer() {
  return (
    document.querySelector("#exercisesContent") ||
    document.querySelector("#questsList")
  );
};

window.FitnessRpgExercises.escapeHtml = function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
};

window.FitnessRpgExercises.defaultExerciseImages = Object.freeze({
  homme: "assets/exercices/homme_default.webp",
  femme: "assets/exercices/femme_default.webp"
});

window.FitnessRpgExercises.getCurrentGender = function getCurrentGender() {
  const profile = window.FitnessRpgState?.getProfile?.();
  const gender = String(profile?.gender || "homme").toLowerCase();

  if (gender === "femme" || gender === "female") return "femme";

  return "homme";
};

window.FitnessRpgExercises.getDefaultExerciseImage = function getDefaultExerciseImage(gender = null) {
  const safeGender = String(
    gender || window.FitnessRpgExercises.getCurrentGender()
  ).toLowerCase();

  return safeGender === "femme" || safeGender === "female"
    ? window.FitnessRpgExercises.defaultExerciseImages.femme
    : window.FitnessRpgExercises.defaultExerciseImages.homme;
};

window.FitnessRpgExercises.imageOrDefault = function imageOrDefault(path) {
  return path || window.FitnessRpgExercises.getDefaultExerciseImage();
};

window.FitnessRpgExercises.resolveImage = function resolveImage(item) {
  const gender = window.FitnessRpgExercises.getCurrentGender();

  if (item?.images?.[gender]) return item.images[gender];

  // Compatibilité si certains objets utilisent encore male/female
  if (gender === "homme" && item?.images?.male) return item.images.male;
  if (gender === "femme" && item?.images?.female) return item.images.female;

  if (item?.images?.homme) return item.images.homme;
  if (item?.images?.femme) return item.images.femme;
  if (item?.images?.male) return item.images.male;
  if (item?.images?.female) return item.images.female;

  if (item?.image) return item.image;

  return window.FitnessRpgExercises.getDefaultExerciseImage(gender);
};
// ============================================================
// Helpers inputs
// ============================================================

window.FitnessRpgExercises.parseInputNumber = function parseInputNumber(value) {
  const normalized = String(value ?? "")
    .trim()
    .replace(",", ".");

  if (!normalized) return Number.NaN;

  return Number(normalized);
};

window.FitnessRpgExercises.findExerciseInput = function findExerciseInput(
  selector,
  exerciseId,
  root = document
) {
  const safeRoot = root && typeof root.querySelectorAll === "function"
    ? root
    : document;

  return Array.from(safeRoot.querySelectorAll(selector)).find(
    (input) => String(input?.dataset?.exerciseId || "") === String(exerciseId || "")
  ) || null;
};

window.FitnessRpgExercises.getExerciseAmountInput = function getExerciseAmountInput(
  exerciseId,
  root = document
) {
  return window.FitnessRpgExercises.findExerciseInput(
    ".exercise-amount-input",
    exerciseId,
    root
  );
};

window.FitnessRpgExercises.getExerciseDistanceInput = function getExerciseDistanceInput(
  exerciseId,
  root = document
) {
  return window.FitnessRpgExercises.findExerciseInput(
    ".exercise-distance-input",
    exerciseId,
    root
  );
};

window.FitnessRpgExercises.getAmountValue = function getAmountValue(exerciseId, root = document) {
  const input = window.FitnessRpgExercises.getExerciseAmountInput(exerciseId, root);
  return window.FitnessRpgExercises.parseInputNumber(input?.value);
};

window.FitnessRpgExercises.getDistanceValue = function getDistanceValue(exerciseId, root = document) {
  const input = window.FitnessRpgExercises.getExerciseDistanceInput(exerciseId, root);

  if (!input) return null;

  const value = window.FitnessRpgExercises.parseInputNumber(input.value);

  if (!Number.isFinite(value) || value <= 0) return null;

  return value;
};

window.FitnessRpgExercises.formatDistance = function formatDistance(distanceKm) {
  const value = Number(distanceKm);

  if (!Number.isFinite(value) || value <= 0) return "";

  return ` · ${value.toLocaleString("fr-FR", {
    maximumFractionDigits: 2
  })} km`;
};

// ============================================================
// V3 - Helpers catégories, couleurs, pagination
// ============================================================

window.FitnessRpgExercises.exercisePageSize = 9;
window.FitnessRpgExercises.currentExercisePage = 0;

window.FitnessRpgExercises.getExercisePageSize = function getExercisePageSize() {
  return window.matchMedia?.("(max-width: 699px)")?.matches ? 6 : 9;
};

window.FitnessRpgExercises.getCategoryColor = function getCategoryColor(categoryId) {
  const category = window.FitnessRpgExercises.getCategory(categoryId);
  return category?.color || "#f0b84f";
};

window.FitnessRpgExercises.getCategoryIcon = function getCategoryIcon(categoryId) {
  const category = window.FitnessRpgExercises.getCategory(categoryId);
  return category?.icon || "⚔️";
};

window.FitnessRpgExercises.getSafeExerciseImage = function getSafeExerciseImage(exercise) {
  const image = window.FitnessRpgExercises.resolveImage(exercise);
  return image || window.FitnessRpgExercises.getDefaultExerciseImage();
};

// ============================================================
// Recherche dans la bibliothèque d’exercices
// ============================================================

window.FitnessRpgExercises.normalizeSearchText = function normalizeSearchText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr-FR")
    .replaceAll("œ", "oe")
    .replaceAll("æ", "ae")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
};

window.FitnessRpgExercises.getExerciseSearchText = function getExerciseSearchText(exercise) {
  const category = window.FitnessRpgExercises.getExerciseCategory(exercise);
  const variants = Array.isArray(exercise?.difficultyVariants)
    ? exercise.difficultyVariants.flatMap((variant) => [variant?.label, variant?.description])
    : [];

  return window.FitnessRpgExercises.normalizeSearchText([
    exercise?.title,
    exercise?.shortDescription,
    exercise?.description,
    exercise?.coachTip,
    exercise?.stat,
    exercise?.unit,
    category?.title,
    category?.description,
    ...variants
  ].filter(Boolean).join(" "));
};

window.FitnessRpgExercises.searchExercises = function searchExercises(query) {
  const words = window.FitnessRpgExercises
    .normalizeSearchText(query)
    .split(/\s+/)
    .filter(Boolean);

  if (!words.length) return [];

  return window.FitnessRpgExercises.getExercises().filter((exercise) => {
    const searchableText = window.FitnessRpgExercises.getExerciseSearchText(exercise);
    return words.every((word) => searchableText.includes(word));
  });
};

window.FitnessRpgExercises.exerciseSearchPanelHtml = function exerciseSearchPanelHtml() {
  const query = window.FitnessRpgExercises.searchQuery || "";
  const exerciseCount = window.FitnessRpgExercises.getExercises().length;

  return `
    <section class="exercise-search-panel card" role="search" aria-labelledby="exerciseSearchLabel">
      <label id="exerciseSearchLabel" class="exercise-search-label" for="exerciseSearchInput">
        <svg class="guild-icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        Rechercher un exercice
      </label>

      <div class="exercise-search-field">
        <input
          id="exerciseSearchInput"
          type="search"
          value="${window.FitnessRpgExercises.escapeHtml(query)}"
          placeholder="Nom, catégorie, effort…"
          autocomplete="off"
          autocapitalize="none"
          enterkeyhint="search"
          aria-describedby="exerciseSearchStatus"
          aria-controls="exerciseSearchResults"
        >
        <button
          id="clearExerciseSearchBtn"
          class="exercise-search-clear ghost-btn"
          type="button"
          aria-label="Effacer la recherche"
          title="Effacer la recherche"
          ${window.FitnessRpgExercises.normalizeSearchText(query) ? "" : "hidden"}
        >
          ✕
        </button>
      </div>

      <p id="exerciseSearchStatus" class="exercise-search-status" role="status" aria-live="polite">
        ${exerciseCount} exercices disponibles.
      </p>
    </section>

    <section
      id="exerciseSearchResults"
      class="exercise-search-results"
      aria-label="Résultats de recherche"
      hidden
    ></section>
  `;
};

window.FitnessRpgExercises.renderExerciseSearchResults = function renderExerciseSearchResults(
  query = window.FitnessRpgExercises.searchQuery,
  page = 0
) {
  const rawQuery = String(query || "");
  const normalizedQuery = window.FitnessRpgExercises.normalizeSearchText(rawQuery);
  const input = document.querySelector("#exerciseSearchInput");
  const clearButton = document.querySelector("#clearExerciseSearchBtn");
  const status = document.querySelector("#exerciseSearchStatus");
  const resultsContainer = document.querySelector("#exerciseSearchResults");
  const defaultContent = document.querySelector("#exerciseLibraryDefaultContent");
  const exerciseCount = window.FitnessRpgExercises.getExercises().length;

  window.FitnessRpgExercises.searchQuery = rawQuery;

  if (input && input.value !== rawQuery) {
    input.value = rawQuery;
  }

  if (clearButton) {
    clearButton.hidden = !normalizedQuery;
  }

  if (!normalizedQuery) {
    window.FitnessRpgExercises.currentSearchPage = 0;

    if (status) status.textContent = `${exerciseCount} exercices disponibles.`;
    if (resultsContainer) {
      resultsContainer.hidden = true;
      resultsContainer.innerHTML = "";
    }
    if (defaultContent) defaultContent.hidden = false;
    return;
  }

  const results = window.FitnessRpgExercises.searchExercises(rawQuery);
  const pageSize = window.FitnessRpgExercises.getExercisePageSize?.()
    || window.FitnessRpgExercises.exercisePageSize
    || 9;
  const maxPage = Math.max(0, Math.ceil(results.length / pageSize) - 1);
  const safePage = Math.max(0, Math.min(Number(page) || 0, maxPage));
  const start = safePage * pageSize;
  const visibleResults = results.slice(start, start + pageSize);
  const resultLabel = `${results.length} résultat${results.length === 1 ? "" : "s"}`;

  window.FitnessRpgExercises.currentSearchPage = safePage;

  if (status) {
    status.textContent = `${resultLabel} pour « ${rawQuery.trim()} ».`;
  }

  if (defaultContent) defaultContent.hidden = true;
  if (!resultsContainer) return;

  resultsContainer.hidden = false;
  resultsContainer.innerHTML = `
    <div class="exercise-search-results-header">
      <div>
        <p class="eyebrow">Bibliothèque complète</p>
        <h2 id="exerciseSearchResultsTitle">Résultats de recherche</h2>
      </div>
      <span>${resultLabel}</span>
    </div>

    ${
      visibleResults.length
        ? `
          <div class="exercise-card-grid v3-grid-3x3">
            ${visibleResults.map((exercise) => window.FitnessRpgExercises.exerciseCardHtml(exercise)).join("")}
          </div>
        `
        : `
          <div class="exercise-search-empty card">
            <span aria-hidden="true">🧭</span>
            <h3>Aucun exercice trouvé</h3>
            <p>Essaie un nom plus court ou une catégorie, par exemple « Pilates », « marche » ou « dos ».</p>
          </div>
        `
    }

    ${
      maxPage > 0
        ? `
          <div class="exercise-carousel-controls card">
            <button class="ghost-btn exercise-search-page-btn" type="button" data-delta="-1" ${safePage <= 0 ? "disabled" : ""} aria-label="Page précédente">←</button>
            <span>Page ${safePage + 1} sur ${maxPage + 1}</span>
            <button class="ghost-btn exercise-search-page-btn" type="button" data-delta="1" ${safePage >= maxPage ? "disabled" : ""} aria-label="Page suivante">→</button>
          </div>
        `
        : ""
    }
  `;
};

window.FitnessRpgExercises.clearExerciseSearch = function clearExerciseSearch(options = {}) {
  const input = document.querySelector("#exerciseSearchInput");

  window.FitnessRpgExercises.renderExerciseSearchResults("", 0);

  if (options.focus !== false) {
    input?.focus?.();
  }
};
// ============================================================
// V3 - Rendu : catégories 3x3
// ============================================================

window.FitnessRpgExercises.renderCategories = function renderCategories() {
  const container = window.FitnessRpgExercises.getContainer();
  if (!container) return;

  const categories = window.FitnessRpgExercises.getCategories();
  const exerciseCount = window.FitnessRpgExercises.getExercises().length;

  container.innerHTML = `
    <section class="exercise-category-page">
      <div class="exercise-library-summary card">
        <div>
          <p class="eyebrow">🗡️ Arsenal du héros</p>
          <h2>Choisis ton type d’effort</h2>
          <p>Chaque carte ouvre une sélection d’exercices adaptés à la catégorie.</p>
        </div>
        <div class="exercise-library-counts">
          <span><strong>${categories.length}</strong> catégories</span>
          <span><strong>${exerciseCount}</strong> exercices</span>
        </div>
      </div>

      ${window.FitnessRpgExercises.exerciseSearchPanelHtml()}

      <div id="exerciseLibraryDefaultContent">
        ${window.FitnessRpgExercises.favoriteExercisesPanelHtml()}
        ${window.FitnessRpgExercises.customProgramsPanelHtml()}

        <h2 class="guild-categories-title">Par catégorie</h2>
        <div class="exercise-category-grid">
          ${categories.map((category) => window.FitnessRpgExercises.categoryCardHtml(category)).join("")}
        </div>
      </div>
    </section>
  `;

  window.FitnessRpgExercises.renderExerciseSearchResults(
    window.FitnessRpgExercises.searchQuery,
    window.FitnessRpgExercises.currentSearchPage
  );
};

window.FitnessRpgExercises.categoryCardHtml = function categoryCardHtml(category) {
  const title = window.FitnessRpgExercises.escapeHtml(category.title);
  const description = window.FitnessRpgExercises.escapeHtml(category.description);
  const image = window.FitnessRpgExercises.resolveImage(category);
  const color = category.color || "#f0b84f";
  const count = window.FitnessRpgExercises
    .getExercises()
    .filter((exercise) => exercise.categoryId === category.id)
    .length;

  return `
    <button
      class="exercise-category-card v3-category-card"
      type="button"
      data-category-id="${category.id}"
      style="--category-color:${color}"
    >
      <img src="${image}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/categories/default.webp'">
      <span class="exercise-category-copy">
        <strong>${title}</strong>
        <small>${description}</small>
      </span>
      <span class="exercise-category-count">${count}</span>
    </button>
  `;
};

// ============================================================
// Exercices favoris
// ============================================================

window.FitnessRpgExercises.getFavoriteExercises = function getFavoriteExercises() {
  return (window.FitnessRpgState?.getFavoriteExerciseIds?.() || [])
    .map((id) => window.FitnessRpgExercises.getExercise(id))
    .filter(Boolean);
};

window.FitnessRpgExercises.favoriteExercisesPanelHtml = function favoriteExercisesPanelHtml() {
  const favorites = window.FitnessRpgExercises.getFavoriteExercises();
  return `
    <section id="favoriteExercisesPanel" class="exercise-favorites-panel card" aria-labelledby="favoriteExercisesTitle">
      <div class="exercise-favorites-heading">
        <h2 id="favoriteExercisesTitle" tabindex="-1">Mes exercices favoris</h2>
        <span class="exercise-favorites-count status-chip" role="status">${favorites.length} favori${favorites.length > 1 ? "s" : ""}</span>
      </div>
      <p class="exercise-favorites-empty muted" ${favorites.length ? "hidden" : ""}>Touche l’étoile d’un exercice pour le retrouver ici.</p>
      <div class="exercise-card-grid v3-grid-3x3" ${favorites.length ? "" : "hidden"}>
        ${favorites.map((exercise) => window.FitnessRpgExercises.exerciseCardHtml(exercise)).join("")}
      </div>
    </section>
  `;
};

window.FitnessRpgExercises.toggleExerciseFavorite = function toggleExerciseFavorite(exerciseId, sourceButton) {
  if (!window.FitnessRpgState?.hasProfile?.()) {
    window.FitnessRpgNavigation?.showMessage?.({
      title: "Héros requis",
      message: "Crée ton héros pour enregistrer tes favoris."
    });
    return;
  }

  try {
    if (window.FitnessRpgState.toggleFavoriteExercise(exerciseId) === null) return;
  } catch {
    window.FitnessRpgNavigation?.showMessage?.({
      title: "Favoris non enregistrés",
      message: "Le navigateur n’a pas pu enregistrer la modification. Réessaie après avoir libéré de l’espace."
    });
    return;
  }

  const favorites = window.FitnessRpgExercises.getFavoriteExercises();
  const favoriteIds = new Set(favorites.map((exercise) => exercise.id));
  const panel = document.querySelector("#favoriteExercisesPanel");
  if (panel) {
    const grid = panel.querySelector(".exercise-card-grid");
    // Conserver les cartes existantes préserve les quantités déjà saisies.
    grid.querySelectorAll(".exercise-card").forEach((card) => {
      if (!favoriteIds.has(card.dataset.exerciseId)) card.remove();
    });
    const renderedIds = new Set(Array.from(grid.children, (card) => card.dataset.exerciseId));
    favorites.forEach((exercise) => {
      if (!renderedIds.has(exercise.id)) {
        grid.insertAdjacentHTML("beforeend", window.FitnessRpgExercises.exerciseCardHtml(exercise));
      }
    });
    grid.hidden = favorites.length === 0;
    panel.querySelector(".exercise-favorites-empty").hidden = favorites.length > 0;
    panel.querySelector(".exercise-favorites-count").textContent = `${favorites.length} favori${favorites.length > 1 ? "s" : ""}`;
  }

  document.querySelectorAll(".toggle-exercise-favorite-btn").forEach((button) => {
    const exercise = window.FitnessRpgExercises.getExercise(button.dataset.exerciseId);
    const isFavorite = favoriteIds.has(button.dataset.exerciseId);
    button.setAttribute("aria-pressed", String(isFavorite));
    button.setAttribute("aria-label", `${isFavorite ? "Retirer" : "Ajouter"} ${exercise?.title || "cet exercice"} ${isFavorite ? "des" : "aux"} favoris`);
    button.title = isFavorite ? "Retirer des favoris" : "Ajouter aux favoris";
    button.querySelector("span").textContent = isFavorite ? "★" : "☆";
  });

  if (sourceButton && !sourceButton.isConnected) {
    (panel?.querySelector(".toggle-exercise-favorite-btn") || document.querySelector("#favoriteExercisesTitle"))?.focus();
  }
};

// ============================================================
// Programmes personnalisés
// ============================================================

window.FitnessRpgExercises.customProgramsPanelHtml = function customProgramsPanelHtml() {
  const customPrograms = window.FitnessRpgState?.getCustomPrograms?.() || [];

  const listHtml = customPrograms.length
    ? `
      <div class="custom-program-list">
        ${customPrograms.map((program) => `
          <article class="custom-program-mini-card">
            <div>
              <strong>${window.FitnessRpgExercises.escapeHtml(program.title)}</strong>
              <small>${program.exercises.length} exercice${program.exercises.length > 1 ? "s" : ""}</small>
            </div>

            <div class="custom-program-mini-actions">
              <button
                class="secondary-btn open-custom-program-btn"
                type="button"
                data-program-id="${window.FitnessRpgExercises.escapeHtml(program.id)}"
              >
                Ouvrir
              </button>

              <button
                class="ghost-btn edit-custom-program-btn"
                type="button"
                data-program-id="${window.FitnessRpgExercises.escapeHtml(program.id)}"
              >
                Modifier
              </button>
            </div>
          </article>
        `).join("")}
      </div>
    `
    : `
      <p class="muted">
        Crée ta première séance avec les exercices de ton choix.
      </p>
    `;

  return `
    <section class="custom-program-panel card">
      <div class="custom-program-panel-header">
        <div>
          <p class="eyebrow">Atelier personnel</p>
          <h2>Mes programmes</h2>
          <p>Choisis tes exercices, règle les quantités, puis sauvegarde ta routine.</p>
        </div>

        <button id="openCustomProgramBuilderBtn" class="primary-btn" type="button">
          Créer
        </button>
      </div>

      ${listHtml}
    </section>
  `;
};

window.FitnessRpgExercises.renderCustomProgramBuilder = function renderCustomProgramBuilder(programId = null) {
  const container = window.FitnessRpgExercises.getContainer();
  if (!container) return;

  const existingProgram = programId
    ? window.FitnessRpgState?.getCustomProgramById?.(programId)
    : null;

  const selectedMap = new Map(
    (existingProgram?.exercises || []).map((item) => [item.exerciseId, item])
  );

  const categories = window.FitnessRpgExercises.getCategories();
  const exercises = window.FitnessRpgExercises.getExercises();

  const categoriesHtml = categories.map((category) => {
    const categoryExercises = exercises.filter((exercise) => exercise.categoryId === category.id);

    if (!categoryExercises.length) return "";

    return `
      <details class="custom-program-category" open>
        <summary>
          ${category.icon || "⚔️"} ${window.FitnessRpgExercises.escapeHtml(category.title)}
        </summary>

        <div class="custom-program-exercise-list">
          ${categoryExercises.map((exercise) => {
            const selectedItem = selectedMap.get(exercise.id);
            const checked = selectedItem ? "checked" : "";
            const amount = selectedItem?.amount ?? exercise.defaultValue ?? exercise.min ?? 1;
            const unit = selectedItem?.unit || exercise.unit || "répétitions";

            return `
              <label class="custom-program-exercise-row">
                <input
                  class="custom-program-exercise-check"
                  type="checkbox"
                  data-exercise-id="${window.FitnessRpgExercises.escapeHtml(exercise.id)}"
                  ${checked}
                >

                <span>${window.FitnessRpgExercises.escapeHtml(exercise.title)}</span>

                <input
                  class="custom-program-amount-input"
                  type="number"
                  data-exercise-id="${window.FitnessRpgExercises.escapeHtml(exercise.id)}"
                  min="${exercise.min || 1}"
                  step="${exercise.step || 1}"
                  value="${amount}"
                >

                <small>${window.FitnessRpgExercises.escapeHtml(unit)}</small>
              </label>
            `;
          }).join("")}
        </div>
      </details>
    `;
  }).join("");

  container.innerHTML = `
    <section
      id="customProgramBuilder"
      class="custom-program-builder-page"
      data-program-id="${existingProgram?.id || ""}"
    >
      <div class="subpage-header">
        <div>
          <p class="eyebrow">Atelier personnel</p>
          <h2>${existingProgram ? "Modifier le programme" : "Créer ton programme"}</h2>
          <p class="muted">Sélectionne les exercices de ta routine.</p>
        </div>

        <button id="backToExerciseCategoriesBtn" class="ghost-btn" type="button">
          Retour
        </button>
      </div>

      <section class="custom-program-form card">
        <label class="custom-program-name-label">
          <span>Nom du programme</span>
          <input
            id="customProgramNameInput"
            type="text"
            maxlength="40"
            value="${window.FitnessRpgExercises.escapeHtml(existingProgram?.title || "")}"
            placeholder="Ex : Routine du soir"
          >
        </label>

        <p class="muted">
          Les exercices seront enregistrés dans l’ordre d’affichage.
        </p>
      </section>

      <section class="custom-program-picker">
        ${categoriesHtml}
      </section>

      <div class="custom-program-save-bar card">
        <button id="saveCustomProgramBtn" class="primary-btn" type="button">
          Sauvegarder le programme
        </button>
      </div>
    </section>
  `;
};

window.FitnessRpgExercises.saveCustomProgramFromBuilder = function saveCustomProgramFromBuilder() {
  if (!window.FitnessRpgState?.hasProfile?.()) {
    alert("Crée d’abord ton héros.");
    window.FitnessRpgNavigation?.openHeroSetup?.();
    return;
  }

  const builder = document.querySelector("#customProgramBuilder");
  const nameInput = document.querySelector("#customProgramNameInput");

  const title = String(nameInput?.value || "").trim();

  if (!title) {
    alert("Donne un nom à ton programme.");
    return;
  }

  const checkedInputs = Array.from(
    document.querySelectorAll(".custom-program-exercise-check:checked")
  );

  if (!checkedInputs.length) {
    alert("Choisis au moins un exercice.");
    return;
  }

  const exercises = checkedInputs.map((check, index) => {
    const exerciseId = check.dataset.exerciseId;
    const exercise = window.FitnessRpgExercises.getExercise(exerciseId);
    const amountInput = document.querySelector(`.custom-program-amount-input[data-exercise-id="${exerciseId}"]`);

    const rawAmount = Number(amountInput?.value || exercise?.defaultValue || 1);
    const minAmount = Number(exercise?.min || 1);
    const amount = Math.max(minAmount, Number.isFinite(rawAmount) ? rawAmount : minAmount);

    return {
      phase: `Étape ${index + 1}`,
      exerciseId,
      amount,
      unit: exercise?.unit || "répétitions"
    };
  });

  const savedProgram = window.FitnessRpgState.saveCustomProgram({
    id: builder?.dataset.programId || null,
    title,
    exercises
  });

  if (!savedProgram) {
    alert("Impossible de sauvegarder ce programme.");
    return;
  }

  window.FitnessRpgExercises.renderCategories();
};

window.FitnessRpgExercises.renderCustomProgramDetail = function renderCustomProgramDetail(programId) {
  const container = window.FitnessRpgExercises.getContainer();
  if (!container) return;

  const program = window.FitnessRpgState?.getCustomProgramById?.(programId);

  if (!program) {
    alert("Programme personnalisé introuvable.");
    window.FitnessRpgExercises.renderCategories();
    return;
  }

  const exercisesHtml = program.exercises.map((item) => {
    const exercise = window.FitnessRpgExercises.getExercise(item.exerciseId);

    return `
      <li>
        <strong>${window.FitnessRpgExercises.escapeHtml(item.phase)}</strong>
        <span>${window.FitnessRpgExercises.escapeHtml(exercise?.title || item.exerciseId)}</span>
        <em>${window.FitnessRpgExercises.escapeHtml(item.amount)} ${window.FitnessRpgExercises.escapeHtml(item.unit)}</em>
      </li>
    `;
  }).join("");

  container.innerHTML = `
    <section class="custom-program-detail-page">
      <div class="subpage-header">
        <div>
          <p class="eyebrow">Atelier personnel</p>
          <h2>${window.FitnessRpgExercises.escapeHtml(program.title)}</h2>
          <p class="muted">${program.exercises.length} exercice${program.exercises.length > 1 ? "s" : ""}</p>
        </div>

        <button id="backToExerciseCategoriesBtn" class="ghost-btn" type="button">
          Retour
        </button>
      </div>

      <section class="custom-program-detail-card card">
        <ul class="custom-program-exercise-summary">
          ${exercisesHtml}
        </ul>
  <div class="custom-program-actions">
    <button
      class="primary-btn start-custom-program-guided-btn"
      type="button"
      data-program-id="${window.FitnessRpgExercises.escapeHtml(program.id)}"
    >
      Démarrer guidé
    </button>
  
    <button
      class="secondary-btn validate-custom-program-btn"
      type="button"
      data-program-id="${window.FitnessRpgExercises.escapeHtml(program.id)}"
    >
      Valider sans guidage
    </button>
  
    <button
      class="secondary-btn edit-custom-program-btn"
      type="button"
      data-program-id="${window.FitnessRpgExercises.escapeHtml(program.id)}"
    >
      Modifier
    </button>
  
    <button
      class="ghost-btn delete-custom-program-btn"
      type="button"
      data-program-id="${window.FitnessRpgExercises.escapeHtml(program.id)}"
    >
      Supprimer
    </button>
  </div>
      </section>
    </section>
  `;
};

window.FitnessRpgExercises.calculateCustomProgramXp = function calculateCustomProgramXp(program) {
  if (!program || !Array.isArray(program.exercises)) return 10;

  const total = program.exercises.reduce((sum, item) => {
    const exercise = window.FitnessRpgExercises.getExercise(item.exerciseId);
    const amount = Number(item.amount || 0);
    const xpPerUnit = Number(exercise?.xpPerUnit || 1);

    return sum + amount * xpPerUnit;
  }, 0);

  return Math.max(10, Math.round(total));
};

window.FitnessRpgExercises.validateCustomProgram = function validateCustomProgram(programId, options = {}) {
  if (window.FitnessRpgRender?.peekWorkoutSummary?.()) return;
  if (!window.FitnessRpgState?.hasProfile?.()) {
    alert("Crée d’abord ton héros.");
    window.FitnessRpgNavigation?.openHeroSetup?.();
    return;
  }

  const program = window.FitnessRpgState?.getCustomProgramById?.(programId);

  if (!program) {
    alert("Programme personnalisé introuvable.");
    return;
  }

  const xp = window.FitnessRpgExercises.calculateCustomProgramXp(program);
  const badgeIdsBefore = window.FitnessRpgRender?.captureBadgeIds?.() || [];
  const levelBefore = window.FitnessRpgRender?.getLevelSnapshot?.();

  const details = program.exercises.map((item) => {
    const exercise = window.FitnessRpgExercises.getExercise(item.exerciseId);
    return `${exercise?.title || item.exerciseId} : ${item.amount} ${item.unit}`;
  }).join(" · ");

  const entry = window.FitnessRpgState.addTrainingEntry({
    id: options.sessionId,
    type: "custom-program",
    sportId: "custom-program",
    sportTitle: "Programme perso",
    programId: program.id,
    programTitle: program.title,
    title: `${program.title} · Programme perso`,
    amount: 1,
    unit: "séance",
    enduranceByActivity: window.FitnessRpgWeightPlanning?.enduranceByActivity(program.exercises),
    xp
  }, {
    journalTitle: program.title,
    journalText: `Programme personnalisé validé : ${details}.`
  });

  if (!entry) return;

  window.FitnessRpgState.setPose?.("victory");

  const coachMessage = document.querySelector("#coachMessage");

  if (coachMessage) {
    coachMessage.textContent = `Programme perso terminé. +${xp} XP.`;
  }

  window.FitnessRpgProgress?.checkBadges?.();

  const newBadges = window.FitnessRpgRender?.getNewBadgeRewards?.(badgeIdsBefore) || [];
  const rewards = newBadges.map((badge) => ({
    icon: badge.icon || "🏅",
    text: `Badge débloqué : ${badge.title}`
  }));
  if (entry.gold) rewards.push({ icon: "🪙", text: `+${entry.gold} PO · Première séance libre du jour` });

  window.FitnessRpgRender?.queueWorkoutSummary?.({
    type: "custom-program",
    icon: "🧩",
    eyebrow: "Programme personnalisé accompli",
    title: program.title,
    subtitle: `${program.exercises.length} étape${program.exercises.length > 1 ? "s" : ""} validée${program.exercises.length > 1 ? "s" : ""}`,
    durationSeconds: options.durationSeconds,
    xp,
    items: program.exercises.map((item) => {
      const exercise = window.FitnessRpgExercises.getExercise(item.exerciseId);
      return {
        icon: "✓",
        phase: item.phase || "Exercice",
        title: exercise?.title || item.exerciseId,
        amount: item.amount,
        unit: item.unit
      };
    }),
    progress: {
      label: "Programme personnalisé",
      value: program.exercises.length,
      max: program.exercises.length,
      percent: 100,
      text: "Toutes les étapes terminées"
    },
    rewards,
    coachMessage: `Programme perso terminé. +${xp} XP.`,
    levelBefore,
    levelAfter: window.FitnessRpgRender?.getLevelSnapshot?.()
  });

  window.FitnessRpgRender?.renderAll?.();
};


// ============================================================
// Exécution guidée des programmes personnalisés
// ============================================================

window.FitnessRpgExercises.startCustomProgramGuided = function startCustomProgramGuided(programId) {
  const program = window.FitnessRpgState?.getCustomProgramById?.(programId);

  if (!program) {
    alert("Programme personnalisé introuvable.");
    return;
  }

  if (!Array.isArray(program.exercises) || program.exercises.length === 0) {
    alert("Ce programme ne contient aucun exercice.");
    return;
  }

  window.FitnessRpgExercises.stopCustomStepTimer();

  window.FitnessRpgExercises.customProgramRun = {
    programId,
    currentIndex: 0,
    startedAt: new Date().toISOString()
  };

  window.FitnessRpgExercises.renderCustomProgramGuided();
};

window.FitnessRpgExercises.getCurrentCustomProgramRun = function getCurrentCustomProgramRun() {
  const run = window.FitnessRpgExercises.customProgramRun;

  if (!run) return null;

  const program = window.FitnessRpgState?.getCustomProgramById?.(run.programId);

  if (!program) return null;

  const index = Math.max(0, Math.min(
    Number(run.currentIndex || 0),
    program.exercises.length - 1
  ));

  const item = program.exercises[index];
  const exercise = window.FitnessRpgExercises.getExercise(item.exerciseId);

  return {
    run,
    program,
    item,
    exercise,
    index,
    total: program.exercises.length
  };
};

window.FitnessRpgExercises.renderCustomProgramGuided = function renderCustomProgramGuided() {
  const container = window.FitnessRpgExercises.getContainer();
  if (!container) return;

  const context = window.FitnessRpgExercises.getCurrentCustomProgramRun();

  if (!context || !context.exercise) {
    alert("Impossible d’ouvrir cette étape.");
    window.FitnessRpgExercises.renderCategories();
    return;
  }

  const { program, item, exercise, index, total } = context;

  const title = window.FitnessRpgExercises.escapeHtml(exercise.title);
  const programTitle = window.FitnessRpgExercises.escapeHtml(program.title);
  const image = window.FitnessRpgExercises.resolveImage(exercise);
  const amount = window.FitnessRpgExercises.escapeHtml(item.amount);
  const unit = window.FitnessRpgExercises.escapeHtml(item.unit);
  const phase = window.FitnessRpgExercises.escapeHtml(item.phase || `Étape ${index + 1}`);
  const description = window.FitnessRpgExercises.escapeHtml(
    exercise.description || exercise.shortDescription || ""
  );
  const guideAttributes = `data-guide-target="${amount} ${unit}" data-guide-unit="${unit}" data-guide-cue="${window.FitnessRpgExercises.escapeHtml(item.cue || "")}"`;
  const coachTip = window.FitnessRpgExercises.escapeHtml(exercise.coachTip || "");
  const progress = Math.round(((index + 1) / total) * 100);
  const isFirst = index === 0;
  const isLast = index === total - 1;

  const timerSeconds = window.FitnessRpgExercises.getCustomStepSeconds(item, exercise);
  const timerHtml = timerSeconds > 0
    ? `
      <div class="custom-step-timer-box">
        <p id="customStepTimerText">
          ${window.FitnessRpgExercises.formatTime(timerSeconds)}
        </p>

        <div class="custom-step-timer-actions">
          <button
            class="secondary-btn start-custom-step-timer-btn"
            type="button"
          >
            ▶️ Démarrer le timer
          </button>

          <button
            class="ghost-btn stop-custom-step-timer-btn"
            type="button"
          >
            Arrêter
          </button>
        </div>
      </div>
    `
    : "";

  container.innerHTML = `
    <section class="custom-program-run-page">
      <div class="subpage-header">
        <div>
          <p class="eyebrow">🧩 Séance guidée</p>
          <h2>${programTitle}</h2>
          <p class="muted">Étape ${index + 1} / ${total}</p>
        </div>

        <button
          id="cancelCustomProgramRunBtn"
          class="ghost-btn"
          type="button"
        >
          Quitter
        </button>
      </div>

      <div class="custom-program-step-progress">
        <div class="custom-program-step-progress-bar">
          <span style="width: ${progress}%"></span>
        </div>
        <small>${progress}%</small>
      </div>

      <article class="custom-program-run-card card">
        <p class="eyebrow">${phase}</p>

        <button
          class="exercise-image-button custom-program-run-image"
          type="button"
          data-exercise-id="${window.FitnessRpgExercises.escapeHtml(exercise.id)}"
          ${guideAttributes}
          title="Voir l’explication"
        >
          <img
            src="${image}"
            alt="${title}"
            loading="lazy"
            decoding="async"
            onerror="this.onerror=null;this.src=window.FitnessRpgExercises.getDefaultExerciseImage()"
          >
        </button>

        <div class="custom-program-run-body">
          <h3>${title}</h3>

          <p class="custom-program-run-amount">
            ${amount} ${unit}
          </p>

          <button class="ghost-btn exercise-guide-button" type="button" data-exercise-id="${window.FitnessRpgExercises.escapeHtml(exercise.id)}" ${guideAttributes}>Comment faire ?</button>
          ${description ? `<p class="muted">${description}</p>` : ""}

          ${coachTip ? `
            <p class="custom-program-run-tip">
              💬 ${coachTip}
            </p>
          ` : ""}

          ${timerHtml}
        </div>

        <div class="custom-program-run-actions">
          <button
            class="ghost-btn custom-step-prev-btn"
            type="button"
            ${isFirst ? "disabled" : ""}
          >
            Précédent
          </button>

          <button
            class="primary-btn validate-custom-step-btn"
            type="button"
          >
            ${isLast ? "Terminer la séance" : "Valider l’étape"}
          </button>
        </div>
      </article>
    </section>
  `;
};

window.FitnessRpgExercises.validateCustomProgramStep = function validateCustomProgramStep() {
  const context = window.FitnessRpgExercises.getCurrentCustomProgramRun();

  if (!context) return;

  const { run, program, index, total } = context;

  window.FitnessRpgExercises.stopCustomStepTimer();

  if (index >= total - 1) {
    window.FitnessRpgExercises.finishCustomProgramGuided(program.id);
    return;
  }

  run.currentIndex = index + 1;
  window.FitnessRpgExercises.renderCustomProgramGuided();
};

window.FitnessRpgExercises.previousCustomProgramStep = function previousCustomProgramStep() {
  const context = window.FitnessRpgExercises.getCurrentCustomProgramRun();

  if (!context) return;

  const { run, index } = context;

  window.FitnessRpgExercises.stopCustomStepTimer();

  run.currentIndex = Math.max(0, index - 1);
  window.FitnessRpgExercises.renderCustomProgramGuided();
};

window.FitnessRpgExercises.cancelCustomProgramGuided = function cancelCustomProgramGuided() {
  const context = window.FitnessRpgExercises.getCurrentCustomProgramRun();

  window.FitnessRpgExercises.stopCustomStepTimer();
  window.FitnessRpgExercises.customProgramRun = null;

  if (context?.program?.id) {
    window.FitnessRpgExercises.renderCustomProgramDetail(context.program.id);
    return;
  }

  window.FitnessRpgExercises.renderCategories();
};

window.FitnessRpgExercises.finishCustomProgramGuided = function finishCustomProgramGuided(programId) {
  const run = window.FitnessRpgExercises.customProgramRun;
  if (!run || run.programId !== programId) return;
  const durationSeconds = window.FitnessRpgRender?.getElapsedSeconds?.(run.startedAt);

  window.FitnessRpgExercises.stopCustomStepTimer();
  window.FitnessRpgExercises.validateCustomProgram(programId, {
    sessionId: `custom-${programId}-${run.startedAt}`,
    durationSeconds,
    guided: true
  });
  window.FitnessRpgExercises.customProgramRun = null;

  if (window.FitnessRpgState?.getCustomProgramById?.(programId)) {
    window.FitnessRpgExercises.renderCustomProgramDetail(programId);
  }
};

window.FitnessRpgExercises.getCustomStepSeconds = function getCustomStepSeconds(item, exercise) {
  const amount = Number(item?.amount || 0);
  const unit = item?.unit || exercise?.unit;

  if (!Number.isFinite(amount) || amount <= 0) return 0;

  if (unit === "sec") return Math.round(amount);
  if (unit === "min") return Math.round(amount * 60);

  return 0;
};

window.FitnessRpgExercises.startCustomStepTimer = function startCustomStepTimer() {
  const context = window.FitnessRpgExercises.getCurrentCustomProgramRun();

  if (!context) return;

  const seconds = window.FitnessRpgExercises.getCustomStepSeconds(
    context.item,
    context.exercise
  );

  if (seconds <= 0) {
    alert("Cette étape n’a pas de durée à chronométrer.");
    return;
  }

  window.FitnessRpgExercises.runTimer({
    exercise: context.exercise,
    seconds,
    title: `${context.exercise.title} · ${context.item.amount} ${context.item.unit}`,
    context: {
      kind: "custom",
      programId: context.program.id,
      stepIndex: context.index,
      runStartedAt: context.run.startedAt || new Date().toISOString()
    }
  });
};

window.FitnessRpgExercises.stopCustomStepTimer = function stopCustomStepTimer() {
  if (window.FitnessRpgExercises.customStepTimer) {
    window.clearInterval(window.FitnessRpgExercises.customStepTimer);
  }

  window.FitnessRpgExercises.customStepTimer = null;

  const activeTimer = window.FitnessRpgState?.getActiveTimerSession?.();
  if (activeTimer?.context?.kind === "custom") {
    window.FitnessRpgExercises.stopTimer();
  }
};

window.FitnessRpgExercises.updateCustomStepTimerText = function updateCustomStepTimerText() {
  const text = document.querySelector("#customStepTimerText");

  if (!text) return;

  text.textContent = window.FitnessRpgExercises.formatTime(
    window.FitnessRpgExercises.customStepRemainingSeconds
  );
};
// ============================================================
// V3 - Rendu : exercices en grille 3x3 avec pagination
// ============================================================

window.FitnessRpgExercises.renderCategoryExercises = function renderCategoryExercises(categoryId, page = 0) {
  const container = window.FitnessRpgExercises.getContainer();
  if (!container) return;

  const category = window.FitnessRpgExercises.getCategory(categoryId);
  const allExercises = window.FitnessRpgExercises
    .getExercises()
    .filter((exercise) => exercise.categoryId === categoryId);

  const pageSize = window.FitnessRpgExercises.getExercisePageSize?.() || window.FitnessRpgExercises.exercisePageSize || 9;
  const maxPage = Math.max(0, Math.ceil(allExercises.length / pageSize) - 1);
  const safePage = Math.max(0, Math.min(Number(page) || 0, maxPage));
  const start = safePage * pageSize;
  const exercises = allExercises.slice(start, start + pageSize);

  window.FitnessRpgExercises.currentCategoryId = categoryId;
  window.FitnessRpgExercises.currentExercisePage = safePage;

  const color = category?.color || "#f0b84f";

  container.innerHTML = `
    <section class="exercise-category-detail-page" style="--category-color:${color}">
      ${window.FitnessRpgExercises.exerciseSearchPanelHtml()}

      <div id="exerciseLibraryDefaultContent">
        <header class="subpage-header v3-exercise-header exercise-category-hero">
          <div class="exercise-category-hero-copy">
            <span class="exercise-category-hero-icon">${category?.icon || "⚔️"}</span>
            <div>
              <p class="eyebrow">Entraînement libre</p>
              <h2>${window.FitnessRpgExercises.escapeHtml(category?.title || "Catégorie")}</h2>
              <p class="muted">${window.FitnessRpgExercises.escapeHtml(category?.description || "")}</p>
            </div>
          </div>

          <div class="exercise-category-hero-actions">
            <span>${allExercises.length} exercice${allExercises.length > 1 ? "s" : ""}</span>
            <button id="backToExerciseCategoriesBtn" class="ghost-btn" type="button">
              ← Catégories
            </button>
          </div>
        </header>

        <div class="exercise-card-grid v3-grid-3x3">
          ${exercises.map((exercise) => window.FitnessRpgExercises.exerciseCardHtml(exercise)).join("")}
        </div>

        ${
          maxPage > 0
            ? `
              <div class="exercise-carousel-controls card">
                <button class="ghost-btn exercise-page-btn" type="button" data-delta="-1" ${safePage <= 0 ? "disabled" : ""}>←</button>
                <span>Page ${safePage + 1} sur ${maxPage + 1}</span>
                <button class="ghost-btn exercise-page-btn" type="button" data-delta="1" ${safePage >= maxPage ? "disabled" : ""}>→</button>
              </div>
            `
            : ""
        }
      </div>
    </section>
  `;

  window.FitnessRpgExercises.renderExerciseSearchResults(
    window.FitnessRpgExercises.searchQuery,
    window.FitnessRpgExercises.currentSearchPage
  );
};

window.FitnessRpgExercises.exerciseCardHtml = function exerciseCardHtml(exercise, options = {}) {
  if (!exercise) return "";

  const item = options.item || {};
  const isProgramCard = options.mode === "program";
  const exerciseId = exercise.id || item.exerciseId || "";
  const exerciseKey = options.exerciseKey || "";

  const title = window.FitnessRpgExercises.escapeHtml(
    exercise.title || item.exerciseId || "Exercice"
  );
  const phase = window.FitnessRpgExercises.escapeHtml(item.phase || "");
  const stat = window.FitnessRpgExercises.escapeHtml(exercise.stat || "");
  const guide = window.FitnessRpgExerciseGuide?.getGuide(exercise);
  const description = window.FitnessRpgExercises.escapeHtml(guide ? guide.steps.map(step => step.replace(/[.]+$/, "")).join(". ") + "." : (exercise.description || ""));
  const amount = isProgramCard ? item.amount : exercise.defaultValue;
  const unit = isProgramCard ? item.unit : exercise.unit;
  const safeAmount = window.FitnessRpgExercises.escapeHtml(amount ?? "");
  const safeUnit = window.FitnessRpgExercises.escapeHtml(unit || "");
  const safeExerciseId = window.FitnessRpgExercises.escapeHtml(exerciseId);
  const safeExerciseKey = window.FitnessRpgExercises.escapeHtml(exerciseKey);
  const isFavorite = window.FitnessRpgState?.getFavoriteExerciseIds?.().includes(exerciseId) || false;

  const image = window.FitnessRpgExercises.getSafeExerciseImage(exercise);
  const color = window.FitnessRpgExercises.getCategoryColor(exercise.categoryId);
  const icon = window.FitnessRpgExercises.getCategoryIcon(exercise.categoryId);
  const category = window.FitnessRpgExercises.getCategory(exercise.categoryId);

  const articleClasses = [
    "exercise-card",
    "v3-exercise-card",
    isProgramCard ? "program-session-exercise" : "",
    isProgramCard ? "v3-program-exercise-card" : "",
    options.done ? "done" : ""
  ].filter(Boolean).join(" ");

  const imageClasses = [
    "exercise-image-button",
    "v3-exercise-image-button",
    isProgramCard ? "v3-program-exercise-image" : ""
  ].filter(Boolean).join(" ");

  const distanceField = !isProgramCard && exercise.hasDistance
    ? `
      <label class="distance-inline-label exercise-top-input">
        <span>Distance</span>
        <div><input class="exercise-distance-input" data-exercise-id="${safeExerciseId}" type="number" min="0" step="0.1" value="0"><small>km</small></div>
      </label>
    `
    : "";

  const amountControl = !isProgramCard
    ? `
      <label class="amount-inline-label exercise-top-input">
        <span>Objectif</span>
        <div><input class="exercise-amount-input" data-exercise-id="${safeExerciseId}" type="number" min="${Number(exercise.min || 1)}" step="${Number(exercise.step || 1)}" value="${Number(exercise.defaultValue || exercise.min || 1)}"><small>${window.FitnessRpgExercises.shortUnit(exercise.unit)}</small></div>
      </label>
    `
    : "";

  const timerButton = !isProgramCard && exercise.hasTimer
    ? `
      <button class="secondary-btn start-timer-btn" type="button" data-exercise-id="${safeExerciseId}" aria-label="Démarrer le timer" title="Démarrer le timer">
        <span class="exercise-action-icon" aria-hidden="true">⏱️</span>
        <span class="exercise-action-label">Timer</span>
      </button>
    `
    : "";

  const keyAttribute = safeExerciseKey
    ? ` data-exercise-key="${safeExerciseKey}"`
    : "";

  const guideAttributes = isProgramCard
    ? `data-guide-target="${safeAmount} ${safeUnit}" data-guide-unit="${safeUnit}" data-guide-cue="${window.FitnessRpgExercises.escapeHtml(item.cue || "")}"`
    : "";
  const guideButton = `<button class="ghost-btn exercise-guide-button" type="button" data-exercise-id="${safeExerciseId}" ${guideAttributes}>Comment faire ?</button>`;

  if (isProgramCard) {
    const instruction = item.cue ? window.FitnessRpgExercises.escapeHtml(item.cue) : description;
    const instructionHtml = instruction
      ? `<p class="program-exercise-instruction">${instruction}</p>`
      : "";

    return `
      <article class="${articleClasses}" data-exercise-id="${safeExerciseId}" ${keyAttribute} style="--category-color:${color}">
        <div class="program-session-index">${Number(options.index || 0) + 1}</div>

        <button class="${imageClasses}" type="button" data-exercise-id="${safeExerciseId}" ${keyAttribute} ${guideAttributes} title="Voir l’explication">
          <img src="${image}" alt="${title}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=window.FitnessRpgExercises.getDefaultExerciseImage()">
        </button>

        <div class="exercise-card-body v3-program-exercise-body">
          <span class="program-exercise-phase">${phase || `${icon} Exercice`}</span>
          <h3>${title}</h3>
          <div class="program-exercise-target">
            <strong>${safeAmount}</strong>
            <span>${safeUnit}</span>
          </div>
          <p class="program-exercise-category">${icon} ${window.FitnessRpgExercises.escapeHtml(category?.title || "Exercice")}</p>
          ${instructionHtml}
          ${guideButton}
          ${options.actionsHtml ? `<div class="program-session-actions">${options.actionsHtml}</div>` : ""}
        </div>
      </article>
    `;
  }

  return `
    <article class="${articleClasses}" data-exercise-id="${safeExerciseId}" style="--category-color:${color}">
      <header class="exercise-card-heading">
        <button class="toggle-exercise-favorite-btn ghost-btn" type="button" data-exercise-id="${safeExerciseId}"
          aria-pressed="${isFavorite}"
          aria-label="${isFavorite ? "Retirer" : "Ajouter"} ${title} ${isFavorite ? "des" : "aux"} favoris"
          title="${isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}">
          <span aria-hidden="true">${isFavorite ? "★" : "☆"}</span>
        </button>
        <span class="exercise-card-category">${icon} ${window.FitnessRpgExercises.escapeHtml(category?.title || "Exercice")}</span>
        <h3 class="v3-exercise-title">${title}</h3>
      </header>

      <button class="${imageClasses}" type="button" data-exercise-id="${safeExerciseId}" title="Voir l’explication">
        <img src="${image}" alt="${title}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=window.FitnessRpgExercises.getDefaultExerciseImage()">
      </button>

      <div class="exercise-card-body">
        <p class="exercise-stat">${stat || "Entraînement"}</p>
        ${guideButton}
        <div class="exercise-top-controls">${amountControl}${distanceField}</div>
        <div class="exercise-control-row">
          ${timerButton}
          <button class="primary-btn validate-exercise-btn" type="button" data-exercise-id="${safeExerciseId}" aria-label="Valider l’exercice" title="Valider l’exercice">
            <span class="exercise-action-icon" aria-hidden="true">✅</span>
            <span class="exercise-action-label">Valider</span>
          </button>
        </div>
      </div>
    </article>
  `;
};

// ============================================================
// V3 - Mini-fiche exercice utilisée dans les programmes
// ============================================================
window.FitnessRpgExercises.shortUnit = function shortUnit(unit) {
  if (unit === "répétitions") return "rép.";
  if (unit === "repetitions") return "rép.";
  if (unit === "sec") return "sec";
  if (unit === "secondes") return "sec";
  if (unit === "min") return "min";
  if (unit === "minutes") return "min";
  return unit || "";
};

window.FitnessRpgExercises.openExerciseDetails = function openExerciseDetails(exerciseId, context = {}) {
  const exercise = window.FitnessRpgExercises.getExercise?.(exerciseId);

  if (!exercise) {
    window.FitnessRpgRender?.showModal?.({
      icon: "⚠️",
      title: "Exercice introuvable",
      message: "Impossible de trouver cet exercice.",
      okText: "Compris"
    });
    return;
  }

  const variants = Array.isArray(exercise.difficultyVariants)
    ? ["", "Variantes de difficulté :", ...exercise.difficultyVariants.map((variant) => `${variant.label || `Version ${variant.version}`} : ${variant.description}`)]
    : [];

  const adaptation = window.FitnessRpgExerciseAdaptation?.describeExercise(
    exercise, window.FitnessRpgState?.getSportProfile?.()
  ) || [];

  const guide = window.FitnessRpgExerciseGuide?.getGuide(exercise, context.unit || exercise.unit);
  if (guide) {
    const sections = [
      ...(guide.plainName ? [{ text: guide.plainName }] : []),
      ...(context.target ? [{ title: "Objectif de cette séance", text: context.target }] : []),
      ...(context.cue ? [{ title: "Consigne spécifique à la séance", text: context.cue }] : []),
      { title: "Position de départ", text: guide.position },
      { title: "Comment faire ?", steps: guide.steps },
      ...(guide.reference ? [{ title: "Consigne détaillée", text: guide.reference }] : []),
      { title: "Respiration", text: guide.breath },
      { title: "Comment compter ?", text: guide.count },
      { title: "À éviter", text: guide.avoid },
      { title: "Sécurité", text: "Reste dans une amplitude confortable. Arrête si tu ressens une douleur ou un malaise ; choisis une variante adaptée si nécessaire." },
      ...(exercise.coachTip ? [{ title: "Conseil du coach", text: exercise.coachTip }] : []),
      ...(Array.isArray(exercise.difficultyVariants) && exercise.difficultyVariants.length
        ? [{ title: "Variantes", lines: exercise.difficultyVariants.map(v => `${v.label || `Version ${v.version}`} : ${v.description}`) }] : []),
      ...(adaptation.length ? [{ title: "Adaptation à ton profil", lines: adaptation }] : []),
      ...(!context.target && exercise.defaultValue && exercise.unit
        ? [{ title: "Objectif proposé dans la bibliothèque", text: `${exercise.defaultValue} ${exercise.unit}` }] : []),
      ...(exercise.hasTimer ? [{ text: "Le timer permet de suivre la durée." }] : []),
      ...(exercise.hasDistance ? [{ text: "Tu peux aussi noter la distance en kilomètres." }] : []),
      ...(!guide.reference && exercise.description ? [{ title: "Consigne de référence", text: exercise.description, collapsed: true }] : [])
    ];
    window.FitnessRpgRender?.showModal?.({
      icon: "📜", title: exercise.title || "Exercice", sections, okText: "Compris"
    });
    return;
  }

  const message = [
    exercise.description || exercise.shortDescription || "Aucune description détaillée pour cet exercice.",
    "",
    exercise.coachTip ? `Conseil : ${exercise.coachTip}` : "",
    exercise.defaultValue && exercise.unit
      ? `Valeur conseillée : ${exercise.defaultValue} ${exercise.unit}.`
      : "",
    exercise.hasTimer ? "Tu peux lancer le timer pour suivre la durée." : "",
    exercise.hasDistance ? "Tu peux aussi noter la distance en kilomètres." : "",
    ...variants,
    ...adaptation
  ].filter(Boolean);

  window.FitnessRpgRender?.showModal?.({
    icon: "📜",
    title: exercise.title || "Exercice",
    message,
    okText: "Compris"
  });
};

window.FitnessRpgExercises.closeExerciseDetails = function closeExerciseDetails() {
  window.FitnessRpgRender?.closeModal?.();
};

window.FitnessRpgExercises.programExerciseCardHtml = function programExerciseCardHtml(item, index, options = {}) {
  if (!item?.exerciseId) return "";

  const exercise = window.FitnessRpgExercises.getExercise(item.exerciseId);
  const safeExercise = exercise || {
    id: item.exerciseId,
    title: item.exerciseId,
    categoryId: "warmup",
    unit: item.unit,
    defaultValue: item.amount,
    min: 1,
    step: 1
  };

  return window.FitnessRpgExercises.exerciseCardHtml(safeExercise, {
    mode: "program",
    item,
    index,
    done: Boolean(options.done),
    actionsHtml: options.actionsHtml || "",
    exerciseKey: options.exerciseKey || `${index}-${item.exerciseId}`
  });
};

// ============================================================
// Validation d’exercice
// ============================================================

window.FitnessRpgExercises.validateExercise = function validateExercise(exerciseId, options = {}) {
  if (window.FitnessRpgRender?.peekWorkoutSummary?.()) return;
  const exercise = window.FitnessRpgExercises.getExercise(exerciseId);

  if (!exercise) {
     window.FitnessRpgRender?.showModal?.({
    icon: "⚠️",
    title: "Exercice introuvable",
    message: "Impossible de trouver cet exercice dans le grimoire."
  });
    return;
  }

  if (!window.FitnessRpgState?.hasProfile?.()) {
    window.FitnessRpgRender?.showModal?.({
      icon: "🧙",
      title: "Héros requis",
      message: "Crée d’abord ton héros avant de partir à l’entraînement.",
      okText: "Créer mon héros",
      onOk: () => {
        window.FitnessRpgNavigation?.openHeroSetup?.();
      }
    });
    window.FitnessRpgNavigation?.openHeroSetup?.();
    return;
  }

  const sourceCard = options.sourceElement?.closest?.(".exercise-card") || null;
  const hasStoredAmount = Object.prototype.hasOwnProperty.call(options, "amount");
  const storedAmount = window.FitnessRpgExercises.parseInputNumber(options.amount);
  const amount = hasStoredAmount
    ? storedAmount
    : window.FitnessRpgExercises.getAmountValue(exerciseId, sourceCard || document);

  if (!Number.isFinite(amount) || amount < Number(exercise.min || 1)) {
   window.FitnessRpgRender?.showModal?.({
      icon: "📏",
      title: "Valeur trop basse",
      message: `Entre une valeur d’au moins ${exercise.min} ${exercise.unit}.`
    });
    return;
  }

  const hasStoredDistance = Object.prototype.hasOwnProperty.call(options, "distanceKm");
  const storedDistance = window.FitnessRpgExercises.parseInputNumber(options.distanceKm);
  const distanceKm = exercise.hasDistance
    ? (
        hasStoredDistance
          ? (Number.isFinite(storedDistance) && storedDistance >= 0 ? storedDistance : null)
          : window.FitnessRpgExercises.getDistanceValue(exerciseId, sourceCard || document)
      )
    : null;

  const xp = window.FitnessRpgProgress?.calculateExerciseXp
    ? window.FitnessRpgProgress.calculateExerciseXp(exercise, amount)
    : Math.max(1, Math.round(amount * Number(exercise.xpPerUnit || 1)));

  const category = window.FitnessRpgExercises.getExerciseCategory(exercise);
  const badgeIdsBefore = window.FitnessRpgRender?.captureBadgeIds?.() || [];
  const levelBefore = window.FitnessRpgRender?.getLevelSnapshot?.();

  const entry = window.FitnessRpgState?.addTrainingEntry?.({
    id: options.sessionId,
    type: "exercise",
    categoryId: exercise.categoryId,
    categoryTitle: category?.title || "Exercice",
    sportId: exercise.categoryId,
    sportTitle: category?.title || "Exercice",
    exerciseId: exercise.id,
    ...(["weight-optional", "hero-optional"].includes(options.planningSource) && { planningSource: options.planningSource }),
    title: exercise.title,
    amount,
    unit: exercise.unit,
    distanceKm,
    xp
  }, {
    journalText: `${exercise.title} validé : ${amount} ${exercise.unit}${window.FitnessRpgExercises.formatDistance(distanceKm)}.`
  });

  if (!entry) return;

  window.FitnessRpgState?.setPose?.(exercise.pose || "victory");

  const coachId = window.FitnessRpgState?.getCoachId?.();
  const message = window.FitnessRpgData?.getCoachMessage
    ? window.FitnessRpgData.getCoachMessage(coachId, "complete", exercise.id)
    : "Exercice validé.";

  const coachMessage = document.querySelector("#coachMessage");
  if (coachMessage) {
    coachMessage.textContent = `${message} +${xp} XP.`;
  }

  window.FitnessRpgProgress?.checkBadges?.();

  const newBadges = window.FitnessRpgRender?.getNewBadgeRewards?.(badgeIdsBefore) || [];
  const rewards = newBadges.map((badge) => ({
    icon: badge.icon || "🏅",
    text: `Badge débloqué : ${badge.title}`
  }));
  if (entry.gold) rewards.push({ icon: "🪙", text: `+${entry.gold} PO · Première séance libre du jour` });

  window.FitnessRpgRender?.queueWorkoutSummary?.({
    type: "exercise",
    icon: category?.icon || "⚔️",
    eyebrow: "Exercice accompli",
    title: exercise.title,
    subtitle: category?.title || "Exercice libre",
    durationSeconds: options.durationSeconds,
    xp,
    items: [{
      icon: category?.icon || "✓",
      phase: category?.title || "Exercice",
      title: exercise.title,
      amount,
      unit: exercise.unit,
      distanceKm
    }],
    rewards,
    coachMessage: `${message} +${xp} XP.`,
    levelBefore,
    levelAfter: window.FitnessRpgRender?.getLevelSnapshot?.()
  });

  window.FitnessRpgRender?.renderAll?.();
};

// ============================================================
// Timer
// ============================================================

window.FitnessRpgExercises.amountToSeconds = function amountToSeconds(exercise, amount) {
  const value = Number(amount || 0);

  if (!Number.isFinite(value) || value <= 0) return 0;

  if (exercise.unit === "sec") return Math.round(value);
  if (exercise.unit === "min") return Math.round(value * 60);

  return 0;
};

window.FitnessRpgExercises.formatTime = function formatTime(seconds) {
  const safeSeconds = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(safeSeconds / 60);
  const rest = safeSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
};

window.FitnessRpgExercises.getTimerPoseForExercise = function getTimerPoseForExercise(exercise) {
  const categoryId = String(exercise?.categoryId || "").toLowerCase();
  const pose = String(exercise?.pose || "").toLowerCase();

  if (categoryId === "bike" || pose === "bike") return "bike";
  if (categoryId === "walk" || pose === "walk") return "walk";
  if (categoryId === "warmup" || pose === "warmup") return "warmup";

  if (
    categoryId === "mobility" ||
    categoryId === "stretch" ||
    pose === "stretch"
  ) {
    return "stretch";
  }

  if (
    categoryId === "strength" ||
    categoryId === "core" ||
    categoryId === "arms" ||
    pose === "core" ||
    pose === "squats"
  ) {
    return "core";
  }

  return "motivate";
};

window.FitnessRpgExercises.getTimerCoachMessage = function getTimerCoachMessage(exercise) {
  const pose = window.FitnessRpgExercises.getTimerPoseForExercise(exercise);

  const messages = {
    bike: [
      "Trouve ton rythme. Les roues aiment la régularité.",
      "Pédale souple, respire propre, avance sans te cramer."
    ],
    walk: [
      "Chaque pas compte. Garde une allure confortable.",
      "Avance tranquille, mais avance vraiment."
    ],
    warmup: [
      "On réveille le corps doucement. Pas de charge héroïque à froid.",
      "Prépare les articulations, la quête commence proprement."
    ],
    stretch: [
      "Respire lentement. L’étirement doit rester doux.",
      "On allonge, on relâche, on ne force pas."
    ],
    core: [
      "Reste solide. La qualité vaut plus que la quantité.",
      "Tiens proprement. Le héros construit ses fondations."
    ],
    motivate: [
      "C’est parti. Reste concentré jusqu’au signal final.",
      "Un geste après l’autre. La quête avance."
    ]
  };

  const list = messages[pose] || messages.motivate;
  return list[Math.floor(Math.random() * list.length)];
};

window.FitnessRpgExercises.updateTimerCoach = function updateTimerCoach(exercise) {
  const overlay = document.querySelector("#exerciseTimerOverlay");
  if (!overlay || !exercise) return;

  const coachId = window.FitnessRpgState?.getCoachId?.() || "korvan";
  const pose = window.FitnessRpgExercises.getTimerPoseForExercise(exercise);
  const image = window.FitnessRpgData?.getCoachImage?.(coachId, pose);

  const img = overlay.querySelector("#timerCoachImage");
  const name = overlay.querySelector("#timerCoachName");
  const message = overlay.querySelector("#timerCoachMessage");

  const coach = window.FitnessRpgData?.getCoach?.(coachId);

  if (img && image) {
    img.src = image;
    img.alt = coach?.fullName || "Coach";
  }

  if (name) {
    name.textContent = coach?.fullName || "Coach";
  }

  if (message) {
    message.textContent = window.FitnessRpgExercises.getTimerCoachMessage(exercise);
  }
};

window.FitnessRpgExercises.ensureTimerOverlay = function ensureTimerOverlay() {
  let overlay = document.querySelector("#exerciseTimerOverlay");

  if (overlay) return overlay;

  overlay = document.createElement("div");
  overlay.id = "exerciseTimerOverlay";
  overlay.className = "timer-overlay hidden";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "timerExerciseTitle");

  overlay.innerHTML = `
    <section class="timer-card card timer-card-with-coach">
      <aside class="timer-coach-panel">
        <img id="timerCoachImage" src="" alt="Coach">
        <p id="timerCoachName" class="eyebrow">Coach</p>
        <p id="timerCoachMessage">Prépare-toi.</p>
      </aside>

      <section class="timer-main-panel">
        <p id="timerStatusText" class="timer-status-text">Préparation</p>
        <h2 id="timerExerciseTitle">Timer</h2>
        <p id="timerContextText" class="timer-context-text"></p>
        <p id="timerTimeText" aria-live="polite">00:00</p>

        <div class="timer-actions">
          <button id="timerStopButton" class="ghost-btn" type="button">Arrêter</button>
          <button id="timerPauseButton" class="secondary-btn" type="button">Pause</button>
          <button id="timerValidateButton" class="primary-btn" type="button">Valider l’exercice</button>
        </div>
      </section>
    </section>
  `;

  overlay.querySelector("#timerStopButton").onclick = () => {
    window.FitnessRpgExercises.stopTimer();
  };

  overlay.querySelector("#timerPauseButton").onclick = () => {
    window.FitnessRpgExercises.toggleTimerPause();
  };

  overlay.querySelector("#timerValidateButton").onclick = () => {
    window.FitnessRpgExercises.validateActiveTimer();
  };

  document.body.appendChild(overlay);

  return overlay;
};

window.FitnessRpgExercises.getTimerContextLabel = function getTimerContextLabel(timerSession) {
  const kind = timerSession?.context?.kind || "free";

  if (kind === "program") return "Séance de programme";
  if (kind === "custom") return "Programme personnalisé guidé";
  return "Exercice libre";
};

window.FitnessRpgExercises.getTimerRemainingSeconds = function getTimerRemainingSeconds(
  timerSession,
  now = Date.now()
) {
  if (!timerSession) return 0;

  if (timerSession.phase === "countdown") {
    return Math.max(
      0,
      Math.ceil((Number(timerSession.countdownEndsAt || 0) - now) / 1000)
    );
  }

  if (timerSession.phase === "running") {
    return Math.max(
      0,
      Math.ceil((Number(timerSession.endsAt || 0) - now) / 1000)
    );
  }

  if (timerSession.phase === "paused") {
    return Math.max(0, Math.round(Number(timerSession.remainingSeconds) || 0));
  }

  return 0;
};

window.FitnessRpgExercises.clearTimerIntervals = function clearTimerIntervals() {
  if (window.FitnessRpgExercises.countdownTimer) {
    window.clearInterval(window.FitnessRpgExercises.countdownTimer);
  }

  if (window.FitnessRpgExercises.activeTimer) {
    window.clearInterval(window.FitnessRpgExercises.activeTimer);
  }

  window.FitnessRpgExercises.countdownTimer = null;
  window.FitnessRpgExercises.activeTimer = null;
};

window.FitnessRpgExercises.renderTimerSession = function renderTimerSession(timerSession) {
  if (!timerSession) return;

  const overlay = window.FitnessRpgExercises.ensureTimerOverlay();
  const title = overlay.querySelector("#timerExerciseTitle");
  const contextText = overlay.querySelector("#timerContextText");
  const timeText = overlay.querySelector("#timerTimeText");
  const statusText = overlay.querySelector("#timerStatusText");
  const pauseButton = overlay.querySelector("#timerPauseButton");
  const validateButton = overlay.querySelector("#timerValidateButton");
  const now = Date.now();
  const remainingSeconds = window.FitnessRpgExercises.getTimerRemainingSeconds(
    timerSession,
    now
  );

  window.FitnessRpgExercises.timerExerciseId = timerSession.exerciseId;
  window.FitnessRpgExercises.remainingSeconds = remainingSeconds;

  title.textContent = timerSession.title || "Timer";
  contextText.textContent = window.FitnessRpgExercises.getTimerContextLabel(timerSession);

  if (timerSession.phase === "countdown") {
    const countdownValue = Math.max(1, remainingSeconds);
    statusText.textContent = "Départ dans";
    timeText.textContent = String(countdownValue);
    pauseButton.textContent = "Patiente…";
    pauseButton.disabled = true;
    validateButton.textContent = "Valider l’exercice";

    if (window.FitnessRpgExercises.lastCountdownValue !== countdownValue) {
      window.FitnessRpgExercises.lastCountdownValue = countdownValue;
      window.FitnessRpgMedia?.playTimerCountdownBeep?.();
    }
  } else if (timerSession.phase === "running") {
    statusText.textContent = "En cours";
    timeText.textContent = window.FitnessRpgExercises.formatTime(remainingSeconds);
    pauseButton.textContent = "Pause";
    pauseButton.disabled = false;
    validateButton.textContent = "Valider l’exercice";
  } else if (timerSession.phase === "paused") {
    statusText.textContent = "En pause";
    timeText.textContent = window.FitnessRpgExercises.formatTime(remainingSeconds);
    pauseButton.textContent = "Reprendre";
    pauseButton.disabled = false;
    validateButton.textContent = "Valider l’exercice";
  } else {
    statusText.textContent = "Temps terminé";
    timeText.textContent = "00:00";
    pauseButton.textContent = "Terminé";
    pauseButton.disabled = true;
    validateButton.textContent = "Temps terminé · Valider";
  }

  if (timerSession.context?.kind === "custom") {
    window.FitnessRpgExercises.customStepRemainingSeconds = remainingSeconds;
    window.FitnessRpgExercises.updateCustomStepTimerText();

    const startButton = document.querySelector(".start-custom-step-timer-btn");
    if (startButton && timerSession.phase === "finished") {
      startButton.textContent = "Temps terminé";
    }
  }
};

window.FitnessRpgExercises.finishTimerSession = function finishTimerSession(timerSession) {
  if (!timerSession || timerSession.phase === "finished") return;

  timerSession.phase = "finished";
  timerSession.remainingSeconds = 0;
  timerSession.countdownEndsAt = null;
  timerSession.endsAt = null;

  if (!timerSession.endSoundPlayed) {
    timerSession.endSoundPlayed = true;
    window.FitnessRpgMedia?.playTimerEndSound?.();
  }

  window.FitnessRpgState?.setActiveTimerSession?.(timerSession);
  window.FitnessRpgExercises.clearTimerIntervals();
  window.FitnessRpgExercises.renderTimerSession(timerSession);
};

window.FitnessRpgExercises.syncActiveTimer = function syncActiveTimer() {
  const timerSession = window.FitnessRpgState?.getActiveTimerSession?.();

  if (!timerSession) {
    window.FitnessRpgExercises.clearTimerIntervals();
    document.querySelector("#exerciseTimerOverlay")?.classList.add("hidden");
    return;
  }

  const now = Date.now();

  if (timerSession.phase === "countdown") {
    const countdownEndsAt = Number(timerSession.countdownEndsAt || 0);

    if (countdownEndsAt <= now) {
      timerSession.phase = "running";
      timerSession.countdownEndsAt = null;
      timerSession.endsAt = countdownEndsAt + Number(timerSession.durationSeconds) * 1000;
      timerSession.remainingSeconds = window.FitnessRpgExercises.getTimerRemainingSeconds(
        timerSession,
        now
      );

      if (timerSession.remainingSeconds > 0 && !timerSession.startSoundPlayed) {
        timerSession.startSoundPlayed = true;
        window.FitnessRpgMedia?.playTimerStartSound?.();
      }

      window.FitnessRpgState?.setActiveTimerSession?.(timerSession);
    }
  }

  if (
    timerSession.phase === "running"
    && window.FitnessRpgExercises.getTimerRemainingSeconds(timerSession, now) <= 0
  ) {
    window.FitnessRpgExercises.finishTimerSession(timerSession);
    return;
  }

  window.FitnessRpgExercises.renderTimerSession(timerSession);
};

window.FitnessRpgExercises.startTimerLoop = function startTimerLoop() {
  window.FitnessRpgExercises.clearTimerIntervals();
  window.FitnessRpgExercises.syncActiveTimer();

  const timerSession = window.FitnessRpgState?.getActiveTimerSession?.();
  if (
    !timerSession
    || !["countdown", "running"].includes(timerSession.phase)
  ) {
    return;
  }

  window.FitnessRpgExercises.activeTimer = window.setInterval(() => {
    window.FitnessRpgExercises.syncActiveTimer();
  }, 250);
};

window.FitnessRpgExercises.showTimerSession = function showTimerSession(timerSession) {
  const exercise = window.FitnessRpgExercises.getExercise(timerSession?.exerciseId);

  if (!timerSession || !exercise) {
    window.FitnessRpgState?.clearActiveTimerSession?.();
    return false;
  }

  const overlay = window.FitnessRpgExercises.ensureTimerOverlay();
  window.FitnessRpgExercises.lastCountdownValue = null;
  window.FitnessRpgExercises.updateTimerCoach(exercise);
  overlay.classList.remove("hidden");
  window.FitnessRpgExercises.renderTimerSession(timerSession);
  window.FitnessRpgExercises.startTimerLoop();

  return true;
};

window.FitnessRpgExercises.runTimer = function runTimer(options = {}) {
  const exercise = options.exercise;
  const seconds = Math.round(Number(options.seconds || 0));
  const titleText = options.title || exercise?.title || "Timer";
  const context = options.context && typeof options.context === "object"
    ? options.context
    : { kind: "free" };

  if (!exercise || seconds <= 0) {
    window.FitnessRpgRender?.showModal?.({
      icon: "⏱️",
      title: "Timer indisponible",
      message: [
        "Cet exercice n’a pas de durée exploitable pour le timer.",
        "Tu peux quand même le valider avec le bouton ✅ après l’avoir réalisé."
      ],
      okText: "Compris"
    });
    return;
  }

  const savedTimer = window.FitnessRpgState?.getActiveTimerSession?.();
  const isSameTimer = savedTimer?.exerciseId === exercise.id
    && savedTimer.durationSeconds === seconds
    && ["kind", "programId", "sessionId", "exerciseKey", "stepIndex", "amount", "distanceKm", "planningSource"]
      .every((field) => (savedTimer.context?.[field] ?? null) === (context[field] ?? null));
  if (isSameTimer && document.querySelector("#exerciseTimerOverlay")?.classList.contains("hidden")) {
    window.FitnessRpgExercises.showTimerSession(savedTimer);
    return;
  }

  window.FitnessRpgExercises.stopTimer();

  const now = Date.now();
  const profileId = window.FitnessRpgState?.getProfile?.()?.id || null;
  const timerSession = {
    id: window.FitnessRpgState?.createId?.("timer") || `timer-${now}`,
    profileId,
    exerciseId: exercise.id,
    title: titleText,
    durationSeconds: seconds,
    phase: "countdown",
    countdownEndsAt: now + 5000,
    endsAt: null,
    remainingSeconds: seconds,
    context,
    startSoundPlayed: false,
    endSoundPlayed: false,
    createdAt: new Date(now).toISOString(),
    updatedAt: new Date(now).toISOString()
  };

  window.FitnessRpgState?.setActiveTimerSession?.(timerSession);
  window.FitnessRpgExercises.showTimerSession(timerSession);
};

window.FitnessRpgExercises.openTimer = function openTimer(exerciseId, options = {}) {
  const exercise = window.FitnessRpgExercises.getExercise(exerciseId);

  if (!exercise) return;

  const sourceCard = options.sourceElement?.closest?.(".exercise-card") || null;
  const amount = window.FitnessRpgExercises.getAmountValue(exerciseId, sourceCard || document);
  const distanceKm = exercise.hasDistance
    ? window.FitnessRpgExercises.getDistanceValue(exerciseId, sourceCard || document)
    : null;
  const seconds = window.FitnessRpgExercises.amountToSeconds(exercise, amount);

  window.FitnessRpgExercises.runTimer({
    exercise,
    seconds,
    title: exercise.title,
    context: {
      kind: "free",
      amount,
      distanceKm
    }
  });
};

window.FitnessRpgExercises.toggleTimerPause = function toggleTimerPause() {
  const timerSession = window.FitnessRpgState?.getActiveTimerSession?.();
  if (!timerSession) return;

  if (timerSession.phase === "running") {
    timerSession.remainingSeconds = window.FitnessRpgExercises.getTimerRemainingSeconds(
      timerSession
    );

    if (timerSession.remainingSeconds <= 0) {
      window.FitnessRpgExercises.finishTimerSession(timerSession);
      return;
    }

    timerSession.phase = "paused";
    timerSession.endsAt = null;
    window.FitnessRpgState?.setActiveTimerSession?.(timerSession);
    window.FitnessRpgExercises.clearTimerIntervals();
    window.FitnessRpgExercises.renderTimerSession(timerSession);
    return;
  }

  if (timerSession.phase === "paused") {
    const remainingSeconds = Math.max(
      1,
      Math.round(Number(timerSession.remainingSeconds) || 1)
    );

    timerSession.phase = "running";
    timerSession.endsAt = Date.now() + remainingSeconds * 1000;
    window.FitnessRpgState?.setActiveTimerSession?.(timerSession);
    window.FitnessRpgExercises.startTimerLoop();
  }
};

window.FitnessRpgExercises.getTimerElapsedSeconds = function getTimerElapsedSeconds(timerSession) {
  if (!timerSession) return null;

  const duration = Math.max(0, Number(timerSession.durationSeconds || 0));
  if (!duration) return null;
  if (timerSession.phase === "countdown") return 0;
  if (timerSession.phase === "finished") return duration;

  const remaining = window.FitnessRpgExercises.getTimerRemainingSeconds(timerSession);
  return Math.max(0, Math.min(duration, duration - remaining));
};

window.FitnessRpgExercises.validateActiveTimer = function validateActiveTimer() {
  const timerSession = window.FitnessRpgState?.getActiveTimerSession?.();
  if (!timerSession) return;

  const context = timerSession.context || { kind: "free" };
  const exerciseId = timerSession.exerciseId;
  const timerElapsedSeconds = window.FitnessRpgExercises.getTimerElapsedSeconds(timerSession);

  if (context.kind !== "free") window.FitnessRpgExercises.stopTimer();

  if (context.kind === "program") {
    window.FitnessRpgPrograms?.validateProgramExercise?.(
      exerciseId,
      context.exerciseKey || null
    );
    return;
  }

  if (context.kind === "custom") {
    window.FitnessRpgExercises.customProgramRun = {
      programId: context.programId,
      currentIndex: Number(context.stepIndex || 0),
      startedAt: context.runStartedAt || new Date().toISOString()
    };
    window.FitnessRpgExercises.validateCustomProgramStep();
    return;
  }

  window.FitnessRpgExercises.validateExercise(exerciseId, {
    amount: context.amount,
    distanceKm: context.distanceKm,
    durationSeconds: timerElapsedSeconds,
    planningSource: context.planningSource,
    sessionId: timerSession.id
  });
  window.FitnessRpgExercises.stopTimer();
};

window.FitnessRpgExercises.prepareTimerRestoreView = function prepareTimerRestoreView(timerSession) {
  const context = timerSession?.context || { kind: "free" };
  const exercise = window.FitnessRpgExercises.getExercise(timerSession?.exerciseId);

  if (!exercise) return false;

  if (context.kind === "program") {
    const activeSession = window.FitnessRpgState?.getActiveProgramSession?.();
    const sameProgram = activeSession && activeSession.programId === context.programId;
    const sameSession = !context.sessionId || activeSession?.id === context.sessionId;

    if (!sameProgram || !sameSession) return false;

    window.FitnessRpgPrograms?.resumeActiveProgramSession?.();
    return true;
  }

  if (context.kind === "custom") {
    const program = window.FitnessRpgState?.getCustomProgramById?.(context.programId);
    const stepIndex = Number(context.stepIndex || 0);

    if (!program || !program.exercises?.[stepIndex]) return false;

    window.FitnessRpgExercises.customProgramRun = {
      programId: context.programId,
      currentIndex: stepIndex,
      startedAt: context.runStartedAt || new Date().toISOString()
    };
    window.FitnessRpgState?.setPage?.("exercises");
    window.FitnessRpgRender?.renderAll?.();
    window.FitnessRpgExercises.renderCustomProgramGuided();
    return true;
  }

  window.FitnessRpgState?.setPage?.("exercises");
  window.FitnessRpgRender?.renderAll?.();

  if (exercise.categoryId) {
    window.FitnessRpgExercises.currentCategoryId = exercise.categoryId;
    window.FitnessRpgExercises.renderCategoryExercises(exercise.categoryId, 0);
  }

  return true;
};

window.FitnessRpgExercises.restoreActiveTimer = function restoreActiveTimer() {
  if (window.FitnessRpgExercises.timerRestoreDone) return;
  window.FitnessRpgExercises.timerRestoreDone = true;

  const timerSession = window.FitnessRpgState?.getActiveTimerSession?.();
  if (!timerSession) return;

  const contextReady = window.FitnessRpgExercises.prepareTimerRestoreView(timerSession);

  if (!contextReady) {
    window.FitnessRpgState?.clearActiveTimerSession?.();
    return;
  }

  window.FitnessRpgExercises.showTimerSession(timerSession);
};

window.FitnessRpgExercises.stopTimer = function stopTimer(options = {}) {
  const clearState = options.clearState !== false;
  const hideOverlay = options.hideOverlay !== false;

  window.FitnessRpgExercises.clearTimerIntervals();
  window.FitnessRpgExercises.lastCountdownValue = null;
  window.FitnessRpgExercises.remainingSeconds = 0;
  window.FitnessRpgExercises.timerExerciseId = null;

  if (clearState) {
    window.FitnessRpgState?.clearActiveTimerSession?.();
  }

  if (hideOverlay) {
    document.querySelector("#exerciseTimerOverlay")?.classList.add("hidden");
  }
};

// ============================================================
// Explication première fois
// ============================================================

window.FitnessRpgExercises.explainExercise = function explainExercise(exerciseId) {
  const exercise = window.FitnessRpgExercises.getExercise(exerciseId);

  if (!exercise) return;

  const key = `fitnessRpgV5Explained_${exerciseId}`;

  if (localStorage.getItem(key) === "true") return;

  localStorage.setItem(key, "true");

  const message = [
  `Objectif : ${exercise.stat}.`,
  `Valeur conseillée : ${exercise.defaultValue} ${exercise.unit}.`,
  exercise.hasDistance ? "Tu peux aussi noter la distance en kilomètres." : "",
  exercise.hasTimer ? "Tu peux lancer le timer pour suivre le temps." : ""
].filter(Boolean);

window.FitnessRpgRender?.showModal?.({
  icon: exercise.hasTimer ? "⏱️" : "⚔️",
  title: exercise.title,
  message,
  okText: "J’ai compris"
});
};

// ============================================================
// Images
// ============================================================

window.FitnessRpgExercises.openExerciseImage = function openExerciseImage(exerciseId) {
  const exercise = window.FitnessRpgExercises.getExercise(exerciseId);

  if (!exercise) return;

  const image = window.FitnessRpgExercises.resolveImage(exercise);

  if (window.FitnessRpgMedia?.openImageFullscreen) {
    window.FitnessRpgMedia.openImageFullscreen(image, exercise.title);
    return;
  }

  window.open(image, "_blank");
};

// ============================================================
// Clics
// ============================================================

window.FitnessRpgExercises.handleDocumentClick = function handleDocumentClick(event) {
  const target = event.target instanceof Element
    ? event.target
    : event.target?.parentElement;

  if (!target) return;

  // ============================================================
  // Programmes personnalisés
  // ============================================================

  const openBuilderButton = target.closest("#openCustomProgramBuilderBtn");

  if (openBuilderButton) {
    event.preventDefault();
    window.FitnessRpgExercises.renderCustomProgramBuilder();
    return;
  }

  const saveCustomProgramButton = target.closest("#saveCustomProgramBtn");

  if (saveCustomProgramButton) {
    event.preventDefault();
    window.FitnessRpgExercises.saveCustomProgramFromBuilder();
    return;
  }

  const openCustomProgramButton = target.closest(".open-custom-program-btn");

  if (openCustomProgramButton) {
    event.preventDefault();
    window.FitnessRpgExercises.renderCustomProgramDetail(
      openCustomProgramButton.dataset.programId
    );
    return;
  }

  const editCustomProgramButton = target.closest(".edit-custom-program-btn");

  if (editCustomProgramButton) {
    event.preventDefault();
    window.FitnessRpgExercises.renderCustomProgramBuilder(
      editCustomProgramButton.dataset.programId
    );
    return;
  }

  const deleteCustomProgramButton = target.closest(".delete-custom-program-btn");

  if (deleteCustomProgramButton) {
    event.preventDefault();

    const programId = deleteCustomProgramButton.dataset.programId;
    const program = window.FitnessRpgState?.getCustomProgramById?.(programId);

    if (!program) return;

    const confirmed = window.confirm(`Supprimer le programme "${program.title}" ?`);

    if (!confirmed) return;

    window.FitnessRpgState.deleteCustomProgram(programId);
    window.FitnessRpgExercises.renderCategories();
    return;
  }

  const validateCustomProgramButton = target.closest(".validate-custom-program-btn");

  if (validateCustomProgramButton) {
    event.preventDefault();
    window.FitnessRpgExercises.validateCustomProgram(
      validateCustomProgramButton.dataset.programId
    );
    return;
  }

    const startGuidedCustomProgramButton = target.closest(".start-custom-program-guided-btn");

  if (startGuidedCustomProgramButton) {
    event.preventDefault();
    window.FitnessRpgExercises.startCustomProgramGuided(
      startGuidedCustomProgramButton.dataset.programId
    );
    return;
  }

  const validateCustomStepButton = target.closest(".validate-custom-step-btn");

  if (validateCustomStepButton) {
    event.preventDefault();
    window.FitnessRpgExercises.validateCustomProgramStep();
    return;
  }

  const previousCustomStepButton = target.closest(".custom-step-prev-btn");

  if (previousCustomStepButton) {
    event.preventDefault();
    window.FitnessRpgExercises.previousCustomProgramStep();
    return;
  }

  const cancelCustomProgramRunButton = target.closest("#cancelCustomProgramRunBtn");

  if (cancelCustomProgramRunButton) {
    event.preventDefault();
    window.FitnessRpgExercises.cancelCustomProgramGuided();
    return;
  }

  const startCustomStepTimerButton = target.closest(".start-custom-step-timer-btn");

  if (startCustomStepTimerButton) {
    event.preventDefault();
    window.FitnessRpgExercises.startCustomStepTimer();
    return;
  }

  const stopCustomStepTimerButton = target.closest(".stop-custom-step-timer-btn");

  if (stopCustomStepTimerButton) {
    event.preventDefault();
    window.FitnessRpgExercises.stopCustomStepTimer();
    return;
  }

  // ============================================================
  // Catégories d'exercices
  // ============================================================

  const categoryButton = target.closest(".exercise-category-card, .v3-category-card");

  if (categoryButton) {
    event.preventDefault();

    const categoryId = categoryButton.dataset.categoryId;

    if (categoryId) {
      window.FitnessRpgExercises.renderCategoryExercises(categoryId, 0);
    }

    return;
  }

  const backButton = target.closest("#backToExerciseCategoriesBtn");

  if (backButton) {
    event.preventDefault();
    window.FitnessRpgExercises.currentCategoryId = null;
    window.FitnessRpgExercises.renderCategories();
    return;
  }

  // ============================================================
  // Modale explication exercice
  // ============================================================

  const imageButton = target.closest(
    ".exercise-image-button, .v3-exercise-image-button, .v3-program-exercise-image, .exercise-guide-button"
  );

  if (imageButton) {
    event.preventDefault();

    const exerciseId = imageButton.dataset.exerciseId;

    if (exerciseId) {
      window.FitnessRpgExercises.openExerciseDetails(exerciseId, { target: imageButton.dataset.guideTarget, unit: imageButton.dataset.guideUnit, cue: imageButton.dataset.guideCue });
    }

    return;
  }

  if (target.closest("#closeExerciseDetailButton")) {
    event.preventDefault();
    window.FitnessRpgExercises.closeExerciseDetails();
    return;
  }

  if (target.id === "exerciseDetailOverlay") {
    event.preventDefault();
    window.FitnessRpgExercises.closeExerciseDetails();
    return;
  }

  // ============================================================
  // Pagination exercices
  // ============================================================

  const pageButton = target.closest(".exercise-page-btn");

  if (pageButton) {
    event.preventDefault();

    const delta = Number(pageButton.dataset.delta || 0);
    const categoryId = window.FitnessRpgExercises.currentCategoryId;
    const page = Number(window.FitnessRpgExercises.currentExercisePage || 0) + delta;

    if (categoryId) {
      window.FitnessRpgExercises.renderCategoryExercises(categoryId, page);
    }

    return;
  }

  // ============================================================
  // Timer
  // ============================================================

  const timerButton = target.closest(".start-timer-btn");

  if (timerButton) {
    // Géré par app-navigation.js afin de ne déclencher le timer qu’une fois
    // et de conserver la carte exacte ayant fourni la valeur.
    return;
  }

  // ============================================================
  // Validation exercice simple
  // ============================================================

  const validateButton = target.closest(".validate-exercise-btn");

  if (validateButton) {
    // Géré par app-navigation.js. L’ancien double gestionnaire pouvait lire
    // un champ homonyme d’une autre carte et valider deux fois le même effort.
    return;
  }

  // ============================================================
  // Clic sur carte exercice
  // ============================================================

  const exerciseCard = target.closest(".exercise-card");

  if (exerciseCard && !target.closest("button, input, label")) {
    const exerciseId = exerciseCard.dataset.exerciseId;

    if (exerciseId) {
      window.FitnessRpgExercises.explainExercise(exerciseId);
    }

    return;
  }
};
// ============================================================
// Initialisation
// ============================================================

window.FitnessRpgExercises.handleTimerVisibilityChange = function handleTimerVisibilityChange() {
  if (document.visibilityState === "visible") {
    window.FitnessRpgExercises.syncActiveTimer();
  }
};

window.FitnessRpgExercises.init = function initExercises() {
  document.removeEventListener("click", window.FitnessRpgExercises.handleDocumentClick);
  document.addEventListener("click", window.FitnessRpgExercises.handleDocumentClick);

  document.removeEventListener(
    "visibilitychange",
    window.FitnessRpgExercises.handleTimerVisibilityChange
  );
  document.addEventListener(
    "visibilitychange",
    window.FitnessRpgExercises.handleTimerVisibilityChange
  );

  window.removeEventListener("pageshow", window.FitnessRpgExercises.syncActiveTimer);
  window.addEventListener("pageshow", window.FitnessRpgExercises.syncActiveTimer);

  window.setTimeout(() => {
    window.FitnessRpgExercises.restoreActiveTimer();
  }, 0);
};
  
