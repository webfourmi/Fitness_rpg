// ============================================================
// Fitness RPG - app-programs.js
// Version V5-clean
// ------------------------------------------------------------
// Rôle de ce fichier :
// - gérer les programmes complets ;
// - gérer la progression semaine / jour ;
// - calculer la quête du jour à partir du planning ;
// - démarrer et terminer une séance de programme ;
// - fournir les actions appelées par app-navigation.js.
//
// Règle importante :
// ce fichier ne contient aucune version.
// Il ne modifie jamais document.title.
// Les clics sont centralisés dans app-navigation.js.
// ============================================================

window.FitnessRpgPrograms = {};

// ============================================================
// Helpers UI
// ============================================================

window.FitnessRpgPrograms.showMessage = function showMessage(options = {}) {
  if (window.FitnessRpgRender?.showModal) {
    window.FitnessRpgRender.showModal(options);
    return;
  }

  window.alert(options.message || options.title || "Message");
};

window.FitnessRpgPrograms.scrollToProgramDetail = function scrollToProgramDetail() {
  window.setTimeout(() => {
    document.querySelector("#programDetail")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }, 80);
};

window.FitnessRpgPrograms.setCoachMessage = function setCoachMessage(message) {
  const coachMessage = document.querySelector("#coachMessage");
  if (coachMessage) coachMessage.textContent = message || "";
};

// Les Épreuves de la Forge exigent la réussite d'un programme débutant.
// Une progression Forge préexistante conserve son accès après migration.
window.FitnessRpgPrograms.isForgeAccessible = function isForgeAccessible() {
  const forgeId = "epreuves-forge";
  const state = window.FitnessRpgState;
  const entries = state?.getAllEntries?.() || [];
  if (entries.some((entry) => entry.programId === forgeId)
      || state?.getActiveProgramSession?.()?.programId === forgeId
      || state?.getActiveProgramId?.() === forgeId) return true;
  const programs = window.FitnessRpgConfig?.programs || [];
  return programs.some((program) => program.id !== forgeId
    && window.FitnessRpgConfig?.getProgramTier?.(program) === "beginner"
    && window.FitnessRpgPrograms.getProgramProgressDetails(program.id).campaignComplete);
};

window.FitnessRpgPrograms.requireForgeAccess = function requireForgeAccess(programId) {
  if (programId !== "epreuves-forge" || window.FitnessRpgPrograms.isForgeAccessible()) return true;
  window.FitnessRpgPrograms.showMessage({
    icon: "🔒", title: "La Forge est verrouillée",
    message: "Termine un programme débutant et son boss final pour accéder aux Épreuves de la Forge.",
    okText: "Compris"
  });
  return false;
};

// ============================================================
// Reprise et remplacement sécurisé d’une séance active
// ============================================================

window.FitnessRpgPrograms.isSameActiveProgramSession = function isSameActiveProgramSession(
  activeSession,
  nextSession = {}
) {
  if (!activeSession || !nextSession.programId) return false;

  const activeType = activeSession.type === "program-boss"
    ? "program-boss"
    : "program";
  const nextType = nextSession.type === "program-boss"
    ? "program-boss"
    : "program";

  if (activeType !== nextType) return false;
  if (activeSession.programId !== nextSession.programId) return false;
  if (Number(activeSession.weekNumber || 1) !== Number(nextSession.weekNumber || 1)) {
    return false;
  }

  if (activeType === "program-boss") {
    return String(activeSession.bossVariant || "indoor")
      === String(nextSession.bossVariant || "indoor");
  }

  return Number(activeSession.dayNumber || 1) === Number(nextSession.dayNumber || 1);
};

window.FitnessRpgPrograms.getProgramSessionLabel = function getProgramSessionLabel(session = null) {
  if (!session) return "Séance de programme";

  const program = window.FitnessRpgPrograms.getProgram(session.programId);
  const programTitle = program?.title || "Programme";
  const weekNumber = Number(session.weekNumber || 1);

  if (session.type === "program-boss") {
    const boss = window.FitnessRpgPrograms.getProgramBoss(
      session.programId,
      weekNumber
    );
    const variant = window.FitnessRpgPrograms.getProgramBossVariant(
      session.programId,
      weekNumber,
      session.bossVariant || "indoor"
    );

    return `${programTitle} · Boss semaine ${weekNumber} · ${variant?.title || boss?.title || "Mission"}`;
  }

  const dayNumber = Number(session.dayNumber || 1);
  const day = window.FitnessRpgPrograms.getProgramDay(
    session.programId,
    dayNumber,
    weekNumber
  );

  return `${programTitle} · Semaine ${weekNumber} · Jour ${dayNumber} · ${day?.title || "Séance"}`;
};

window.FitnessRpgPrograms.prepareProgramSessionStart = function prepareProgramSessionStart(
  nextSession = {}
) {
  const activeSession = window.FitnessRpgState.getActiveProgramSession?.();

  if (!activeSession) {
    return { allowed: true, resume: false, session: null };
  }

  if (window.FitnessRpgPrograms.isSameActiveProgramSession(activeSession, nextSession)) {
    return { allowed: true, resume: true, session: activeSession };
  }

  const currentLabel = window.FitnessRpgPrograms.getProgramSessionLabel(activeSession);
  const nextLabel = window.FitnessRpgPrograms.getProgramSessionLabel(nextSession);
  const confirmed = window.confirm(
    "Une séance est déjà en cours.\n\n" +
    `Séance actuelle : ${currentLabel}\n` +
    `Nouvelle séance : ${nextLabel}\n\n` +
    "Remplacer la séance actuelle ? Sa progression non terminée sera supprimée."
  );

  if (!confirmed) {
    return { allowed: false, resume: false, session: activeSession };
  }

  window.FitnessRpgState.clearActiveProgramSession?.();
  return { allowed: true, resume: false, session: null };
};

window.FitnessRpgPrograms.resumeActiveProgramSession = function resumeActiveProgramSession() {
  const session = window.FitnessRpgState.getActiveProgramSession?.();

  if (!session) {
    window.FitnessRpgPrograms.showMessage({
      icon: "⚠️",
      title: "Aucune séance en cours",
      message: "Il n’y a aucune séance à reprendre.",
      okText: "Compris"
    });
    return;
  }

  const program = window.FitnessRpgPrograms.getProgram(session.programId);

  if (!program) {
    window.FitnessRpgPrograms.showMessage({
      icon: "⚠️",
      title: "Programme introuvable",
      message: "La séance est enregistrée, mais son programme est introuvable.",
      okText: "Compris"
    });
    return;
  }

  const weekNumber = Number(session.weekNumber || 1);
  const firstDay = window.FitnessRpgPrograms.getProgramDaysForWeek(
    session.programId,
    weekNumber
  )[0];
  const dayNumber = session.type === "program-boss"
    ? Number(firstDay?.day || 1)
    : Number(session.dayNumber || 1);

  window.FitnessRpgPrograms.setProgramBrowserSelection(
    session.programId,
    weekNumber,
    dayNumber,
    session
  );

  window.FitnessRpgNavigation?.setPage?.("programs");
  window.FitnessRpgRender?.renderProgramDetail?.(session.programId);
  window.FitnessRpgPrograms.scrollToProgramDetail();
};

window.FitnessRpgPrograms.abandonActiveProgramSession = function abandonActiveProgramSession() {
  const session = window.FitnessRpgState.getActiveProgramSession?.();
  if (!session) return;

  const label = window.FitnessRpgPrograms.getProgramSessionLabel(session);
  const confirmed = window.confirm(
    `Abandonner « ${label} » ?\n\n` +
    "La progression de cette séance en cours sera supprimée. " +
    "Les séances déjà terminées, l’XP et le journal seront conservés."
  );

  if (!confirmed) return;

  window.FitnessRpgState.clearActiveProgramSession?.();
  window.FitnessRpgState.setPose?.("idle");
  window.FitnessRpgRender?.renderAll?.();

  window.FitnessRpgPrograms.showMessage({
    icon: "🛡️",
    title: "Séance abandonnée",
    message: "La séance en cours a été supprimée. Ton historique et tes XP sont intacts.",
    okText: "Compris"
  });
};


// ============================================================
// Helpers programmes
// ============================================================

window.FitnessRpgPrograms.getProgram = function getProgram(programId) {
  return window.FitnessRpgConfig?.getProgramById?.(programId) || null;
};

window.FitnessRpgPrograms.getProgramDetail = function getProgramDetail(programId) {
  return window.FitnessRpgData?.getProgramDetail?.(programId) || null;
};

window.FitnessRpgPrograms.getProgramWeeks = function getProgramWeeks(programId) {
  const detail = window.FitnessRpgPrograms.getProgramDetail(programId);

  if (!detail) return [];

  if (Array.isArray(detail.weeks) && detail.weeks.length) {
    return detail.weeks.map((week, index) => ({
      week: Number(week.week || week.weekNumber || index + 1),
      title: week.title || `Semaine ${index + 1}`,
      days: Array.isArray(week.days)
        ? week.days
        : (Array.isArray(detail.days) ? detail.days : []),
      progression: week.progression || week.note || ""
    }));
  }

  const baseDays = Array.isArray(detail.days) ? detail.days : [];
  const weekLines = Array.isArray(detail.progression)
    ? detail.progression.filter((line) => /^\s*Semaine\s+\d+/i.test(String(line || "")))
    : [];

  const weekCount = Math.max(
    1,
    weekLines.length || Number(detail.weekCount || 0) || 1
  );

  return Array.from({ length: weekCount }, (_, index) => ({
    week: index + 1,
    title: `Semaine ${index + 1}`,
    days: baseDays,
    progression: weekLines[index] || ""
  }));
};

window.FitnessRpgPrograms.getProgramWeek = function getProgramWeek(programId, weekNumber = 1) {
  const weeks = window.FitnessRpgPrograms.getProgramWeeks(programId);
  const safeWeekNumber = Math.max(1, Number(weekNumber) || 1);

  return weeks.find((week) => Number(week.week) === safeWeekNumber)
    || weeks[0]
    || null;
};

window.FitnessRpgPrograms.getProgramDaysForWeek = function getProgramDaysForWeek(programId, weekNumber = 1) {
  const week = window.FitnessRpgPrograms.getProgramWeek(programId, weekNumber);

  if (week && Array.isArray(week.days) && week.days.length) {
    return week.days;
  }

  const detail = window.FitnessRpgPrograms.getProgramDetail(programId);
  return Array.isArray(detail?.days) ? detail.days : [];
};

window.FitnessRpgPrograms.getProgramDay = function getProgramDay(programId, dayNumber, weekNumber = 1) {
  const days = window.FitnessRpgPrograms.getProgramDaysForWeek(programId, weekNumber);

  if (!Array.isArray(days) || !days.length) return null;

  const session = window.FitnessRpgState?.getActiveProgramSession?.();
  const legacy = window.FitnessRpgPrograms.getProgramDetail(programId)?.legacyWorkouts;
  if (legacy && session?.programId === programId && !session.workoutRevision
      && session.type !== "program-boss"
      && Number(session.weekNumber || 1) === Number(weekNumber)
      && Number(session.dayNumber) === Number(dayNumber)) {
    const day = legacy.weeks.find((week) => Number(week.week) === Number(weekNumber))
      ?.days.find((item) => Number(item.day) === Number(dayNumber));
    if (day) return day;
  }
  const day = days.find((item) => Number(item.day) === Number(dayNumber)) || days[0];
  const dragon = window.FitnessRpgDragon;
  if (!day?.standingExercises || !dragon) return day || null;
  const active = session?.programId === programId && Number(session.dayNumber) === Number(dayNumber)
    && Number(session.weekNumber) === Number(weekNumber);
  const preference = window.FitnessRpgState?.getProfile?.()?.dragonStanding;
  const prescription = active && session.workoutRevision === "dragon-1" ? dragon.gentleWorkout(day) : day;
  return dragon.selectStanding(prescription, active ? session.dragonStanding ?? preference : preference);
};

window.FitnessRpgPrograms.getProgramBosses = function getProgramBosses(programId) {
  const detail = window.FitnessRpgPrograms.getProgramDetail(programId);
  return Array.isArray(detail?.bosses) ? detail.bosses : [];
};

window.FitnessRpgPrograms.getProgramBoss = function getProgramBoss(programId, weekNumber = 1) {
  const bosses = window.FitnessRpgPrograms.getProgramBosses(programId);
  const safeWeekNumber = Math.max(1, Number(weekNumber) || 1);

  return bosses.find((boss) => Number(boss.week || boss.weekNumber || 1) === safeWeekNumber)
    || null;
};

window.FitnessRpgPrograms.getProgramBossVariant = function getProgramBossVariant(
  programId,
  weekNumber = 1,
  variantId = "indoor"
) {
  const session = window.FitnessRpgState?.getActiveProgramSession?.();
  const legacy = window.FitnessRpgPrograms.getProgramDetail(programId)?.legacyWorkouts;
  const legacyBoss = session?.type === "program-boss" && session.programId === programId
    && Number(session.weekNumber || 1) === Number(weekNumber) && !session.workoutRevision
    ? legacy?.bosses.find((boss) => Number(boss.week) === Number(weekNumber))
    : null;
  const boss = legacyBoss || window.FitnessRpgPrograms.getProgramBoss(programId, weekNumber);

  if (!boss) return null;

  const variants = boss.variants || {};
  const wantedVariant = String(variantId || "indoor");

  if (variants[wantedVariant]) return variants[wantedVariant];
  if (variants.indoor) return variants.indoor;
  if (variants.outdoor) return variants.outdoor;

  const firstVariant = Object.values(variants)[0];
  if (firstVariant) return firstVariant;

  if (Array.isArray(boss.exercises) && boss.exercises.length) {
    return {
      id: "single",
      label: "⚔️ Boss",
      title: boss.title,
      mission: boss.coachLine || boss.subtitle || "",
      instructions: boss.optional ? boss.instructions : "",
      difficultyLabel: boss.difficultyLabel || "",
      exercises: boss.exercises
    };
  }

  return null;
};

window.FitnessRpgPrograms.getPlanningBossWeekNumber = function getPlanningBossWeekNumber(programId) {
  const weeks = window.FitnessRpgPrograms.getProgramWeeks(programId);
  if (window.FitnessRpgPrograms.getProgramBosses(programId)[0]?.optional) {
    const progress = window.FitnessRpgPrograms.getProgramProgressDetails(programId);
    return progress.weeks.findLast((week) => week.boss?.unlocked && !week.boss.defeated)?.weekNumber
      || progress.nextItem?.weekNumber || Number(weeks.at(-1)?.week || 1);
  }
  // Le boss de la première semaine dont les trois séances sont terminées
  // mais dont le boss n'a pas encore été vaincu reste prioritaire.
  const entries = window.FitnessRpgState?.getAllEntries?.() || [];
  for (const week of weeks) {
    const weekNumber = Number(week.week || 1);
    const bossDone = entries.some((entry) =>
      entry.type === "program-boss"
      && entry.programId === programId
      && Number(entry.weekNumber || 1) === weekNumber
    );
    if (!bossDone && window.FitnessRpgPrograms.isProgramBossUnlocked(programId, weekNumber)) {
      return weekNumber;
    }
  }
  // Sinon, rester sur la première semaine inachevée.
  for (const week of weeks) {
    const weekNumber = Number(week.week || 1);
    if (!window.FitnessRpgPrograms.isProgramBossUnlocked(programId, weekNumber)) {
      return weekNumber;
    }
  }
  return Number(weeks.at(-1)?.week || 1);
};

window.FitnessRpgPrograms.getActiveProgramWorkout = function getActiveProgramWorkout(session = null) {
  const activeSession = session || window.FitnessRpgState?.getActiveProgramSession?.();

  if (!activeSession) return null;

  if (activeSession.type === "program-boss") {
    // Une session déjà lancée avant cette révision conserve son parcours de boss.
    const legacy = !activeSession.workoutRevision
      ? window.FitnessRpgPrograms.getProgramDetail(activeSession.programId)?.legacyWorkouts
      : null;
    const legacyBoss = legacy?.bosses?.find((item) =>
      Number(item.week || item.weekNumber || 1) === Number(activeSession.weekNumber || 1)
    ) || null;
    const boss = legacyBoss || window.FitnessRpgPrograms.getProgramBoss(
      activeSession.programId,
      activeSession.weekNumber || 1
    );

    const variant = legacyBoss?.variants?.[activeSession.bossVariant || "indoor"]
      || window.FitnessRpgPrograms.getProgramBossVariant(
        activeSession.programId,
        activeSession.weekNumber || 1,
        activeSession.bossVariant || "indoor"
      );

    if (!boss || !variant) return null;

    return {
      ...variant,
      type: "program-boss",
      boss,
      title: boss.title,
      subtitle: variant.title || boss.subtitle || "",
      xp: boss.xp || 50,
      badgeId: boss.badgeId || null,
      exercises: Array.isArray(variant.exercises) ? variant.exercises : []
    };
  }

  return window.FitnessRpgPrograms.getProgramDay(
    activeSession.programId,
    activeSession.dayNumber,
    activeSession.weekNumber || 1
  );
};

