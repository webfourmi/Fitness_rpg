// ============================================================
// Fitness RPG - app-state.js
// Version V5-clean
// ------------------------------------------------------------
// Rôle de ce fichier :
// - gérer le profil utilisateur ;
// - gérer la sauvegarde locale ;
// - gérer le journal ;
// - gérer les entrées d’entraînement ;
// - gérer le poids ;
// - gérer la série de jours actifs ;
// - gérer l’objectif personnel.
//
// Règle importante :
// ce fichier ne modifie jamais le DOM.
// Il ne contient aucune version.
// ============================================================

window.FitnessRpgState = {
  profile: null,
  currentPage: "home",
  selectedCoachId: "korvan",
  selectedProgramId: null,
  selectedGoalId: "reprise-douce",
  currentPose: "idle",
  musicStatus: "Aucune musique choisie.",
  activeProgramSession: null,
  activeTimerSession: null
};

// ============================================================
// Raccourcis configuration
// ============================================================

window.FitnessRpgState.getConfig = function getConfig() {
  return window.FitnessRpgConfig || {};
};

window.FitnessRpgState.getKeys = function getKeys() {
  return window.FitnessRpgState.getConfig().storageKeys || {};
};

// ============================================================
// Dates
// ============================================================

window.FitnessRpgState.todayKey = function todayKey() {
  const d = new Date();

  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0")
  ].join("-");
};

window.FitnessRpgState.yesterdayKey = function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);

  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0")
  ].join("-");
};

window.FitnessRpgState.nowIso = function nowIso() {
  return new Date().toISOString();
};

window.FitnessRpgState.createId = function createId(prefix = "id") {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

// ============================================================
// Sauvegarde générique
// ============================================================

window.FitnessRpgState.readJson = function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

window.FitnessRpgState.writeJson = function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
};

window.FitnessRpgState.removeKey = function removeKey(key) {
  localStorage.removeItem(key);
};

// ============================================================
// Profil
// ============================================================

window.FitnessRpgState.createDefaultProfile = function createDefaultProfile(data = {}) {
  return {
    id: window.FitnessRpgState.createId("hero"),
    name: data.name?.trim() || "Héros",
    gender: data.gender || "homme",
    age: Number.isFinite(Number(data.age)) && Number(data.age) > 0 ? Number(data.age) : null,
    coachId: data.coachId || data.coach || "korvan",
    goalId: data.goalId || "reprise-douce",
    activeProgramId: data.activeProgramId || data.programId || null,

    totalXp: 0,
    streak: 0,
    lastActiveDate: null,

    completedByDate: {},
    journal: [],
    badges: [],
    customPrograms: [],
    favoriteExerciseIds: [],
    familiars: [],
    activeFamiliarId: null,
    familiarPassiveClaims: { lastDate: null, days: {} },
    familiarAffinity: {},
    familiarAffinityHistory: [],
    levelFamiliarRewards: {},

    createdAt: window.FitnessRpgState.nowIso(),
    updatedAt: window.FitnessRpgState.nowIso()
  };
};

window.FitnessRpgState.loadProfile = function loadProfile() {
  const keys = window.FitnessRpgState.getKeys();
  const profileKey = keys.profile || "fitnessRpgV5Profile";

  const storage = window.FitnessRpgCampStorage;
  const loaded = storage ? storage.read() : window.FitnessRpgState.readJson(profileKey, null);
  if (loaded?.camp !== undefined && window.FitnessRpgCamp && !window.FitnessRpgCamp.hasValidSave(loaded.camp))
    throw new Error("Campement non reconnu. Profil conservé.");

  if (loaded) {
    window.FitnessRpgState.profile = {
      ...window.FitnessRpgState.createDefaultProfile(),
      ...loaded,
      completedByDate: loaded.completedByDate || {},
      journal: Array.isArray(loaded.journal) ? loaded.journal : [],
      badges: Array.isArray(loaded.badges) ? loaded.badges : [],
      customPrograms: Array.isArray(loaded.customPrograms) ? loaded.customPrograms : [],
      favoriteExerciseIds: Array.isArray(loaded.favoriteExerciseIds)
        ? [...new Set(loaded.favoriteExerciseIds.filter((id) => typeof id === "string"))]
        : [],
      familiars: Array.isArray(loaded.familiars) ? loaded.familiars : [],
      activeFamiliarId: loaded.activeFamiliarId || null,
      familiarAffinity: loaded.familiarAffinity && typeof loaded.familiarAffinity === "object"
        ? loaded.familiarAffinity
        : {},
      familiarAffinityHistory: Array.isArray(loaded.familiarAffinityHistory)
        ? loaded.familiarAffinityHistory
        : [],
      levelFamiliarRewards: loaded.levelFamiliarRewards || {}
    };

    window.FitnessRpgState.selectedCoachId = window.FitnessRpgState.profile.coachId || "korvan";
    window.FitnessRpgState.selectedGoalId = window.FitnessRpgState.profile.goalId || "reprise-douce";
    window.FitnessRpgState.selectedProgramId = window.FitnessRpgState.profile.activeProgramId || null;
  } else {
    window.FitnessRpgState.profile = null;
  }

  return window.FitnessRpgState.profile;
};

window.FitnessRpgState.saveProfile = function saveProfile() {
  const keys = window.FitnessRpgState.getKeys();
  const profileKey = keys.profile || "fitnessRpgV5Profile";

  if (!window.FitnessRpgState.profile) return;

  const profile = window.FitnessRpgState.profile;
  const updatedAt = profile.updatedAt;
  profile.updatedAt = window.FitnessRpgState.nowIso();
  try {
    if (window.FitnessRpgCampStorage) window.FitnessRpgCampStorage.save(profile);
    else window.FitnessRpgState.writeJson(profileKey, profile);
  } catch (error) {
    profile.updatedAt = updatedAt;
    throw error;
  }
};

window.FitnessRpgState.hasProfile = function hasProfile() {
  return Boolean(window.FitnessRpgState.profile);
};

window.FitnessRpgState.getProfile = function getProfile() {
  return window.FitnessRpgState.profile;
};

// ============================================================
// Exercices favoris
// ============================================================

window.FitnessRpgState.getFavoriteExerciseIds = function getFavoriteExerciseIds() {
  const ids = window.FitnessRpgState.getProfile()?.favoriteExerciseIds;
  return Array.isArray(ids) ? [...new Set(ids.filter((id) => typeof id === "string"))] : [];
};

