"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { execFileSync, spawn } = require("node:child_process");
const { once } = require("node:events");
const { setTimeout: delay } = require("node:timers/promises");

const root = path.join(__dirname, "..");
const base = "396a8aef84abeea4a57fc77cb228631277258161";
const version = JSON.parse(fs.readFileSync(path.join(root, "version.json"))).version;
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png",
  ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".json": "application/json",
  ".webmanifest": "application/manifest+json" };

async function until(check, label, timeout = 15_000) {
  const end = Date.now() + timeout;
  let error;
  while (Date.now() < end) {
    try {
      const result = await check();
      if (result) return result;
    } catch (caught) {
      error = caught;
    }
    await delay(100);
  }
  throw new Error(`${label}${error ? ` (${error.message})` : ""}`);
}

async function connection(url) {
  const socket = new WebSocket(url);
  const callbacks = new Map();
  let nextId = 0;
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    const callback = callbacks.get(message.id);
    if (!callback) return;
    callbacks.delete(message.id);
    clearTimeout(callback.timeout);
    if (message.error) callback.reject(new Error(message.error.message));
    else callback.resolve(message.result);
  });
  await once(socket, "open");
  socket.addEventListener("close", () => {
    for (const { timeout, reject } of callbacks.values()) {
      clearTimeout(timeout);
      reject(new Error("La connexion DevTools est fermée."));
    }
    callbacks.clear();
  });
  return {
    close: () => socket.close(),
    send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const id = ++nextId;
        const timeout = setTimeout(() => {
          callbacks.delete(id);
          reject(new Error(`Délai dépassé pour ${method}`));
        }, 12_000);
        callbacks.set(id, { resolve, reject, timeout });
        socket.send(JSON.stringify({ id, method, params }));
      });
    }
  };
}

async function verifyInstallation(page, url) {
  const manifest = await page.send("Page.getAppManifest");
  const parsed = JSON.parse(manifest.data);
  assert.equal(parsed.display, "standalone");
  assert.equal(new URL(parsed.start_url, url).href, url);
  assert.ok(parsed.icons.some((icon) => icon.sizes === "192x192"));
  assert.ok(parsed.icons.some((icon) => icon.sizes === "512x512"));
  try {
    await page.send("PWA.install", { manifestId: url, installUrlOrBundleUrl: url });
    console.log("Chrome a terminé la commande d’installation.");
    await page.send("PWA.getOsAppState", { manifestId: url });
    console.log("Installation réelle de la PWA et état OS vérifiés dans un profil Chrome isolé.");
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
    "--remote-debugging-port=0", `--user-data-dir=${profileDir}`, "about:blank"
  ], {
    stdio: ["ignore", "ignore", "pipe"],
    env: { ...process.env, XDG_DATA_HOME: path.join(profileDir, "xdg-data"), XDG_CONFIG_HOME: path.join(profileDir, "xdg-config") }
  });
  let chromeStderr = "";
  chrome.stderr.on("data", (chunk) => { chromeStderr = (chromeStderr + chunk.toString()).slice(-4000); });
  let launchError;
  chrome.on("error", (error) => { launchError = error; });
  let page, browser;
  try {
    const portFile = path.join(profileDir, "DevToolsActivePort");
    await until(() => fs.existsSync(portFile), "Chrome n’a pas ouvert de port DevTools");
    if (launchError) throw launchError;
    const port = fs.readFileSync(portFile, "utf8").split("\n")[0];
    const debug = `http://127.0.0.1:${port}`;
    const targets = await (await fetch(debug + "/json/list")).json();
    page = await connection(targets.find((target) => target.type === "page").webSocketDebuggerUrl);
    const info = await (await fetch(debug + "/json/version")).json();
    browser = await connection(info.webSocketDebuggerUrl);
    console.log(`Recette avec ${info.Browser}.`);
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
    await until(() => run("window.FitnessRpgConfig?.version === '7.0.35' && Boolean(navigator.serviceWorker.controller)"),
      "V7.0.35 sans service worker actif");
    await run(`(() => {
      const state = window.FitnessRpgState;
      state.setProfile(state.createDefaultProfile({ name: "Sauvegarde V7.0.35", gender: "femme", activeProgramId: "tour-mage" }));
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
    await until(() => run(`window.FitnessRpgConfig?.version === ${JSON.stringify(version)} && Boolean(navigator.serviceWorker.controller)`),
      "V7.1.0 non chargée après activation");
    await until(() => run(`caches.has("fitness-rpg-static-v${version}")`), "Cache V7.1.0 absent");
    assert.equal(await run(`(() => {
      const state = window.FitnessRpgState;
      return state.getProfile().name === "Sauvegarde V7.0.35" && state.getProfile().totalXp === 21
        && state.getActiveProgramId() === "tour-mage" && state.getWeights()[0].value === 72.5
        && state.profile.weightWaist[state.todayKey()] === 88;
    })()`), true);
    console.log("Mise à jour de la V7.0.35 par le bouton de l’application et conservation de sa sauvegarde.");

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
      const today = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][new Date().getDay()];
      const sport = state.updateSportProfile({ level: "beginner", preferredDuration: 10, sessionsPerWeek: 3,
        trainingProfile: { noImpact: true, activity: "occasional", availableDays: [today] } });
      hero.saveSettings("affinement-silhouette", sport);
      hero.saveRecovery("ready");
      window.FitnessRpgNavigation.openPlanning();
    })()`);
    assert.match(await run('document.querySelector("#pagePlanning").textContent'), /Souffle du Dragon/);
    assert.match(await run('document.querySelector("#pagePlanning").textContent'), /Souplesse du Dragon/);
    assert.equal(await run('Boolean(document.querySelector(\'[data-hero-plan="preview"][data-day="1"]\'))'), true);
    console.log("Carnet et planning personnalisé vérifiés. Navigation testée à 390 et 1 280 px.");

    await page.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    await page.send("Page.reload");
    await until(() => run(`window.FitnessRpgConfig?.version === ${JSON.stringify(version)} && !navigator.onLine`),
      "Rechargement hors connexion incomplet");
    assert.equal(await run(`(async () => {
      const image = new Image();
      image.src = "assets/exercices/dragon/femme_diagonal_chop.webp";
      await image.decode();
      return image.naturalWidth === 512 && window.FitnessRpgDragon.series().hips.at(-1).value === 96;
    })()`), true);
    console.log("Rechargement hors connexion, carnet et image précachée vérifiés.");
    await page.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await verifyInstallation(page, url);
  } catch (error) {
    if (launchError) throw launchError;
    if (chrome.exitCode !== null) throw new Error(chromeStderr || error.message, { cause: error });
    throw error;
  } finally {
    if (browser && chrome.exitCode === null && chrome.signalCode === null) {
      await Promise.race([browser.send("Browser.close").catch(() => {}), delay(1000)]);
    }
    page?.close();
    browser?.close();
    if (chrome.exitCode === null && chrome.signalCode === null && !launchError) {
      const exited = once(chrome, "exit");
      chrome.kill();
      await exited;
    }
    server.closeAllConnections();
    server.close();
    try {
      await fs.promises.rm(profileDir, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 });
    } catch (error) {
      console.warn("Nettoyage différé du profil Chrome temporaire.", error.code);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