// Refaire une semaine sans effacer l'historique ni attribuer une seconde fois les XP.
window.FitnessRpgPrograms.getRepeatWeek = function getRepeatWeek(programId) {
  const repeat = window.FitnessRpgState?.profile?.repeatWeek || null;
  return repeat?.programId === programId ? repeat : null;
};

window.FitnessRpgPrograms.startRepeatWeek = function startRepeatWeek(programId, weekNumber) {
  const days = window.FitnessRpgPrograms.getProgramDaysForWeek(programId, weekNumber).filter((day) => !day.optional);
  if (!window.FitnessRpgPrograms.getProgram(programId) || !days.length) return false;
  const completed = window.FitnessRpgPrograms.getCompletedProgramWeekDays(programId, weekNumber);
  if (!days.every((day) => completed.has(Number(day.day)))) {
    window.FitnessRpgPrograms.showMessage({
      icon: "🌅", title: "Semaine encore en cours",
      message: "Tu peux terminer les séances manquantes à ton rythme, même la semaine suivante. La révision complète est disponible une fois les trois séances validées.",
      okText: "Compris"
    });
    return false;
  }
  const previousRepeat = window.FitnessRpgState?.profile?.repeatWeek;
  if (previousRepeat && previousRepeat.programId !== programId) {
    const previousProgram = window.FitnessRpgPrograms.getProgram(previousRepeat.programId);
    if (!window.confirm(
      `Une révision est déjà en cours dans « ${previousProgram?.title || "un autre programme"} ». La remplacer ?`
    )) return false;
  }
  const active = window.FitnessRpgState?.getActiveProgramSession?.();
  if (active && !window.confirm("Une séance est en cours. L'abandonner pour recommencer cette semaine ?")) return false;
  if (active) window.FitnessRpgState.clearActiveProgramSession?.();
  const repeat = { programId, weekNumber: Number(weekNumber), nextDay: Number(days[0].day) };
  window.FitnessRpgState.profile.repeatWeek = repeat;
  window.FitnessRpgState.saveProfile?.();
  window.FitnessRpgPrograms.setProgramBrowserSelection(programId, repeat.weekNumber, repeat.nextDay);
  window.FitnessRpgRender?.renderProgramDetail?.(programId);
  return true;
};

window.FitnessRpgPrograms.cancelRepeatWeek = function cancelRepeatWeek(programId) {
  if (!window.FitnessRpgPrograms.getRepeatWeek(programId)) return;
  delete window.FitnessRpgState.profile.repeatWeek;
  window.FitnessRpgState.saveProfile?.();
  window.FitnessRpgRender?.renderProgramDetail?.(programId);
};

window.FitnessRpgPrograms.finishRepeatDay = function finishRepeatDay(session) {
  const repeat = window.FitnessRpgPrograms.getRepeatWeek(session.programId);
  if (!repeat || Number(repeat.weekNumber) !== Number(session.weekNumber)
      || Number(repeat.nextDay) !== Number(session.dayNumber)) return false;
  const days = window.FitnessRpgPrograms.getProgramDaysForWeek(session.programId, repeat.weekNumber).filter((day) => !day.optional);
  const index = days.findIndex((item) => Number(item.day) === Number(session.dayNumber));
  const next = days[index + 1];
  if (next) repeat.nextDay = Number(next.day);
  else delete window.FitnessRpgState.profile.repeatWeek;
  window.FitnessRpgState.saveProfile?.();
  window.FitnessRpgState.clearActiveProgramSession?.();
  if (next) window.FitnessRpgPrograms.setProgramBrowserSelection(session.programId, repeat.weekNumber, repeat.nextDay);
  window.FitnessRpgRender?.renderAll?.();
  window.FitnessRpgRender?.renderProgramDetail?.(session.programId);
  window.FitnessRpgPrograms.showMessage({
    icon: "🌅",
    title: next ? "Séance de révision terminée" : "Semaine révisée",
    message: next ? "Les XP et les récompenses acquis sont conservés. Passe à la séance suivante." : "Bravo ! La révision est terminée. Tes XP, badges et progrès restent intacts.",
    okText: "Continuer"
  });
  return true;
};

window.FitnessRpgPrograms.getCompletedProgramWeekDays = function getCompletedProgramWeekDays(
  programId,
  weekNumber = 1
) {
  const entries = window.FitnessRpgState?.getAllEntries?.() || [];
  const safeWeekNumber = Number(weekNumber) || 1;

  return new Set(
    entries
      .filter((entry) => {
        return entry.type === "program"
          && entry.programId === programId
          && Number(entry.weekNumber || 1) === safeWeekNumber;
      })
      .map((entry) => Number(entry.dayNumber))
      .filter((dayNumber) => Number.isFinite(dayNumber) && dayNumber > 0)
  );
};

window.FitnessRpgPrograms.isProgramBossUnlocked = function isProgramBossUnlocked(
  programId,
  weekNumber = 1
) {
  const days = window.FitnessRpgPrograms.getProgramDaysForWeek(programId, weekNumber).filter((day) => !day.optional);
  const completedDays = window.FitnessRpgPrograms.getCompletedProgramWeekDays(
    programId,
    weekNumber
  );

  if (!Array.isArray(days) || !days.length) return false;

  return days.every((day) => completedDays.has(Number(day.day)));
};

window.FitnessRpgPrograms.getRecommendedProgram = function getRecommendedProgram() {
  return window.FitnessRpgState?.getRecommendedProgram?.()
    || window.FitnessRpgConfig?.getProgramById?.("eveil-heros")
    || null;
};

window.FitnessRpgPrograms.getRecommendedProgramId = function getRecommendedProgramId() {
  return window.FitnessRpgPrograms.getRecommendedProgram()?.id || "eveil-heros";
};

window.FitnessRpgPrograms.formatDayExercises = function formatDayExercises(day) {
  if (!day || !Array.isArray(day.exercises)) return "";

  return day.exercises.map((item) => {
    const exercise = window.FitnessRpgData?.getExerciseById?.(item.exerciseId);
    const phase = item.phase || "Exercice";
    const amount = window.FitnessRpgPrograms.formatExerciseAmount(item);

    return `${phase} : ${exercise?.title || item.exerciseId} (${amount})`;
  }).join(" · ");
};

// ============================================================
// Helpers affichage cycles / défis
// ============================================================

window.FitnessRpgPrograms.parseProgramPhase = function parseProgramPhase(rawPhase = "") {
  const phase = String(rawPhase || "").trim();
  const challengeMatch = phase.match(/défi\s*(\d+)(?:\s*·\s*cycle\s*(\d+))?/i);

  if (challengeMatch) {
    return {
      type: "challenge",
      icon: "⚔️",
      key: `defi-${challengeMatch[1]}`,
      title: `Défi ${challengeMatch[1]}`,
      cycle: Number(challengeMatch[2] || 1),
      explicitCycle: Boolean(challengeMatch[2])
    };
  }

  const cycleMatch = phase.match(/^(?:(.*?)\s*[·-]\s*)?(cycle|tour)\s*(\d+)$/i);
  if (cycleMatch) {
    const title = cycleMatch[1]?.trim() || "Circuit";
    return {
      type: "phase",
      icon: "🔁",
      key: title.toLowerCase(),
      title,
      cycle: Number(cycleMatch[3]),
      explicitCycle: true
    };
  }

  if (/^(?:[ée]chauff|warm-?up)/i.test(phase)) {
    return {
      type: "warmup",
      icon: "🔥",
      key: "echauffement",
      title: "Échauffement",
      cycle: 1
    };
  }

  if (/^(?:retour au calme|cool-?down)/i.test(phase)) {
    return {
      type: "cooldown",
      icon: "🧘",
      key: "retour-calme",
      title: "Retour au calme",
      cycle: 1
    };
  }

  return {
    type: "phase",
    icon: "✨",
    key: phase.toLowerCase().replace(/[^a-z0-9]+/gi, "-") || "phase",
    title: phase || "Exercices",
    cycle: 1
  };
};

window.FitnessRpgPrograms.getProgramExerciseBlocks = function getProgramExerciseBlocks(exercises = []) {
  const blocks = [];

  (Array.isArray(exercises) ? exercises : []).forEach((item, index) => {
    const meta = window.FitnessRpgPrograms.parseProgramPhase(item?.phase);
    let block = blocks.at(-1);
    if (block?.key !== meta.key) {
      block = { key: meta.key, type: meta.type, icon: meta.icon, title: meta.title, cycles: [] };
      blocks.push(block);
    }

    let cycle = block.cycles.at(-1);
    if (cycle?.number !== meta.cycle) {
      cycle = { number: meta.cycle, explicit: Boolean(meta.explicitCycle), items: [] };
      block.cycles.push(cycle);
    }
    cycle.items.push({ ...item, originalIndex: index });
  });

  for (const block of blocks) block.cycleCount = block.cycles.length;

  return blocks;
};

window.FitnessRpgPrograms.getProgramExerciseStepMeta = function getProgramExerciseStepMeta(
  exercises = [],
  index = 0
) {
  const blocks = window.FitnessRpgPrograms.getProgramExerciseBlocks(exercises);

  for (const block of blocks) {
    for (const cycle of block.cycles) {
      const position = cycle.items.findIndex((item) => {
        return Number(item.originalIndex) === Number(index);
      });

      if (position >= 0) {
        return {
          block,
          cycle,
          position,
          blockLabel: `${block.icon} ${block.title}`,
          cycleLabel: cycle.explicit || block.cycleCount > 1 ? `Cycle ${cycle.number}` : "",
          stepLabel: `Exercice ${position + 1} / ${cycle.items.length}`
        };
      }
    }
  }

  return null;
};

window.FitnessRpgPrograms.formatExerciseAmount = function formatExerciseAmount(item) {
  if (!item) return "";
  return `${item.amount ?? ""} ${item.unit || ""}`.trim();
};

window.FitnessRpgPrograms.getProgramEntryPosition = function getProgramEntryPosition(entry = {}) {
  const title = String(entry.title || "");
  const weekMatch = title.match(/Semaine\s+(\d+)/i);
  const dayMatch = title.match(/Jour\s+(\d+)/i);

  return {
    weekNumber: Math.max(
      1,
      Number(entry.weekNumber || weekMatch?.[1] || 1) || 1
    ),
    dayNumber: Math.max(
      0,
      Number(entry.dayNumber || dayMatch?.[1] || 0) || 0
    )
  };
};

window.FitnessRpgPrograms.getProgramEntryTime = function getProgramEntryTime(entry = {}) {
  const atTime = Date.parse(entry.at || "");
  if (Number.isFinite(atTime)) return atTime;

  const dateTime = Date.parse(`${entry.date || ""}T12:00:00`);
  return Number.isFinite(dateTime) ? dateTime : 0;
};

window.FitnessRpgPrograms.formatProgramProgressDate = function formatProgramProgressDate(entry = null) {
  if (!entry) return "Aucune séance";

  const time = window.FitnessRpgPrograms.getProgramEntryTime(entry);
  if (!time) return entry.date || "Date inconnue";

  return new Date(time).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};

window.FitnessRpgPrograms.getProgramProgressDetails = function getProgramProgressDetails(programId) {
  const program = window.FitnessRpgPrograms.getProgram(programId);
  const weeks = window.FitnessRpgPrograms.getProgramWeeks(programId);
  const entries = (window.FitnessRpgState?.getAllEntries?.() || [])
    .filter((entry) => {
      return entry?.programId === programId
        && (entry.type === "program" || entry.type === "program-boss");
    })
    .sort((a, b) => {
      return window.FitnessRpgPrograms.getProgramEntryTime(b)
        - window.FitnessRpgPrograms.getProgramEntryTime(a);
    });

  const mainEntryMap = new Map();
  const bossEntryMap = new Map();

  entries.forEach((entry) => {
    const position = window.FitnessRpgPrograms.getProgramEntryPosition(entry);

    if (entry.type === "program" && position.dayNumber > 0) {
      const key = `${position.weekNumber}-${position.dayNumber}`;
      if (!mainEntryMap.has(key)) mainEntryMap.set(key, entry);
    }

    if (entry.type === "program-boss") {
      const key = String(position.weekNumber);
      if (!bossEntryMap.has(key)) bossEntryMap.set(key, entry);
    }
  });

  const activeSession = window.FitnessRpgState?.getActiveProgramSession?.();
  const activeForProgram = activeSession?.programId === programId
    ? activeSession
    : null;

  const weekDetails = weeks.map((week, weekIndex) => {
    const weekNumber = Number(week.week || week.weekNumber || weekIndex + 1);
    const days = window.FitnessRpgPrograms.getProgramDaysForWeek(programId, weekNumber);
    const boss = window.FitnessRpgPrograms.getProgramBoss(programId, weekNumber);

    const dayDetails = days.map((day, dayIndex) => {
      const dayNumber = Number(day.day || dayIndex + 1);
      const key = `${weekNumber}-${dayNumber}`;
      const completedEntry = mainEntryMap.get(key)
        || (day.optional && window.FitnessRpgState?.getProgramComplementCompletion?.(programId, weekNumber, dayNumber))
        || null;
      const active = Boolean(
        activeForProgram
        && activeForProgram.type !== "program-boss"
        && Number(activeForProgram.weekNumber || 1) === weekNumber
        && Number(activeForProgram.dayNumber || 1) === dayNumber
      );

      return {
        key,
        weekNumber,
        dayNumber,
        day,
        completed: Boolean(completedEntry),
        completedEntry,
        active,
        status: completedEntry ? "completed" : active ? "active" : "upcoming"
      };
    });

    const essentialDays = dayDetails.filter((item) => !item.day.optional);
    const completedDays = essentialDays.filter((item) => item.completed).length;
    const allDaysCompleted = essentialDays.length > 0 && completedDays === essentialDays.length;
    const bossEntry = bossEntryMap.get(String(weekNumber)) || null;
    const bossActive = Boolean(
      activeForProgram
      && activeForProgram.type === "program-boss"
      && Number(activeForProgram.weekNumber || 1) === weekNumber
    );

    return {
      weekNumber,
      week,
      days: dayDetails,
      completedDays,
      totalDays: essentialDays.length,
      allDaysCompleted,
      boss: boss
        ? {
            data: boss,
            weekNumber,
            defeated: Boolean(bossEntry),
            defeatedEntry: bossEntry,
            active: bossActive,
            unlocked: allDaysCompleted,
            status: bossEntry
              ? "defeated"
              : bossActive
                ? "active"
                : allDaysCompleted
                  ? "unlocked"
                  : "locked"
          }
        : null,
      status: "upcoming"
    };
  });

  let nextItem = null;

  for (const week of weekDetails) {
    const nextDay = week.days.find((day) => !day.day.optional && !day.completed);

    if (nextDay) {
      nextItem = {
        type: "day",
        programId,
        weekNumber: week.weekNumber,
        dayNumber: nextDay.dayNumber,
        day: nextDay.day
      };
      break;
    }

    if (week.boss && !week.boss.data.optional && !week.boss.defeated) {
      nextItem = {
        type: "boss",
        programId,
        weekNumber: week.weekNumber,
        boss: week.boss.data
      };
      break;
    }
  }

  weekDetails.forEach((week) => {
    week.days.forEach((day) => {
      if (day.completed) {
        day.status = "completed";
      } else if (day.active) {
        day.status = "active";
      } else if (
        nextItem?.type === "day"
        && nextItem.weekNumber === day.weekNumber
        && nextItem.dayNumber === day.dayNumber
      ) {
        day.status = "next";
      } else {
        day.status = "upcoming";
      }
    });

    if (week.boss) {
      if (week.boss.defeated) {
        week.boss.status = "defeated";
      } else if (week.boss.active) {
        week.boss.status = "active";
      } else if (week.boss.unlocked) {
        week.boss.status = "unlocked";
      } else {
        week.boss.status = "locked";
      }
    }

    const campaignWeekComplete = week.allDaysCompleted
      && (!week.boss || week.boss.data.optional || week.boss.defeated);
    const hasActive = week.days.some((day) => day.active) || week.boss?.active;
    const hasNext = nextItem?.weekNumber === week.weekNumber;

    week.status = campaignWeekComplete
      ? "completed"
      : hasActive
        ? "active"
        : hasNext
          ? "current"
          : "upcoming";
  });

  const total = weekDetails.reduce((sum, week) => sum + week.totalDays, 0);
  const completed = weekDetails.reduce((sum, week) => sum + week.completedDays, 0);
  const bossTotal = weekDetails.filter((week) => Boolean(week.boss)).length;
  const bossesDefeated = weekDetails.filter((week) => week.boss?.defeated).length;
  const mainComplete = total > 0 && completed >= total;
  const campaignComplete = mainComplete
    && weekDetails.every((week) => !week.boss || week.boss.data.optional || week.boss.defeated);
  const totalXp = entries.reduce((sum, entry) => sum + Number(entry.xp || 0), 0);
  const lastEntry = entries[0] || null;

  const repeat = window.FitnessRpgPrograms.getRepeatWeek(programId);
  let action;

  if (activeForProgram) {
    action = {
      type: "resume",
      label: activeForProgram.type === "program-boss"
        ? "Reprendre le combat contre le boss"
        : "Reprendre la séance en cours",
      weekNumber: Number(activeForProgram.weekNumber || 1),
      dayNumber: Number(activeForProgram.dayNumber || 1)
    };
  } else if (repeat) {
    action = {
      type: "start-day",
      label: `Continuer la révision · S${repeat.weekNumber} J${repeat.nextDay}`,
      weekNumber: repeat.weekNumber,
      dayNumber: repeat.nextDay
    };
  } else if (nextItem?.type === "day") {
    action = {
      type: "start-day",
      label: completed > 0
        ? `Continuer · S${nextItem.weekNumber} J${nextItem.dayNumber}`
        : "Commencer le programme",
      weekNumber: nextItem.weekNumber,
      dayNumber: nextItem.dayNumber
    };
  } else if (nextItem?.type === "boss") {
    action = {
      type: "open-boss",
      label: `Affronter le boss · semaine ${nextItem.weekNumber}`,
      weekNumber: nextItem.weekNumber,
      dayNumber: 1
    };
  } else {
    action = {
      type: "complete",
      label: "Programme terminé ✓",
      weekNumber: weekDetails.at(-1)?.weekNumber || 1,
      dayNumber: weekDetails.at(-1)?.days.at(-1)?.dayNumber || 1
    };
  }

  return {
    programId,
    program,
    weeks: weekDetails,
    completed,
    total,
    percent: total > 0 ? Math.round((completed / total) * 100) : 0,
    complete: mainComplete,
    campaignComplete,
    bossTotal,
    bossesDefeated,
    totalXp,
    lastEntry,
    lastSessionLabel: window.FitnessRpgPrograms.formatProgramProgressDate(lastEntry),
    activeSession: activeForProgram,
    nextItem,
    action,
    entries
  };
};