window.FitnessRpgState.toggleFavoriteExercise = function toggleFavoriteExercise(exerciseId) {
  const profile = window.FitnessRpgState.getProfile();
  if (!profile || !window.FitnessRpgData?.exercises?.some((exercise) => exercise.id === exerciseId)) {
    return null;
  }

  const ids = window.FitnessRpgState.getFavoriteExerciseIds();
  const isFavorite = !ids.includes(exerciseId);
  const previousIds = profile.favoriteExerciseIds;
  const previousUpdatedAt = profile.updatedAt;
  profile.favoriteExerciseIds = isFavorite
    ? [...ids, exerciseId]
    : ids.filter((id) => id !== exerciseId);

  try {
    window.FitnessRpgState.saveProfile();
  } catch (error) {
    if (previousIds === undefined) delete profile.favoriteExerciseIds;
    else profile.favoriteExerciseIds = previousIds;
    profile.updatedAt = previousUpdatedAt;
    throw error;
  }

  return isFavorite;
};

// ============================================================
// Programmes personnalisés
// ============================================================

window.FitnessRpgState.getCustomPrograms = function getCustomPrograms() {
  const profile = window.FitnessRpgState.getProfile?.();

  return Array.isArray(profile?.customPrograms)
    ? profile.customPrograms
    : [];
};

window.FitnessRpgState.getCustomProgramById = function getCustomProgramById(programId) {
  return window.FitnessRpgState
    .getCustomPrograms()
    .find((program) => program.id === programId) || null;
};

window.FitnessRpgState.saveCustomProgram = function saveCustomProgram(data = {}) {
  const profile = window.FitnessRpgState.getProfile?.();

  if (!profile) return null;

  const cleanTitle = String(data.title || "").trim();

  if (!cleanTitle) return null;

  const cleanExercises = Array.isArray(data.exercises)
    ? data.exercises
        .filter((item) => item?.exerciseId)
        .map((item, index) => ({
          phase: item.phase || `Étape ${index + 1}`,
          exerciseId: item.exerciseId,
          amount: Number(item.amount || 1),
          unit: item.unit || "répétitions"
        }))
    : [];

  if (!cleanExercises.length) return null;

  const currentPrograms = window.FitnessRpgState.getCustomPrograms();
  const programId = data.id || window.FitnessRpgState.createId("custom-program");

  const cleanProgram = {
    id: programId,
    title: cleanTitle,
    subtitle: String(data.subtitle || "Programme personnalisé").trim(),
    createdAt: data.createdAt || window.FitnessRpgState.nowIso(),
    updatedAt: window.FitnessRpgState.nowIso(),
    exercises: cleanExercises
  };

  const existingIndex = currentPrograms.findIndex((program) => program.id === programId);

  if (existingIndex >= 0) {
    currentPrograms[existingIndex] = cleanProgram;
  } else {
    currentPrograms.push(cleanProgram);
  }

  profile.customPrograms = currentPrograms;
  window.FitnessRpgState.saveProfile();

  return cleanProgram;
};

window.FitnessRpgState.deleteCustomProgram = function deleteCustomProgram(programId) {
  const profile = window.FitnessRpgState.getProfile?.();

  if (!profile) return false;

  const currentPrograms = window.FitnessRpgState.getCustomPrograms();
  const nextPrograms = currentPrograms.filter((program) => program.id !== programId);

  profile.customPrograms = nextPrograms;

  const activeTimer = window.FitnessRpgState.getActiveTimerSession?.();
  if (
    activeTimer?.context?.kind === "custom"
    && activeTimer.context.programId === programId
  ) {
    window.FitnessRpgState.clearActiveTimerSession?.();
  }

  window.FitnessRpgState.saveProfile();

  return nextPrograms.length !== currentPrograms.length;
};

window.FitnessRpgState.setProfile = function setProfile(profile) {
  window.FitnessRpgState.profile = profile;
  window.FitnessRpgState.saveProfile();
};

window.FitnessRpgState.createProfile = function createProfile(data = {}) {
  const profile = window.FitnessRpgState.createDefaultProfile(data);

  window.FitnessRpgState.profile = profile;
  window.FitnessRpgState.selectedCoachId = profile.coachId;
  window.FitnessRpgState.selectedGoalId = profile.goalId;
  window.FitnessRpgState.currentPage = "training";
  window.FitnessRpgState.currentPose = "welcome";

  window.FitnessRpgState.addJournalEntry({
    type: "profile",
    title: "Aventure commencée",
    text: `Aventure commencée avec ${profile.name}.`,
    xp: 0
  });

  window.FitnessRpgState.saveProfile();

  return profile;
};

window.FitnessRpgState.updateProfile = function updateProfile(data = {}) {
  if (!window.FitnessRpgState.profile) return null;

  window.FitnessRpgState.profile = {
    ...window.FitnessRpgState.profile,
    ...data,
    updatedAt: window.FitnessRpgState.nowIso()
  };

  if (data.coachId) window.FitnessRpgState.selectedCoachId = data.coachId;
  if (data.goalId) window.FitnessRpgState.selectedGoalId = data.goalId;

  window.FitnessRpgState.saveProfile();

  return window.FitnessRpgState.profile;
};

window.FitnessRpgState.clearProfile = function clearProfile() {
  const keys = window.FitnessRpgState.getKeys();
  const profileKey = keys.profile || "fitnessRpgV5Profile";

  if (window.FitnessRpgCampStorage) window.FitnessRpgCampStorage.clear();
  else window.FitnessRpgState.removeKey(profileKey);
  window.FitnessRpgState.profile = null;
  window.FitnessRpgState.currentPage = "home";
  window.FitnessRpgState.currentPose = "idle";
};

// ============================================================
// Coach et objectif
// ============================================================

window.FitnessRpgState.setCoach = function setCoach(coachId) {
  window.FitnessRpgState.selectedCoachId = coachId || "korvan";

  if (window.FitnessRpgState.profile) {
    window.FitnessRpgState.profile.coachId = window.FitnessRpgState.selectedCoachId;
    window.FitnessRpgState.saveProfile();
  }
};

window.FitnessRpgState.getCoachId = function getCoachId() {
  return window.FitnessRpgState.profile?.coachId || window.FitnessRpgState.selectedCoachId || "korvan";
};

