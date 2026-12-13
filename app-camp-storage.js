/* Le profil, les séances et l'import partagent le même verrou local.
   Les copies de secours ne font pas partie des clés remplacées par un import. */
window.FitnessRpgCampStorage = (() => {
  const key = window.FitnessRpgConfig.storageKeys.profile;
  const journal = "camp-legendes:import";
  const archive = "camp-legendes:avant:";
  const backup = () => window.FitnessRpgBackup;
  let snapshot, writable = false;

  function requireWriter() {
    if (!writable) throw new Error("Cette fenêtre est en lecture seule.");
  }

  function verifyWrite(name, raw) {
    localStorage.setItem(name, raw);
    if (localStorage.getItem(name) !== raw) throw new Error("Impossible de vérifier l’enregistrement.");
  }

  function remember(records) {
    const raw = JSON.stringify(records);
    const id = JSON.parse(records[key]).id || "ancien";
    const prefix = archive + encodeURIComponent(id) + ":";
    for (let n = 1; ; n++) {
      const name = prefix + n;
      const previous = localStorage.getItem(name);
      if (previous === raw) return;
      if (previous === null) {
        verifyWrite(name, raw);
        return;
      }
    }
  }

  function archives() {
    const copies = [];
    if (!snapshot) return copies;
    const prefix = archive + encodeURIComponent(JSON.parse(snapshot).id || "ancien") + ":";
    for (let i = 0; i < localStorage.length; i++) {
      const name = localStorage.key(i);
      if (name?.startsWith(prefix)) copies.push(name);
    }
    return copies.sort();
  }

  function prepare(records) {
    const keys = window.FitnessRpgConfig.storageKeys;
    for (const name of [keys.weights, keys.activeProgramSession, keys.activeTimer, keys.familiars]) {
      if (records[name] !== undefined) JSON.parse(records[name]);
    }
    const profile = JSON.parse(records[key]);
    const errors = [];
    backup().validateProfile(profile, errors);
    if (errors.length) throw new Error(errors.join(" "));
    if (profile.camp?.legends) return records;
    remember(records);
    if (!profile.camp) return records; // La reconstruction des droits utilise le journal chargé.
    const camp = window.FitnessRpgCamp.convert(profile.camp);
    return { ...records, [key]: JSON.stringify({ ...profile, camp }) };
  }

  function read() {
    requireWriter();
    const raw = localStorage.getItem(key);
    if (raw === null) {
      snapshot = null;
      return null;
    }
    const records = backup().collectRecords();
    if (records[key] !== raw) throw new Error("Le profil a changé. Recharge la page.");
    const next = prepare(records)[key];
    snapshot = raw;
    if (next !== raw) commit(next);
    return JSON.parse(next);
  }

  function commit(raw) {
    requireWriter();
    if (localStorage.getItem(key) !== snapshot) throw new Error("Le profil a changé. Recharge la page.");
    // Une exception de quota ne change pas la clé. Après écriture, vérifier sous verrou.
    localStorage.setItem(key, raw);
    try {
      if (localStorage.getItem(key) !== raw) throw new Error("Échec de la relecture du profil.");
    } catch (error) {
      if (snapshot === null) localStorage.removeItem(key);
      else verifyWrite(key, snapshot);
      throw error;
    }
    snapshot = raw;
  }

  function save(profile) {
    const previous = snapshot ? JSON.parse(snapshot) : null;
    const camp = profile.camp;
    if (previous?.id && previous.id !== profile.id) throw new Error("Héros différent.");
    if (previous?.camp && !camp) throw new Error("Le campement est manquant.");
    if (camp) {
      const revision = previous?.camp?.legends?.revision ?? 0;
      if (!window.FitnessRpgCamp.hasValidSave(camp) || !camp.legends || camp.legends.revision !== revision)
        throw new Error("Campement invalide ou révision périmée.");
      if (JSON.stringify(previous?.camp) !== JSON.stringify(camp)) {
        if (!Number.isSafeInteger(revision + 1)) throw new Error("Révision hors limite.");
        const next = { ...camp, legends: { ...camp.legends, revision: revision + 1 } };
        commit(JSON.stringify({ ...profile, camp: next }));
        camp.legends = next.legends;
        return;
      }
    }
    commit(JSON.stringify(profile));
  }

  function clear() {
    requireWriter();
    if (localStorage.getItem(key) !== snapshot) throw new Error("Le profil a changé.");
    localStorage.removeItem(key);
    snapshot = null;
  }

  // Restaurer d'abord les clés les plus petites pour libérer la place en cas de quota.
  function replace(records) {
    const current = backup().collectRecords();
    for (const k of Object.keys(current)) {
      if (!Object.hasOwn(records, k)) localStorage.removeItem(k);
    }
    const delta = k => records[k].length - (current[k]?.length || 0);
    for (const k of Object.keys(records).sort((a,b) => delta(a) - delta(b))) {
      if (current[k] !== records[k]) verifyWrite(k, records[k]);
    }
    const check = backup().collectRecords();
    if (Object.keys(check).length !== Object.keys(records).length ||
        Object.keys(records).some(k => check[k] !== records[k])) throw new Error("Import incomplet.");
  }

  function recover() {
    requireWriter();
    const raw = localStorage.getItem(journal);
    if (raw === null) return;
    const envelope = JSON.parse(raw);
    const records = envelope?.previous;
    if (envelope?.version !== 1 || !records || typeof records !== "object" || Array.isArray(records) ||
        Object.entries(records).some(([k,v]) => !backup().isOwnedStorageKey(k) || typeof v !== "string"))
      throw new Error("Copie de reprise illisible.");
    replace(records);
    localStorage.removeItem(journal);
    snapshot = records[key] ?? null;
  }

  function restore(records) {
    requireWriter();
    if (localStorage.getItem(journal) !== null || localStorage.getItem(key) !== snapshot)
      throw new Error("Recharge la page avant de restaurer.");
    const api = backup();
    const check = api.validateBackupObject({ schema: api.schema, formatVersion: api.formatVersion, data: { records } });
    if (!check.valid) throw new Error("Sauvegarde invalide.");
    const next = prepare(check.records);
    const previous = api.collectRecords();
    verifyWrite(journal, JSON.stringify({version:1, previous}));
    try {
      replace(next);
      localStorage.removeItem(journal);
      snapshot = next[key];
      return previous;
    } catch (error) {
      try { recover(); }
      catch {
        writable = false;
        protect("Restauration interrompue. La copie de reprise sera relue au prochain démarrage.");
      }
      throw error;
    }
  }

  function protect(reason) {
    const box = document.createElement("main");
    box.id = "campRecovery";
    box.className = "card";
    const heading = document.createElement("h1");
    heading.textContent = "Sauvegarde protégée";
    const text = document.createElement("p");
    text.textContent = reason;
    box.append(heading,text);
    // Présenter seulement les valeurs sûres, sans lancer les moteurs du jeu.
    try {
      const current = JSON.parse(localStorage.getItem(key));
      if (typeof current?.name === "string") {
        const profile = document.createElement("p");
        profile.textContent = [current.name.slice(0,100),
          Number.isSafeInteger(current.totalXp) && current.totalXp + " XP",
          Number.isSafeInteger(current.camp?.gold) && current.camp.gold + " PO"
        ].filter(Boolean).join(" · ");
        box.append(profile);
      }
    } catch { /* L'export brut reste disponible si la lecture JSON échoue. */ }
    function button(label, fn) {
      const el = document.createElement("button");
      el.className = "secondary-btn";
      el.textContent = label;
      el.onclick = () => {
        try { fn(); } catch { text.textContent = "Stockage inaccessible. Réessaie sans effacer les données du navigateur."; }
      };
      box.append(el);
    }
    button("Réessayer", () => window.location.reload());
    button("Exporter les données locales", () => {
      const api = backup();
      const raw = localStorage.getItem(journal);
      const records = raw === null ? api.collectRecords() : JSON.parse(raw)?.previous || api.collectRecords();
      // Aucune interprétation du profil illisible ou d'une version future.
      const blob = new Blob([JSON.stringify({ schema:api.schema, formatVersion:api.formatVersion,
        data:{ records } })], {type:"application/json"});
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "fitness-rpg-recuperation.json";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    });
    document.body.replaceChildren(box);
  }

  function start(init) {
    if (!window.navigator.locks?.request) {
      protect("Le verrou de sauvegarde est indisponible. Ouvre l’application en HTTPS dans un navigateur compatible.");
      return;
    }
    window.navigator.locks.request(key, { ifAvailable:true }, async lock => {
      if (!lock) return protect("Fitness RPG est ouvert dans un autre onglet. Ferme-le avant de réessayer ici.");
      writable = true;
      try {
        recover();
        init();
      } catch (error) {
        writable = false;
        console.error("Fitness RPG • ouverture interrompue", error);
        protect("Le profil ne peut pas être ouvert en sécurité. Vérifie la version et l’espace disponible avant de réessayer.");
        return;
      }
      await new Promise(resolve => {
        window.addEventListener("pagehide", () => { writable = false; resolve(); }, { once:true });
        window.addEventListener("pageshow", e => { if (e.persisted) window.location.reload(); });
      });
    }).catch(() => protect("Le verrou de sauvegarde n’a pas pu être obtenu."));
  }
  // Ces opérations localStorage sont synchrones. Inclure la relecture et
  // l’éventuel retour arrière dans la période protégée de la mise à jour.
  let writes = 0;
  function protectedWrite(operation) {
    return (...args) => {
      writes++;
      try { return operation(...args); }
      finally { writes--; }
    };
  }
  return { start, archives, isWriting:() => writes > 0,
    read:protectedWrite(read), save:protectedWrite(save),
    clear:protectedWrite(clear), restore:protectedWrite(restore) };
})();
