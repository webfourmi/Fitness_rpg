"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { execFileSync, spawn } = require("node:child_process");

const root = path.join(__dirname, "..");
const base = "00da2af3b3a65246c5c0a963d83e09d743598588";
const oldVersion = "7.1.4";
const version = JSON.parse(fs.readFileSync(path.join(root, "version.json"))).version;
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png",
  ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".json": "application/json",
  ".webmanifest": "application/manifest+json" };

const {until,connection,attach,closeChrome,clearTestProfile} = require("./chrome-pipe.cjs");

async function verifyInstallation(page, browser, url, expectedVersion = version) {
  const manifest = await page.send("Page.getAppManifest");
  const parsed = JSON.parse(manifest.data);
  assert.equal(parsed.display, "standalone");
  assert.equal(new URL(parsed.start_url, url).href, url);
  assert.ok(parsed.icons.some((icon) => icon.sizes === "192x192"));
  assert.ok(parsed.icons.some((icon) => icon.sizes === "512x512"));
  try {
    await browser.send("PWA.install", { manifestId: url, installUrlOrBundleUrl: url });
    await browser.send("PWA.getOsAppState", { manifestId: url });
    console.log("Installation réelle de la PWA et état OS vérifiés dans un profil Chrome isolé.");
    await browser.send("PWA.changeAppUserSettings", { manifestId: url, displayMode: "standalone" });
    // L’onglet initial doit libérer le verrou du profil avant le lancement.
    await page.send("Page.navigate", { url: "about:blank" });
    await until(async () => (await page.send("Runtime.evaluate", {
      expression: 'location.href === "about:blank"', returnByValue: true
    })).result.value, "Onglet initial encore actif");
    const { targetInfos } = await browser.send("Target.getTargets");
    const openPages = new Set(targetInfos.map((target) => target.targetId));
    await browser.send("PWA.launch", { manifestId: url });
    const nativePage = await until(async () => {
      const current = await browser.send("Target.getTargets");
      return current.targetInfos.find((target) => target.type === "page"
        && !openPages.has(target.targetId) && target.url === url);
    }, "Chrome n’a pas ouvert de page pour l’application installée");
    const installed = await attach(browser, nativePage.targetId);
    await until(async () => {
      const result = await installed.send("Runtime.evaluate", {
        expression: `matchMedia("(display-mode: standalone)").matches && window.FitnessRpgConfig?.version === "${expectedVersion}" && window.FitnessRpgApp?.ready`,
        returnByValue: true
      });
      return result.result.value;
    }, "L’application installée ne s’est pas ouverte en mode autonome");
    console.log("L’application installée a démarré en mode autonome.",expectedVersion);
    return installed;
  } catch (error) {
    if (process.env.DRAGON_REQUIRE_INSTALL === "1") throw error;
    if (!/wasn't found|not supported|not implemented/i.test(error.message)) throw error;
    console.log("Manifeste, icônes et service worker vérifiés. Ce moteur headless n’expose pas la commande d’installation native.");
  }
}

async function main() {
  const legacyFiles = new Map();
  let upgraded = false;
  const server = http.createServer((request, response) => {
    const pathname = new URL(request.url, "http://localhost").pathname;
    const relative = pathname === "/" ? "index.html" : pathname.slice(1);
    const absolute = path.resolve(root, relative);
    if (!absolute.startsWith(root + path.sep)) return response.writeHead(404).end();
    const headers = { "Content-Type": types[path.extname(relative)] || "application/octet-stream", "Cache-Control": "no-store" };
    if (upgraded) {
      if (!fs.statSync(absolute, { throwIfNoEntry: false })?.isFile()) return response.writeHead(404).end();
      response.writeHead(200, headers);
      return fs.createReadStream(absolute).pipe(response);
    }
    if (!legacyFiles.has(relative)) {
      try {
        legacyFiles.set(relative, execFileSync("git", ["show", `${base}:${relative}`], {
          cwd: root, maxBuffer: 8 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"]
        }));
      } catch {
        legacyFiles.set(relative, null);
      }
    }
    const asset = legacyFiles.get(relative);
    return asset ? response.writeHead(200, headers).end(asset) : response.writeHead(404).end();
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "fitness-dragon-"));
  const chrome = spawn(process.env.CHROME_BIN || "google-chrome", [
    ...(process.env.CHROME_HEADED === "1" ? [] : ["--headless"]),
    "--disable-gpu", "--no-sandbox", "--no-first-run", "--disable-dev-shm-usage", "--no-proxy-server",
    "--disable-background-networking", "--disable-component-update",
    "--remote-debugging-pipe", `--user-data-dir=${profileDir}`, "about:blank"
  ], {
    stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"],
    env: { ...process.env, XDG_DATA_HOME: path.join(profileDir, "xdg-data"), XDG_CONFIG_HOME: path.join(profileDir, "xdg-config") }
  });
  let chromeStderr = "";
  chrome.stderr.on("data", (chunk) => { chromeStderr = (chromeStderr + chunk.toString()).slice(-4000); });
  let launchError;
  chrome.on("error", (error) => { launchError = error; });
  const browser = connection(chrome.stdio[3], chrome.stdio[4]);
  try {
    const info = await browser.send("Browser.getVersion");
    console.log(`Recette avec ${info.product}.`);
    const { targetInfos } = await browser.send("Target.getTargets");
    const page = await attach(browser, targetInfos.find((target) => target.type === "page").targetId);
    const run = async (expression) => {
      const result = await page.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      return result.result.value;
    };
    const click = (selector) => run(`document.querySelector(${JSON.stringify(selector)}).click()`);
    const width = (value) => page.send("Emulation.setDeviceMetricsOverride", {
      width: value, height: 850, deviceScaleFactor: 1, mobile: value < 700
    });
    const checkNav = (visible) => run(`(() => {
      const bar = document.querySelector("#mobilePrimaryNav").getBoundingClientRect();
      return ${visible} ? bar.height > 0 && bar.bottom <= innerHeight + 1 : bar.height === 0;
    })()`);

    await page.send("Page.enable");
    await page.send("Network.enable");
    await width(390);
    await page.send("Page.navigate", { url });
    await until(() => run(`document.readyState === "complete" && window.FitnessRpgConfig?.version === "${oldVersion}" && Boolean(navigator.serviceWorker.controller)`),
      `V${oldVersion} sans service worker actif`);
    await run(`(() => {
      const state = window.FitnessRpgState;
      state.setProfile(state.createDefaultProfile({ name: "Sauvegarde V${oldVersion}", gender: "femme", activeProgramId: "tour-mage" }));
      state.addTrainingEntry({ type: "exercise", exerciseId: "walk", amount: 12, unit: "min", xp: 21 });
      state.addWeight(72.5);
      state.profile.weightWaist = { [state.todayKey()]: 88 };
      state.saveProfile();
      window.FitnessRpgNavigation.goHome();
    })()`);
    assert.equal(await checkNav(true), true);
    upgraded = true;
    await run("window.FitnessRpgPwa.checkForUpdate()");
    await until(() => run(`!document.querySelector("#pwaUpdateButton").classList.contains("hidden")`),
      "Le bouton Installer la mise à jour est resté masqué");
    assert.match(await run('document.querySelector("#pwaUpdateButton").textContent.trim()'), /Installer la mise à jour/);
    await click("#pwaUpdateButton");
    await until(() => run(`document.readyState === "complete" && window.FitnessRpgApp?.ready && window.FitnessRpgConfig?.version === ${JSON.stringify(version)} && Boolean(navigator.serviceWorker.controller)`),
      `V${version} non chargée après activation`);
    await until(() => run(`caches.has("fitness-rpg-static-v${version}")`), `Cache V${version} absent`);
    assert.equal(await run(`(() => {
      const state = window.FitnessRpgState;
      return state.getProfile().name === "Sauvegarde V${oldVersion}" && state.getProfile().totalXp === 21
        && state.getActiveProgramId() === "tour-mage" && state.getWeights()[0].value === 72.5
        && state.profile.weightWaist[state.todayKey()] === 88;
    })()`), true);
    console.log(`Mise à jour de la V${oldVersion} par le bouton de l’application et conservation de sa sauvegarde.`);

    await run('window.FitnessRpgPrograms.openProgramDetail("dragon-disciple", { weekNumber: 1, dayNumber: 2 })');
    assert.match(await run('document.querySelector("#programDetail").textContent'), /Le Disciple du Dragon/);
    await click('[data-dragon-action="standing"]');
    assert.equal(await run(`window.FitnessRpgPrograms.getSelectedProgramDay("dragon-disciple").standing`), true);
    await run(`(() => {
      const form = document.querySelector("[data-dragon-measures]");
      form.closest("details").open = true;
      for (const [name, value] of Object.entries({ waist: 85, navel: 91, hips: 96, plank: 30 })) {
        form.elements.namedItem(name).value = value;
      }
      form.requestSubmit();
    })()`);
    assert.match(await run('document.querySelector(".dragon-results").textContent'), /Tour abdominal · 91 cm/);
    assert.match(await run('document.querySelector(".dragon-results").textContent'), /Poids facultatif · 72,5 kg/);
    assert.equal(await checkNav(true), true);
    await width(1280);
    assert.equal(await checkNav(false), true);
    assert.match(await run('document.querySelector("#programDetail").textContent'), /L’Équilibre du Dragon/);

    await run(`(() => {
      const state = window.FitnessRpgState, hero = window.FitnessRpgHeroPlanning;
      state.setGoal("affinement-silhouette");
      const sport = state.updateSportProfile({ level: "beginner", preferredDuration: 10, sessionsPerWeek: 3,
        trainingProfile: { noImpact: true, activity: "occasional", availableDays: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] } });
      hero.saveSettings("affinement-silhouette", sport);
      hero.saveRecovery("ready");
      window.FitnessRpgNavigation.openPlanning();
    })()`);
    // Même calendrier, mêmes séances et dates dans les deux modes.
    const calendar = () => run(`[...document.querySelectorAll('#pagePlanning .planning-day-card [data-planning-action="preview"]')].map(e => [e.dataset.programId,e.dataset.weekNumber,e.dataset.dayNumber,e.dataset.source,e.dataset.dateKey])`);
    const personalCalendar = await calendar();
    assert.equal(personalCalendar.length, 5);
    assert.match(await run('document.querySelector("#planningWeekQuota").textContent'), /3\/3 essentielles · 2\/2 facultatives/);
    await click('[data-hero-plan="mode-standard"]');
    assert.deepEqual(await calendar(), personalCalendar);
    await click('[data-hero-plan="mode-personalized"]');
    assert.deepEqual(await calendar(), personalCalendar);
    console.log("Planning unifié : 3 essentielles, 2 facultatives, mêmes identités et dates dans les deux modes.");
    // Le rappel ne représente pas une sixième séance. Simuler un samedi dans
    // le profil de test, puis restaurer toutes ses données avant la suite.
    assert.equal(await run(`(() => {
      const state=window.FitnessRpgState, programs=window.FitnessRpgPrograms;
      const render=window.FitnessRpgRender, nav=window.FitnessRpgNavigation;
      const snapshot=structuredClone(state.getProfile()), originalToday=state.todayKey;
      const keys=state.getWeekKeys(), reminder=()=>document.querySelector('#pagePlanning [data-boss-reminder="true"]');
      try {
        state.todayKey=()=>keys[0];
        render.renderPlanningPage();
        const locked=reminder();
        if (!locked || locked.dataset.date!==keys[5] || !locked.textContent.includes("Boss verrouillé")
            || locked.querySelector('button[data-source="program-boss"]')) return false;
        const id=programs.getPlanningCalendar().programId;
        programs.getProgramDaysForWeek(id,1).filter(d=>!d.optional).forEach((day,index)=>{
          state.addTrainingEntry({id:"test-reminder-"+index,type:"program",date:keys[index*2],
            programId:id,weekNumber:1,dayNumber:day.day,xp:0});
        });
        state.todayKey=()=>keys[5];
        render.renderPlanningPage();
        const unlocked=document.querySelector('#pagePlanning .planning-day-card [data-boss-choice="true"]'), button=unlocked?.querySelector('button[data-source="program-boss"]');
        if (!unlocked?.closest("#planningToday") || !unlocked.textContent.includes("séance facultative ou le boss") ||
            !button || button.dataset.programId!==id || button.dataset.weekNumber!=="1" ||
            !document.querySelector("#planningWeekQuota").textContent.includes("3/3 essentielles · 2/2 facultatives")) return false;
        button.click();
        return Boolean(document.querySelector("#programDetail .program-boss-choice")) &&
          !state.getActiveProgramSession();
      } finally {
        state.todayKey=originalToday;
        state.setProfile(snapshot);state.saveProfile();nav.openPlanning();
      }
    })()`), true);
    console.log("Rappel et choix du boss vérifiés dans Chrome : quotas préservés, verrouillage, déblocage, choix sur une facultative, accès direct.");
    assert.match(await run('document.querySelector("#pagePlanning").textContent'), /Complément facultatif/);
    assert.equal(await run('document.querySelectorAll(`#pagePlanning [data-hero-plan="preview"][data-optional-program]`).length >= 2'), true);
    assert.equal(await run('Boolean(document.querySelector(\'[data-hero-plan="preview"][data-day="1"]\'))'), true);
    assert.equal(await run(`(() => {
      const first = document.querySelector("#heroComplement0");
      return [...first.options].some((option) => option.value === "dragon_mermaid");
    })()`), true);
    await run('document.querySelector("#heroComplement0").value = "dragon_mermaid"');
    await click('[data-hero-plan="complements"]');
    assert.equal(await run('document.querySelectorAll(`#pagePlanning [data-hero-plan="preview"][data-optional-program]`).length >= 2'), true);
    await click('[data-hero-plan="start-complement"][data-exercise="dragon_mermaid"]');
    assert.equal(await run('window.FitnessRpgState.getActiveTimerSession()?.exerciseId'), "dragon_mermaid");
    await run(`(() => {
      window.FitnessRpgExercises.stopTimer();
      const state = window.FitnessRpgState;
      state.updateSportProfile({ trainingProfile: { activity: "regular", noImpact: true } });
      window.FitnessRpgHeroPlanning.saveRecovery("ready");
      window.FitnessRpgPrograms.validateProgramDay("dragon-apprenti", 1, 3);
    })()`);
    assert.equal(await run(`(() => {
      const session = window.FitnessRpgState.getActiveProgramSession();
      const phases = [...new Set(session?.adaptedExercises?.map((item) => item.phase))];
      return session?.heroPlanningWorkout && phases.join(" / ") ===
        "Échauffement / Circuit · Cycle 1 / Circuit · Cycle 2 / Retour au calme";
    })()`), true);
    await run(`(() => {
      const state = window.FitnessRpgState;
      state.clearActiveProgramSession();
      state.setActiveProgramId("tour-mage");
      window.FitnessRpgHeroPlanning.saveSettings("posture-stabilite", state.getSportProfile());
      window.FitnessRpgRender.renderPlanningPage();
      return true;
    })()`);
    assert.equal(await run(`document.querySelector('#heroComplement0 option[value="dragon_mermaid"]') !== null`), true);
    console.log("Carnet et planning personnalisé vérifiés. Choix et démarrage d'une fiche Dragon, accès depuis un autre parcours et navigation à 390 et 1 280 px.");
    await click('[data-hero-plan="preview"][data-day="1"]');
    assert.match(await run('document.querySelector("#programDetail").textContent'), /Échauffement[\s\S]*Cycle 1[\s\S]*Retour au calme/);
    await run(`(() => {
      const state = window.FitnessRpgState;
      state.updateSportProfile({ preferredDuration: 15, equipment: ["mat", "wall"] });
      window.FitnessRpgPrograms.validateProgramDay("tour-mage", 1, 3);
    })()`);
    assert.equal(await run(`(() => {
      const session = window.FitnessRpgState.getActiveProgramSession();
      if (!session?.heroPlanningWorkout) return false;
      const phases = [...new Set(session.adaptedExercises.map((item) => item.phase))];
      return phases[0] === "Échauffement" && phases.at(-1) === "Retour au calme"
        && phases.includes("Centre et bassin · Cycle 1") && phases.includes("Centre et bassin · Cycle 2")
        && document.querySelector("#activeProgramSession").textContent.includes("Échauffement");
    })()`), true);
    await run('window.FitnessRpgState.clearActiveProgramSession()');
    console.log("Ordre des blocs vérifié dans l’aperçu et dans une séance personnalisée guidée à deux cycles.");
    await run('window.FitnessRpgNavigation.openPlanning()');
    await click('[data-hero-plan="edit-profile"]');
    await run(`(() => {
      const field = document.querySelector("#heroPlanningFocus");
      field.value = "souplesse";
      field.dispatchEvent(new Event("change", { bubbles: true }));
    })()`);
    assert.match(await run('document.querySelector("#heroPlanningStatus").textContent'), /Priorité sportive enregistrée/);
    await click('#pageSportSettings [data-mobile-destination="planning"]');
    assert.match(await run('document.querySelector("#planningFollowup").textContent'), /Priorité sportive · Souplesse/);

    await require("./personalization-browser.cjs")({ run, click, width, page, until, checkNav });

    await run(`(() => {
      const state = window.FitnessRpgState;
      state.profile.camp.gold = 120;
      state.saveProfile();
      window.confirm = () => true;
      window.FitnessRpgNavigation.openMobileDestination("camp");
    })()`);
    await click('[data-camp-action="buy"][data-camp-item="dragon-scales-arm"]');
    assert.equal(await run('window.FitnessRpgState.profile.camp.gold'), 0);
    await click('[data-fitting-action="preview"][data-camp-item="dragon-scales-arm"]');
    assert.equal(await run('Boolean(document.querySelector(".camp-fitting .camp-avatar--dragon-scales"))'), true);
    await run('window.FitnessRpgCamp.mutate("equip", "dragon-scales-arm")');
    console.log("Brassard Dragon acheté à 120 PO, présent dans l’inventaire et essayé sur le personnage.");
    await page.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    await page.send("Page.reload");
    await until(() => run(`document.readyState === "complete" && window.FitnessRpgApp?.ready && window.FitnessRpgConfig?.version === ${JSON.stringify(version)} && !navigator.onLine`),
      "Rechargement hors connexion incomplet");
    assert.equal(await run(`(async () => {
      const image = new Image();
      image.src = "assets/exercices/dragon/femme_diagonal_chop_v3.webp";
      await image.decode();
      return image.naturalWidth === 768 && window.FitnessRpgDragon.series().hips.at(-1).value === 96;
    })()`), true);
    console.log("Rechargement hors connexion, carnet et image précachée vérifiés.");
    assert.equal(await run(`(() => {
      const state = window.FitnessRpgState;
      window.FitnessRpgNavigation.openPlanning();
      return state.getGoalId() === "affinement-silhouette" && state.getProfile().heroPlanning.focus === "souplesse"
        && document.querySelector("#planningFollowup").textContent.includes("Priorité sportive · Souplesse");
    })()`), true);
    console.log("Priorité sportive distincte de l’objectif du héros, confirmée après rechargement hors connexion.");
    await click('[data-hero-plan="customize"][data-day="1"]');
    await click('[data-hero-plan="personal-preview"]');
    assert.equal(await run('Boolean(window.FitnessRpgPersonalization) && document.querySelector("#personalSessionPreview").children.length > 0'), true);
    await click("#rpgModalOkButton");
    assert.equal(await run('window.FitnessRpgPersonalization.progressRows(8).rows.length'), 8);
    console.log("Éditeur de séance et bilan huit semaines opérationnels hors connexion après rechargement.");
    assert.equal(await run(`(async () => {
      const paths = ["assets/equipements/dragon_scales_arm.webp",
        ...["bronze", "argent", "or"].map(metal => "assets/badges/badge_dragon_" + metal + ".webp"),
        ...window.FitnessRpgData.exercises.filter(item => item.dragonMovement)
          .flatMap(item => [item.images.homme, item.images.femme])];
      for (const path of paths) {
        const image = new Image(); image.src = path; await image.decode();
        const edge = path.includes("/exercices/dragon/") ? 768 : 512;
        if (image.naturalWidth !== edge || image.naturalHeight !== edge) return false;
      }
      window.FitnessRpgNavigation.openMobileDestination("camp");
      const equipped = document.querySelector("#campContent .camp-avatar--dragon-scales .camp-avatar-arm");
      return window.FitnessRpgState.profile.camp.equipped.arm === "dragon-scales-arm"
        && getComputedStyle(equipped).backgroundImage.includes("dragon_scales_arm.webp");
    })()`), true);
    console.log("46 planches masculines et féminines, trois badges et brassard décodés hors connexion. Équipement restauré.");
    await page.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    const installed = await verifyInstallation(page, browser, url);
    await require("./camp-update-browser.cjs").checkInstalledUpdate(page,browser,installed && verifyInstallation);
  } catch (error) {
    if (launchError) throw launchError;
    if (chrome.exitCode !== null) throw new Error(chromeStderr || error.message, { cause: error });
    throw error;
  } finally {
    await closeChrome(chrome,browser);
    server.closeAllConnections();
    server.close();
    await clearTestProfile(profileDir);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