window.FitnessRpgState.setGoal = function setGoal(goalId) {
  window.FitnessRpgState.selectedGoalId = goalId || "reprise-douce";

  if (window.FitnessRpgState.profile) {
    const profile = window.FitnessRpgState.profile;
    const changed = profile.goalId !== window.FitnessRpgState.selectedGoalId;
    profile.goalId = window.FitnessRpgState.selectedGoalId;
    if (changed && profile.planningMode === "personalized" && profile.heroPlanning) {
      const options = window.FitnessRpgGoalRules?.goalOptions(profile.goalId) || [];
      const focus = options.includes(profile.heroPlanning.focus) ? profile.heroPlanning.focus : options[0];
      if (focus && window.FitnessRpgHeroPlanning?.saveSettings(focus, window.FitnessRpgState.getSportProfile())) return;
    }
    window.FitnessRpgState.saveProfile();
  }
};

window.FitnessRpgState.getGoalId = function getGoalId() {
  return window.FitnessRpgState.profile?.goalId || window.FitnessRpgState.selectedGoalId || "reprise-douce";
};

window.FitnessRpgState.isGoalProgramComplete = function isGoalProgramComplete(programId) {
  const claims = window.FitnessRpgState.getProfile()?.camp?.claims;
  return claims?.[JSON.stringify(["campaign", programId])] === true
    || Boolean(window.FitnessRpgPrograms?.getProgramProgressDetails?.(programId)?.campaignComplete);
};

window.FitnessRpgState.getGoalPaths = function getGoalPaths(goalId = window.FitnessRpgState.getGoalId()) {
  const config = window.FitnessRpgConfig;
  const completed = new Map();
  return (config.goalPaths[goalId] || []).map(([name, ...ids]) => {
    const programs = ids.map(id => config.getProgramById(id)).filter(Boolean).map(program => {
      if (!completed.has(program.id)) completed.set(program.id, window.FitnessRpgState.isGoalProgramComplete(program.id));
      return { ...program, completed: completed.get(program.id) };
    });
    const nextIndex = programs.findLastIndex(program => program.completed) + 1;
    return { name, programs, nextIndex, next: programs[nextIndex] || null };
  });
};

window.FitnessRpgState.getRecommendedProgram = function getRecommendedProgram(goalId = window.FitnessRpgState.getGoalId()) {
  const paths = window.FitnessRpgState.getGoalPaths(goalId);
  const active = window.FitnessRpgState.getActiveProgramId();
  const pending = paths.filter(path => path.next);
  return pending.find(path => path.next.id === active)?.next
    || pending.sort((a, b) => b.nextIndex - a.nextIndex)[0]?.next
    || (paths.length ? null : window.FitnessRpgConfig.getRecommendedProgramForGoal(goalId));
};

// ============================================================
// XP et progression
// ============================================================

window.FitnessRpgState.addXp = function addXp(amount, source = "Progression", journalEntry = null) {
  const state = window.FitnessRpgState;
  const profile = state.profile;
  if (!profile) {
    return { oldLevel: 1, newLevel: 1, xp: 0 };
  }

  const xp = Math.max(0, Number(amount) || 0);
  if (xp <= 0) {
    const info = window.FitnessRpgConfig.levelInfo(profile.totalXp || 0);
    return { oldLevel: info.level, newLevel: info.level, xp: 0 };
  }

  const previous = {
    totalXp: profile.totalXp,
    camp: profile.camp,
    journal: profile.journal?.slice(),
    updatedAt: profile.updatedAt
  };
  const oldInfo = window.FitnessRpgConfig.levelInfo(previous.totalXp || 0);
  profile.totalXp = Number(previous.totalXp || 0) + xp;
  const newInfo = window.FitnessRpgConfig.levelInfo(profile.totalXp);
  const leveledUp = newInfo.level > oldInfo.level;
  let gold = 0;

  try {
    if (leveledUp) {
      gold = window.FitnessRpgCamp?.rewardLevels(profile, oldInfo.level, newInfo.level) || 0;
    }
    // La première sauvegarde contient ensemble les XP, la bourse et le dernier niveau récompensé.
    state.addJournalEntry(journalEntry || {
      type: "xp",
      title: source,
      text: `+${xp} XP · ${source}`,
      xp
    });
  } catch (error) {
    Object.assign(profile, previous);
    throw error;
  }

  if (leveledUp) {
    state.currentPose = "levelup";
    const rewards = window.FitnessRpgProgress?.awardFamiliarsForLevelRange?.(
      oldInfo.level,
      newInfo.level
    ) || [];

    const familiarNames = rewards
      .filter((reward) => reward && reward.familiarName)
      .map((reward) => reward.familiarName);
    const chest = familiarNames.length
      ? ` Coffre de familier : ${familiarNames.join(", ")}.`
      : "";

    state.addJournalEntry({
      type: "levelup",
      title: `Niveau ${newInfo.level}`,
      text: `Niveau ${newInfo.level} atteint !${gold ? ` +${gold} PO.` : ""}${chest}`,
      xp: 0
    });

    window.FitnessRpgProgress?.queueLevelUpModal?.(oldInfo.level, newInfo.level, gold);
  }

  return {
    oldLevel: oldInfo.level,
    newLevel: newInfo.level,
    xp
  };
};

// ============================================================
// Entrées d’entraînement
// ============================================================

window.FitnessRpgState.getTodayEntries = function getTodayEntries() {
  return window.FitnessRpgState.getEntriesForDate(window.FitnessRpgState.todayKey());
};

window.FitnessRpgState.setEntriesForDate = function setEntriesForDate(dateKey, entries) {
  if (!window.FitnessRpgState.profile) return;

  if (!window.FitnessRpgState.profile.completedByDate) {
    window.FitnessRpgState.profile.completedByDate = {};
  }

  window.FitnessRpgState.profile.completedByDate[dateKey] = Array.isArray(entries) ? entries : [];
  window.FitnessRpgState.saveProfile();
};