window.FitnessRpgPrograms.getProgramCompletionProgress = function getProgramCompletionProgress(programId) {
  const details = window.FitnessRpgPrograms.getProgramProgressDetails(programId);

  return {
    completed: details.completed,
    total: details.total,
    percent: details.percent,
    complete: details.complete,
    campaignComplete: details.campaignComplete,
    bossTotal: details.bossTotal,
    bossesDefeated: details.bossesDefeated
  };
};

window.FitnessRpgPrograms.getProgramProgressAction = function getProgramProgressAction(programId) {
  return window.FitnessRpgPrograms.getProgramProgressDetails(programId).action;
};

window.FitnessRpgPrograms.openProgramProgressSession = function openProgramProgressSession(
  programId,
  weekNumber,
  dayNumber
) {
  window.FitnessRpgPrograms.openProgramDetail(programId, {
    weekNumber: Number(weekNumber || 1),
    dayNumber: Number(dayNumber || 1)
  });
};

window.FitnessRpgPrograms.openProgramProgressBoss = function openProgramProgressBoss(
  programId,
  weekNumber
) {
  const firstDay = window.FitnessRpgPrograms.getProgramDaysForWeek(
    programId,
    weekNumber
  )[0];

  window.FitnessRpgPrograms.openProgramDetail(programId, {
    weekNumber: Number(weekNumber || 1),
    dayNumber: Number(firstDay?.day || 1)
  });

  window.setTimeout(() => {
    document.querySelector(".program-boss-choice")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }, 120);
};

window.FitnessRpgPrograms.runProgramPrimaryAction = function runProgramPrimaryAction(programId) {
  const progress = window.FitnessRpgPrograms.getProgramProgressDetails(programId);
  const action = progress.action;

  if (!action) return;

  if (action.type === "resume") {
    window.FitnessRpgPrograms.resumeActiveProgramSession();
    return;
  }

  if (action.type === "start-day") {
    window.FitnessRpgPrograms.openProgramDetail(programId, {
      weekNumber: action.weekNumber,
      dayNumber: action.dayNumber
    });

    window.setTimeout(() => {
      window.FitnessRpgPrograms.validateProgramDay(
        programId,
        action.dayNumber,
        action.weekNumber
      );
    }, 100);
    return;
  }

  if (action.type === "open-boss") {
    window.FitnessRpgPrograms.openProgramProgressBoss(
      programId,
      action.weekNumber
    );
    return;
  }

  window.FitnessRpgPrograms.openProgramDetail(programId, {
    weekNumber: action.weekNumber,
    dayNumber: action.dayNumber
  });
};

window.FitnessRpgPrograms.buildWorkoutSummaryItems = function buildWorkoutSummaryItems(items = []) {
  return (Array.isArray(items) ? items : []).map((item) => {
    const exercise = window.FitnessRpgData?.getExerciseById?.(item.exerciseId);
    return {
      icon: "✓",
      phase: item.phase || "Exercice",
      title: exercise?.title || item.exerciseId || "Exercice",
      amount: item.amount,
      unit: item.unit,
      distanceKm: item.distanceKm
    };
  });
};

// ============================================================
// Boss de programme
// ============================================================

window.FitnessRpgPrograms.startProgramBossSession = function startProgramBossSession(
  programId,
  weekNumber = 1,
  variantId = "indoor"
) {
  if (!window.FitnessRpgState?.hasProfile?.()) {
    window.FitnessRpgPrograms.showMessage({
      icon: "🧙",
      title: "Héros requis",
      message: "Crée d’abord ton héros.",
      okText: "Compris"
    });
    return;
  }

  if (!window.FitnessRpgPrograms.requireForgeAccess(programId)) return;

  const boss = window.FitnessRpgPrograms.getProgramBoss(programId, weekNumber);
  const variant = window.FitnessRpgPrograms.getProgramBossVariant(
    programId,
    weekNumber,
    variantId
  );

  if (!boss || !variant) {
    window.FitnessRpgPrograms.showMessage({
      icon: "⚠️",
      title: "Boss introuvable",
      message: "Impossible de trouver ce boss.",
      okText: "Compris"
    });
    return;
  }

  if (!window.FitnessRpgPrograms.isProgramBossUnlocked(programId, weekNumber)) {
    window.FitnessRpgPrograms.showMessage({
      icon: "🔒",
      title: "Boss verrouillé",
      message: boss.lockedMessage || "Termine les séances de la semaine pour débloquer ce boss.",
      okText: "Compris"
    });
    return;
  }

  const repeat = window.FitnessRpgPrograms.getRepeatWeek(programId);
  if (repeat) {
    window.FitnessRpgPrograms.showMessage({
      icon: "🌅", title: "Semaine en révision",
      message: `Termine d'abord la séance ${repeat.nextDay} de la semaine ${repeat.weekNumber}, ou annule la révision.`,
      okText: "Compris"
    });
    return;
  }

  const existing = window.FitnessRpgState.getActiveProgramSession?.();
  const resuming = window.FitnessRpgPrograms.isSameActiveProgramSession(existing, { type: "program-boss", programId, weekNumber, bossVariant: variant.id || variantId });
  const hero = window.FitnessRpgHeroPlanning;
  if (!resuming && hero?.primaryProgramId?.() === programId && hero?.declaredRest?.(window.FitnessRpgState.todayKey())) {
    window.FitnessRpgPrograms.showMessage({ title: "Repos prévu", message: "Le boss reste disponible un autre jour.", okText: "Compris" });
    return;
  }
  if (!resuming && hero?.isPersonalized?.() && hero?.savedSelection?.()
      && !hero.requestRecovery(() => window.FitnessRpgPrograms.startProgramBossSession(programId, weekNumber, variantId))) return;
  if (!resuming && window.FitnessRpgWeightPlanning?.allowWorkout(programId, variant, { boss: true }) === false) return;
  if (!resuming && window.FitnessRpgHeroPlanning?.allowWorkout(programId, variant, { boss: true }) === false) return;

  const startDecision = window.FitnessRpgPrograms.prepareProgramSessionStart({
    type: "program-boss",
    programId,
    weekNumber: Number(weekNumber || 1),
    dayNumber: 0,
    bossVariant: variant.id || variantId || "indoor"
  });

  if (!startDecision.allowed) return;

  if (startDecision.resume) {
    window.FitnessRpgPrograms.resumeActiveProgramSession();
    return;
  }

  if (typeof window.FitnessRpgState.startProgramBossSession === "function") {
    window.FitnessRpgState.startProgramBossSession(programId, weekNumber, variantId);
  } else {
    window.FitnessRpgState.activeProgramSession = {
      id: window.FitnessRpgState.createId
        ? window.FitnessRpgState.createId("program-boss-session")
        : `program-boss-${Date.now()}`,
      type: "program-boss",
      programId,
      weekNumber: Number(weekNumber || 1),
      dayNumber: 0,
      bossVariant: variantId || "indoor",
      startedAt: window.FitnessRpgState.nowIso
        ? window.FitnessRpgState.nowIso()
        : new Date().toISOString(),
      completedExerciseIds: [],
      completedExerciseKeys: []
    };
  }

  const activeSession = window.FitnessRpgState.getActiveProgramSession?.()
    || window.FitnessRpgState.activeProgramSession;

  if (activeSession) {
    activeSession.type = "program-boss";
    activeSession.programId = programId;
    activeSession.weekNumber = Number(weekNumber || 1);
    activeSession.dayNumber = 0;
    activeSession.bossVariant = variant.id || variantId || "indoor";
    activeSession.completedExerciseIds = Array.isArray(activeSession.completedExerciseIds)
      ? activeSession.completedExerciseIds
      : [];
    activeSession.completedExerciseKeys = Array.isArray(activeSession.completedExerciseKeys)
      ? activeSession.completedExerciseKeys
      : [];
  }

  window.FitnessRpgState.saveActiveProgramSession?.();
  if (activeSession && window.FitnessRpgRender) {
    window.FitnessRpgRender.pendingBossIntroId = activeSession.id;
  }
  window.FitnessRpgRender?.renderProgramDetail?.(programId);

  const coachLine = variant.mission || boss.coachLine || "Le boss t’attend.";
  window.FitnessRpgPrograms.setCoachMessage(coachLine);

  window.setTimeout(() => {
    document.querySelector("#activeProgramSession")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }, 80);
};

// ============================================================
// XP programme
// ============================================================

window.FitnessRpgPrograms.calculateProgramDayXp = function calculateProgramDayXp(
  programId,
  dayNumber,
  weekNumber = 1
) {
  const program = window.FitnessRpgPrograms.getProgram(programId);
  const day = program
    ? window.FitnessRpgPrograms.getProgramDay(programId, dayNumber, weekNumber)
    : null;

  if (!program || !day) return 10;
  if (day.xp) return Number(day.xp);

  const baseXp = Number(program.xp || 10);
  const exerciseCount = Array.isArray(day.exercises) ? day.exercises.length : 1;
  const bonus = Math.max(0, exerciseCount - 3) * 2;

  return Math.max(5, Math.round(baseXp + bonus));
};

window.FitnessRpgPrograms.describeProgramDay = function describeProgramDay(
  programId,
  dayNumber,
  weekNumber = 1
) {
  if (!window.FitnessRpgPrograms.requireForgeAccess(programId)) return;

  const program = window.FitnessRpgPrograms.getProgram(programId);
  const day = window.FitnessRpgPrograms.getProgramDay(programId, dayNumber, weekNumber);

  if (!program || !day) return "Séance de programme";

  return `${program.title} · Semaine ${weekNumber} · Jour ${day.day} · ${day.title}`;
};

// ============================================================
// Sélection semaine / jour dans la page programme
// ============================================================

window.FitnessRpgPrograms.programBrowser = {
  programId: null,
  weekNumber: null,
  dayNumber: null
};

window.FitnessRpgPrograms.getCompletedProgramSessionCount = function getCompletedProgramSessionCount(programId) {
  return window.FitnessRpgPrograms.getProgramCompletionProgress(programId).completed;
};

window.FitnessRpgPrograms.getSuggestedProgramPosition = function getSuggestedProgramPosition(programId) {
  const progress = window.FitnessRpgPrograms.getProgramProgressDetails(programId);
  const active = progress.activeSession;

  if (active) {
    const activeWeek = Number(active.weekNumber || 1);
    const activeDays = window.FitnessRpgPrograms.getProgramDaysForWeek(programId, activeWeek);

    return {
      weekNumber: activeWeek,
      dayNumber: active.type === "program-boss"
        ? Number(activeDays[0]?.day || 1)
        : Number(active.dayNumber || activeDays[0]?.day || 1),
      completedCount: progress.completed,
      weekCount: progress.weeks.length,
      daysPerWeek: activeDays.length || 1
    };
  }

  const repeat = window.FitnessRpgPrograms.getRepeatWeek(programId);
  if (repeat) {
    const days = window.FitnessRpgPrograms.getProgramDaysForWeek(programId, repeat.weekNumber);
    return {
      weekNumber: repeat.weekNumber,
      dayNumber: repeat.nextDay,
      completedCount: progress.completed,
      weekCount: progress.weeks.length,
      daysPerWeek: days.length
    };
  }

  if (progress.nextItem?.type === "day") {
    const days = window.FitnessRpgPrograms.getProgramDaysForWeek(
      programId,
      progress.nextItem.weekNumber
    );

    return {
      weekNumber: progress.nextItem.weekNumber,
      dayNumber: progress.nextItem.dayNumber,
      completedCount: progress.completed,
      weekCount: progress.weeks.length,
      daysPerWeek: days.length || 1
    };
  }

  if (progress.nextItem?.type === "boss") {
    const days = window.FitnessRpgPrograms.getProgramDaysForWeek(
      programId,
      progress.nextItem.weekNumber
    );

    return {
      weekNumber: progress.nextItem.weekNumber,
      dayNumber: Number(days[0]?.day || 1),
      completedCount: progress.completed,
      weekCount: progress.weeks.length,
      daysPerWeek: days.length || 1
    };
  }

  const lastWeek = progress.weeks.at(-1);
  const lastDay = lastWeek?.days.at(-1);

  return {
    weekNumber: Number(lastWeek?.weekNumber || 1),
    dayNumber: Number(lastDay?.dayNumber || 1),
    completedCount: progress.completed,
    weekCount: progress.weeks.length || 1,
    daysPerWeek: lastWeek?.days.length || 1
  };
};

window.FitnessRpgPrograms.setProgramBrowserSelection = function setProgramBrowserSelection(
  programId,
  weekNumber,
  dayNumber,
  context = {}
) {
  const weeks = window.FitnessRpgPrograms.getProgramWeeks(programId);
  const weekCount = Math.max(1, weeks.length || 1);
  const safeWeek = Math.min(weekCount, Math.max(1, Number(weekNumber) || 1));
  const days = window.FitnessRpgPrograms.getProgramDaysForWeek(programId, safeWeek);
  const fallbackDay = days[0]?.day || 1;
  const wantedDay = Number(dayNumber || fallbackDay);
  const hasDay = days.some((day) => Number(day.day) === wantedDay);
  const safeDay = hasDay ? wantedDay : fallbackDay;

  window.FitnessRpgPrograms.programBrowser = {
    programId,
    weekNumber: safeWeek,
    dayNumber: safeDay,
    planningDateKey: context.planningDateKey || null,
    planningIndex: Number.isFinite(Number(context.planningIndex))
      ? Number(context.planningIndex)
      : null,
    planningDayLabel: context.planningDayLabel || null,
    planningTitle: context.planningTitle || null,
    planningSource: context.planningSource || null
  };

  window.FitnessRpgState.selectedProgramId = programId;
  return window.FitnessRpgPrograms.programBrowser;
};

window.FitnessRpgPrograms.getProgramBrowserSelection = function getProgramBrowserSelection(programId) {
  const browser = window.FitnessRpgPrograms.programBrowser || {};

  if (browser.programId === programId && browser.weekNumber && browser.dayNumber) {
    return browser;
  }

  const suggested = window.FitnessRpgPrograms.getSuggestedProgramPosition(programId);

  return window.FitnessRpgPrograms.setProgramBrowserSelection(
    programId,
    suggested.weekNumber,
    suggested.dayNumber
  );
};

