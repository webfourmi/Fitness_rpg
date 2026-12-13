/* Lot 4. Le droit au coffre est créé par la victoire, jamais par le rendu du bilan. */
window.FitnessRpgAstral = (() => {
  const boss = JSON.stringify(["boss","tour-mage",4]);
  const dragon = "familier-08";
  const cape = "trophy-astral-dragon";
  const crown = "astral-crown";
  const choices = ["crown","finish","egg"];
  const thresholds = [0,10,30,75];
  const forms = ["pet","young","adult","legend","astral"];
  const state = () => window.FitnessRpgState;
  const rewards = () => window.FitnessRpgRewards;
  let familiarIds;
  function known(id) {
    if (typeof id !== "string" || !rewards()) return false;
    familiarIds ||= new Set(rewards().getRewardFamiliars().map(item => item.id));
    return familiarIds.has(id);
  }
  const chest = camp => camp?.legends?.chests?.[boss];
  const record = value => Boolean(value && typeof value === "object" && !Array.isArray(value));
  const count = (value,max) => Number.isSafeInteger(value) && value >= 0 && value <= max;

  function valid(camp) {
    const l = camp.legends;
    if (!l) return !camp.owned.includes(crown);
    if (l.historyRead !== undefined && l.historyRead !== true) return false;
    if (l.astralVictory !== undefined && l.astralVictory !== true) return false;
    const box = chest(camp);
    if (l.chests !== undefined && (!record(l.chests) || Object.keys(l.chests).some(k => k !== boss || !box))) return false;
    if (box) {
      if (!record(box) || !camp.claims[boss] || box.offerVersion !== 1 || typeof box.sourceId !== "string"
        || !box.sourceId || box.sourceId.length > 512 || JSON.stringify(box.options) !== JSON.stringify(choices)) return false;
      if (box.status === "pending") {
        if (box.chosenId !== null || box.grantedAt !== null) return false;
      } else if (box.status !== "closed" || !choices.includes(box.chosenId)
        || typeof box.grantedAt !== "string" || !Number.isFinite(Date.parse(box.grantedAt))) return false;
    }
    const selected = box?.chosenId;
    if (camp.owned.includes(crown) !== (selected === "crown")) return false;
    if (selected === "finish" ? typeof l.constellation !== "boolean" : l.constellation !== undefined) return false;
    if (selected === "egg" ? !count(l.incubation,5) : l.incubation !== undefined) return false;
    if (selected ? l.exchange?.seals !== 1 : l.exchange !== undefined) return false;
    if (window.FitnessRpgTrophies) {
      if (!window.FitnessRpgTrophies.validPins(camp)) return false;
    } else if (l.showcase !== undefined && (!Array.isArray(l.showcase) || l.showcase.length > 1
      || l.showcase.some(k => k !== boss || !won(camp)))) return false;
    if (l.events !== undefined && (!record(l.events) || Object.keys(l.events).length > 50000
      || Object.entries(l.events).some(([k,id]) => k.length > 600 || !k.startsWith('["') || (id !== null && !known(id))))) return false;
    if (l.pets !== undefined && (!record(l.pets) || Object.keys(l.pets).length > 100
      || Object.entries(l.pets).some(([id,p]) => !known(id) || !record(p) || !count(p.sessions,50000)
        || !count(p.rank,3) || typeof p.nickname !== "string" || [...p.nickname].length > 24
        || /[<>\u0000-\u001f]/.test(p.nickname)
        || !(count(p.shown,p.rank) || (p.shown === 4 && id === dragon && l.incubation === 5))))) return false;
    return true;
  }

  function won(camp) {
    return !!camp?.claims?.[boss] || camp?.legends?.astralVictory === true;
  }

  function offer(camp, sourceId) {
    if (chest(camp)) return;
    camp.legends.chests = { [boss]: { sourceId, offerVersion:1, options:[...choices],
      status:"pending", chosenId:null, grantedAt:null } };
  }

  function pet(profile,id) {
    return profile.camp?.legends?.pets?.[id] || { sessions:0, rank:0, shown:0, nickname:"" };
  }

  function companion(l,id) {
    l.pets ||= {};
    return l.pets[id] ||= { sessions:0, rank:0, shown:0, nickname:"" };
  }

  function sessionKey(entry) {
    if (entry.type === "custom-program" && entry.id) return JSON.stringify(["custom",entry.id]);
    if (!entry.programId || !Number.isInteger(entry.weekNumber) || entry.weekNumber < 1) return null;
    if (entry.type === "program-boss") return JSON.stringify(["boss",entry.programId,entry.weekNumber]);
    if (entry.type === "program" && Number.isInteger(entry.dayNumber) && entry.dayNumber > 0)
      return JSON.stringify(["day",entry.programId,entry.weekNumber,entry.dayNumber]);
    return null;
  }

  function recordSession(l,key,id) {
    l.events ||= {};
    if (Object.hasOwn(l.events,key)) return false;
    l.events[key] = id;
    if (id) {
      const p = companion(l,id);
      p.sessions++;
      p.rank = Math.max(p.rank,thresholds.findLastIndex(t => t <= p.sessions));
    }
    return true;
  }

  // Les anciennes affinités établissent un minimum visuel, sans créer de séances.
  function reconcile(profile,camp) {
    const l = camp.legends;
    if (l.historyRead && (chest(camp) || !camp.claims[boss])) return camp;
    const entries = state().getAllEntries();
    const marked = entries.find(e => e?.astralOffer === 1 && sessionKey(e) === boss && e.id);
    if (l.historyRead && !marked) return camp;
    const next = structuredClone(camp);
    const data = next.legends;
    if (!l.historyRead) {
      if (!next.claims[boss] && (profile.badges?.includes("tour-mage-vaincu")
        || entries.some(e => sessionKey(e) === boss))) data.astralVictory = true;
      const ids = new Map((profile.familiarAffinityHistory || []).filter(h => h?.sourceSessionId)
        .map(h => [h.sourceSessionId,h.familiarId]));
      for (const e of entries) {
        const key = sessionKey(e);
        const id = e.companionId || e.familiarId || ids.get(e.id);
        if (key && e.xp > 0 && known(id)) recordSession(data,key,id);
      }
      for (const [id,value] of Object.entries(profile.familiarAffinity || {})) {
        if (!known(id)) continue;
        const p = companion(data,id);
        const rank = rewards().familiarAffinityThresholds.findLastIndex(n => n <= Number(value?.points ?? value));
        p.rank = Math.max(p.rank,rank);
      }
      data.historyRead = true;
    }
    if (marked && next.claims[boss]) offer(next,marked.id);
    return next;
  }

  // Appelé avant la sauvegarde du journal. Les gains historiques restent dans le moteur sportif.
  function complete(profile,entry,alreadyClaimed) {
    const camp = profile.camp;
    const l = camp.legends;
    const key = sessionKey(entry);
    if (!key || alreadyClaimed || !(entry.xp > 0)) return;
    if (key === boss && camp.claims[boss] && !l.astralVictory && !chest(camp)) {
      entry.astralOffer = 1;
      offer(camp,entry.id);
    }
    const id = known(profile.activeFamiliarId) ? profile.activeFamiliarId : null;
    if (!recordSession(l,key,id)) return;
    if (id) entry.companionId = id;
    if (l.incubation < 5 && ++l.incubation === 5) {
      // La collection lit déjà profile.familiars. Ne pas déclencher un second tirage.
      if (!rewards().hasFamiliar(dragon)) profile.familiars = [...(profile.familiars || []),dragon];
      companion(l,dragon);
    }
  }

  function choose(profile,choice,revision) {
    const camp = profile.camp;
    const box = chest(camp);
    if (!box || !box.options.includes(choice)) return null;
    if (box.status === "closed") return box.chosenId === choice ? box : null;
    if (revision !== camp.legends.revision) return null;
    const next = structuredClone(camp);
    const l = next.legends;
    if (choice === "crown") next.owned.push(crown);
    if (choice === "finish") l.constellation = true;
    if (choice === "egg") l.incubation = 0;
    l.exchange = { seals:1 };
    const receipt = Object.assign(chest(next),{status:"closed",chosenId:choice,grantedAt:state().nowIso()});
    commit(profile,next);
    return receipt;
  }

  function commit(profile,next,active = profile.activeFamiliarId) {
    if (profile !== state().getProfile() || !window.FitnessRpgCamp.hasValidSave(next)) throw new Error("État invalide");
    const previous = profile.camp;
    const familiar = profile.activeFamiliarId;
    profile.camp = next;
    profile.activeFamiliarId = active;
    try { state().saveProfile(); }
    catch (error) {
      profile.camp = previous;
      profile.activeFamiliarId = familiar;
      throw error;
    }
  }

  function customize(profile,action,value,revision,id=dragon) {
    if (profile.camp.legends.revision !== revision) return false;
    const next = structuredClone(profile.camp);
    const l = next.legends;
    if (action === "finish" && typeof l.constellation === "boolean") {
      l.constellation = !l.constellation;
    } else if (action === "pin" && window.FitnessRpgTrophies) {
      const pins = window.FitnessRpgTrophies.toggle(profile,value || boss);
      if (!pins) return false;
      l.showcase = pins;
    } else if (action === "pin" && won(next)) {
      l.showcase = l.showcase?.length ? [] : [boss];
    } else if (action === "activate" && known(value) && rewards().hasFamiliar(value)) {
      if (next.showFamiliar === undefined) next.showFamiliar = true;
      commit(profile,next,value);
      return true;
    } else if (action === "form" && known(id) && rewards().hasFamiliar(id)) {
      const p = companion(l,id);
      const index = forms.indexOf(value);
      if (index < 0 || (index > p.rank && !(id === dragon && index === 4 && l.incubation === 5))) return false;
      p.shown = index;
    } else if (action === "name" && known(id) && rewards().hasFamiliar(id) && typeof value === "string") {
      companion(l,id).nickname = [...value.replace(/[<>\u0000-\u001f]/g,"").trim()].slice(0,24).join("");
    } else return false;
    commit(profile,next);
    return true;
  }
  return { boss, dragon, cape, crown, forms, thresholds, valid, won, chest, pet, reconcile, complete, choose, customize, sessionKey };
})();