window.FitnessRpgState.addTrainingEntry = function addTrainingEntry(entry = {}, { familiarPassive = null, campGold = 0, journalTitle, journalText } = {}) {
  if (!window.FitnessRpgState.profile) return null;

  if (entry.id && window.FitnessRpgState.getAllEntries().some((saved) => saved.id === entry.id)) return null;

  const dateKey = entry.date || window.FitnessRpgState.todayKey();
  const entries = window.FitnessRpgState.getEntriesForDate(dateKey);

  const cleanEntry = {
    id: entry.id || window.FitnessRpgState.createId("entry"),
    date: dateKey,
    weekNumber: entry.weekNumber ? Number(entry.weekNumber) : null,
    dayNumber: entry.dayNumber ? Number(entry.dayNumber) : null,
    type: entry.type || "exercise",
    sportId: entry.sportId || null,
    sportTitle: entry.sportTitle || null,
    exerciseId: entry.exerciseId || null,
    programId: entry.programId || null,
    bossTitle: entry.bossTitle || null,
    bossVariant: entry.bossVariant || null,
    badgeId: entry.badgeId || null,
    programTitle: entry.programTitle || null,
    
    planningDateKey: entry.planningDateKey || null,
    planningIndex: Number.isFinite(Number(entry.planningIndex))
      ? Number(entry.planningIndex)
      : null,
    planningDayLabel: entry.planningDayLabel || null,
    planningTitle: entry.planningTitle || null,
    planningSource: entry.planningSource || null,
    ...(entry.type === "program-boss" && entry.planningSource === "boss-optional"
      && typeof entry.planningReplacedOptional === "string" && { planningReplacedOptional:entry.planningReplacedOptional }),
    
    title: entry.title || "Séance",
    amount: Number(entry.amount || 0),
    unit: entry.unit || "",
    distanceKm: entry.distanceKm ? Number(entry.distanceKm) : null,
    ...(entry.enduranceByActivity && { enduranceByActivity: entry.enduranceByActivity }),
    ...(entry.weightStrength === true && { weightStrength: true }),
    ...(entry.weightVariant === true && { weightVariant: true }),
    ...(entry.heroPlanningFocus && window.FitnessRpgGoalRules?.goalIds.includes(entry.heroPlanningFocus)
      && { heroPlanningFocus: entry.heroPlanningFocus, heroProgressed: entry.heroProgressed === true }),
    xp: Number(entry.xp || 0),
    at: entry.at || window.FitnessRpgState.nowIso()
  };

  const profile = window.FitnessRpgState.profile;
  const previousXp = profile.totalXp;
  const previousEntries = profile.completedByDate[dateKey];
  const previous = {
    camp: profile.camp ? structuredClone(profile.camp) : undefined,
    familiars: profile.familiars,
    familiarPassiveClaims: profile.familiarPassiveClaims,
    lastActiveDate: profile.lastActiveDate,
    streak: profile.streak,
    updatedAt: profile.updatedAt
  };
  const camp = window.FitnessRpgCamp?.migrate(profile);
  if (familiarPassive) {
    profile.familiarPassiveClaims = {
      lastDate: familiarPassive.date,
      days: { ...profile.familiarPassiveClaims?.days, [familiarPassive.dayKey]: true }
    };
    cleanEntry.familiarBonusXp = familiarPassive.xp;
    cleanEntry.familiarId = familiarPassive.familiar.id;
    cleanEntry.xp += familiarPassive.xp;

  }

  const astral = window.FitnessRpgAstral;
  const paidBefore = camp?.claims?.[astral?.sessionKey(cleanEntry)] === true;
  // La séance et son droit aux PO sont enregistrés dans la même sauvegarde.
  profile.completedByDate[dateKey] = [...entries, cleanEntry];
  if (camp && campGold > 0) {
    cleanEntry.gold = window.FitnessRpgCamp.reward(camp, cleanEntry, campGold);
  } else if (camp && cleanEntry.xp > 0 && ["exercise", "custom-program"].includes(cleanEntry.type)) {
    cleanEntry.gold = window.FitnessRpgCamp.rewardFreeSession(camp);
  }
  if (camp && cleanEntry.type === "program-boss") {
    const trophyId = window.FitnessRpgCamp.rewardTrophy(camp, cleanEntry);
    if (trophyId) cleanEntry.trophyId = trophyId;
  }
  if (camp && ["program", "program-boss"].includes(cleanEntry.type)) {
    const trophyId = window.FitnessRpgCamp.rewardCampaignTrophy?.(camp, cleanEntry.programId);
    if (trophyId) cleanEntry.campaignTrophyId = trophyId;
    window.FitnessRpgCollections?.grant(camp);
  }
  window.FitnessRpgState.updateStreak(dateKey, { save: false });

  const journalEntry = {
    sessionId: cleanEntry.id,
    type: cleanEntry.type,
    title: journalTitle || cleanEntry.title,
    text: journalText || "",
    at: cleanEntry.at,
    xp: cleanEntry.xp,
    gold: cleanEntry.gold || 0
  };
  try {
    if (camp) astral?.complete(profile,cleanEntry,paidBefore);
    if (cleanEntry.xp > 0) {
      window.FitnessRpgState.addXp(cleanEntry.xp, cleanEntry.title, journalEntry);
    } else {
      window.FitnessRpgState.addJournalEntry(journalEntry);
    }
  } catch (error) {
    if (profile.totalXp === previousXp) {
      Object.assign(profile, previous);
      if (previousEntries === undefined) delete profile.completedByDate[dateKey];
      else profile.completedByDate[dateKey] = previousEntries;
    }
    throw error;
  }

  return cleanEntry;
};

window.FitnessRpgState.clearTodayEntries = function clearTodayEntries() {
  window.FitnessRpgState.setEntriesForDate(window.FitnessRpgState.todayKey(), []);

  window.FitnessRpgState.addJournalEntry({
    type: "system",
    title: "Entrées du jour effacées",
    text: "Les entrées du jour ont été effacées.",
    xp: 0
  });

  window.FitnessRpgState.saveProfile();
};

window.FitnessRpgState.getAllEntries = function getAllEntries() {
  if (!window.FitnessRpgState.profile?.completedByDate) return [];

  return Object.values(window.FitnessRpgState.profile.completedByDate)
    .flat()
    .filter(Boolean);
};

window.FitnessRpgState.getProgramComplementCompletion = function getProgramComplementCompletion(programId, weekNumber, dayNumber) {
  return window.FitnessRpgState.profile?.programComplements?.[programId]?.[`${weekNumber}-${dayNumber}`] || null;
};

window.FitnessRpgState.canRewardProgramComplement = function canRewardProgramComplement(programId, weekNumber, dayNumber) {
  const state = window.FitnessRpgState;
  return !state.getProgramComplementCompletion(programId, weekNumber, dayNumber)
    && !window.FitnessRpgCamp?.hasComplementReward(state.profile?.camp, programId, weekNumber, dayNumber);
};