window.FitnessRpgPrograms.changeProgramWeek = function changeProgramWeek(delta) {
  const browser = window.FitnessRpgPrograms.programBrowser || {};
  if (!browser.programId) return;

  const nextWeek = Number(browser.weekNumber || 1) + Number(delta || 0);

  window.FitnessRpgPrograms.setProgramBrowserSelection(
    browser.programId,
    nextWeek,
    browser.dayNumber,
    browser
  );

  window.FitnessRpgRender?.renderProgramDetail?.(browser.programId);
};

window.FitnessRpgPrograms.changeProgramDay = function changeProgramDay(delta) {
  const browser = window.FitnessRpgPrograms.programBrowser || {};
  if (!browser.programId) return;

  const days = window.FitnessRpgPrograms.getProgramDaysForWeek(
    browser.programId,
    browser.weekNumber || 1
  );

  if (!days.length) return;

  const currentIndex = Math.max(
    0,
    days.findIndex((day) => Number(day.day) === Number(browser.dayNumber))
  );

  const nextIndex = Math.min(
    days.length - 1,
    Math.max(0, currentIndex + Number(delta || 0))
  );

  const nextDay = days[nextIndex] || days[0];

  window.FitnessRpgPrograms.setProgramBrowserSelection(
    browser.programId,
    browser.weekNumber || 1,
    nextDay.day,
    browser
  );

  window.FitnessRpgRender?.renderProgramDetail?.(browser.programId);
};

window.FitnessRpgPrograms.getSelectedProgramDay = function getSelectedProgramDay(programId) {
  const selection = window.FitnessRpgPrograms.getProgramBrowserSelection(programId);

  return window.FitnessRpgPrograms.getProgramDay(
    programId,
    selection.dayNumber,
    selection.weekNumber
  );
};

window.FitnessRpgPrograms.getSelectedProgramWeek = function getSelectedProgramWeek(programId) {
  const selection = window.FitnessRpgPrograms.getProgramBrowserSelection(programId);
  return window.FitnessRpgPrograms.getProgramWeek(programId, selection.weekNumber);
};

// ============================================================
// Ouverture programme
// ============================================================

window.FitnessRpgPrograms.openProgramList = function openProgramList() {
  const list = document.querySelector("#programList");
  const detail = document.querySelector("#programDetail");

  window.FitnessRpgState.selectedProgramId = null;
  window.FitnessRpgPrograms.programBrowser = {
    programId: null,
    weekNumber: null,
    dayNumber: null
  };

  if (list) list.classList.remove("hidden");

  if (detail) {
    detail.classList.add("hidden");
    detail.innerHTML = "";
  }

  window.FitnessRpgRender?.renderProgramList?.();
};

window.FitnessRpgPrograms.openProgramDetail = function openProgramDetail(programId, options = {}) {
  const program = window.FitnessRpgPrograms.getProgram(programId);

  if (!program) {
    window.FitnessRpgPrograms.showMessage({
      icon: "⚠️",
      title: "Programme introuvable",
      message: "Impossible d’ouvrir ce programme.",
      okText: "Compris"
    });
    return;
  }

  const suggested = window.FitnessRpgPrograms.getSuggestedProgramPosition(programId);
  const current = window.FitnessRpgPrograms.programBrowser || {};

  const weekNumber = options.weekNumber
    || (current.programId === programId ? current.weekNumber : null)
    || suggested.weekNumber;

  const dayNumber = options.dayNumber
    || (current.programId === programId ? current.dayNumber : null)
    || suggested.dayNumber;

  window.FitnessRpgPrograms.setProgramBrowserSelection(
    programId,
    weekNumber,
    dayNumber,
    {
      planningDateKey: options.planningDateKey || null,
      planningIndex: options.planningIndex,
      planningDayLabel: options.planningDayLabel || null,
      planningTitle: options.planningTitle || null,
      planningSource: options.planningSource || null
    }
  );

  if (window.FitnessRpgState?.getPage?.() !== "programs") {
    window.FitnessRpgNavigation?.setPage?.("programs");
  }

  window.FitnessRpgRender?.renderProgramDetail?.(programId);
  window.FitnessRpgPrograms.scrollToProgramDetail();
};

window.FitnessRpgPrograms.goToPlanning = function goToPlanning() {
  window.FitnessRpgState?.setPage?.("planning");
  window.FitnessRpgRender?.renderAll?.();

  window.setTimeout(() => {
    document.querySelector("#pagePlanning")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }, 80);
};

window.FitnessRpgPrograms.resetProgramProgress = function resetProgramProgress(programId) {
  const program = window.FitnessRpgPrograms.getProgram(programId);

  if (!program) {
    window.FitnessRpgPrograms.showMessage({
      icon: "⚠️",
      title: "Programme introuvable",
      message: "Impossible de réinitialiser ce programme.",
      okText: "Compris"
    });
    return;
  }

  const confirmed = window.confirm(
    `Réinitialiser le programme "${program.title}" ?\n\n` +
    "Les séances et boss validés de ce programme seront effacés.\n" +
    "L’XP total, le niveau et le journal général seront conservés."
  );

  if (!confirmed) return;

  const result = window.FitnessRpgState.resetProgramProgress?.(programId) || {
    removedEntries: 0,
    removedBadges: 0
  };

  window.FitnessRpgPrograms.programBrowser = {
    programId,
    weekNumber: 1,
    dayNumber: 1
  };

  window.FitnessRpgState.selectedProgramId = programId;

  window.FitnessRpgPrograms.showMessage({
    icon: "♻️",
    title: "Programme réinitialisé",
    message:
      `${program.title} repart à la semaine 1, jour 1.\n\n` +
      `Séances supprimées : ${result.removedEntries}\n` +
      "Les badges déjà gagnés sont conservés.",
    okText: "Parfait"
  });

  window.FitnessRpgRender?.renderAll?.();

  window.setTimeout(() => {
    window.FitnessRpgPrograms.openProgramDetail(programId, {
      weekNumber: 1,
      dayNumber: 1
    });
  }, 80);
};

window.FitnessRpgPrograms.chooseProgram = function chooseProgram(programId) {
  const program = window.FitnessRpgPrograms.getProgram(programId);

  if (!program) {
    window.FitnessRpgPrograms.showMessage({
      icon: "⚠️",
      title: "Programme introuvable",
      message: "Impossible de choisir ce programme.",
      okText: "Compris"
    });
    return;
  }

  if (!window.FitnessRpgState?.hasProfile?.()) {
    window.FitnessRpgPrograms.showMessage({
      icon: "🧙",
      title: "Héros requis",
      message: "Crée d’abord ton héros avant de choisir un programme.",
      okText: "Créer mon héros",
      onOk: () => {
        window.FitnessRpgNavigation?.openHeroSetup?.();
      }
    });
    return;
  }

  if (!window.FitnessRpgPrograms.requireForgeAccess(programId)) return;

  const state = window.FitnessRpgState;
  const hero = window.FitnessRpgHeroPlanning;
  if (programId === "phenix-ardent" && hero?.isPersonalized()
      && (state.getGoalId() === "perte-poids" || state.getProfile()?.heroPlanning?.focus === "perte-poids")
      && state.getSportProfile().level === "advanced"
      && !hero.saveSettings("perte-poids", state.getSportProfile(), { explicitProgram: programId })) {
    window.FitnessRpgPrograms.showMessage({ title: "Programme non sélectionné", message: "Vérifie le stockage disponible avant de réessayer.", okText: "Compris" });
    return;
  }
  if (hero?.savedSelection?.()) {
    if (!hero.selectSharedProgram(programId)) {
      window.FitnessRpgPrograms.showMessage({ title: "Programme non sélectionné", message: "Vérifie le stockage disponible avant de réessayer.", okText: "Compris" });
      return;
    }
  } else state.setActiveProgramId(programId);
  window.FitnessRpgPrograms.setCoachMessage(
    `Programme actuel : ${program.title}. Le planning est recalculé.`
  );
  window.FitnessRpgRender?.renderAll?.();
};

// ============================================================
// Planning hebdomadaire
// ============================================================

window.FitnessRpgPrograms.getTodayPlanIndex = function getTodayPlanIndex() {
  const day = new Date().getDay();
  return day === 0 ? 6 : day - 1;
};

window.FitnessRpgPrograms.getWeeklyPlan = function getWeeklyPlan(goalId) {
  const plans = {
    "perte-poids": [
      ["Lun", "Marche douce", "marche-aventurier", "goal"],
      ["Mar", "Éveil du héros", "eveil-heros", "goal"],
      ["Mer", "Marche active", "marche-aventurier", "goal"],
      ["Jeu", "Tour de mage", "tour-mage", "goal"],
      ["Ven", "Marche ou vélo léger", "marche-aventurier", "goal"],
      ["Sam", "Cœur de dragon", "coeur-dragon", "goal"],
      ["Dim", "Repos actif", "tour-mage", "goal"]
    ],
    "reprise-douce": [
      ["Lun", "Éveil du héros", "eveil-heros", "goal"],
      ["Mar", "Repos ou marche douce", "marche-aventurier", "goal"],
      ["Mer", "Éveil du héros", "eveil-heros", "goal"],
      ["Jeu", "Tour de mage", "tour-mage", "goal"],
      ["Ven", "Repos", null, "rest"],
      ["Sam", "Éveil du héros", "eveil-heros", "goal"],
      ["Dim", "Marche tranquille", "marche-aventurier", "goal"]
    ],
    cardio: [
      ["Lun", "Cavalier de la route", "cavalier-route", "goal"],
      ["Mar", "Tour de mage", "tour-mage", "goal"],
      ["Mer", "Vélo ou cardio", "cavalier-route", "goal"],
      ["Jeu", "Repos actif", "marche-aventurier", "goal"],
      ["Ven", "Cœur de dragon", "coeur-dragon", "goal"],
      ["Sam", "Marche longue", "marche-aventurier", "goal"],
      ["Dim", "Repos", null, "rest"]
    ],
    renforcement: [
      ["Lun", "Forge du guerrier", "forge-guerrier", "goal"],
      ["Mar", "Rempart du héros", "rempart-heros", "goal"],
      ["Mer", "Bras du héros", "bras-heros", "goal"],
      ["Jeu", "Marche douce", "marche-aventurier", "goal"],
      ["Ven", "Forge du guerrier", "forge-guerrier", "goal"],
      ["Sam", "Défi boss hebdo", "boss-hebdo", "boss"],
      ["Dim", "Repos", null, "rest"]
    ],
    regularite: [
      ["Lun", "Marche de l’aventurier", "marche-aventurier", "goal"],
      ["Mar", "Éveil du héros", "eveil-heros", "goal"],
      ["Mer", "Marche courte", "marche-aventurier", "goal"],
      ["Jeu", "Tour de mage", "tour-mage", "goal"],
      ["Ven", "Marche de l’aventurier", "marche-aventurier", "goal"],
      ["Sam", "Programme libre", "eveil-heros", "goal"],
      ["Dim", "Repos actif", "tour-mage", "goal"]
    ],
    mobilite: [
      ["Lun", "Tour de mage", "tour-mage", "goal"],
      ["Mar", "Marche douce", "marche-aventurier", "goal"],
      ["Mer", "Rempart du héros", "rempart-heros", "goal"],
      ["Jeu", "Repos", null, "rest"],
      ["Ven", "Tour de mage", "tour-mage", "goal"],
      ["Sam", "Éveil du héros", "eveil-heros", "goal"],
      ["Dim", "Respiration et étirements", "tour-mage", "goal"]
    ]
  };

  return plans[goalId] || plans["reprise-douce"];
};

window.FitnessRpgPrograms.getCompletedMainSessionsThisWeek = function getCompletedMainSessionsThisWeek() {
  const weekKeys = window.FitnessRpgState?.getWeekKeys?.() || [];
  const mainWeekKeys = weekKeys.slice(0, 5);

  return mainWeekKeys.filter((dateKey) => {
    return (window.FitnessRpgState?.getEntriesForDate?.(dateKey) || []).some((entry) => {
      return entry.type === "program";
    });
  }).length;
};

window.FitnessRpgPrograms.getObjectiveProgramIds = function getObjectiveProgramIds(goalId) {
  const goal = window.FitnessRpgConfig?.getGoalById?.(goalId);

  if (Array.isArray(goal?.programProgression) && goal.programProgression.length) {
    return goal.programProgression;
  }

  if (goal?.recommendedProgramId) return [goal.recommendedProgramId];
  return ["eveil-heros", "marche-aventurier"];
};

window.FitnessRpgPrograms.getObjectiveProgramForSlot = function getObjectiveProgramForSlot(
  goalId,
  slotIndex,
  activeProgramId = window.FitnessRpgHeroPlanning?.primaryProgramId?.() || window.FitnessRpgState?.getActiveProgramId?.()
) {
  const objectiveIds = window.FitnessRpgPrograms.getObjectiveProgramIds(goalId);
  const ids = objectiveIds.filter((programId) => {
    return programId && programId !== activeProgramId;
  });

  const safeIds = ids.length ? ids : objectiveIds;
  return safeIds[slotIndex % safeIds.length] || "eveil-heros";
};

window.FitnessRpgPrograms.getCombinedWeeklyPlan = function getCombinedWeeklyPlan(goalId, { programId, weekNumber } = {}) {
  const activeProgramId =
    programId || window.FitnessRpgHeroPlanning?.primaryProgramId?.() || window.FitnessRpgState?.getActiveProgramId?.()
    || window.FitnessRpgConfig?.getGoalById?.(goalId)?.recommendedProgramId
    || "eveil-heros";

  const activeProgram = window.FitnessRpgConfig?.getProgramById?.(activeProgramId);
  // Pour Cavalier de la route, deux séances légères restent facultatives.
  // Elles soutiennent l'objectif sans entrer dans les trois validations du boss.
  const isCavalier = activeProgramId === "cavalier-route";
  const isForgeGuerrier = activeProgramId === "forge-guerrier";
  const forgeComplementsByGoal = {
    "renforcement": ["tour-mage", "marche-aventurier"],
    "cardio": ["marche-aventurier", "tour-mage"],
    "perte-poids": ["marche-aventurier", "tour-mage"],
    "reprise-douce": ["tour-mage", "marche-aventurier"],
    "regularite": ["marche-aventurier", "tour-mage"],
    "mobilite": ["tour-mage", "marche-aventurier"]
  };
  const forgeComplements = forgeComplementsByGoal[goalId]
    || forgeComplementsByGoal.renforcement;
  const cavalierComplementsByGoal = {
    "cardio": ["tour-mage", "marche-aventurier"],
    "perte-poids": ["marche-aventurier", "tour-mage"],
    "reprise-douce": ["tour-mage", "marche-aventurier"],
    "renforcement": ["rempart-heros", "tour-mage"],
    "regularite": ["marche-aventurier", "tour-mage"],
    "mobilite": ["tour-mage", "marche-aventurier"]
  };
  const cavalierComplements = cavalierComplementsByGoal[goalId]
    || cavalierComplementsByGoal.cardio;
  const objectiveProgram1Id = isForgeGuerrier
    ? forgeComplements[0]
    : isCavalier ? cavalierComplements[0]
    : window.FitnessRpgPrograms.getObjectiveProgramForSlot(goalId, 0, activeProgramId);
  const objectiveProgram2Id = isForgeGuerrier
    ? forgeComplements[1]
    : isCavalier ? cavalierComplements[1]
    : window.FitnessRpgPrograms.getObjectiveProgramForSlot(goalId, 1, activeProgramId);
  const mage = activeProgramId === "tour-mage";
  const objectiveProgram1 = window.FitnessRpgConfig?.getProgramById?.(objectiveProgram1Id);
  const objectiveProgram2 = window.FitnessRpgConfig?.getProgramById?.(objectiveProgram2Id);
  const completedMainSessions = window.FitnessRpgPrograms.getCompletedMainSessionsThisWeek();
  const bossWeekNumber = window.FitnessRpgPrograms.getPlanningBossWeekNumber(activeProgramId);
  // Bras du héros suit sa semaine d'entraînement, indépendamment du défi boss générique.
  const complementWeekNumber = weekNumber || (activeProgramId === "bras-heros"
    ? window.FitnessRpgPrograms.getSuggestedProgramPosition(activeProgramId).weekNumber
    : bossWeekNumber);
  const programComplements = window.FitnessRpgPrograms.getProgramDaysForWeek(activeProgramId, complementWeekNumber)
    .filter((day) => day.optional).slice(0, 2);
  const optionalSlot = (dayLabel, day) => [
    dayLabel, day.title + " · facultatif", activeProgramId, "program-optional", complementWeekNumber, day.day
  ];
  const programBoss = window.FitnessRpgPrograms.getProgramBoss(
    activeProgramId,
    bossWeekNumber
  );

  const programBossDays = programBoss
    ? window.FitnessRpgPrograms.getProgramDaysForWeek(activeProgramId, bossWeekNumber).filter((day) => !day.optional)
    : [];

  const completedProgramBossDays = programBoss
    ? window.FitnessRpgPrograms.getCompletedProgramWeekDays(activeProgramId, bossWeekNumber)
    : new Set();

  const bossUnlocked = programBoss
    ? window.FitnessRpgPrograms.isProgramBossUnlocked(activeProgramId, bossWeekNumber)
    : completedMainSessions >= 3;

  const bossTitle = programBoss ? programBoss.title : "Défi boss hebdo";
  const bossProgramId = programBoss ? activeProgramId : "boss-hebdo";
  const bossSource = programBoss ? "program-boss" : "boss";
  const bossProgress = programBoss
    ? `${programBossDays.filter((day) => completedProgramBossDays.has(Number(day.day))).length}/${programBossDays.length}`
    : `${completedMainSessions}/3`;

  return [
    ["Lun", activeProgram?.title || "Programme choisi", activeProgramId, "active-program"],
    programComplements[0] ? optionalSlot("Mar", programComplements[0]) : mage
      ? ["Mar", "Mobilité douce · facultatif", activeProgramId, "program-optional"]
      : ["Mar", (objectiveProgram1?.title || "Séance objectif") + (isCavalier || isForgeGuerrier ? " · facultatif" : ""), objectiveProgram1Id, "goal"],
    ["Mer", activeProgram?.title || "Programme choisi", activeProgramId, "active-program"],
    programComplements[1] ? optionalSlot("Jeu", programComplements[1]) : mage
      ? ["Jeu", "Repos", null, "rest"]
      : ["Jeu", (objectiveProgram2?.title || "Séance objectif") + (isCavalier || isForgeGuerrier ? " · facultatif" : ""), objectiveProgram2Id, "goal"],
    ["Ven", activeProgram?.title || "Programme choisi", activeProgramId, "active-program"],
    activeProgramId === "phenix-ardent"
      ? ["Sam", "Repos", null, "rest"]
      : bossUnlocked
      ? ["Sam", programBoss?.optional ? bossTitle + " · facultatif" : bossTitle, bossProgramId, bossSource, bossWeekNumber]
      : mage ? ["Sam", "Boss facultatif · après les trois séances essentielles", null, "rest"] : [
          "Sam",
          programBoss
            ? `Boss verrouillé · ${programBoss.title} · ${bossProgress} séances`
            : `Boss verrouillé · ${bossProgress} séances`,
          null,
          "boss-locked",
          bossWeekNumber
        ],
    ["Dim", "Repos", null, "rest"]
  ];
};

