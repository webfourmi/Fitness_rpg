/* Pack facultatif du camp. Les actions ne modifient jamais le profil. */
window.FitnessRpgCampOffline = (() => {
  "use strict";
  const pack = window.FitnessRpgCampPack;
  const total = pack.paths.length;
  const size = (pack.bytes / 1e6).toLocaleString("fr-FR",{maximumFractionDigits:1});
  const marker = new URL("./camp-pack-status",location.href).href;
  const panel = () => document.querySelector("#campOffline");
  let job = null, phase = "idle", count = 0, message = "", primed = "";
  const labels = {
    idle:"Télécharger tout le camp", partial:"Reprendre le téléchargement",
    repair:"Réparer le camp", complete:"Vérifier les images",
    loading:"Suspendre", checking:"Vérification en cours…"
  };

  function show() {
    const box = panel();
    if (!box || !navigator.serviceWorker?.controller) return;
    box.hidden = false;
    box.dataset.state = phase;
    const status = box.querySelector("[role=status]");
    if (status.textContent !== message) status.textContent = message;
    const progress = box.querySelector("progress");
    progress.max = total;
    progress.value = count;
    box.querySelector("small").textContent = count+" / "+total+" images • "+size+" Mo au total";
    const button = box.querySelector("button");
    button.textContent = labels[phase];
    button.disabled = phase === "checking" || (!navigator.onLine && !["complete","loading"].includes(phase));
    box.querySelector("[data-network]").hidden = navigator.onLine || phase === "complete";
  }

  // Au premier contrôle de la page, conserver en priorité les éléments portés
  // et le coffre, même si le joueur ne visite pas immédiatement le camp.
  async function prime() {
    const p = window.FitnessRpgState?.getProfile?.();
    if (!p?.camp || !navigator.onLine || !navigator.serviceWorker?.controller || job) return;
    const paths = new Set(["assets/camp/camp.webp"]);
    const avatar = document.createElement("template");
    avatar.innerHTML = window.FitnessRpgCamp.avatar("Héros");
    for (const image of avatar.content.querySelectorAll("img, image")) {
      const file = image.getAttribute("src") || image.getAttribute("href");
      if (file) paths.add(file);
    }
    if (p.camp.equipped.arm === "dragon-scales-arm") paths.add("assets/equipements/dragon_scales_arm.webp");
    if (window.FitnessRpgAstral.chest(p.camp)?.status === "pending") {
      paths.add("assets/camp/astral.webp");
      paths.add("assets/camp/victoire.webp");
    }
    const signature = JSON.stringify([...paths]);
    if (primed === signature) return;
    primed = signature;
    const store = await caches.open(pack.cache);
    for (const key of paths) {
      if (job || !navigator.onLine) { primed = ""; break; }
      if (!pack.find(new URL(key,location.href).href)) continue;
      if (!await pack.read(store,key)) await pack.download(store,key);
    }
  }

  // Quatre lecteurs bornent la mémoire et le nombre de connexions.
  async function walk(paths,signal,visit) {
    const queue = paths.values();
    async function consume() {
      for (const key of queue) {
        signal.throwIfAborted();
        await visit(key);
      }
    }
    const workers = Array.from({length:4},consume);
    try { await Promise.all(workers); }
    catch (error) {
      job.abort();
      await Promise.allSettled(workers);
      throw error;
    }
  }

  async function scan(store,signal) {
    count = 0;
    const missing = [];
    await walk(pack.paths,signal,async key => {
      if (await pack.read(store,key)) count++;
      else missing.push(key);
    });
    return missing;
  }

  async function run(download=false) {
    if (job || !panel()) return;
    if (!navigator.serviceWorker?.controller || !window.caches || !crypto.subtle) {
      panel().hidden = true;
      return;
    }
    job = new AbortController();
    const {signal} = job;
    let previous;
    phase = download ? "loading" : "checking";
    message = "Vérification des images sur cet appareil…";
    show();
    try {
      const store = await caches.open(pack.cache);
      previous = await (await store.match(marker))?.text();
      let missing = await scan(store,signal);
      if (download && missing.length) {
        if (previous !== "complete") await store.put(marker,new Response("partial"));
        message = previous === "complete" ? "Réparation des images…" : "Téléchargement en cours…";
        show();
        await walk(missing,signal,async key => {
          await pack.download(store,key,signal);
          count++;
          show();
        });
        signal.throwIfAborted();
        phase = "checking";
        message = "Vérification finale sur cet appareil…";
        show();
        missing = await scan(store,signal);
      }
      signal.throwIfAborted();
      if (!missing.length) {
        if (previous !== "complete") await store.put(marker,new Response("complete"));
        phase = "complete";
        message = "Disponible hors connexion";
      } else if (previous === "complete" || download) {
        phase = "repair";
        message = missing.length === 1 ? "Une image à réparer." : missing.length+" images à réparer.";
      } else {
        phase = previous === "partial" ? "partial" : "idle";
        message = previous ? "Téléchargement suspendu." : "Les images déjà consultées restent accessibles dans la limite du stockage disponible.";
      }
    } catch (error) {
      phase = previous === "complete" ? "repair" : "partial";
      message = error.name === "QuotaExceededError" ? "Espace insuffisant. Libère de la place sans effacer les données du jeu."
        : error.name === "AbortError" ? "Téléchargement suspendu."
        : "Vérification interrompue. Vérifie la connexion et l’espace disponible, puis réessaie.";
    } finally {
      job = null;
      show();
    }
  }

  function action() {
    if (phase === "loading") job?.abort();
    else if (!job) void run(phase !== "complete");
  }
  function refresh() {
    if (window.FitnessRpgState?.getPage?.() === "camp") {
      void run().then(() => prime()).catch(() => { primed = ""; });
    } else void prime().catch(() => { primed = ""; });
  }
  window.addEventListener("online",refresh);
  window.addEventListener("offline",() => { show(); refresh(); });
  navigator.serviceWorker?.addEventListener("controllerchange",refresh);
  document.addEventListener("visibilitychange",() => {
    if (document.visibilityState === "visible") refresh();
  });
  return {action,refresh};
})();