window.FitnessRpgState.completeProgramComplement = function completeProgramComplement(programId, weekNumber, dayNumber, title = "Complément facultatif", enduranceByActivity = null) {
  const state = window.FitnessRpgState;
  const profile = state.getProfile();
  if (!profile || state.getProgramComplementCompletion(programId, weekNumber, dayNumber)) return;
  const previous = profile.programComplements;
  const previousFamiliars = profile.familiars;
  const previousXp = profile.totalXp;
  const camp = window.FitnessRpgCamp?.migrate(profile);
  const previousCamp = camp ? structuredClone(camp) : null;
  profile.programComplements = {
    ...previous,
    [programId]: {
      ...previous?.[programId],
      [`${weekNumber}-${dayNumber}`]: {
        date: state.todayKey(), at: state.nowIso(),
        ...(enduranceByActivity && { enduranceByActivity })
      }
    }
  };
  try {
    const gold = camp ? window.FitnessRpgCamp.rewardComplement(camp, programId, weekNumber, dayNumber) : 0;
    const xp = gold || !camp ? window.FitnessRpgConfig.xpRules.optionalProgramComplement : 0;
    if (camp && gold > 0) window.FitnessRpgAstral?.complete(profile,{
      type:"program", programId, weekNumber:Number(weekNumber), dayNumber:Number(dayNumber), xp
    },false);
    if (xp > 0) state.addXp(xp, title, {
      sessionId: `complement-${programId}-${weekNumber}-${dayNumber}`,
      type: "program",
      title,
      text: "Complément facultatif terminé.",
      xp,
      gold
    });
    else state.saveProfile();
    return { gold, xp };
  } catch (error) {
    if (profile.totalXp === previousXp) {
      profile.familiars = previousFamiliars;
      profile.programComplements = previous;
      if (camp) profile.camp = previousCamp;
    }
    throw error;
  }
};

window.FitnessRpgState.resetProgramProgress = function resetProgramProgress(programId) {
  if (!window.FitnessRpgState.profile || !programId) {
    return { removedEntries: 0 };
  }

  const profile = window.FitnessRpgState.profile;
  let removedEntries = 0;

  if (!profile.completedByDate) {
    profile.completedByDate = {};
  }

  Object.keys(profile.completedByDate).forEach((dateKey) => {
    const entries = Array.isArray(profile.completedByDate[dateKey])
      ? profile.completedByDate[dateKey]
      : [];

    const keptEntries = entries.filter((entry) => {
      const isSameProgram = entry.programId === programId;

      if (!isSameProgram) return true;

      const isProgramEntry =
        entry.type === "program" ||
        entry.type === "program-boss" ||
        entry.sportId === "program";

      if (isProgramEntry) {
        removedEntries += 1;
        return false;
      }

      return true;
    });

    if (keptEntries.length > 0) {
      profile.completedByDate[dateKey] = keptEntries;
    } else {
      delete profile.completedByDate[dateKey];
    }
  });

  // Une ancienne séance peut être la seule trace de cette victoire, sans badge ni droit.
  if (profile.camp?.legends?.showcase?.length && window.FitnessRpgTrophies) {
    const won = new Set(window.FitnessRpgTrophies.victories(profile).filter(row => row.won).map(row => row.key));
    profile.camp.legends.showcase = profile.camp.legends.showcase.filter(key => won.has(key));
  }

  if (profile.programComplements?.[programId]) {
    removedEntries += Object.keys(profile.programComplements[programId]).length;
    delete profile.programComplements[programId];
  }

  const activeSession = window.FitnessRpgState.getActiveProgramSession?.();

  if (activeSession?.programId === programId) {
    window.FitnessRpgState.clearActiveProgramSession?.();
  }

  window.FitnessRpgState.saveProfile?.();

  return {
    removedEntries
  };
};
// ============================================================
// Série
// ============================================================

window.FitnessRpgState.updateStreak = function updateStreak(activeDateKey = null, { save = true } = {}) {
  if (!window.FitnessRpgState.profile) return;

  const dateKey = activeDateKey || window.FitnessRpgState.todayKey();

  const profile = window.FitnessRpgState.profile;
  if (profile.lastActiveDate >= dateKey) return;

  const camp = profile.camp;
  const campApi = window.FitnessRpgCamp;
  let consecutive = profile.lastActiveDate === window.FitnessRpgState.yesterdayKey();
  if (camp && campApi?.isDate(profile.lastActiveDate)) {
    campApi.settle(profile, dateKey);
    const through = camp.protectedThrough > profile.lastActiveDate ? camp.protectedThrough : profile.lastActiveDate;
    consecutive = through >= dateKey || campApi.nextDay(through) === dateKey;
    camp.protectedThrough = null;
    camp.restedSinceWorkout = false;
  }

  profile.streak = consecutive ? Number(profile.streak || 0) + 1 : 1;
  profile.lastActiveDate = dateKey;
  if (save) window.FitnessRpgState.saveProfile();
};

// ============================================================
// Journal
// ============================================================

window.FitnessRpgState.addJournalEntry = function addJournalEntry(entry = {}) {
  if (!window.FitnessRpgState.profile) return null;

  const cleanEntry = {
    id: entry.id || window.FitnessRpgState.createId("journal"),
    ...(entry.sessionId ? { sessionId: entry.sessionId, gold: Number(entry.gold || 0) } : {}),
    type: entry.type || "note",
    title: entry.title || "Journal",
    text: entry.text || "",
    xp: Number(entry.xp || 0),
    at: entry.at || window.FitnessRpgState.nowIso()
  };

  if (!Array.isArray(window.FitnessRpgState.profile.journal)) {
    window.FitnessRpgState.profile.journal = [];
  }

  const previous = window.FitnessRpgState.profile.journal;
  window.FitnessRpgState.profile.journal = [cleanEntry, ...previous].slice(0, 50);
  try {
    window.FitnessRpgState.saveProfile();
  } catch (error) {
    window.FitnessRpgState.profile.journal = previous;
    throw error;
  }

  return cleanEntry;
};

window.FitnessRpgState.getJournal = function getJournal() {
  const state = window.FitnessRpgState;
  const journal = state.profile?.journal;
  if (!Array.isArray(journal)) return [];

  // Avant la 7.0.7, le crédit XP précédait le compte rendu. Le passage
  // de niveau pouvait intercaler un niveau et des familiers entre les deux.
  const hidden = new Set();
  let completions;
  const rows = journal.map((row, index) => {
    if (row?.sessionId || !["exercise", "program", "program-boss", "custom-program"].includes(row?.type)) return row;
    let next = index + 1;
    while (["levelup", "familiar"].includes(journal[next]?.type)) next++;
    const credit = journal[next];
    const source = row.type === "custom-program" ? `${row.title} · Programme perso` : row.title;
    const delay = Date.parse(row.at) - Date.parse(credit?.at);
    if (credit?.type !== "xp" || credit.title !== source || credit.xp !== row.xp
      || credit.text !== `+${credit.xp} XP · ${source}` || !(delay >= 0 && delay <= 60000)) return row;

    hidden.add(next);
    completions ??= state.getAllEntries();
    const matches = completions.filter((entry) => {
      const elapsed = Date.parse(credit.at) - Date.parse(entry.at);
      return entry.type === row.type && entry.title === source && entry.xp === row.xp
        && elapsed >= 0 && elapsed <= 60000;
    });
    return matches.length === 1 && Number.isFinite(matches[0].gold)
      ? { ...row, gold: matches[0].gold }
      : row;
  });
  return rows.filter((row, index) => row && !hidden.has(index));
};