// One calendar prescription for Standard and Personnalisé. Program/week/day
// identity is independent from the adaptation and from unrelated journal entries.
window.FitnessRpgPrograms.getPlanningProgramId = function getPlanningProgramId() {
  const state = window.FitnessRpgState;
  const goalId = state.getGoalId() || "reprise-douce";
  return window.FitnessRpgHeroPlanning?.primaryProgramId?.() || state.getActiveProgramId()
    || window.FitnessRpgConfig.getGoalById(goalId)?.recommendedProgramId || "eveil-heros";
};

window.FitnessRpgPrograms.getPlanningCalendar = function getPlanningCalendar({
  personalized = Boolean(window.FitnessRpgHeroPlanning?.isPersonalized?.())
} = {}) {
  const P = window.FitnessRpgPrograms, state = window.FitnessRpgState, hero = window.FitnessRpgHeroPlanning;
  const goalId = state.getGoalId() || "reprise-douce";
  const id = P.getPlanningProgramId();
  const keys = state.getWeekKeys(), today = state.todayKey();
  const labels = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  const dayIds = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  const sport = state.getSportProfile?.() || {};
  const targets = { essential: personalized ? Math.min(3, sport.sessionsPerWeek || 3) : 3,
    optional: personalized ? (window.FitnessRpgPersonalization?.preferences(sport).optionalCount ?? sport.personalization?.optionalCount ?? 2) : 2 };
  const progress = P.getProgramProgressDetails(id);
  const repeat = P.getRepeatWeek(id);
  const week = repeat?.weekNumber || P.getSuggestedProgramPosition(id).weekNumber;
  const essentialDays = progress.weeks.flatMap(w => w.days.filter(d => !d.day.optional));
  const keyOf = item => `${item.programId}:${item.weekNumber}:${item.dayNumber}`;
  function item(programId, day, source, additional = {}) {
    const actualDate = day.completedEntry && state.getEntryDateKey(day.completedEntry);
    return { programId, weekNumber: day.weekNumber, dayNumber: day.dayNumber,
      title: day.day.title, source, workout: P.getProgramDay(programId, day.dayNumber, day.weekNumber),
      completed: Boolean(day.completed), completedThisWeek: Boolean(day.completed && keys.includes(actualDate)),
      actualDate, ...additional };
  }
  const essential = [];
  if (repeat) {
    for (const day of essentialDays.filter(d => d.weekNumber === week)) {
      essential.push(item(id, day, "active-program", { completed: day.dayNumber < repeat.nextDay,
        completedThisWeek: false, actualDate: null, forecast: day.dayNumber > repeat.nextDay, repeat: true }));
    }
  } else {
    // Keep the actual sessions completed in this calendar week visible, even
    // after progression moves to another campaign week.
    const done = essentialDays.filter(d => d.completedEntry && keys.includes(state.getEntryDateKey(d.completedEntry)));
    essential.push(...done.map(d => item(id, d, "active-program")));
    for (const d of essentialDays.filter(d => !d.completed && d.weekNumber >= week)) {
      if (essential.length >= 3) break;
      essential.push(item(id, d, "active-program", { forecast: d.weekNumber > week }));
    }
    // A completed campaign remains visible and reviewable; never invent sessions.
    if (!essential.length) essential.push(...essentialDays.filter(d => d.weekNumber === week).slice(0, 3)
      .map(d => item(id, d, "active-program")));
  }
  essential.sort((a,b) => a.weekNumber-b.weekNumber || a.dayNumber-b.dayNumber);
  const anchor = Math.min(essential[0]?.weekNumber || week, week);
  const template = P.getCombinedWeeklyPlan(goalId, { programId: id, weekNumber: anchor });
  const selected = new Set(essential.map(keyOf)), optional = [];
  for (const index of [1,3]) {
    const row = template[index];
    let programId = row[2], source = row[3];
    let details;
    if (source === "program-optional" && row[5]) {
      details = progress.weeks.find(w => w.weekNumber === Number(row[4]))?.days.find(d => d.dayNumber === Number(row[5]));
    } else {
      // The standard objective complement, not a separately ranked session.
      // Choose a real, distinct session if the two slots point to one program.
      source = "goal";
      const preferred = programId && programId !== id ? programId : P.getObjectiveProgramForSlot(goalId, index === 1 ? 0 : 1, id);
      const alternatives = [...new Set([preferred, ...P.getObjectiveProgramIds(goalId), "marche-aventurier", "tour-mage"])]
        .filter(p => p && p !== id && P.getProgram(p) && (p !== "epreuves-forge" || P.isForgeAccessible()));
      for (const candidate of alternatives) {
        const candidateProgress = P.getProgramProgressDetails(candidate);
        const suggested = P.getSuggestedProgramPosition(candidate);
        const all = candidateProgress.weeks.flatMap(w => w.days);
        const recorded = all.find(d => d.completedEntry && d.completedEntry.planningSource === "goal"
          && keys.includes(state.getEntryDateKey(d.completedEntry))
          && !selected.has(`${candidate}:${d.weekNumber}:${d.dayNumber}`));
        details = recorded || all.find(d => !d.completed && d.weekNumber === suggested.weekNumber
          && !d.day.optional && !selected.has(`${candidate}:${d.weekNumber}:${d.dayNumber}`))
          || all.find(d => d.weekNumber === suggested.weekNumber && !selected.has(`${candidate}:${d.weekNumber}:${d.dayNumber}`));
        if (details) { programId = candidate; break; }
      }
    }
    if (details) {
      const session = item(programId, details, source, { templateIndex: index });
      if (!selected.has(keyOf(session))) { selected.add(keyOf(session)); optional.push(session); }
    }
  }

  // Keep additional native complements actually performed, even in a later
  // campaign week. A boss credited as a complement is a real boss entry,
  // never a fabricated completion of the original optional workout.
  for (const d of progress.weeks.flatMap(w => w.days).filter(d => d.day.optional
    && d.completedEntry && keys.includes(state.getEntryDateKey(d.completedEntry)))) {
    const session = item(id,d,"program-optional");
    if (!selected.has(keyOf(session))) { selected.add(keyOf(session)); optional.push(session); }
  }
  const bossCredits = state.getAllEntries().filter(entry => entry.type === "program-boss"
    && entry.programId === id && entry.planningSource === "boss-optional"
    && keys.includes(state.getEntryDateKey(entry)));
  for (const entry of new Map(bossCredits.map(entry => [Number(entry.weekNumber || 1),entry])).values()) {
    const weekNumber = Number(entry.weekNumber || 1);
    optional.push({ programId:id, weekNumber, dayNumber:0, source:"boss-optional",
      title:P.getProgramBoss(id,weekNumber)?.title || entry.bossTitle || "Boss",
      completed:true, completedThisWeek:true, actualDate:state.getEntryDateKey(entry) });
  }
  // An extra achievement fills a remaining complement place, but never hides
  // a completed session or rewrites history. With no extra achievement, keep
  // the original two identities visible (including unplaced sessions).
  const extraCompletion = bossCredits.length || optional.length > 2;
  if (extraCompletion) {
    const finished = optional.filter(s=>s.completedThisWeek);
    const replaced = new Set(bossCredits.map(entry=>entry.planningReplacedOptional).filter(Boolean));
    const pending = optional.filter(s=>!s.completedThisWeek && !replaced.has(keyOf(s)));
    optional.splice(0,optional.length,...finished,...pending.slice(0,Math.max(0,2-finished.length)));
  }

  // Completed sessions stay on their actual date (even if availability changed).
  // Other sessions are assigned to a compatible slot, never erased by unrelated activities.
  const days = keys.map((dateKey,index) => ({ index, dateKey, label: labels[index], sessions: [],
    rest: Boolean(hero?.declaredRest?.(dateKey)),
    unavailable: personalized && Boolean(sport.trainingProfile?.availableDays?.length)
      && !sport.trainingProfile.availableDays.includes(dayIds[index]) }));
  const completedEssentials = [], completedOptionals = [];
  for (const [list, positions] of [[essential,completedEssentials],[optional,completedOptionals]]) {
    for (const session of list.filter(s => s.completedThisWeek)) {
      const index = keys.indexOf(session.actualDate);
      days[index].sessions.push(session);
      positions.push(index);
    }
  }
  const pendingEssential = essential.filter(s => !s.completedThisWeek);
  const pendingOptional = optional.filter(s => !s.completedThisWeek);
  const used = [...new Set([...completedEssentials,...completedOptionals])];
  // Standard defaults to the same 3/2 Mon–Fri calendar, while personalized
  // may change the dates/counts. Declared recovery days are respected in both.
  const blocked = hero?.calendarBlocked?.(keys) || [];
  const slotSport = { ...sport, sessionsPerWeek: targets.essential,
    trainingProfile: personalized ? sport.trainingProfile : { availableDays: [] },
    personalization: { ...sport.personalization, optionalCount: targets.optional } };
  const slots = hero?.sessionSlots?.(slotSport, { essentialCount: pendingEssential.length,
    optionalCount: pendingOptional.length, used, essentialUsed: completedEssentials,
    optionalUsed: completedOptionals, blocked }) || { essentials: [0,2,4], extras: [1,3] };
  const unplaced = [];
  for (const [list, positions] of [[pendingEssential, slots.essentials], [pendingOptional, slots.extras]]) {
    list.forEach((session,index) => {
      if (positions[index] !== undefined) days[positions[index]].sessions.push(session);
      else unplaced.push(session);
    });
  }
  const bossWeek = P.getPlanningBossWeekNumber(id);
  const bossData = P.getProgramBoss(id, bossWeek);
  const boss = bossData && { programId:id, weekNumber:bossWeek, title:bossData.title,
    optional:bossData.optional, unlocked:P.isProgramBossUnlocked(id,bossWeek),
    defeated:Boolean(progress.weeks.find(w => w.weekNumber===bossWeek)?.boss?.defeated) };
  // The weekend boss reminder is an invitation, not a workout slot. Never
  // displace a planned session, override recovery, or invite a second boss
  // for the same program in the same calendar week.
  const bossDoneThisWeek = state.getAllEntries().some(entry => entry.type === "program-boss"
    && entry.programId === id && keys.includes(state.getEntryDateKey(entry)));
  const availableBoss = boss && boss.unlocked && !boss.defeated && !repeat;
  const optionalRemaining = Math.max(0, targets.optional - optional.filter(s=>s.completedThisWeek).length);
  // A single optional card offers the choice. Show it on a future date first,
  // otherwise on the remaining catch-up card. No reservation is persisted.
  if (availableBoss && optionalRemaining) {
    const eligible = days.filter(day=>!day.rest && !day.unavailable
      && day.sessions.some(s=>s.source!=="active-program" && !s.completed));
    let choice = eligible.find(day=>day.dateKey>=today);
    // If the unlocked boss would only be offered on a past optional card,
    // move that still-unperformed complement to a free remaining date.
    if (!choice && eligible.length) {
      const remainingDay = days.find(day=>day.dateKey>=today && !day.rest && !day.unavailable && !day.sessions.length);
      if (remainingDay) {
        const previous = eligible[0], position = previous.sessions.findIndex(s=>s.source!=="active-program" && !s.completed);
        remainingDay.sessions.push(...previous.sessions.splice(position,1));
        choice = remainingDay;
      }
    }
    choice ||= eligible[0];
    if (choice) choice.bossChoice = boss;
  }
  if (boss && !boss.defeated && !repeat && !bossDoneThisWeek && !days.some(day=>day.bossChoice)) {
    const lastEssential = Math.max(-1, ...days.filter(day => day.sessions.some(session =>
      session.source === "active-program" && session.weekNumber === boss.weekNumber && !session.completed
    )).map(day => day.index));
    const reminder = days.slice(5).find(day => !day.sessions.length && !day.rest && !day.unavailable
      && day.dateKey >= today && (boss.unlocked || day.index > lastEssential));
    if (reminder) reminder.bossReminder = boss;
  }
  // A voluntary next workout is accessible independently of the quota.
  // Never unlock a forecast past a mandatory boss.
  const next = progress.nextItem;
  const nextVoluntary = !repeat && next?.type === "day"
    && !days.some(day=>day.sessions.some(s=>s.source==="active-program" && !s.completed
      && s.weekNumber===next.weekNumber && s.dayNumber===next.dayNumber))
    ? { programId:id, weekNumber:next.weekNumber, dayNumber:next.dayNumber, title:next.day.title,
        workout:P.getProgramDay(id,next.dayNumber,next.weekNumber), source:"active-program" } : null;
  return { programId:id, weekNumber:anchor, days, essential, optional, unplaced, targets, boss, repeat,
    nextVoluntary, optionalRemaining, today, personalized, sport, campaignComplete:progress.campaignComplete };
};

window.FitnessRpgPrograms.getTodayPlanningItem = function getTodayPlanningItem() {
  const P = window.FitnessRpgPrograms, state = window.FitnessRpgState;
  const model = P.getPlanningCalendar();
  const day = model.days.find(d => d.dateKey === state.todayKey()) || model.days[0];
  const session = day.sessions.find(s => !s.completed) || day.sessions[0];
  return { index:day.index, dayLabel:day.label, title:session?.title || "Repos",
    programId:session?.programId || null, source:session?.source || "rest",
    bossWeekNumber:model.boss?.weekNumber || 1, weekNumber:session?.weekNumber || null,
    dayNumber:session?.dayNumber || null, scheduled:Boolean(session), forecast:Boolean(session?.forecast),
    dateKey:day.dateKey, plan:model.days };
};

window.FitnessRpgPrograms.getSuggestedDayNumberForPlanItem = function getSuggestedDayNumberForPlanItem(item) {
  if (!item?.programId) return 1;
  if (item.scheduled && item.dayNumber) return item.dayNumber;
  if (item.source === "program-optional") return item.dayNumber || 4;
  if (item.programId === "tour-mage") {
    return window.FitnessRpgPrograms.getRepeatWeek(item.programId)?.nextDay
      || window.FitnessRpgPrograms.getNextProgramSession(item.programId)?.dayNumber || 3;
  }
  return window.FitnessRpgPrograms.getSuggestedProgramPosition(item.programId).dayNumber;
};

