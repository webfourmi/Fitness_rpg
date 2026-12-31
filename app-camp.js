/* Campement, portefeuille et équipement du héros. */
window.FitnessRpgCamp = (() => {
  const collections = window.FitnessRpgCollections;
  const slots = {
    head: "Tête",
    outfit: "Tenue",
    cape: "Cape",
    broche: "Accessoire",
    aura: "Aura",
    arm: "Brassard",
    belt: "Ceinture",
    feet: "Pieds"
  };
  const catalog = [
    { id: "garnet-headband", slot: "head", name: "Bandeau grenat", price: 40, style: "grenat" },
    { id: "indigo-tunic", slot: "outfit", name: "Tunique indigo", price: 65, style: "indigo" },
    { id: "moon-aura", slot: "aura", name: "Aura lunaire", price: 35, style: "lunaire" },
    { id: "sun-aura", slot: "aura", name: "Aura solaire", price: 50, style: "solaire" },
    { id: "emerald-cloak", slot: "cape", name: "Cape de l’aventurier", price: 100, style: "aventurier" },
    { id: "dragon-clasp", slot: "broche", name: "Médaillon runique", price: 150, style: "dragon" },
    { id: "dragon-scales-arm", slot: "arm", name: "Brassard des Écailles", price: 120,
      style: "dragon-scales", mark: "◆", color: "#53b28c", image: "assets/equipements/dragon_scales_arm.webp" }
  ];
  const bossGear = [
    { slot: "head", name: "Diadème du Gardien du Sceau", price: 35, style: "grenat", variant: "sceau" },
    { slot: "outfit", name: "Tunique du Golem de Marbre", price: 50, style: "indigo", variant: "marbre" },
    { slot: "cape", name: "Cape du Chevalier du Rempart", price: 65, style: "aventurier", variant: "rempart" },
    { slot: "broche", name: "Sceau du Gobelin Forgeron", price: 75, style: "dragon", variant: "forge" },
    { slot: "aura", name: "Aura du Dragon Astral", price: 85, style: "lunaire", variant: "astral" }
  ];
  const trophies = [
    { id: "trophy-marble-golem", programId: "tour-mage", week: 2, badgeId: "tour-cercle-pierre",
      name: "Broche de pierre polie", slot: "broche", style: "dragon", variant: "trophee-marbre" },
    { id: "trophy-rampart-knight", programId: "rempart-heros", week: 2, badgeId: "rempart-chevalier",
      name: "Bandeau du Rempart", slot: "head", style: "grenat", variant: "trophee-rempart" },
    { id: "trophy-astral-dragon", programId: "tour-mage", week: 4, badgeId: "tour-mage-vaincu",
      name: "Cape étoilée", slot: "cape", style: "aventurier", variant: "trophee-astral" },
    { id: "trophy-sylph-ribbon", programId: "ballet-sylphes", week: 4, badgeId: "ballet-reine-sylphes",
      name: "Ruban des Sylphes", slot: "head", style: "grenat", variant: "trophee-sylphes", art: "ribbon" },
    { id: "trophy-trail-compass", programId: "marche-aventurier", week: 4, badgeId: "marcheur-royaumes-vaincu",
      name: "Boussole des sentiers", slot: "broche", style: "dragon", variant: "trophee-sentiers", art: "compass" },
    { id: "trophy-forge-cape", programId: "forge-guerrier", week: 4, badgeId: "seigneur-forge-vaincu",
      name: "Cape de la Forge", slot: "cape", style: "aventurier", variant: "trophee-braise", art: "ember" }
  ];
  const dragonRewards = window.FitnessRpgDragon?.rewards || {};
  const dragonBelts = Object.entries(dragonRewards).map(([programId, reward]) => ({
    id: `belt-${programId}`, programId, name: reward.belt, slot: "belt", style: "dragon-belt",
    mark: reward.mark, color: reward.color
  }));
  const campaignTrophies = [
    { programId: "phenix-ardent", name: "Le Médaillon du Phénix", slot: "broche", style: "dragon", mark: "✦", color: "#e59a66", art: "emblem", image: "assets/badges/badge_phenix.webp" },
    { programId: "epreuves-forge", name: "Sceau de la Forge", slot: "broche", style: "dragon", mark: "⚒", color: "#e59a66" },
    { programId: "eveil-heros", name: "Broche de l’Aube", slot: "broche", style: "dragon", mark: "☀", color: "#e4a954" },
    { programId: "coeur-dragon", name: "Aura du Cœur-dragon", slot: "aura", style: "solaire", mark: "◉", color: "#e26749" },
    { programId: "cavalier-route", name: "Cape du Grand Chemin", slot: "cape", style: "aventurier", mark: "◇", color: "#6f8ca9" },
    { programId: "champion-arenes", name: "Couronne des Arènes", slot: "head", style: "grenat", mark: "♛", color: "#c79551" },
    { programId: "rempart-heros", name: "Cape du Bastion", slot: "cape", style: "aventurier", mark: "▥", color: "#9e3d56" },
    { programId: "bras-heros", name: "Brassard du Héros", slot: "arm", style: "brassard", mark: "◆", color: "#bdc7d0" },
    { programId: "sanctuaire-voyageur", name: "Broche du Refuge", slot: "broche", style: "dragon", mark: "❧", color: "#72ca9d" },
    { programId: "maitre-flux", name: "Aura du Courant", slot: "aura", style: "lunaire", mark: "≈", color: "#5ce2d9" },
    { programId: "archimage-corps", name: "Étole de l’Archimage", slot: "cape", style: "aventurier", mark: "✧", color: "#ebdcef" },
    { programId: "grand-maitre-arcanes", name: "Diadème des Arcanes", slot: "head", style: "grenat", mark: "✦", color: "#be91ef" },
    ...Object.entries(dragonRewards).map(([programId, reward]) => ({
      programId, name: reward.trophy, slot: "broche", style: "dragon", mark: reward.mark, color: reward.color
    }))
  ].map(item => ({ ...item, id: "trophy-campaign-" + item.programId }))
    .concat(trophies.filter(item => item.week === 4));
  const astralCrown = { id:"astral-crown", name:"Diadème des constellations", slot:"head", style:"astral-crown", mark:"✧" };
  const weightTrophies = [
    { id: "weight-traveler", name: "Bottes du voyageur", slot: "feet", style: "traveler", mark: "◈", color: "#d5a86b" },
    { id: "weight-strength", name: "Gardien de la force", slot: "arm", style: "brassard", mark: "◆", color: "#a7b5c7" },
    { id: "weight-rest", name: "Sage du campement", slot: "cape", style: "aventurier", mark: "❧", color: "#82b292" },
    { id: "weight-phoenix", name: "Phénix de la renaissance", slot: "aura", style: "solaire", mark: "✦", color: "#f98f55" }
  ];
  const trophyCatalogVersion = 4;
  const shopSelection = Object.create(null);
  let titleIndex = 0;
  const freezePrice = 60;
  const goldPerLevel = 20;
  const freePerMonth = 2;
  const maxPurchases = 2;
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const state = () => window.FitnessRpgState;

  function getLevelItem(level) {
    if (!Number.isSafeInteger(level) || level < 2) return null;
    const index = level - 2;
    const design = bossGear[index % bossGear.length];
    const edition = Math.floor(index / bossGear.length);
    return {
      ...design,
      id: `boss-gear-${level}`,
      name: edition ? `${design.name} · niv. ${level}` : design.name,
      price: design.price + Math.min(edition, 10) * 10,
      hue: (edition * 37) % 360,
      minLevel: level
    };
  }

  function getItem(id) {
    if (collections?.items.has(id)) return collections.items.get(id);
    if (id === astralCrown.id) return astralCrown;
    const levelId = /^boss-gear-([1-9]\d*)$/.exec(id);
    return levelId
      ? getLevelItem(Number(levelId[1]))
      : catalog.find((item) => item.id === id) || getTrophy(id);
  }

  function getTrophy(id) {
    return trophies.find(item => item.id === id) || campaignTrophies.find(item => item.id === id)
      || weightTrophies.find(item => item.id === id) || dragonBelts.find(item => item.id === id);
  }

  // Un même dessin pour l'objet posé sur une carte et pour la pièce portée.
  // Les vignettes ont leur propre cadrage, sans coordonnées de visage ni de torse.
  function classicArt(item, worn=false, heroine=false) {
    if (!item) return "";
    const svg = (box, art) => `<svg class="gear-art classic-${item.slot}" aria-hidden="true"
      viewBox="${box}" preserveAspectRatio="xMidYMid meet">${art}</svg>`;
    if (item.style==="grenat" && item.variant!=="trophee-rempart" && item.variant!=="trophee-sylphes") {
      const band=item.id==="garnet-headband";
      const royal=item.id==="trophy-campaign-champion-arenes";
      const arcane=item.id==="trophy-campaign-grand-maitre-arcanes";
      const hue=band || royal ? 188 : arcane ? 123 : item.hue || 0;
      const frame=band?"vest-bandeau":"vest-diademe";
      const crown=royal?'<path d="M37 33 32 9 67 30 75 4 100 35H140L165 4 173 30 208 9 203 33Z" fill="url(#vest-or)" stroke="#623113" stroke-width="3"/>':"";
      const jewels=band?"":`<use href="#vest-gemme" transform="translate(83 48) scale(.38)"/>
        <use href="#vest-gemme" transform="translate(157 48) scale(.38)"/>`;
      return svg("0 0 240 88",`${crown}<use href="#${frame}"/>
        <g style="filter:hue-rotate(${hue}deg)">${jewels}<use href="#vest-gemme" transform="translate(120 46)"/></g>`);
    }
    if (item.style!=="indigo") return "";
    const pose=heroine?"f":"h", fabric=item.variant==="marbre"?"marbre":"indigo";
    const crop=heroine?"192 196 266 342":"151 160 334 374";
    const thread=fabric==="indigo"?"#ffd987":"#fbffff";
    const source=heroine?"heroine":"heros";
    return svg(worn?"0 0 660 1024":crop,`<g clip-path="url(#vest-coupe-${pose})" style="isolation:isolate">
      <image href="assets/heros-campement/${source}.webp" width="660" height="1024"/>
      <use href="#vest-tissu-${pose}" fill="url(#vest-${fabric})" style="mix-blend-mode:multiply;filter:hue-rotate(${item.hue||0}deg)"/>
      <g fill="none" stroke-linejoin="round" stroke-linecap="round">
        <use href="#vest-galon-${pose}" stroke="#3b2540" stroke-width="6"/>
        <use href="#vest-galon-${pose}" stroke="${thread}" stroke-width="3.5"/>
      </g></g>`);
  }

  function itemArtwork(item) {
    const icon = !item.art && window.FitnessRpgCampShop?.icon(item);
    if (icon) return `<span class="trophy-display" aria-hidden="true">${icon}</span>`;
    if (item.image) return `<span class="trophy-display" aria-hidden="true"><img class="trophy-image" src="${item.image}" alt=""></span>`;
    const marks = { head: "♢", broche: "✦", outfit: "◆", cape: "❖", aura: "◉", arm: "◆", belt: "◆" };
    return `<span class="trophy-display" aria-hidden="true"><span class="trophy-art trophy-art--${item.art || "emblem"}"
      style="color:${item.color || "#e4c08a"}">${item.art ? "" : item.mark || marks[item.slot]}</span></span>`;
  }

  const campaignTrophy = programId => campaignTrophies.find(trophy => trophy.programId === programId);

  function programTrophyHtml(programId) {
    const item = campaignTrophy(programId);
    if (!item) return "";
    const owned = state().getProfile()?.camp?.owned.includes(item.id);
    if (!owned) return "";
    const dragon = dragonRewards[programId];
    return `<aside class="program-trophy" aria-label="Trophée du programme">
      ${itemArtwork(item)}
      <div><strong>${item.name}</strong>
        <p>Dans ton vestiaire</p>
        ${dragon ? `<p>${dragon.belt} · ${dragon.title}</p>` : ""}
      </div>
    </aside>`;
  }

  function isEquipped(id) {
    const item = getItem(id);
    return Boolean(item && state().getProfile()?.camp?.equipped[item.slot] === id);
  }

  function getLevel(profile) {
    return window.FitnessRpgConfig.levelInfo(profile?.totalXp || 0).level;
  }

  function getShopItems(slot, camp, level) {
    const items = catalog.filter((item) => item.slot === slot && !camp.owned.includes(item.id));
    const owned = new Set(camp.owned);
    const designIndex = bossGear.findIndex(item => item.slot === slot);
    if (designIndex < 0) return items;
    const firstLevel = 2 + designIndex;
    for (let nextLevel = firstLevel; nextLevel <= level + bossGear.length; nextLevel += bossGear.length) {
      const item = getLevelItem(nextLevel);
      if (!owned.has(item.id)) items.push(item);
    }
    return items;
  }

  function stepShop(slot, delta) {
    const profile = state().getProfile();
    if (!profile?.camp || !Object.hasOwn(slots, slot) || (delta !== -1 && delta !== 1)) return;
    const items = getShopItems(slot, profile.camp, getLevel(profile));
    const current = Math.min(shopSelection[slot] || 0, items.length - 1);
    if (items.length < 2) return;
    shopSelection[slot] = (current + delta + items.length) % items.length;
    render();
  }

  function empty(startedOn) {
    return { legends: { schema: 1, revision: 0 }, startedOn, gold: 0, claims: {}, owned: [], equipped: {}, months: {},
      protectedThrough: null, restedSinceWorkout: false, lastFreeze: null };
  }

  function rewardKey(entry) {
    const { type, programId } = entry;
    const { weekNumber, dayNumber } = window.FitnessRpgPrograms?.getProgramEntryPosition?.(entry) || entry;
    if (type === "program-boss") return JSON.stringify(["boss", programId, Number(weekNumber || 1)]);
    return JSON.stringify(["day", programId, Number(weekNumber || 1), Number(dayNumber)]);
  }

  function isDate(value) {
    if (typeof value !== "string" || !datePattern.test(value)) return false;
    const date = new Date(value + "T00:00:00Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  function hasValidSave(camp) {
    const isRecord = (value) => value && typeof value === "object" && !Array.isArray(value);
    const isCount = (value, max = Number.MAX_SAFE_INTEGER) =>
      Number.isSafeInteger(value) && value >= 0 && value <= max;
    const legacy = camp?.legends === undefined;
    return Boolean(isRecord(camp) && (legacy || (isRecord(camp.legends)
      && camp.legends.schema === 1 && isCount(camp.legends.revision)))
      && isDate(camp.startedOn) && isCount(camp.gold)
      && (camp.levelRewardedThrough === undefined || isCount(camp.levelRewardedThrough))
      && (camp.levelCatchUpGold === undefined || isCount(camp.levelCatchUpGold))
      && (camp.trophiesMigrated === undefined || typeof camp.trophiesMigrated === "boolean")
      && isRecord(camp.claims) && Object.values(camp.claims).every((value) => value === true)
      && (camp.showFamiliar === undefined || typeof camp.showFamiliar === "boolean")
      && Array.isArray(camp.owned) && camp.owned.length <= 10000 && camp.owned.every((id) => typeof id === "string" && getItem(id))
      && (!collections || collections.valid(camp))
      && (!window.FitnessRpgCampForge || window.FitnessRpgCampForge.valid(camp))
      && (!window.FitnessRpgAstral || window.FitnessRpgAstral.valid(camp))
      && (!window.FitnessRpgWardrobe || window.FitnessRpgWardrobe.valid(camp))
      && isRecord(camp.equipped) && Object.entries(camp.equipped).every(([slot, id]) =>
        camp.owned.includes(id) && (getItem(id)?.slot === slot ||
          (legacy && slot === "broche" && id === "weight-traveler")))
      && isRecord(camp.months) && Object.entries(camp.months).every(([key, quota]) =>
        isDate(key + "-01") && isRecord(quota) && isCount(quota.freeUsed, freePerMonth)
        && isCount(quota.bought, maxPurchases) && isCount(quota.paidUsed, quota.bought))
      && (camp.protectedThrough === null || isDate(camp.protectedThrough))
      && (camp.lastFreeze === null || isDate(camp.lastFreeze))
      && typeof camp.restedSinceWorkout === "boolean");
  }

  function convert(source) {
    if (!hasValidSave(source)) throw new Error("Campement non reconnu.");
    const camp = structuredClone(source);
    if (!camp.legends) {
      if (camp.equipped.broche === "weight-traveler") {
        if (camp.equipped.feet && camp.equipped.feet !== "weight-traveler")
          throw new Error("Deux paires sont portées. Choix requis avant conversion.");
        camp.equipped.feet = camp.equipped.broche;
        delete camp.equipped.broche;
      }
      camp.legends = { schema: 1, revision: 0 };
    }
    if (!hasValidSave(camp)) throw new Error("Conversion impossible.");
    return camp;
  }

  function migrate(profile) {
    if (profile.camp) {
      if (!profile.camp.legends) profile.camp = convert(profile.camp);
      return profile.camp;
    }
    const camp = empty(state().todayKey());
    for (const entry of state().getAllEntries()) {
      if (entry.type === "program" || entry.type === "program-boss") {
        camp.claims[rewardKey(entry)] = true;
      }
    }
    for (const [programId, completions] of Object.entries(profile.programComplements || {})) {
      for (const key of Object.keys(completions || {})) {
        const [weekNumber, dayNumber] = key.split("-");
        camp.claims[rewardKey({ programId, weekNumber, dayNumber })] = true;
      }
    }
    for (const programId of new Set(state().getAllEntries().map((entry) => entry.programId).filter(Boolean))) {
      if (isCampaignComplete(programId)) camp.claims[JSON.stringify(["campaign", programId])] = true;
    }
    profile.camp = camp;
    return camp;
  }

  function isCampaignComplete(programId) {
    return Boolean(window.FitnessRpgPrograms?.getProgramProgressDetails?.(programId)?.campaignComplete);
  }

  function credit(camp, key, amount) {
    if (camp.claims[key]) return 0;
    camp.claims[key] = true;
    camp.gold += amount;
    return amount;
  }

  function reward(camp, entry, amount) {
    let earned = credit(camp, rewardKey(entry), amount);
    if (isCampaignComplete(entry.programId)) {
      earned += credit(camp, JSON.stringify(["campaign", entry.programId]), 50);
    }
    return earned;
  }

  function getTrophyForVictory(entry) {
    if (entry.type !== "program-boss") return null;
    const position = window.FitnessRpgPrograms?.getProgramEntryPosition?.(entry) || entry;
    return trophies.find((item) => item.programId === entry.programId
      && item.week === Number(position.weekNumber || 1)
      && (!entry.badgeId || entry.badgeId === item.badgeId));
  }

  function rewardTrophy(camp, entry) {
    const trophy = getTrophyForVictory(entry);
    if (!trophy || campaignTrophies.includes(trophy) || camp.owned.includes(trophy.id)) return null;
    camp.owned.push(trophy.id);
    return trophy.id;
  }

  function rewardCampaignTrophy(camp, programId) {
    const trophy = campaignTrophies.find(item => item.programId === programId);
    if (!trophy || camp.owned.includes(trophy.id) || !isCampaignComplete(programId)) return null;
    camp.owned.push(trophy.id);
    const belt = dragonBelts.find((item) => item.programId === programId);
    if (belt && !camp.owned.includes(belt.id)) camp.owned.push(belt.id);
    return trophy.id;
  }

  function restoreBossTrophies(camp) {
    if (camp.trophiesMigrated && camp.trophyCatalogVersion >= trophyCatalogVersion) return camp;
    const pastTrophies = new Set(camp.owned);
    const preservedVictories = new Set();
    for (const entry of state().getAllEntries()) {
      if (entry.type === "program-boss") preservedVictories.add(rewardKey(entry));
      const trophy = getTrophyForVictory(entry);
      if (trophy && !campaignTrophies.includes(trophy)) {
        pastTrophies.add(trophy.id);
      }
    }
    for (const trophy of trophies) {
      if (campaignTrophies.includes(trophy)) continue;
      const key = JSON.stringify(["boss", trophy.programId, trophy.week]);
      if ((camp.claims[key] && !preservedVictories.has(key)) || state().hasBadge(trophy.badgeId)) {
        pastTrophies.add(trophy.id);
      }
    }
    for (const item of campaignTrophies) {
      if (camp.claims[JSON.stringify(["campaign", item.programId])] || isCampaignComplete(item.programId)) {
        pastTrophies.add(item.id);
      }
    }
    for (const belt of dragonBelts) {
      if (pastTrophies.has(`trophy-campaign-${belt.programId}`)) pastTrophies.add(belt.id);
    }
    return { ...camp, owned: [...pastTrophies], trophiesMigrated: true, trophyCatalogVersion };
  }

  function rewardFreeSession(camp) {
    return credit(camp, JSON.stringify(["free-session", state().todayKey()]), 5);
  }

  function rewardComplement(camp, programId, weekNumber, dayNumber) {
    return credit(camp, rewardKey({ programId, weekNumber, dayNumber }), 5);
  }

  function hasComplementReward(camp, programId, weekNumber, dayNumber) {
    return Boolean(camp?.claims[rewardKey({ programId, weekNumber, dayNumber })]);
  }

  function catchUpLevels(profile, level) {
    const camp = migrate(profile);
    if (camp.levelRewardedThrough) return camp;

    const reachedLevel = level ?? window.FitnessRpgConfig.levelInfo(profile.totalXp || 0).level;
    const levelCatchUpGold = (reachedLevel - 1) * goldPerLevel;
    return {
      ...camp,
      gold: camp.gold + levelCatchUpGold,
      levelRewardedThrough: reachedLevel,
      levelCatchUpGold
    };
  }

  function rewardLevels(profile, oldLevel, newLevel) {
    const camp = catchUpLevels(profile, oldLevel);
    const rewardedThrough = Math.max(oldLevel, camp.levelRewardedThrough);
    if (newLevel <= rewardedThrough) return 0;

    const earned = (newLevel - rewardedThrough) * goldPerLevel;
    profile.camp = { ...camp, gold: camp.gold + earned, levelRewardedThrough: newLevel };
    return earned;
  }

  function nextDay(date) {
    const day = new Date(date + "T00:00:00Z");
    day.setUTCDate(day.getUTCDate() + 1);
    return day.toISOString().slice(0, 10);
  }

  function month(camp, date) {
    return camp.months[date.slice(0, 7)] || { freeUsed: 0, bought: 0, paidUsed: 0 };
  }

  function paidStock(camp) {
    return Object.values(camp.months).reduce((sum, quota) => sum + quota.bought - quota.paidUsed, 0);
  }

  function settle(profile, today) {
    const camp = profile.camp;
    if (!profile.streak || !isDate(profile.lastActiveDate)) return false;
    let through = camp.protectedThrough > profile.lastActiveDate ? camp.protectedThrough : profile.lastActiveDate;
    let changed = false;
    while (nextDay(through) < today) {
      const day = nextDay(through);
      const quota = month(camp, day);
      const paidMonth = Object.keys(camp.months).sort().find((key) =>
        key <= day.slice(0, 7) && camp.months[key].bought > camp.months[key].paidUsed
      );
      if (day < camp.startedOn || (quota.freeUsed >= freePerMonth && !paidMonth)) {
        profile.streak = 0;
        camp.protectedThrough = null;
        return true;
      }
      // Les gels gratuits expirent. Les fioles achetées restent dans la réserve.
      if (quota.freeUsed < freePerMonth) {
        quota.freeUsed += 1;
        camp.months[day.slice(0, 7)] = quota;
      } else {
        camp.months[paidMonth].paidUsed += 1;
      }
      camp.lastFreeze = day;
      camp.protectedThrough = day;
      through = day;
      changed = true;
    }
    return changed;
  }

  function resolveOvernight() {
    const profile = state().getProfile();
    if (!profile) return;
    const previousCamp = profile.camp;
    const previousStreak = profile.streak;
    const previousUpdatedAt = profile.updatedAt;
    const today = state().todayKey();
    try {
      const restored = restoreBossTrophies(catchUpLevels(profile));
      const upgraded = collections?.restore(restored) || restored;
      const migratedCamp = window.FitnessRpgAstral?.reconcile(profile,upgraded) || upgraded;
      profile.camp = structuredClone(migratedCamp);
      if (settle(profile, today) || migratedCamp !== previousCamp) {
        state().saveProfile();
      } else {
        profile.camp = previousCamp;
      }
    } catch (error) {
      profile.camp = previousCamp;
      profile.streak = previousStreak;
      profile.updatedAt = previousUpdatedAt;
      console.error("Fitness RPG - mise à jour du campement impossible à sauvegarder", error);
    }
  }

  const challengeTitles = {
    squats: "Inébranlable",
    pushups: "Cœur de Rempart",
    crunches: "Sceau du Centre",
    plank: "Sentinelle",
    wall: "Pilier de la Forteresse",
    jacks: "Lame vive"
  };

  function getChallengeTitle(challengeId, history = window.FitnessRpgChallenges?.read()?.[challengeId]?.history) {
    if (!Object.hasOwn(challengeTitles, challengeId)) return null;
    const days = new Set((Array.isArray(history) ? history : [])
      .filter(entry => entry?.status === "completed" && isDate(entry.date)
        && Number.isSafeInteger(entry.score) && entry.score >= 0)
      .map(entry => entry.date));
    return { name: challengeTitles[challengeId], days: Math.min(days.size, 5) };
  }

  function titleStatus(id, camp) {
    if (Object.hasOwn(dragonRewards, id)) {
      const unlocked = camp?.owned.includes(`trophy-campaign-${id}`) === true;
      return { name: dragonRewards[id].title, unlocked, progress: unlocked ? "Parcours terminé" : "Parcours à terminer" };
    }
    const challenge = getChallengeTitle(id === "iron-throne" ? "squats" : id);
    return challenge && { name: challenge.name, unlocked: challenge.days === 5, progress: `${challenge.days} / 5 jours validés` };
  }

  function getHeroTitle() {
    const camp = state().getProfile()?.camp;
    const title = titleStatus(camp?.heroTitle, camp);
    return title?.unlocked ? title.name : "";
  }

  function mutate(action, id, quote) {
    const profile = state().getProfile();
    if (!profile) return "Crée un héros pour accéder au campement.";
    resolveOvernight();
    const previous = migrate(profile);
    if (quote && (quote.profileId !== profile.id || quote.id !== id || quote.revision !== previous.legends.revision
      || quote.gold !== previous.gold || quote.price !== getItem(id)?.price)) return "La boutique a changé. Vérifie le prix et ton solde.";
    const previousUpdatedAt = profile.updatedAt;
    const camp = structuredClone(previous);
    const today = state().todayKey();
    const quota = month(camp, today);
    const item = getItem(id);
    let message;

    switch (action) {
      case "rest":
        if (!profile.streak || profile.lastActiveDate >= today || camp.protectedThrough === today || camp.restedSinceWorkout) {
          return "Le repos est disponible un jour sans entraînement, une fois entre deux jours actifs.";
        }
        camp.protectedThrough = today;
        camp.restedSinceWorkout = true;
        camp.lastPlannedRest = today;
        message = "Repos enregistré. Ta série est protégée aujourd’hui.";
        break;
      case "freeze":
        if (quota.bought >= maxPurchases || paidStock(camp) >= maxPurchases) return "Réserve ou limite mensuelle atteinte.";
        if (camp.gold < freezePrice) return "Il te faut 60 PO pour une fiole.";
        camp.gold -= freezePrice;
        quota.bought += 1;
        camp.months[today.slice(0, 7)] = quota;
        message = "Fiole ajoutée à ta réserve.";
        break;
      case "buy":
        if (!item || item.price === undefined) return "Cet objet est indisponible à l’achat.";
        if (item.minLevel > getLevel(profile)) return `Cet objet se débloque au niveau ${item.minLevel}.`;
        if (camp.owned.includes(id)) return "Cet objet est déjà dans ton inventaire.";
        if (camp.gold < item.price) return "Tu n’as pas assez de PO pour cet objet.";
        camp.gold -= item.price;
        camp.owned.push(id);
        message = item.name + " rejoint ton inventaire.";
        for (const reward of collections?.grant(camp) || []) message += " Objet débloqué · " + getItem(reward).name;
        break;
      case "equip-set": {
        const set = collections?.sets.find(s => s.id === id);
        if (!set || collections.progress(set,camp.owned) !== 6) return "Collection incomplète.";
        for (const {slot,ids} of set.pieces) {
          if (!ids.includes(camp.equipped[slot])) camp.equipped[slot] = ids.find(key => camp.owned.includes(key));
        }
        message = "Collection équipée · " + set.name;
        break;
      }
      case "title-equip": {
        const challengeId = id || "squats";
        const title = titleStatus(challengeId, camp);
        if (!title?.unlocked) return Object.hasOwn(dragonRewards, challengeId)
          ? "Termine ce parcours pour obtenir le titre."
          : "Valide cette épreuve lors de cinq journées distinctes.";
        camp.heroTitle = challengeId;
        message = title.name + " · Titre équipé";
        break;
      }
      case "title-remove":
        delete camp.heroTitle;
        message = "Titre retiré";
        break;
      case "equip":
        if (!item || !camp.owned.includes(id)) return "Cet objet est indisponible.";
        camp.equipped[item.slot] = id;
        message = item.name + " · Équipé";
        break;
      case "remove":
        if (!item || camp.equipped[item.slot] !== id) return "Cet objet n’est pas équipé.";
        delete camp.equipped[item.slot];
        message = item.name + " · Retiré";
        break;
      case "familiar-show":
        if (!window.FitnessRpgRewards?.getActiveFamiliar?.()) return "Sélectionne d’abord un familier.";
        camp.showFamiliar = true;
        message = "Ton familier est visible à côté de ton personnage.";
        break;
      case "familiar-hide":
        camp.showFamiliar = false;
        message = "Ton familier a été retiré du portrait.";
        break;
      default:
        return "";
    }

    profile.camp = camp;
    try {
      state().saveProfile();
      return message;
    } catch {
      profile.camp = previous;
      profile.updatedAt = previousUpdatedAt;
      return "La sauvegarde a échoué. Réessaie après avoir vérifié le stockage.";
    }
  }

  function getPurchaseDetails(id) {
    const item = getItem(id);
    return item?.price !== undefined ? { name: item.name, price: item.price } : null;
  }

  // Reprendre les ancrages validés du pilote, en masquant le revers des bottes.
  function boots(heroine) {
    const pair = heroine ? [[157,119,3],[351,137,-3]] : [[150,124,4],[345,146,-4]];
    return `<svg class="camp-avatar-boots" viewBox="0 0 660 1024" aria-hidden="true">
      ${pair.map(([x,w,angle],i) => `<g transform="translate(${x+w/2} 902) rotate(${angle}) scale(${i?1:-1} 1)">
        <svg x="${-w/2}" y="-109" width="${w}" height="218" overflow="hidden"
             viewBox="815 797 187 402" preserveAspectRatio="none">
          <image href="assets/equipements/tenue-dragon.webp" width="1254" height="1254"
                 style="clip-path:path('M815 806Q904 837 1002 806V1199H815Z')"/>
        </svg></g>`).join("")}</svg>`;
  }

  function avatar(alt, imageAttributes = "", imageClass = "", level = null, previewItem = null) {
    const profile = state().getProfile();
    const camp = profile?.camp;
    const heroine = profile?.gender === "femme";
    const heroPath = heroine ? "assets/heros-campement/heroine.webp" : "assets/heros-campement/heros.webp";
    const outfit = previewItem?.previewOutfit || (previewItem
      ? { ...camp.equipped, [previewItem.slot]: previewItem.id }
      : camp?.equipped || {});
    const equipped = Object.values(outfit).map(getItem).filter(Boolean);
    const styles = equipped.flatMap((item) => item.variant ? [item.style, item.variant] : [item.style])
      .map((style) => `camp-avatar--${style}`).join(" ");
    const ornaments = Object.fromEntries(equipped.filter(item => item.mark).map(item => [item.slot, item]));
    const decoration = slot => ornaments[slot]
      ? ` data-camp-ornament="${ornaments[slot].mark}" style="--ornament-color:${ornaments[slot].color}"` : "";
    const hues = equipped.filter((item) => item.hue)
      .map((item) => `--camp-${item.slot}-hue:${item.hue}deg`).join(";");
    const layers = window.FitnessRpgCampViews?.layers(profile,outfit,previewItem?.constellation);
    const worn = window.FitnessRpgCampShop?.layers(outfit,heroine,previewItem?.forgePreview);
    const pose = heroine ? " camp-avatar--heroine" : "";
    const config = window.FitnessRpgConfig;
    const shownLevel = level ?? getLevel(profile);
    const rank = config.getRank(shownLevel);
    const rankStep = (shownLevel - rank.min) % 5 + 1;
    const familiar = camp?.showFamiliar ? window.FitnessRpgRewards?.getActiveFamiliar?.() : null;
    const escape = window.FitnessRpgRender?.escapeHtml;
    return `<div class="camp-avatar camp-avatar--ranked camp-avatar--rank-${rank.appearance} camp-avatar--rank-step-${rankStep} ${styles}${pose}" ${hues ? `style="${hues}"` : ""}>
      <img src="${heroPath}" alt="${alt}" class="${imageClass}" ${imageAttributes}>
      ${layers || ""}
      ${worn || ""}
      ${outfit.feet === "weight-traveler" ? boots(heroine) : ""}
      <span class="camp-avatar-rank-marks" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></span>
      <span class="camp-avatar-aura"${decoration("aura")} aria-hidden="true"></span>
      <span class="camp-avatar-cloak"${decoration("cape")} aria-hidden="true"></span>
      <span class="camp-avatar-tunic" aria-hidden="true">${classicArt(getItem(outfit.outfit),true,heroine)}</span>
      <span class="camp-avatar-mantle" aria-hidden="true"></span>
      <span class="camp-avatar-clasp"${decoration("broche")} aria-hidden="true"></span>
      <span class="camp-avatar-headband" aria-hidden="true">${classicArt(getItem(outfit.head),true,heroine)}</span>
      <span class="camp-avatar-arm"${decoration("arm")} aria-hidden="true"></span>
      <span class="camp-avatar-belt"${decoration("belt")} aria-hidden="true"></span>
      ${familiar && window.FitnessRpgCampRefuge?.supports(familiar.id)
        ? window.FitnessRpgCampRefuge.badge(profile,familiar)
        : familiar?.image ? `<img class="camp-avatar-familiar" src="${escape(familiar.image)}" alt="${escape(familiar.name)}">` : ""}
    </div>`;
  }

  function itemOrigin(item) {
    if (collections?.membership.has(item.id)) return collections.origin(item);
    if (item === astralCrown) return "Choisir le diadème dans le coffre du Dragon Astral · Tour du Mage · semaine 4.";
    if (weightTrophies.includes(item)) return "Trophée · Parcours du héros";
    if (item.programId) {
      const title = window.FitnessRpgPrograms?.getProgram?.(item.programId)?.title || item.programId;
      if (item.slot === "belt") return `Équipement · ${title} · Programme terminé`;
      if (campaignTrophies.includes(item)) return `Trophée · ${title} · Programme terminé`;
      return `Trophée · ${title} · Boss de la semaine ${item.week}`;
    }
    return item.minLevel ? `Boutique · Débloqué au niveau ${item.minLevel}` : "Boutique du campement";
  }

  function fittingHtml(id) {
    const profile = state().getProfile();
    const item = getItem(id);
    if (!item || !profile?.camp?.owned.includes(id)) return "";
    const escape = window.FitnessRpgRender.escapeHtml;
    return `<div class="camp-fitting">
      ${avatar(escape(profile.name + " avec " + item.name), "", "", null, item)}
      <div><strong>Essayage · ${escape(item.name)}</strong>
        <div class="camp-actions">
          <button type="button" class="primary-btn" data-fitting-action="confirm">Équiper</button>
          <button type="button" class="secondary-btn" data-fitting-action="cancel">Revenir à ma tenue</button>
        </div>
        <p role="status"></p>
      </div>
    </div>`;
  }

  function stepTitle(delta, count) {
    if ((delta !== -1 && delta !== 1) || !Number.isInteger(count) || count < 2) return;
    titleIndex = (titleIndex + delta + count) % count;
    render();
  }

  function render(message = "") {
    const root = document.querySelector("#campContent");
    const profile = state().getProfile();
    if (!root || !profile) return;
    const today = state().todayKey();
    const camp = migrate(profile);
    const quota = month(camp, today);
    const paid = paidStock(camp);
    const renderer = window.FitnessRpgRender;
    const level = getLevel(profile);
    const goldDetailsOpen = Boolean(root.querySelector?.(".camp-gold-details[open]"));
    const itemCard = (item, owned) => {
      const equipped = camp.equipped[item.slot] === item.id;
      const locked = !owned && item.minLevel > level;
      const action = owned ? (equipped ? "remove" : "preview") : "buy";
      const label = owned ? (equipped ? "Retirer" : "Essayer")
        : locked ? `Niveau ${item.minLevel} requis` : `Acheter · ${item.price} PO`;
      return `<li class="camp-item">
        <div class="camp-item-label">${itemArtwork(item)}<div><strong>${item.name}</strong>${owned ? `<small>${renderer.escapeHtml(itemOrigin(item))}${equipped ? " · Équipé" : ""}</small>` : ""}</div></div>
        <button class="secondary-btn" ${action === "preview" ? 'data-fitting-action="preview"' : `data-camp-action="${action}"`} data-camp-item="${item.id}"
          type="button" aria-label="${label} · ${item.name}" ${locked || (!owned && camp.gold < item.price) ? "disabled" : ""}>${label}</button>
        ${action === "preview" ? '<div class="camp-fitting-host"></div>' : ""}
      </li>`;
    };
    const inventory = camp.owned.map(getItem).filter(Boolean).reverse();
    const openSlots = new Set([...root.querySelectorAll(".camp-equipment-slot[open]")]
      .map((details) => details.dataset.campSlot));
    if (inventory.length && !root.querySelector?.(".camp-equipment")) openSlots.add(inventory[0].slot);
    const slotOrder = new Set([...inventory.map(item => item.slot), ...Object.keys(slots)]);
    const equipment = [...slotOrder].map(slot => {
      const label = slots[slot];
      const choices = inventory.filter((item) => item.slot === slot);
      const equipped = choices.find((item) => item.id === camp.equipped[slot]);
      return `<details class="camp-equipment-slot" data-camp-slot="${slot}" ${openSlots.has(slot) ? "open" : ""}>
        <summary><strong>${label}</strong><small>${equipped?.name || "Vide"}</small></summary>
        ${choices.length
          ? `<ul class="camp-items">${choices.map((item) => itemCard(item, true)).join("")}</ul>`
          : "<p>Aucun objet compatible dans ton inventaire.</p>"}
      </details>`;
    }).join("");
    const familiar = window.FitnessRpgRewards?.getActiveFamiliar?.();
    const showFamiliar = Boolean(familiar && camp.showFamiliar);
    const familiarSlot = `<details class="camp-equipment-slot" data-camp-slot="familiar" ${openSlots.has("familiar") ? "open" : ""}>
      <summary><strong>Familier</strong><small>${showFamiliar ? renderer.escapeHtml(familiar.name) : "Vide"}</small></summary>
      ${familiar ? `<button class="secondary-btn" data-camp-action="${showFamiliar ? "familiar-hide" : "familiar-show"}" type="button">
        ${showFamiliar ? "Retirer du portrait" : `Équiper · ${renderer.escapeHtml(familiar.name)}`}
      </button>` : "<p>Sélectionne un familier dans ta collection.</p>"}
    </details>`;
    const store = Object.entries(slots).map(([slot, label]) => {
      const items = getShopItems(slot, camp, level);
      const index = Math.min(shopSelection[slot] || 0, items.length - 1);
      const item = items[index];
      if (!item) return "";
      const arrows = items.length > 1;
      return `<section class="camp-shop-category" data-camp-shop-slot="${slot}" aria-label="${label}">
        <h3>${label}</h3>
        <div class="camp-shop-carousel">
          ${arrows ? `<button type="button" class="secondary-btn" data-camp-shop-step="-1" aria-label="${label} · Objet précédent">←</button>` : ""}
          <ul class="camp-items" aria-live="polite">${itemCard(item, false)}</ul>
          ${arrows ? `<button type="button" class="secondary-btn" data-camp-shop-step="1" aria-label="${label} · Objet suivant">→</button>` : ""}
        </div>
        ${arrows ? `<small class="camp-shop-count">${index + 1} / ${items.length}</small>` : ""}
      </section>`;
    }).join("");
    const equippedTitle = getHeroTitle();
    const titlesOpen = Boolean(root.querySelector?.("#campTitles[open]"));
    const titleSources = [...(window.FitnessRpgChallenges?.CHALLENGES || []),
      ...Object.keys(dragonRewards).map((id) => ({ id, name: window.FitnessRpgPrograms.getProgram(id).title }))];
    const titles = titleSources.flatMap((challenge) => {
      const title = titleStatus(challenge.id, camp);
      if (!title || (Object.hasOwn(dragonRewards,challenge.id) && !title.unlocked)) return [];
      const equipped = equippedTitle === title.name;
      return [`<li class="camp-item">
            <div><strong>${title.name}</strong><small>${renderer.escapeHtml(challenge.name)}</small>
              <small>${title.progress}${equipped ? " · Équipé" : ""}</small>
            </div>
            <button class="secondary-btn" type="button" data-camp-item="${challenge.id}"
              data-camp-action="${equipped ? "title-remove" : "title-equip"}"
              ${title.unlocked ? "" : "disabled"}>${equipped ? "Retirer le titre" : "Équiper le titre"}</button>
          </li>`];
    });
    titleIndex = Math.min(titleIndex, Math.max(0, titles.length - 1));
    const titlesHtml = `<details id="campTitles" class="camp-equipment-slot" ${titlesOpen ? "open" : ""}>
      <summary><strong>Titres</strong>${equippedTitle ? `<small>${renderer.escapeHtml(equippedTitle)} · Équipé</small>` : ""}</summary>
      ${titles.length ? `<div class="camp-shop-carousel" role="group" aria-label="Parcourir les titres" data-title-count="${titles.length}">
        ${titles.length > 1 ? '<button type="button" class="secondary-btn" data-camp-title-step="-1" aria-label="Titre précédent">←</button>' : ""}
        <ul class="camp-items" aria-live="polite">${titles[titleIndex]}</ul>
        ${titles.length > 1 ? '<button type="button" class="secondary-btn" data-camp-title-step="1" aria-label="Titre suivant">→</button>' : ""}
      </div>${titles.length > 1 ? `<small class="camp-shop-count">${titleIndex + 1} / ${titles.length}</small>` : ""}`
      : "<p>Les titres des défis apparaîtront ici.</p>"}
    </details>`;
    const canRest = profile.streak > 0 && profile.lastActiveDate < today
      && camp.protectedThrough !== today && !camp.restedSinceWorkout;
    const offline = document.querySelector("#campOffline");
    root.innerHTML = `
      ${window.FitnessRpgCampViews?.html(profile) || ""}
      <div class="camp-summary">
        ${avatar(renderer.escapeHtml(profile.name))}
        <div>
          <strong class="camp-balance">${camp.gold} PO</strong>
          <details class="camp-gold-details" ${goldDetailsOpen ? "open" : ""}>
            <summary>Détail des pièces d’or</summary>
            ${camp.levelCatchUpGold ? `<p class="camp-catch-up">Rattrapage de tes niveaux précédents · <strong>+${camp.levelCatchUpGold} PO</strong></p>` : ""}
            <ul>
              <li>10 PO par nouvelle séance essentielle</li>
              <li>5 PO par nouveau complément</li>
              <li>20 PO par première victoire contre un boss</li>
              <li>50 PO par campagne terminée</li>
              <li>${goldPerLevel} PO par nouveau niveau</li>
              <li>5 PO pour le premier exercice libre ou programme perso du jour</li>
            </ul>
          </details>
        </div>
      </div>
      <p class="camp-status" role="status" tabindex="-1">${message}</p>
      <h2>Mon vestiaire</h2>
      ${inventory.length ? "" : "<p>Tes achats et tes trophées apparaîtront ici.</p>"}
      <div class="camp-equipment">${equipment}${familiarSlot}</div>
      ${titlesHtml}
      ${window.FitnessRpgWeightDashboard?.campMeasuresHtml(Boolean(root.querySelector?.("#campGoalMeasures[open]"))) || ""}
      <h2>Repos et gels de série</h2>
      <p>Série de ${profile.streak || 0} jour(s) actif(s)${camp.protectedThrough === today ? " · Protégée aujourd’hui" : ""}.</p>
      <p>${freePerMonth - quota.freeUsed}/2 gels gratuits ce mois-ci · ${paid}/2 fioles en réserve · ${quota.bought}/2 achats ce mois-ci.</p>
      ${camp.lastFreeze ? `<p>Dernière journée protégée par un gel : ${renderer.escapeHtml(camp.lastFreeze)}.</p>` : ""}
      <p>Les gels gratuits protègent automatiquement les jours manqués, puis les fioles prennent le relais. Tu peux prendre un jour de repos entre deux jours actifs.</p>
      <div class="camp-actions">
        <button class="primary-btn" data-camp-action="rest" type="button" ${canRest ? "" : "disabled"}>Se reposer aujourd’hui</button>
        <button class="secondary-btn" data-camp-action="freeze" type="button"
          ${camp.gold < freezePrice || quota.bought >= maxPurchases || paid >= maxPurchases ? "disabled" : ""}>Acheter une fiole · ${freezePrice} PO</button>
      </div>
      <details class="camp-classic-store" ${root.querySelector?.(".camp-classic-store[open]")?"open":""}>
        <summary>Boutique classique · par emplacement</summary>${store}
      </details>
    `;
    // Le même panneau conserve sa progression lorsque le joueur change de lieu.
    if (offline) root.querySelector?.(".astral")?.after(offline);
  }

  function shopCatalog(profile) {
    // Première étagère variée. Un identifiant ne figure jamais sur deux cartes.
    const ids = new Set(["dragon-scales-arm","set-lune-cape","set-bastion-outfit",
      "set-pins-feet","set-braise-arm","set-sylphe-outfit",...collections.sets.flatMap(set=>[
      ...set.pieces.flatMap(piece=>piece.ids),set.aura.id
    ]), ...catalog.map(item=>item.id), ...profile.camp.owned, astralCrown.id]);
    const limit=getLevel(profile)+bossGear.length;
    for (let i=2;i<=limit;i++) ids.add("boss-gear-"+i);
    return [...ids].map(getItem).filter(Boolean);
  }
  return { slots, classicArt, itemArtwork, campaignTrophy, itemOrigin, shopCatalog, getLevel, convert, migrate, reward, getItem, rewardFreeSession, rewardComplement, hasComplementReward, rewardLevels, rewardTrophy, rewardCampaignTrophy,
    settle, nextDay, isDate, hasValidSave, resolveOvernight, mutate, getPurchaseDetails, getLevelItem, getTrophy, getTrophyForVictory,
    isEquipped, stepShop, stepTitle, avatar, fittingHtml, programTrophyHtml, getHeroTitle, getChallengeTitle, render };
})();