window.FitnessRpgState.clearJournal = function clearJournal() {
  if (!window.FitnessRpgState.profile) return;

  window.FitnessRpgState.profile.journal = [];
  window.FitnessRpgState.saveProfile();
};

// ============================================================
// Poids
// ============================================================

window.FitnessRpgState.getWeights = function getWeights() {
  const keys = window.FitnessRpgState.getKeys();
  const weightKey = keys.weights || "fitnessRpgV5Weights";

  return window.FitnessRpgState.readJson(weightKey, []);
};

window.FitnessRpgState.saveWeights = function saveWeights(weights) {
  const keys = window.FitnessRpgState.getKeys();
  const weightKey = keys.weights || "fitnessRpgV5Weights";

  window.FitnessRpgState.writeJson(weightKey, Array.isArray(weights) ? weights : []);
};

window.FitnessRpgState.addWeight = function addWeight(value, dateKey = null) {
  const weight = Number(value);

  if (!Number.isFinite(weight) || weight <= 0) {
    return null;
  }

  const weights = window.FitnessRpgState.getWeights();

  const entry = {
    id: window.FitnessRpgState.createId("weight"),
    date: dateKey || window.FitnessRpgState.todayKey(),
    value: weight,
    at: window.FitnessRpgState.nowIso()
  };

  weights.push(entry);
  weights.sort((a, b) => String(a.date).localeCompare(String(b.date)));

  window.FitnessRpgState.saveWeights(weights);

  return entry;
};

window.FitnessRpgState.clearWeights = function clearWeights() {
  window.FitnessRpgState.saveWeights([]);
};

window.FitnessRpgState.deleteWeightAt = function deleteWeightAt(index, expectedEntry) {
  const weights = window.FitnessRpgState.getWeights();

  // L'index d'origine distingue aussi les anciennes mesures sans identifiant.
  // Vérifier leur contenu évite d'effacer une autre mesure après un changement.
  if (!Array.isArray(weights) || !Number.isInteger(index) || index < 0 || index >= weights.length
    || JSON.stringify(weights[index]) !== expectedEntry) {
    return false;
  }

  weights.splice(index, 1);
  window.FitnessRpgState.saveWeights(weights);
  return true;
};

// ============================================================
// Badges
// ============================================================

window.FitnessRpgState.unlockBadge = function unlockBadge(badgeId) {
  if (!window.FitnessRpgState.profile) return false;

  if (!Array.isArray(window.FitnessRpgState.profile.badges)) {
    window.FitnessRpgState.profile.badges = [];
  }

  if (window.FitnessRpgState.profile.badges.includes(badgeId)) {
    return false;
  }

  window.FitnessRpgState.profile.badges.push(badgeId);

    const badge = (window.FitnessRpgData?.badges || []).find((item) => {
    return item.id === badgeId;
  });

  window.FitnessRpgProgress?.queueBadgeRewardModal?.(
    badge || {
      id: badgeId,
      title: badgeId,
      description: "Badge débloqué."
    }
  );

  window.FitnessRpgState.addJournalEntry({
    type: "badge",
    title: "Badge débloqué",
    text: `Badge débloqué : ${badgeId}`,
    xp: 0
  });

  window.FitnessRpgState.saveProfile();

  return true;
};

window.FitnessRpgState.hasBadge = function hasBadge(badgeId) {
  return Boolean(window.FitnessRpgState.profile?.badges?.includes(badgeId));
};
// ============================================================
// Séance de programme en cours
// ============================================================

//quand il n y a pas de programme choisi
window.FitnessRpgState.getActiveProgramId = function getActiveProgramId() {
  const profile = window.FitnessRpgState.getProfile?.();
  return profile?.activeProgramId || null;
};

window.FitnessRpgState.setActiveProgramId = function setActiveProgramId(programId) {
  const cleanProgramId = programId || null;

  window.FitnessRpgState.selectedProgramId = cleanProgramId;

  if (window.FitnessRpgState.profile) {
    window.FitnessRpgState.profile.activeProgramId = cleanProgramId;
    window.FitnessRpgState.saveProfile?.();
  }
};

window.FitnessRpgState.startProgramSession = function startProgramSession(programId, dayNumber, weekNumber = 1, context = {}) {
  const safeWeekNumber = Math.max(1, Number(weekNumber) || 1);
  const day = window.FitnessRpgPrograms?.getProgramDay?.(programId, dayNumber, safeWeekNumber);

  if (!day) return null;

window.FitnessRpgState.activeProgramSession = {
  id: window.FitnessRpgState.createId("program-session"),
  programId,
  workoutRevision: window.FitnessRpgPrograms?.getProgramDetail?.(programId)?.workoutRevision,
  ...(day.standingExercises && { dragonStanding: day.standing === true }),
  dayNumber: Number(dayNumber),
  weekNumber: safeWeekNumber,
  startedAt: window.FitnessRpgState.nowIso(),

  planningDateKey: context.planningDateKey || null,
  planningIndex: Number.isFinite(Number(context.planningIndex))
    ? Number(context.planningIndex)
    : null,
  planningDayLabel: context.planningDayLabel || null,
  planningTitle: context.planningTitle || null,
  planningSource: context.planningSource || null,

  completedExerciseIds: [],
  completedExerciseKeys: []
};

  window.FitnessRpgState.saveActiveProgramSession();
  return window.FitnessRpgState.activeProgramSession;
};