window.FitnessRpgPrograms.getSuggestedWeekNumberForPlanItem = function getSuggestedWeekNumberForPlanItem(item) {
  if (!item?.programId) return 1;
  if (item.scheduled && item.weekNumber) return item.weekNumber;
  if (item.source === "program-optional" && item.weekNumber) return item.weekNumber;
  if (item.programId === "tour-mage") {
    const next = window.FitnessRpgPrograms.getNextProgramSession(item.programId);
    const repeat = window.FitnessRpgPrograms.getRepeatWeek(item.programId);
    return (item.source === "program-optional" ? next?.weekNumber : repeat?.weekNumber || next?.weekNumber)
      || window.FitnessRpgPrograms.getProgramWeeks(item.programId).at(-1)?.week || 1;
  }
  return window.FitnessRpgPrograms.getSuggestedProgramPosition(item.programId).weekNumber;
};

window.FitnessRpgPrograms.getTodayPlanningQuest = function getTodayPlanningQuest() {
  const item = window.FitnessRpgPrograms.getTodayPlanningItem();
  const program = item.programId
    ? window.FitnessRpgPrograms.getProgram(item.programId)
    : null;

  if (item.source === "boss-locked") {
    const missing = window.FitnessRpgPrograms.getMissingMainSessionsThisWeek();
    const firstMissing = missing[0] || null;

    return {
      ...item,
      type: "boss-locked",
      program: null,
      day: null,
      weekNumber: 1,
      dayNumber: 1,
      title: "Boss verrouillé",
      subtitle: "Défi du samedi non débloqué",
      description: firstMissing
        ? `Rattrape : ${firstMissing.dayLabel} · ${firstMissing.title}`
        : "Valide les séances nécessaires pour débloquer le boss."
    };
  }

  if (item.source === "program-boss") {
    const boss = window.FitnessRpgPrograms.getProgramBoss(
      item.programId,
      item.bossWeekNumber || 1
    );

    return {
      ...item,
      type: "program-boss",
      program,
      boss,
      weekNumber: item.bossWeekNumber || 1,
      dayNumber: 0,
      title: boss?.optional ? item.title : boss?.title || "Boss de programme",
      subtitle: `${item.dayLabel} · Boss semaine ${item.bossWeekNumber || 1}`,
      description: boss?.optional ? boss.instructions : boss?.subtitle || "Choisis une mission intérieure ou extérieure."
    };
  }

  if (!item.programId || !program) {
    return {
      ...item,
      type: item.source === "boss" ? "boss" : "rest",
      program: null,
      day: null,
      weekNumber: 1,
      dayNumber: 1,
      title: item.title || "Repos",
      subtitle: item.dayLabel,
      description: item.source === "boss"
        ? "Défi hebdomadaire."
        : "Repos ou récupération douce."
    };
  }

  const weekNumber = window.FitnessRpgPrograms.getSuggestedWeekNumberForPlanItem(item);
  const dayNumber = window.FitnessRpgPrograms.getSuggestedDayNumberForPlanItem(item);
  const day = window.FitnessRpgPrograms.getProgramDay(
    item.programId,
    dayNumber,
    weekNumber
  );

  return {
    ...item,
    type: "program",
    program,
    day,
    weekNumber,
    dayNumber,
    title: day?.optional ? item.title : program.title,
    subtitle: `Aujourd’hui · ${item.dayLabel} · Semaine ${weekNumber} · Jour ${dayNumber}`,
    description: day
      ? `${day.title} · ${day.difficultyLabel || program.duration}`
      : `${program.objective} · ${program.duration}`
  };
};

window.FitnessRpgPrograms.getTodayQuest = function getTodayQuest() {
  return window.FitnessRpgPrograms.getTodayPlanningQuest();
};

// ============================================================
// Séances futures / objectif
// ============================================================

window.FitnessRpgPrograms.getCompletedProgramDays = function getCompletedProgramDays(programId) {
  const entries = window.FitnessRpgState?.getAllEntries?.() || [];

  return new Set(
    entries
      .filter((entry) => entry.type === "program" && entry.programId === programId)
      .map((entry) => {
        const weekNumber = Number(entry.weekNumber || 1);
        const dayNumber = Number(entry.dayNumber || 0);

        if (dayNumber) return `${weekNumber}-${dayNumber}`;

        const match = String(entry.title || "").match(/Jour\s+(\d+)/i);
        return match ? `1-${Number(match[1])}` : null;
      })
      .filter(Boolean)
  );
};

window.FitnessRpgPrograms.getNextProgramSession = function getNextProgramSession(programId) {
  const weeks = window.FitnessRpgPrograms.getProgramWeeks(programId);
  const completed = window.FitnessRpgPrograms.getCompletedProgramDays(programId);
  const program = window.FitnessRpgPrograms.getProgram(programId);

  for (const week of weeks) {
    const days = Array.isArray(week.days) ? week.days : [];

    for (const day of days) {
      if (day.optional) continue;
      const weekNumber = Number(week.week || 1);
      const dayNumber = Number(day.day || 1);
      const key = `${weekNumber}-${dayNumber}`;

      if (!completed.has(key)) {
        return {
          type: "program",
          source: "active-program",
          programId,
          program,
          weekNumber,
          dayNumber,
          day,
          title: program?.title || "Programme",
          subtitle: `Semaine ${weekNumber} · Jour ${dayNumber} · ${day.title}`,
          description: program
            ? `${program.objective} · ${program.duration}`
            : "Séance du programme choisi."
        };
      }
    }
  }

  return null;
};

window.FitnessRpgPrograms.getNextGoalSession = function getNextGoalSession() {
  const goalId = window.FitnessRpgState?.getGoalId?.() || "reprise-douce";
  const goal = window.FitnessRpgConfig?.getGoalById?.(goalId);
  const activeProgramId = window.FitnessRpgState?.getActiveProgramId?.();
  const progression = Array.isArray(goal?.programProgression)
    ? goal.programProgression
    : [];

  const fallbackProgression = [
    "eveil-heros",
    "marche-aventurier",
    "coeur-dragon"
  ];

  const programIds = progression.length ? progression : fallbackProgression;
  const objectiveOnlyIds = programIds.filter((programId) => {
    return programId !== activeProgramId;
  });

  for (const programId of objectiveOnlyIds.length ? objectiveOnlyIds : programIds) {
    const session = window.FitnessRpgPrograms.getNextProgramSession(programId);

    if (session) {
      return {
        ...session,
        source: "goal",
        goalId,
        goal
      };
    }
  }

  return window.FitnessRpgPrograms.getNextProgramSession("eveil-heros");
};

// ============================================================
// Démarrage depuis planning / rattrapage
// ============================================================

window.FitnessRpgPrograms.openPlanningProgram = function openPlanningProgram(options = {}) {
  const programId = options.programId;
  if (!programId) return;
  const hero = window.FitnessRpgHeroPlanning;
  if (options.forecast) {
    const workout = window.FitnessRpgPrograms.getProgramDay(programId, options.dayNumber, options.weekNumber);
    if (!workout) return;
    const render = window.FitnessRpgRender;
    const adapted = hero?.isPersonalized?.() ? hero.adaptWorkout(programId,workout,{weekNumber:options.weekNumber,planningSource:options.planningSource}) : null;
    render.showModal({ title:workout.title, message:"Prévision : cette séance sera accessible après la progression requise du programme.",okText:"Fermer" });
    const mount = document.querySelector("#rpgModalMessage");
    if (mount) mount.insertAdjacentHTML("beforeend",render.renderProgramExerciseBlocksHtml(adapted ? adapted.exercises : workout.exercises));
    return;
  }
  if (options.start && hero?.isPersonalized?.() && (hero.savedSelection?.() || window.FitnessRpgWeightPlanning?.enabled?.())
      && !hero.requestRecovery(() => window.FitnessRpgPrograms.openPlanningProgram(options))) return;

  const item = {
    index: Number(options.planningIndex || 0),
    dayLabel: options.planningDayLabel || "",
    title: options.planningTitle || "",
    programId,
    weekNumber: options.weekNumber,
    dayNumber: options.dayNumber,
    source: options.planningSource || "planning",
    dateKey: options.planningDateKey || ""
  };

  const weekNumber = options.scheduled ? options.weekNumber
    : window.FitnessRpgPrograms.getSuggestedWeekNumberForPlanItem(item);
  const dayNumber = options.scheduled ? options.dayNumber
    : window.FitnessRpgPrograms.getSuggestedDayNumberForPlanItem(item);

  window.FitnessRpgPrograms.openProgramDetail(programId, {
    weekNumber,
    dayNumber,
    planningDateKey: item.dateKey,
    planningIndex: item.index,
    planningDayLabel: item.dayLabel,
    planningTitle: item.title,
    planningSource: item.source
  });
  if (options.start) window.FitnessRpgPrograms.validateProgramDay(programId, dayNumber, weekNumber, {
    planningDateKey:item.dateKey, planningIndex:item.index, planningSource:item.source
  });
};

window.FitnessRpgPrograms.startTodayPlanningSession = function startTodayPlanningSession() {
  if (!window.FitnessRpgState?.hasProfile?.()) {
    window.FitnessRpgPrograms.showMessage({
      icon: "🧙",
      title: "Héros requis",
      message: "Crée d’abord ton héros.",
      okText: "Créer mon héros",
      onOk: () => {
        window.FitnessRpgNavigation?.openHeroSetup?.();
      }
    });
    return;
  }

  const quest = window.FitnessRpgPrograms.getTodayPlanningQuest();

  if (quest.source === "boss-locked") {
    window.FitnessRpgPrograms.startWeeklyCatchupSession();
    return;
  }

  if (quest.type === "program-boss") {
    window.FitnessRpgPrograms.openProgramDetail(quest.programId, {
      weekNumber: quest.weekNumber || 1,
      dayNumber: 1
    });

    window.setTimeout(() => {
      document.querySelector(".program-boss-choice")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }, 120);
    return;
  }

  if (!quest.programId || quest.type === "rest" || quest.type === "boss") {
    window.FitnessRpgPrograms.showMessage({
      icon: quest.type === "boss" ? "🐉" : "🌙",
      title: quest.type === "boss" ? "Défi hebdomadaire" : "Jour de repos",
      message: quest.type === "boss"
        ? "Aucun boss de programme n’est disponible pour cette séance."
        : "Aujourd’hui, c’est repos. Ton héros a aussi droit à sa taverne.",
      okText: "Compris"
    });
    return;
  }

  window.FitnessRpgPrograms.openPlanningProgram({programId:quest.programId, weekNumber:quest.weekNumber,
    dayNumber:quest.dayNumber, scheduled:true, forecast:quest.forecast, start:true,
    planningDateKey:quest.dateKey, planningIndex:quest.index, planningSource:quest.source});
};

window.FitnessRpgPrograms.getMissingMainSessionsThisWeek = function getMissingMainSessionsThisWeek() {
  const model = window.FitnessRpgPrograms.getPlanningCalendar();
  return model.days.flatMap(day => day.sessions.filter(s => s.source === "active-program" && !s.completed && !s.forecast)
    .map(s => ({ ...s, index:day.index, dayLabel:day.label, dateKey:day.dateKey, scheduled:true, done:false })));
};

window.FitnessRpgPrograms.startWeeklyCatchupSession = function startWeeklyCatchupSession() {
  const missing = window.FitnessRpgPrograms.getMissingMainSessionsThisWeek();

  if (!missing.length) {
    window.FitnessRpgPrograms.showMessage({
      icon: "✅",
      title: "Semaine complète",
      message: "Toutes les séances principales sont déjà validées.",
      okText: "Parfait"
    });
    return;
  }

  const item = missing[0];
  const weekNumber = window.FitnessRpgPrograms.getSuggestedWeekNumberForPlanItem(item);
  const dayNumber = window.FitnessRpgPrograms.getSuggestedDayNumberForPlanItem(item);

  const planningContext = {
    planningDateKey: item.dateKey,
    planningIndex: item.index,
    planningDayLabel: item.dayLabel,
    planningTitle: item.title,
    planningSource: `catchup-${item.source || "planning"}`
  };

  window.FitnessRpgPrograms.openProgramDetail(item.programId, {
    weekNumber,
    dayNumber,
    ...planningContext
  });

  window.setTimeout(() => {
    window.FitnessRpgPrograms.validateProgramDay(
      item.programId,
      dayNumber,
      weekNumber,
      planningContext
    );
  }, 120);
};

// ============================================================
// Quête du jour
// ============================================================

window.FitnessRpgPrograms.openTodayProgram = function openTodayProgram() {
  const quest = window.FitnessRpgPrograms.getTodayPlanningQuest();
  if (!quest) return;

  if (quest.source === "boss-locked") {
    window.FitnessRpgPrograms.startWeeklyCatchupSession();
    return;
  }

  if (quest.type === "program-boss") {
    window.FitnessRpgPrograms.openProgramDetail(quest.programId, {
      weekNumber: quest.weekNumber || 1,
      dayNumber: 1
    });
    return;
  }

  if (!quest.programId || quest.type === "rest" || quest.type === "boss") {
    window.FitnessRpgPrograms.showMessage({
      icon: quest.type === "boss" ? "🐉" : "🌙",
      title: quest.type === "boss" ? "Défi hebdomadaire" : "Jour de repos",
      message: quest.type === "boss"
        ? "Aucun boss de programme n’est disponible pour cette séance."
        : "Aujourd’hui, ton planning indique repos ou récupération douce.",
      okText: "Compris"
    });
    return;
  }

  window.FitnessRpgPrograms.openProgramDetail(quest.programId, {
    weekNumber: quest.weekNumber || 1,
    dayNumber: quest.dayNumber || 1
  });
};

window.FitnessRpgPrograms.validateTodayRecommendedProgram = function validateTodayRecommendedProgram() {
  const quest = window.FitnessRpgPrograms.getTodayPlanningQuest();

  if (
    !quest?.programId
    || quest.type === "program-boss"
    || quest.type === "boss-locked"
    || quest.type === "boss"
    || quest.type === "rest"
  ) {
    window.FitnessRpgPrograms.openTodayProgram();
    return;
  }

  window.FitnessRpgPrograms.validateProgramDay(
    quest.programId,
    quest.dayNumber || 1,
    quest.weekNumber || 1
  );
};

// ============================================================
// Validation d’une séance de programme
// ============================================================