window.FitnessRpgState.startProgramBossSession = function startProgramBossSession(programId, weekNumber = 1, variantId = "indoor") {
  const safeWeekNumber = Math.max(1, Number(weekNumber) || 1);

  const boss = window.FitnessRpgPrograms?.getProgramBoss?.(programId, safeWeekNumber);
  const variant = window.FitnessRpgPrograms?.getProgramBossVariant?.(
    programId,
    safeWeekNumber,
    variantId
  );

  if (!boss || !variant) return null;

  window.FitnessRpgState.activeProgramSession = {
    id: window.FitnessRpgState.createId("program-boss-session"),
    type: "program-boss",
    programId,
    workoutRevision: window.FitnessRpgPrograms?.getProgramDetail?.(programId)?.workoutRevision,
    weekNumber: safeWeekNumber,
    dayNumber: 0,
    bossTitle: boss.title,
    bossVariant: variant.id || variantId,
    badgeId: boss.badgeId || null,
    startedAt: window.FitnessRpgState.nowIso(),
    completedExerciseIds: [],
    completedExerciseKeys: []
  };

  window.FitnessRpgState.saveActiveProgramSession();
  return window.FitnessRpgState.activeProgramSession;
};

window.FitnessRpgState.getActiveProgramSession = function getActiveProgramSession() {
  return window.FitnessRpgState.activeProgramSession;
};

window.FitnessRpgState.saveActiveProgramSession = function saveActiveProgramSession() {
  const keys = window.FitnessRpgState.getKeys();
  const sessionKey = keys.activeProgramSession || "fitnessRpgV54ActiveProgramSession";
  const session = window.FitnessRpgState.activeProgramSession;

  if (!session) {
    window.FitnessRpgState.removeKey(sessionKey);
    return null;
  }

  window.FitnessRpgState.writeJson(sessionKey, session);
  return session;
};

window.FitnessRpgState.loadActiveProgramSession = function loadActiveProgramSession() {
  const keys = window.FitnessRpgState.getKeys();
  const sessionKey = keys.activeProgramSession || "fitnessRpgV54ActiveProgramSession";
  const loaded = window.FitnessRpgState.readJson(sessionKey, null);

  if (!loaded || typeof loaded !== "object" || !loaded.programId) {
    window.FitnessRpgState.activeProgramSession = null;
    window.FitnessRpgState.removeKey(sessionKey);
    return null;
  }

  const normalizedSession = {
    ...loaded,
    weekNumber: Math.max(1, Number(loaded.weekNumber) || 1),
    dayNumber: Math.max(0, Number(loaded.dayNumber) || 0),
    completedExerciseIds: Array.isArray(loaded.completedExerciseIds)
      ? loaded.completedExerciseIds.filter(Boolean)
      : [],
    completedExerciseKeys: Array.isArray(loaded.completedExerciseKeys)
      ? loaded.completedExerciseKeys.filter(Boolean)
      : []
  };

  window.FitnessRpgState.activeProgramSession = normalizedSession;
  window.FitnessRpgState.writeJson(sessionKey, normalizedSession);

  return normalizedSession;
};

window.FitnessRpgState.clearActiveProgramSession = function clearActiveProgramSession() {
  const keys = window.FitnessRpgState.getKeys();
  const sessionKey = keys.activeProgramSession || "fitnessRpgV54ActiveProgramSession";
  const activeTimer = window.FitnessRpgState.getActiveTimerSession?.();

  window.FitnessRpgState.activeProgramSession = null;
  window.FitnessRpgState.removeKey(sessionKey);

  if (activeTimer?.context?.kind === "program") {
    window.FitnessRpgState.clearActiveTimerSession?.();
  }
};

window.FitnessRpgState.completeProgramSessionExercise = function completeProgramSessionExercise(exerciseKey) {
  const session = window.FitnessRpgState.getActiveProgramSession();

  if (!session || !exerciseKey) return null;

  let changed = false;

  if (!Array.isArray(session.completedExerciseKeys)) {
    session.completedExerciseKeys = [];
    changed = true;
  }

  // Une ligne de séance = une clé unique, par exemple "3-walk".
  // Cela permet d'avoir plusieurs fois le même exercice dans une séance.
  if (!session.completedExerciseKeys.includes(exerciseKey)) {
    session.completedExerciseKeys.push(exerciseKey);
    changed = true;
  }

  if (changed) {
    window.FitnessRpgState.saveActiveProgramSession();
  }

  return session;
};

window.FitnessRpgState.isProgramSessionExerciseDone = function isProgramSessionExerciseDone(exerciseKey) {
  const session = window.FitnessRpgState.activeProgramSession;

  if (!session) return false;

  const completed = session.completedExerciseKeys || session.completedExerciseIds || [];

  return completed.includes(exerciseKey);
};
window.FitnessRpgState.getProgramSessionCompletedCount = function getProgramSessionCompletedCount() {
  const session = window.FitnessRpgState.activeProgramSession;

  if (!session) return 0;

  const completed = session.completedExerciseKeys || session.completedExerciseIds || [];

  return Array.isArray(completed) ? completed.length : 0;
};

window.FitnessRpgState.isProgramSessionComplete = function isProgramSessionComplete() {
  const session = window.FitnessRpgState.activeProgramSession;

  if (!session) return false;

  const workout = window.FitnessRpgPrograms?.getActiveProgramWorkout?.(session);

  if (!workout || !Array.isArray(workout.exercises) || !workout.exercises.length) {
    return false;
  }

  const completed = session.completedExerciseKeys || session.completedExerciseIds || [];

  return workout.exercises.every((item, index) => {
    return completed.includes(`${index}-${item.exerciseId}`);
  });
};

// ============================================================
// Timer persistant
// ============================================================

window.FitnessRpgState.getActiveTimerSession = function getActiveTimerSession() {
  return window.FitnessRpgState.activeTimerSession;
};

window.FitnessRpgState.setActiveTimerSession = function setActiveTimerSession(timerSession) {
  window.FitnessRpgState.activeTimerSession = timerSession || null;
  return window.FitnessRpgState.saveActiveTimerSession();
};

window.FitnessRpgState.saveActiveTimerSession = function saveActiveTimerSession() {
  const keys = window.FitnessRpgState.getKeys();
  const timerKey = keys.activeTimer || "fitnessRpgV55ActiveTimer";
  const timerSession = window.FitnessRpgState.activeTimerSession;

  if (!timerSession) {
    window.FitnessRpgState.removeKey(timerKey);
    return null;
  }

  timerSession.updatedAt = window.FitnessRpgState.nowIso();
  window.FitnessRpgState.writeJson(timerKey, timerSession);
  return timerSession;
};

window.FitnessRpgState.loadActiveTimerSession = function loadActiveTimerSession() {
  const keys = window.FitnessRpgState.getKeys();
  const timerKey = keys.activeTimer || "fitnessRpgV55ActiveTimer";
  const loaded = window.FitnessRpgState.readJson(timerKey, null);
  const allowedPhases = ["countdown", "running", "paused", "finished"];
  const profileId = window.FitnessRpgState.getProfile?.()?.id || null;

  const phaseTimingIsValid = Boolean(
    loaded?.phase === "finished"
    || (loaded?.phase === "paused" && Number(loaded.remainingSeconds) >= 0)
    || (loaded?.phase === "running" && Number(loaded.endsAt) > 0)
    || (loaded?.phase === "countdown" && Number(loaded.countdownEndsAt) > 0)
  );

  const isValid = Boolean(
    loaded
    && typeof loaded === "object"
    && profileId
    && loaded.exerciseId
    && Number(loaded.durationSeconds) > 0
    && allowedPhases.includes(loaded.phase)
    && phaseTimingIsValid
    && (!loaded.profileId || loaded.profileId === profileId)
  );

  if (!isValid) {
    window.FitnessRpgState.activeTimerSession = null;
    window.FitnessRpgState.removeKey(timerKey);
    return null;
  }

  window.FitnessRpgState.activeTimerSession = {
    ...loaded,
    durationSeconds: Math.max(1, Math.round(Number(loaded.durationSeconds) || 1)),
    remainingSeconds: Math.max(0, Math.round(Number(loaded.remainingSeconds) || 0)),
    countdownEndsAt: Number(loaded.countdownEndsAt || 0) || null,
    endsAt: Number(loaded.endsAt || 0) || null,
    context: loaded.context && typeof loaded.context === "object"
      ? loaded.context
      : { kind: "free" }
  };

  return window.FitnessRpgState.activeTimerSession;
};

window.FitnessRpgState.clearActiveTimerSession = function clearActiveTimerSession() {
  const keys = window.FitnessRpgState.getKeys();
  const timerKey = keys.activeTimer || "fitnessRpgV55ActiveTimer";

  window.FitnessRpgState.activeTimerSession = null;
  window.FitnessRpgState.removeKey(timerKey);
};

// ============================================================
// Planning hebdomadaire
// ============================================================

window.FitnessRpgState.dateKeyFromDate = function dateKeyFromDate(date = new Date()) {
  const d = new Date(date);

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};


window.FitnessRpgState.getMondayOfCurrentWeek = function getMondayOfCurrentWeek() {
  const now = new Date();
  const mondayOffset = now.getDay() === 0 ? -6 : 1 - now.getDay();
  const monday = new Date(now);

  monday.setDate(now.getDate() + mondayOffset);
  monday.setHours(0, 0, 0, 0);

  return monday;
};

window.FitnessRpgState.getCurrentWeekId = function getCurrentWeekId() {
  return window.FitnessRpgState.dateKeyFromDate(
    window.FitnessRpgState.getMondayOfCurrentWeek()
  );
};

window.FitnessRpgState.getWeekKeys = function getWeekKeys() {
  const monday = window.FitnessRpgState.getMondayOfCurrentWeek();

  return Array.from({ length: 7 }, (_, index) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + index);
    return window.FitnessRpgState.dateKeyFromDate(d);
  });
};

window.FitnessRpgState.getEntryDateKey = function getEntryDateKey(entry) {
  if (!entry) return "";

  if (entry.dateKey) return entry.dateKey;
  if (entry.dayKey) return entry.dayKey;

  const raw = entry.date || entry.createdAt || entry.at || entry.timestamp;

  if (!raw) return "";

  return String(raw).slice(0, 10);
};

window.FitnessRpgState.getEntriesForDate = function getEntriesForDate(dateKey) {
  const entries = window.FitnessRpgState.getAllEntries?.() || [];

  return entries.filter((entry) => {
    return window.FitnessRpgState.getEntryDateKey(entry) === dateKey;
  });
};

window.FitnessRpgState.getWeekEntries = function getWeekEntries() {
  const keys = window.FitnessRpgState.getWeekKeys();

  return keys.flatMap((key) => {
    return window.FitnessRpgState.getEntriesForDate(key);
  });
};

window.FitnessRpgState.getWeeklyActivityStats = function getWeeklyActivityStats() {
  const keys = window.FitnessRpgState.getWeekKeys();

  const days = keys.map((key) => {
    const entries = window.FitnessRpgState.getEntriesForDate(key);

    return {
      key,
      entries,
      count: entries.length,
      active: entries.length > 0
    };
  });

  const activeDays = days.filter((day) => day.active).length;
  const totalEntries = days.reduce((sum, day) => sum + day.count, 0);

  return {
    weekId: window.FitnessRpgState.getCurrentWeekId(),
    days,
    activeDays,
    totalEntries
  };
};

window.FitnessRpgState.hasDoneProgramOnDate = function hasDoneProgramOnDate(programId, dateKey) {
  return window.FitnessRpgState.getEntriesForDate(dateKey).some((entry) => {
    return entry.type === "program" && entry.programId === programId;
  });
};

window.FitnessRpgState.hasTrainingToday = function hasTrainingToday() {
  return window.FitnessRpgState.getEntriesForDate(
    window.FitnessRpgState.todayKey()
  ).length > 0;
};

// ============================================================
// Navigation d’état
// ============================================================

window.FitnessRpgState.setPage = function setPage(pageId) {
  window.FitnessRpgState.currentPage = pageId || "home";
};

window.FitnessRpgState.getPage = function getPage() {
  return window.FitnessRpgState.currentPage || "home";
};

window.FitnessRpgState.setPose = function setPose(pose) {
  window.FitnessRpgState.currentPose = pose || "idle";
};

window.FitnessRpgState.getPose = function getPose() {
  return window.FitnessRpgState.currentPose || "idle";
};

// ============================================================
// Initialisation état
// ============================================================

window.FitnessRpgState.init = function initState() {
  window.FitnessRpgState.loadProfile();
  window.FitnessRpgState.loadActiveProgramSession();
  window.FitnessRpgState.loadActiveTimerSession();

  if (window.FitnessRpgState.profile) {
    window.FitnessRpgState.currentPage = "home";
    window.FitnessRpgState.selectedCoachId = window.FitnessRpgState.profile.coachId || "korvan";
    window.FitnessRpgState.selectedGoalId = window.FitnessRpgState.profile.goalId || "reprise-douce";
  } else {
    window.FitnessRpgState.currentPage = "hero-setup";
  }

  return window.FitnessRpgState.profile;
};