window.FitnessRpgPrograms.validateProgramDay = function validateProgramDay(
  programId,
  dayNumber,
  weekNumber = 1,
  options = {}
) {
  if (!window.FitnessRpgState?.hasProfile?.()) {
    window.FitnessRpgPrograms.showMessage({
      icon: "🧙",
      title: "Héros requis",
      message: "Crée d’abord ton héros.",
      okText: "Créer mon héros",
      onOk: () => {
        window.FitnessRpgNavigation?.openHeroSetup?.();
      }
    });
    return;
  }

  const program = window.FitnessRpgPrograms.getProgram(programId);
  const day = window.FitnessRpgPrograms.getProgramDay(programId, dayNumber, weekNumber);

  if (!program || !day) {
    window.FitnessRpgPrograms.showMessage({
      icon: "⚠️",
      title: "Séance introuvable",
      message: "Programme ou séance introuvable.",
      okText: "Compris"
    });
    return;
  }

  const repeat = window.FitnessRpgPrograms.getRepeatWeek(programId);
  if (repeat && (Number(repeat.weekNumber) !== Number(weekNumber)
      || Number(repeat.nextDay) !== Number(dayNumber))) {
    window.FitnessRpgPrograms.showMessage({
      icon: "🌅", title: "Semaine en révision",
      message: `Termine d'abord la séance ${repeat.nextDay} de la semaine ${repeat.weekNumber}, ou annule la révision.`,
      okText: "Compris"
    });
    return;
  }

  const browser = window.FitnessRpgPrograms.programBrowser || {};
  const browserMatches =
    browser.programId === programId
    && Number(browser.weekNumber || 1) === Number(weekNumber || 1)
    && Number(browser.dayNumber || 1) === Number(dayNumber || 1);

  const planningContext = {
    planningDateKey: options.planningDateKey || (browserMatches ? browser.planningDateKey : null),
    planningIndex: options.planningIndex ?? (browserMatches ? browser.planningIndex : null),
    planningDayLabel: options.planningDayLabel || (browserMatches ? browser.planningDayLabel : null),
    planningTitle: options.planningTitle || (browserMatches ? browser.planningTitle : null),
    planningSource: options.planningSource || (browserMatches ? browser.planningSource : null)
  };

  const existing = window.FitnessRpgState.getActiveProgramSession?.();
  const resuming = window.FitnessRpgPrograms.isSameActiveProgramSession(existing, { type: "program", programId, weekNumber, dayNumber });
  const hero = window.FitnessRpgHeroPlanning;
  if (!resuming && ["active-program","program-optional","goal","catchup-active-program"].includes(planningContext.planningSource)
      && hero?.declaredRest?.(window.FitnessRpgState.todayKey())) {
    window.FitnessRpgPrograms.showMessage({title:"Repos confirmé",message:"Revois ta récupération avant de démarrer."});
    return;
  }
  if (!resuming && ["active-program","program-optional","goal","catchup-active-program"].includes(planningContext.planningSource)
      && hero?.isPersonalized?.() && (hero.savedSelection?.() || window.FitnessRpgWeightPlanning?.enabled?.())
      && !hero.requestRecovery(() => window.FitnessRpgPrograms.validateProgramDay(programId,dayNumber,weekNumber,options))) return;
  if (!resuming && window.FitnessRpgWeightPlanning?.allowWorkout(programId, day, { dayNumber: Number(dayNumber) }) === false) return;
  if (!resuming && window.FitnessRpgHeroPlanning?.allowWorkout(programId, day, {
    dayNumber: Number(dayNumber), weekNumber: Number(weekNumber), planningSource: planningContext.planningSource
  }) === false) return;

  const startDecision = window.FitnessRpgPrograms.prepareProgramSessionStart({
    type: "program",
    programId,
    weekNumber: Number(weekNumber || 1),
    dayNumber: Number(dayNumber || 1)
  });

  if (!startDecision.allowed) return;

  if (startDecision.resume) {
    window.FitnessRpgPrograms.setProgramBrowserSelection(
      programId,
      weekNumber,
      dayNumber,
      startDecision.session || planningContext
    );
    window.FitnessRpgRender?.renderProgramDetail?.(programId);
    window.FitnessRpgPrograms.scrollToProgramDetail();
    return;
  }

  const activeSession = window.FitnessRpgState.startProgramSession?.(
    programId,
    dayNumber,
    weekNumber,
    planningContext
  );

  const session = activeSession || window.FitnessRpgState.getActiveProgramSession?.();

  if (!session) {
    window.FitnessRpgPrograms.showMessage({
      icon: "⚠️",
      title: "Démarrage impossible",
      message: "La séance n’a pas pu être démarrée.",
      okText: "Compris"
    });
    return;
  }

  session.type = "program";
  session.programId = programId;
  session.dayNumber = Number(dayNumber || 1);
  session.weekNumber = Number(weekNumber || 1);
  session.planningDateKey = planningContext.planningDateKey || null;
  session.planningIndex = planningContext.planningIndex ?? null;
  session.planningDayLabel = planningContext.planningDayLabel || null;
  session.planningTitle = planningContext.planningTitle || null;
  session.planningSource = planningContext.planningSource || null;
  session.completedExerciseIds = Array.isArray(session.completedExerciseIds)
    ? session.completedExerciseIds
    : [];
  session.completedExerciseKeys = Array.isArray(session.completedExerciseKeys)
    ? session.completedExerciseKeys
    : [];

  window.FitnessRpgState.saveActiveProgramSession?.();

  window.FitnessRpgPrograms.setProgramBrowserSelection(
    programId,
    weekNumber,
    dayNumber,
    planningContext
  );

  window.FitnessRpgRender?.renderProgramDetail?.(programId);

  window.setTimeout(() => {
    document.querySelector("#activeProgramSession")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }, 80);
};

window.FitnessRpgPrograms.validateProgramExercise = function validateProgramExercise(
  exerciseId,
  exerciseKey = null
) {
  const session = window.FitnessRpgState?.getActiveProgramSession?.();
  if (!session) return;

  const key = exerciseKey || exerciseId;
  window.FitnessRpgState.completeProgramSessionExercise?.(key);
  

  const exercise = window.FitnessRpgData?.getExerciseById?.(exerciseId);
  const coachId = window.FitnessRpgState?.getCoachId?.();

  if (exercise && coachId) {
    const message = window.FitnessRpgData?.getCoachMessage?.(
      coachId,
      "complete",
      exercise.id
    );

    if (message) window.FitnessRpgPrograms.setCoachMessage(message);
  }

  window.FitnessRpgRender?.renderProgramDetail?.(session.programId);
};

window.FitnessRpgPrograms.getCompletedExerciseKeys = function getCompletedExerciseKeys(session = null) {
  const activeSession = session || window.FitnessRpgState?.getActiveProgramSession?.();
  if (!activeSession) return [];

  const completed = activeSession.completedExerciseKeys
    || activeSession.completedExerciseIds
    || [];

  return Array.isArray(completed) ? completed : [];
};

window.FitnessRpgPrograms.getBossBattleProgress = function getBossBattleProgress(session, workout) {
  const exercises = workout?.exercises;
  if (session?.type !== "program-boss" || !Array.isArray(exercises) || !exercises.length) return null;

  const checks = new Set([
    ...window.FitnessRpgPrograms.getCompletedExerciseKeys(session),
    ...(Array.isArray(session.completedExerciseIds) ? session.completedExerciseIds : [])
  ]);

  exercises.forEach(({ exerciseId }, index) => {
    if (checks.has(`${index}-${exerciseId}`)) {
      // Certains anciens profils enregistraient à la fois la clé et l’identifiant.
      checks.delete(exerciseId);
    }
  });

  const completedKeys = exercises.flatMap(({ exerciseId }, index) => {
    const key = `${index}-${exerciseId}`;
    return checks.has(key) || checks.delete(exerciseId) ? [key] : [];
  });
  const maxHp = Math.max(100, exercises.length);
  const hp = Math.ceil(maxHp * (exercises.length - completedKeys.length) / exercises.length);
  return { completedKeys, maxHp, hp };
};

window.FitnessRpgPrograms.isActiveProgramSessionComplete = function isActiveProgramSessionComplete() {
  const session = window.FitnessRpgState?.getActiveProgramSession?.();
  if (!session) return false;

  const workout = window.FitnessRpgPrograms.getActiveProgramWorkout(session);

  if (!workout || !Array.isArray(workout.exercises) || !workout.exercises.length) {
    return false;
  }

  if (session.type === "program-boss") {
    return window.FitnessRpgPrograms.getBossBattleProgress(session, workout)?.hp === 0;
  }

  const completed = window.FitnessRpgPrograms.getCompletedExerciseKeys(session);

  return workout.exercises.every((item, index) => {
    const key = `${index}-${item.exerciseId}`;
    return completed.includes(key) || completed.includes(item.exerciseId);
  });
};

window.FitnessRpgPrograms.resolveBadgeRewardMessage = function resolveBadgeRewardMessage(badgeId) {
  if (!badgeId) return "";

  const badge = (window.FitnessRpgData?.badges || []).find((item) => {
    return item.id === badgeId;
  });

  const badgeTitle = badge?.title || badgeId;

  if (window.FitnessRpgState?.hasBadge?.(badgeId)) {
    return `Badge déjà gagné : ${badgeTitle}.`;
  }

  const unlocked = window.FitnessRpgState?.unlockBadge?.(badgeId);
  return unlocked
    ? `Badge débloqué : ${badgeTitle}.`
    : `Badge déjà gagné : ${badgeTitle}.`;
};

window.FitnessRpgPrograms.finishProgramSession = function finishProgramSession() {
  const session = window.FitnessRpgState?.getActiveProgramSession?.();
  if (!session) return;

  if (session.type === "program-boss") {
    window.FitnessRpgPrograms.finishProgramBossSession();
    return;
  }

  if (!window.FitnessRpgPrograms.isActiveProgramSessionComplete()) {
    window.FitnessRpgPrograms.showMessage({
      icon: "🛡️",
      title: "Séance incomplète",
      message: "Valide tous les exercices avant de terminer la séance.",
      okText: "Compris"
    });
    return;
  }

  const program = window.FitnessRpgPrograms.getProgram(session.programId);
  const day = window.FitnessRpgPrograms.getProgramDay(
    session.programId,
    session.dayNumber,
    session.weekNumber || 1
  );

  if (!program || !day) {
    window.FitnessRpgPrograms.showMessage({
      icon: "⚠️",
      title: "Séance introuvable",
      message: "Impossible de terminer cette séance.",
      okText: "Compris"
    });
    return;
  }

  // La révision ne modifie ni les entrées, ni l'XP, ni les badges, ni la série.
  if (window.FitnessRpgPrograms.finishRepeatDay(session)) return;

  const state = window.FitnessRpgState;
  if (day.optional && day.xp === 0) {
    const render = window.FitnessRpgRender;
    const levelBefore = render?.getLevelSnapshot?.();
    let earned;
    try {
      const workout = window.FitnessRpgPrograms.getActiveProgramWorkout(session);
      const endurance = day.standingExercises || program.id === "phenix-ardent" || session.planningSource === "hero-optional"
        ? window.FitnessRpgWeightPlanning?.enduranceByActivity(workout?.exercises || day.exercises)
        : null;
      earned = state.completeProgramComplement(
        program.id, Number(session.weekNumber || 1), Number(day.day), day.title, endurance
      );
    } catch (error) {
      console.error("Fitness RPG - complément impossible à sauvegarder :", error);
      window.FitnessRpgPrograms.showMessage({
        icon: "⚠️",
        title: "Sauvegarde interrompue",
        message: "Le complément reste ouvert. Vérifie le stockage disponible puis réessaie.",
        okText: "Compris"
      });
      return;
    }
    state.clearActiveProgramSession();
    if (earned?.xp) {
      render?.queueWorkoutSummary?.({
        type: "program",
        icon: "✅",
        eyebrow: "Complément terminé",
        title: day.title,
        subtitle: program.title,
        durationSeconds: render?.getElapsedSeconds?.(session.startedAt),
        xp: earned.xp,
        items: window.FitnessRpgPrograms.buildWorkoutSummaryItems(day.exercises),
        rewards: earned.gold ? [{ icon: "🪙", text: `+${earned.gold} PO` }] : [],
        levelBefore,
        levelAfter: render?.getLevelSnapshot?.()
      });
    } else {
      window.FitnessRpgPrograms.showMessage({
        icon: "✅",
        title: "Complément terminé",
        message: "Les récompenses déjà obtenues sont conservées.",
        okText: "Continuer"
      });
    }
    render?.renderAll?.();
    render?.renderProgramDetail?.(program.id);
    return;
  }

  if (session.id && state.getAllEntries().some((entry) => entry.id === session.id)) {
    state.clearActiveProgramSession();
    window.FitnessRpgRender?.renderAll?.();
    return;
  }

  // Une séance déjà récompensée ne peut pas générer de nouveaux gains.
  const dayAlreadyRewarded = (window.FitnessRpgState?.getAllEntries?.() || []).some((entry) =>
    entry.type === "program"
    && entry.programId === session.programId
    && Number(entry.weekNumber || 1) === Number(session.weekNumber || 1)
    && Number(entry.dayNumber) === Number(session.dayNumber)
  );
  if (dayAlreadyRewarded) {
    window.FitnessRpgState.clearActiveProgramSession?.();
    window.FitnessRpgPrograms.showMessage({
      icon: "🛡️", title: "Séance refaite",
      message: "Tes XP, badges et progrès acquis sont conservés.",
      okText: "Compris"
    });
    window.FitnessRpgRender?.renderAll?.();
    return;
  }

  const badgeIdsBefore = window.FitnessRpgRender?.captureBadgeIds?.() || [];
  const levelBefore = window.FitnessRpgRender?.getLevelSnapshot?.();
  const bossWasUnlocked = window.FitnessRpgPrograms.isProgramBossUnlocked(
    session.programId,
    session.weekNumber || 1
  );
  const durationSeconds = window.FitnessRpgRender?.getElapsedSeconds?.(session.startedAt);

  const completedWorkout = window.FitnessRpgPrograms.getActiveProgramWorkout(session);
  const baseXp = window.FitnessRpgProgress?.calculateProgramSessionXp
    ? window.FitnessRpgProgress.calculateProgramSessionXp(
        session.programId,
        session.dayNumber,
        session.weekNumber || 1
      )
    : window.FitnessRpgPrograms.calculateProgramDayXp(
        session.programId,
        session.dayNumber,
        session.weekNumber || 1
      );

  const difficulty = window.FitnessRpgProgress?.getProgramDayDifficulty?.(day) || {
    label: day.difficultyLabel || "Séance"
  };

  const weekNumber = Number(session.weekNumber || 1);
  const dayNumber = Number(session.dayNumber || day.day || 1);
  const title = `${program.title} · Semaine ${weekNumber} · Jour ${dayNumber} · ${day.title}`;
  const entryDate = session.planningDateKey || window.FitnessRpgState?.todayKey?.();

  const familiarPassive = window.FitnessRpgRewards?.getGuidedSessionPassive?.(
    session, weekNumber, dayNumber
  ) || null;
  const familiarBonusXp = familiarPassive?.xp || 0;
  const xp = baseXp + familiarBonusXp;

  let completion;
  try {
    completion = state.addTrainingEntry({
      id: session.id,
      date: entryDate,
      type: "program",
      sportId: "program",
      sportTitle: "Programme",
      programId: program.id,
      programTitle: program.title,
      weekNumber,
      dayNumber,
      planningDateKey: session.planningDateKey || null,
      planningIndex: session.planningIndex ?? null,
      planningDayLabel: session.planningDayLabel || null,
      planningTitle: session.planningTitle || null,
      planningSource: session.planningSource || null,
      title,
      amount: 1,
      unit: "séance",
      xp: baseXp,
      weightStrength: (session.weightPlanningWorkout || session.heroPlanningWorkout) && window.FitnessRpgWeightPlanning?.hasStrength(completedWorkout?.exercises),
      weightVariant: (session.weightPlanningWorkout || session.heroPlanningWorkout) && session.weightVariant,
      heroPlanningFocus: session.heroPlanningFocus,
      heroProgressed: session.heroProgressed,
      enduranceByActivity: window.FitnessRpgWeightPlanning?.enduranceByActivity(completedWorkout?.exercises || day.exercises)
    }, {
      familiarPassive,
      campGold: day.optional ? 5 : 10,
      journalText: `${difficulty.label} terminée : ${(completedWorkout?.exercises || day.exercises || []).length} exercices validés.`
    });
  } catch (error) {
    console.error("Fitness RPG - séance impossible à sauvegarder :", error);
    state.loadProfile();
    window.FitnessRpgPrograms.showMessage({
      icon: "⚠️",
      title: "Sauvegarde de séance interrompue",
      message: "La séance reste ouverte. Vérifie le stockage disponible puis réessaie.",
      okText: "Compris"
    });
    return;
  }

  if (!completion) {
    window.FitnessRpgState.clearActiveProgramSession();
    window.FitnessRpgRender?.renderAll?.();
    return;
  }

  window.FitnessRpgState.setPose?.("victory");

  const familiarReward = window.FitnessRpgRewards?.addFamiliarAffinity?.(
    2,
    "session",
    session.id || null
  ) || null;

  window.FitnessRpgState.clearActiveProgramSession?.();

  const coachId = window.FitnessRpgState.getCoachId?.();
  const message = window.FitnessRpgData?.getCoachMessage?.(coachId, "complete");

  window.FitnessRpgPrograms.setCoachMessage(
    `${message || "Séance terminée !"} +${xp} XP.`
  );

  const weeklyBonusStatus = window.FitnessRpgProgress?.getWeeklyPlanningBonusStatus?.();
  const weeklyBonusEarned = window.FitnessRpgProgress?.checkWeeklyPlanningBonus?.() === true;
  const bonusXp = weeklyBonusEarned ? Number(weeklyBonusStatus?.xp || 0) : 0;

  window.FitnessRpgProgress?.checkBadges?.();

  const newBadges = window.FitnessRpgRender?.getNewBadgeRewards?.(badgeIdsBefore) || [];
  const rewards = newBadges.map((badge) => ({
    icon: badge.icon || "🏅",
    text: `Badge débloqué : ${badge.title}`
  }));
  if (completion?.gold) rewards.push({ icon: "🪙", text: `+${completion.gold} PO` });
  const campaignTrophy = window.FitnessRpgCamp?.getTrophy(completion?.campaignTrophyId);
  if (campaignTrophy) rewards.push({ icon: "🏆", text: `Trophée obtenu · ${campaignTrophy.name}`, trophyId: campaignTrophy.id });
  if (familiarPassive) {
    rewards.push({
      icon: "🐾",
      text: `${familiarPassive.familiar.name} · bonus passif +${familiarBonusXp} XP`
    });
  }
  if (familiarReward?.familiar) {
    rewards.push({
      icon: "🐾",
      text: `${familiarReward.familiar.name} gagne +${familiarReward.gain} Affinité`
    });
  }

  const bossNowUnlocked = window.FitnessRpgPrograms.isProgramBossUnlocked(program.id, weekNumber);

  if (!bossWasUnlocked && bossNowUnlocked) {
    rewards.push({
      icon: "🐉",
      text: `Boss de la semaine ${weekNumber} débloqué`
    });
  }

  if (weeklyBonusEarned) {
    rewards.push({
      icon: "📅",
      text: `Bonus planning hebdomadaire : +${bonusXp} XP`
    });
  }

  const programProgress = window.FitnessRpgPrograms.getProgramCompletionProgress(program.id);

  window.FitnessRpgRender?.queueWorkoutSummary?.({
    type: "program",
    icon: "⚔️",
    eyebrow: "Séance de programme accomplie",
    title: day.title,
    subtitle: `${program.title} · Semaine ${weekNumber} · Jour ${dayNumber}`,
    durationSeconds,
    xp: xp + bonusXp,
    baseXp,
    bonusXp: bonusXp + familiarBonusXp,
    items: window.FitnessRpgPrograms.buildWorkoutSummaryItems(completedWorkout?.exercises || day.exercises),
    progress: {
      label: program.title,
      value: programProgress.completed,
      max: programProgress.total,
      percent: programProgress.percent,
      text: `${programProgress.completed} / ${programProgress.total} séances principales terminées`
    },
    rewards,
    familiarReward,
    coachMessage: `${message || "Séance terminée !"} +${xp} XP.`,
    levelBefore,
    levelAfter: window.FitnessRpgRender?.getLevelSnapshot?.()
  });

  window.FitnessRpgRender?.renderAll?.();

  window.setTimeout(() => {
    window.FitnessRpgRender?.renderProgramDetail?.(program.id);
    window.FitnessRpgPrograms.scrollToProgramDetail();
  }, 80);
};

window.FitnessRpgPrograms.finishProgramBossSession = function finishProgramBossSession() {
  const session = window.FitnessRpgState?.getActiveProgramSession?.();

  if (!session || session.type !== "program-boss") return;

  if (!window.FitnessRpgPrograms.isActiveProgramSessionComplete()) {
    window.FitnessRpgPrograms.showMessage({
      icon: "🛡️",
      title: "Boss incomplet",
      message: "Valide tous les exercices avant de terminer le boss.",
      okText: "Compris"
    });
    return;
  }

  const program = window.FitnessRpgPrograms.getProgram(session.programId);
  const activeBossWorkout = window.FitnessRpgPrograms.getActiveProgramWorkout(session);
  const boss = activeBossWorkout?.boss || window.FitnessRpgPrograms.getProgramBoss(
    session.programId,
    session.weekNumber || 1
  );

  const variant = activeBossWorkout || window.FitnessRpgPrograms.getProgramBossVariant(
    session.programId,
    session.weekNumber || 1,
    session.bossVariant || "indoor"
  );

  const safeVariant = variant || {
    id: session.bossVariant || "indoor",
    label: session.bossVariant === "outdoor"
      ? "🌲 Boss Extérieur"
      : "🏠 Boss Intérieur",
    title: boss?.title || "Boss",
    exercises: boss?.exercises || []
  };

  if (!program || !boss) {
    window.FitnessRpgPrograms.showMessage({
      icon: "⚠️",
      title: "Boss introuvable",
      message: "Impossible de terminer ce boss.",
      okText: "Compris"
    });
    return;
  }

  // Bloquer toute seconde attribution des XP, badges et coffres d'un boss vaincu.
  const bossAlreadyRewarded = (window.FitnessRpgState?.getAllEntries?.() || []).some((entry) =>
    entry.type === "program-boss"
    && entry.programId === session.programId
    && window.FitnessRpgPrograms.getProgramEntryPosition(entry).weekNumber === Number(session.weekNumber || 1)
  );
  if (bossAlreadyRewarded) {
    window.FitnessRpgState.clearActiveProgramSession?.();
    window.FitnessRpgPrograms.showMessage({
      icon: "🏅", title: "Mission rejouée",
      message: "Ta victoire et les récompenses déjà acquises sont conservées.",
      okText: "Compris"
    });
    window.FitnessRpgRender?.renderAll?.();
    return;
  }

  const badgeIdsBefore = window.FitnessRpgRender?.captureBadgeIds?.() || [];
  const levelBefore = window.FitnessRpgRender?.getLevelSnapshot?.();
  const durationSeconds = window.FitnessRpgRender?.getElapsedSeconds?.(session.startedAt);
  // Après une remise à zéro du programme, le trophée atteste encore de la victoire.
  const pastTrophy = window.FitnessRpgCamp?.getTrophyForVictory?.({ ...session, badgeId: boss.badgeId });
  // La Cape étoilée récompense aussi une campagne sans le boss facultatif.
  const profile = window.FitnessRpgState.getProfile();
  const astral = session.programId === "tour-mage" && Number(session.weekNumber) === 4;
  const replay = astral
    ? (window.FitnessRpgAstral?.won(profile?.camp) ?? !!profile?.camp?.claims?.['["boss","tour-mage",4]'])
      || profile?.badges?.includes("tour-mage-vaincu")
    : pastTrophy && profile?.camp?.owned.includes(pastTrophy.id);
  const xp = replay ? 0 : Number(boss.xp || 50);
  const weekNumber = Number(session.weekNumber || 1);
  const title = `${program.title} · Semaine ${weekNumber} · ${boss.title} · ${safeVariant.label || safeVariant.title}`;

  // Victories outside the selected planning program must not invoke or change its calendar.
  const P = window.FitnessRpgPrograms;
  const calendar = P.getPlanningProgramId() === session.programId
    && P.isProgramBossUnlocked(session.programId, weekNumber) ? P.getPlanningCalendar() : null;
  const replacement = calendar?.boss?.weekNumber === weekNumber && calendar.optionalRemaining > 0
    ? calendar.days.find(day=>day.bossChoice)?.sessions.find(s=>s.source!=="active-program" && !s.completed)
      || calendar.optional.find(s=>!s.completedThisWeek) : null;
  let completion;
  try {
    completion = window.FitnessRpgState.addTrainingEntry?.({
      id: session.id,
      type: "program-boss",
      ...(replacement && { planningSource:"boss-optional",
        planningReplacedOptional:`${replacement.programId}:${replacement.weekNumber}:${replacement.dayNumber}` }),
      sportId: "program-boss",
      sportTitle: "Boss de programme",
      programId: program.id,
      programTitle: program.title,
      weekNumber,
      dayNumber: 0,
      bossTitle: boss.title,
      bossVariant: safeVariant.id || session.bossVariant || "indoor",
      badgeId: boss.badgeId || null,
      title,
      amount: 1,
      unit: "boss",
      weightStrength: (session.weightPlanningWorkout || session.heroPlanningWorkout) && window.FitnessRpgWeightPlanning?.hasStrength(safeVariant.exercises),
      weightVariant: (session.weightPlanningWorkout || session.heroPlanningWorkout) && session.weightVariant,
      heroPlanningFocus: session.heroPlanningFocus,
      heroProgressed: session.heroProgressed,
      enduranceByActivity: window.FitnessRpgWeightPlanning?.enduranceByActivity(safeVariant.exercises),
      xp
    }, {
      campGold: replay ? 0 : 20,
      journalText: `${boss.title} vaincu en version ${safeVariant.label || safeVariant.id || "boss"}.`
    });
  } catch (error) {
    console.error("Fitness RPG - victoire impossible à sauvegarder :", error);
    window.FitnessRpgState.loadProfile();
    window.FitnessRpgPrograms.showMessage({
      icon: "⚠️",
      title: "Sauvegarde interrompue",
      message: "Le combat reste ouvert. Vérifie le stockage disponible puis réessaie.",
      okText: "Compris"
    });
    return;
  }


  if (!completion || replay) {
    window.FitnessRpgState.clearActiveProgramSession();
    if (replay) window.FitnessRpgPrograms.showMessage({
      icon: "🏅", title: "Mission rejouée",
      message: "Ta victoire est enregistrée. Tu conserves le trophée et les récompenses déjà obtenus.",
      okText: "Compris"
    });
    window.FitnessRpgRender?.renderAll?.();
    return;
  }

  const badgeMessage = window.FitnessRpgPrograms.resolveBadgeRewardMessage(boss.badgeId);
  const chestReward = boss.chest
    ? window.FitnessRpgRewards?.drawChestFamiliarReward?.()
    : null;

  const chestMessage = chestReward?.success
    ? window.FitnessRpgRewards?.getChestRewardMessage?.(chestReward)
    : "";

  window.FitnessRpgState.setPose?.("victory");

  const familiarReward = window.FitnessRpgRewards?.addFamiliarAffinity?.(
    5,
    "boss",
    session.id || null
  ) || null;

  window.FitnessRpgState.clearActiveProgramSession?.();

  const victoryMessage = boss.chest
    ? `Boss final vaincu ! +${xp} XP. Coffre de récompense débloqué.`
    : `Boss vaincu ! +${xp} XP.`;

  window.FitnessRpgPrograms.setCoachMessage(
    [victoryMessage, badgeMessage, chestMessage].filter(Boolean).join(" ")
  );

  window.FitnessRpgProgress?.checkBadges?.();

  const newBadges = window.FitnessRpgRender?.getNewBadgeRewards?.(badgeIdsBefore) || [];
  const rewards = newBadges.map((badge) => ({
    icon: badge.icon || "🏅",
    text: `Badge débloqué : ${badge.title}`
  }));

  if (completion?.gold) rewards.push({ icon: "🪙", text: `+${completion.gold} PO` });
  const campaignTrophy = window.FitnessRpgCamp?.getTrophy(completion?.campaignTrophyId);
  if (campaignTrophy) {
    rewards.push({ icon: "🏆", text: `Trophée obtenu · ${campaignTrophy.name}`, trophyId: campaignTrophy.id });
    const dragon = window.FitnessRpgDragon?.rewards[program.id];
    if (dragon) {
      rewards.push({ icon: "🐉", text: `Équipement obtenu · ${dragon.belt}`, trophyId: `belt-${program.id}` });
      rewards.push({ icon: "📜", text: `Titre obtenu · ${dragon.title}` });
    }
  }
  if (chestReward?.success) {
    rewards.push({
      icon: "🎁",
      text: chestReward.familiar?.name
        ? `Familier obtenu : ${chestReward.familiar.name}`
        : "Coffre de familier obtenu"
    });
  }

  const trophy = window.FitnessRpgCamp?.getTrophy(completion?.trophyId);
  if (trophy) rewards.push({ icon: "🏆", text: `Trophée obtenu · ${trophy.name}`, trophyId: trophy.id });

  if (familiarReward?.familiar) {
    rewards.push({
      icon: "🐾",
      text: `${familiarReward.familiar.name} gagne +${familiarReward.gain} Affinité`
    });
  }

  const programProgress = window.FitnessRpgPrograms.getProgramCompletionProgress(program.id);

  window.FitnessRpgRender?.queueWorkoutSummary?.({
    type: "program-boss",
    icon: "🐉",
    eyebrow: "Boss vaincu",
    astralChest: completion.astralOffer === 1,
    title: boss.title,
    subtitle: `${program.title} · Semaine ${weekNumber} · ${safeVariant.label || safeVariant.title}`,
    durationSeconds,
    xp,
    items: window.FitnessRpgPrograms.buildWorkoutSummaryItems(safeVariant.exercises),
    progress: {
      label: program.title,
      value: programProgress.completed,
      max: programProgress.total,
      percent: programProgress.percent,
      text: programProgress.complete
        ? "Toutes les séances principales sont terminées"
        : `${programProgress.completed} / ${programProgress.total} séances principales terminées`
    },
    rewards,
    familiarReward,
    coachMessage: [victoryMessage, badgeMessage].filter(Boolean).join(" "),
    chestReward,
    levelBefore,
    levelAfter: window.FitnessRpgRender?.getLevelSnapshot?.()
  });

  window.FitnessRpgRender?.renderAll?.();

  window.setTimeout(() => {
    window.FitnessRpgRender?.renderProgramDetail?.(program.id);
    window.FitnessRpgPrograms.scrollToProgramDetail();
  }, 80);
};

// ============================================================
// Timer pour les exercices de programme
// ============================================================

window.FitnessRpgPrograms.getActiveProgramItemByKey = function getActiveProgramItemByKey(
  exerciseKey,
  fallbackExerciseId = null
) {
  const session = window.FitnessRpgState?.getActiveProgramSession?.();
  if (!session) return null;

  const workout = window.FitnessRpgPrograms.getActiveProgramWorkout(session);
  if (!workout || !Array.isArray(workout.exercises)) return null;

  if (exerciseKey) {
    const index = Number(String(exerciseKey).split("-")[0]);

    if (Number.isInteger(index) && index >= 0 && workout.exercises[index]) {
      return workout.exercises[index];
    }
  }

  return workout.exercises.find((item) => {
    return item.exerciseId === fallbackExerciseId;
  }) || null;
};

window.FitnessRpgPrograms.getActiveProgramItem = function getActiveProgramItem(exerciseId) {
  return window.FitnessRpgPrograms.getActiveProgramItemByKey(null, exerciseId);
};

window.FitnessRpgPrograms.programItemToSeconds = function programItemToSeconds(item) {
  if (!item) return 0;

  const amount = Number(item.amount || 0);
  const unit = String(item.unit || "").toLowerCase();

  if (!Number.isFinite(amount) || amount <= 0) return 0;
  if (unit === "sec" || unit === "seconde" || unit === "secondes") {
    return Math.round(amount);
  }
  if (unit === "min" || unit === "minute" || unit === "minutes") {
    return Math.round(amount * 60);
  }

  return 0;
};

window.FitnessRpgPrograms.openProgramExerciseTimer = function openProgramExerciseTimer(
  exerciseId,
  exerciseKey = null
) {
  const item = window.FitnessRpgPrograms.getActiveProgramItemByKey(
    exerciseKey,
    exerciseId
  );
  const exercise = window.FitnessRpgData?.getExerciseById?.(exerciseId);

  if (!item || !exercise) {
    window.FitnessRpgPrograms.showMessage({
      icon: "⚠️",
      title: "Exercice introuvable",
      message: "Impossible de trouver cet exercice dans la séance.",
      okText: "Compris"
    });
    return;
  }

  const seconds = window.FitnessRpgPrograms.programItemToSeconds(item);

  if (seconds <= 0) {
    window.FitnessRpgPrograms.showMessage({
      icon: "⏱️",
      title: "Timer indisponible",
      message: "Cet exercice n’a pas de durée à minuter.",
      okText: "Compris"
    });
    return;
  }

  if (typeof window.FitnessRpgExercises?.runTimer !== "function") {
    window.FitnessRpgPrograms.showMessage({
      icon: "⏱️",
      title: "Timer indisponible",
      message: "Le module du timer n’est pas chargé.",
      okText: "Compris"
    });
    return;
  }

  const activeSession = window.FitnessRpgState?.getActiveProgramSession?.();

  window.FitnessRpgExercises.runTimer({
    exercise,
    seconds,
    title: `${exercise.title} · ${window.FitnessRpgPrograms.formatExerciseAmount(item)}`,
    context: {
      kind: "program",
      programId: activeSession?.programId || null,
      sessionId: activeSession?.id || null,
      weekNumber: Number(activeSession?.weekNumber || 1),
      dayNumber: Number(activeSession?.dayNumber || 0),
      exerciseKey
    }
  });
};

// ============================================================
// Marquage visuel
// ============================================================

window.FitnessRpgPrograms.markCompletedProgramDays = function markCompletedProgramDays() {
  const profile = window.FitnessRpgState?.getProfile?.();
  if (!profile) return;

  const entries = window.FitnessRpgState?.getAllEntries?.() || [];

  document.querySelectorAll(".start-program-day-btn").forEach((button) => {
    const programId = button.dataset.programId;
    const weekNumber = Number(button.dataset.week || 1);
    const dayNumber = Number(button.dataset.day || 1);

    const done = entries.some((entry) => {
      return entry.type === "program"
        && entry.programId === programId
        && Number(entry.weekNumber || 1) === weekNumber
        && Number(entry.dayNumber || 0) === dayNumber;
    });

    button.classList.toggle("validated", done);
    button.textContent = done ? "Séance déjà terminée" : "Démarrer cette séance";
  });
};

// ============================================================
// Après rendu et compatibilité
// ============================================================

window.FitnessRpgPrograms.afterRender = function afterRender() {
  window.FitnessRpgPrograms.markCompletedProgramDays();
};

window.FitnessRpgPrograms.handleDocumentClick = function handleDocumentClick() {
  // Rien ici volontairement : app-navigation.js centralise les événements.
};

window.FitnessRpgPrograms.init = function initPrograms() {
  // Rien ici volontairement : app-navigation.js centralise les événements.
};
