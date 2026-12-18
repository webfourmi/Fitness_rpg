"use strict";
// CHROME_PATH=/chemin/chromium node tests/camp-update-browser.cjs ../stable
// ../stable = worktree V7.2.0, V7.3.0, V7.3.1 ou V7.3.2. La cible est la branche courante.
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const {until} = require("./chrome-pipe.cjs");
const root = path.resolve(__dirname,"..");
const stable = path.resolve(process.argv[2] || path.join(root,"../stable"));
const version = JSON.parse(fs.readFileSync(path.join(root,"version.json"),"utf8")).version;
const legacy = require.main === module ? JSON.parse(fs.readFileSync(path.join(stable,"version.json"))).version : "7.2.0";
const types = {".html":"text/html",".css":"text/css",".js":"text/javascript",".json":"application/json",
  ".webmanifest":"application/manifest+json",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp"};
let upgrade = false;
const server = http.createServer((req,res)=>{
  const dir = upgrade ? root : stable;
  const pathname = new URL(req.url,"http://localhost").pathname;
  const relative = pathname === "/" ? "index.html" : pathname.slice(1);
  const file = path.resolve(dir,relative);
  if (!file.startsWith(dir+path.sep)) return res.writeHead(404).end();
  const headers = {"Cache-Control":"no-store","Content-Type":types[path.extname(file)]||"application/octet-stream"};
  if (!upgrade && require.main!==module) {
    // En intégration continue, la référence provient de l’historique Git.
    if (!/^(?:index\.html|app[\w.-]*|version\.json|manifest\.webmanifest|service-worker\.js|assets\/[\w./-]+)$/.test(relative))
      return res.writeHead(404).end();
    try {
      const prior = execFileSync("git",["show","e5b935d09fd4820cbdf89eba62e58aa960cf3d64:"+relative],
        {cwd:root,maxBuffer:8*1024*1024,stdio:["ignore","pipe","ignore"]});
      return res.writeHead(200,headers).end(prior);
    } catch {return res.writeHead(404).end();}
  }
  if (!fs.statSync(file,{throwIfNoEntry:false})?.isFile()) return res.writeHead(404).end();
  res.writeHead(200,headers);
  fs.createReadStream(file).pipe(res);
});

async function scenario(browser,url,interrupt) {
  upgrade = false;
  const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await context.addInitScript(()=>location.protocol==="http:" && localStorage.setItem("fitnessRpgPwaInstallGuideDismissed","1"));
  context.setDefaultTimeout(12000);
  const errors = [];
  context.on("weberror",e=>errors.push(String(e.error())));
  let page = await context.newPage();
  const ready = async target=>{
    await page.waitForFunction(v=>window.FitnessRpgConfig?.assetVersion===v && window.FitnessRpgApp?.ready &&
      navigator.serviceWorker.controller && window.FitnessRpgPwa?.registration,target);
    await page.evaluate(()=>document.querySelector("#sportProfilePrompt")?.close());
  };
  const profile = () => page.evaluate(()=>JSON.parse(localStorage.getItem(FitnessRpgConfig.storageKeys.profile)));
  const session = () => page.evaluate(()=>FitnessRpgState.getActiveProgramSession());
  const proof = async name=>{
    if (process.env.CAMP_PROOF) await page.screenshot({path:process.env.CAMP_PROOF+name+".jpg",quality:90});
  };
  await page.goto(url);await ready(legacy);
  await page.evaluate(async ([gender,previous])=>{
    const s = FitnessRpgState;
    const p = s.createProfile({name:"Alix",gender,activeProgramId:"tour-mage"});
    FitnessRpgCamp.resolveOvernight();
    p.camp.owned.push("weight-traveler");
    if (previous === "7.2.0") p.camp.equipped.broche = "weight-traveler";
    else {
      p.camp.owned.push("garnet-headband","boss-gear-2","boss-gear-7","indigo-tunic");
      Object.assign(p.camp.equipped,{feet:"weight-traveler",head:"boss-gear-7",outfit:"indigo-tunic"});
    }
    p.camp.gold = 81;
    s.saveProfile();
    if (["7.3.1","7.3.2"].includes(previous)) s.updateSportProfile({
      sessionsPerWeek: 2, preferredDuration: 15, equipment: ["chair", "wall"],
      trainingProfile: { availableDays: ["mon", "fri"], limitations: ["knees"] },
      personalization: { optionalCount: 0, excludedExerciseIds: ["pushups"] }
    });
    s.startProgramSession("tour-mage",1,1);
    const ex = FitnessRpgPrograms.getActiveProgramWorkout().exercises[0];
    s.completeProgramSessionExercise("0-"+ex.exerciseId);
    FitnessRpgNavigation.goHome();
    const cache = await caches.open("fitness-rpg-images-v1");
    await cache.put("./temoin.jpg",new Response("conservé"));
  },[interrupt?"homme":"femme",legacy]);
  const archiveCount = legacy === "7.2.0" ? 1 : await page.evaluate(()=>FitnessRpgCampStorage.archives().length);
  const started = await session();
  assert.equal(started.completedExerciseKeys.length,1);
  upgrade = true;
  await page.evaluate(()=>FitnessRpgPwa.checkForUpdate(true));
  await page.waitForFunction(()=>FitnessRpgPwa.waitingWorker?.state==="installed");
  const button = page.locator("#pwaUpdateButton");
  assert.ok(await button.isDisabled());
  assert.match(await page.locator("#pwaPromptPrimaryButton").textContent(),/Après la séance/);
  await page.evaluate(()=>FitnessRpgPwa.applyUpdate());
  assert.equal(await page.evaluate(()=>FitnessRpgConfig.assetVersion),legacy);
  assert.deepEqual(await session(),started);
  await proof("camp-maj-differee");
  if (!interrupt) {
    await page.evaluate(()=>{
      const s = FitnessRpgState, progs = FitnessRpgPrograms;
      progs.getActiveProgramWorkout().exercises.forEach((ex,i)=>s.completeProgramSessionExercise(i+"-"+ex.exerciseId));
      progs.finishProgramSession();
      FitnessRpgRender.closeWorkoutSummaryOverlay();
      FitnessRpgNavigation.goHome();
      FitnessRpgPwa.refreshPrompt();
    });
    for (let i=0;i<10;i++) {
      const reward = page.locator("#closeBadgeRewardButton:visible,#closeLevelUpButton:visible,.close-chest-reward-modal-btn:visible");
      if (!await reward.count()) break;
      await reward.first().click();
    }
    assert.equal(await session(),null);
    assert.ok(await button.isEnabled());
  }
  const old = await profile();
  if (interrupt) {
    // Une fois le dernier client fermé, le navigateur peut activer le worker en attente.
    await page.close();
    page = await context.newPage();
    await page.goto(url);
  } else {
    await page.locator("#pwaPromptPrimaryButton").click();
  }
  await ready(version);
  await page.evaluate(()=>FitnessRpgNavigation.goTraining());
  await page.waitForFunction(async v=>!(await caches.has("fitness-rpg-static-v"+v)),legacy);
  assert.ok(await page.evaluate(async v=>await caches.has("fitness-rpg-static-v"+v) &&
    (await (await caches.match("./temoin.jpg")).text())==="conservé",version));
  const migrated = await profile();
  for (const key of ["id","totalXp","completedByDate","journal","badges","streak"])
    assert.deepEqual(migrated[key],old[key],key);
  for (const key of ["gold","claims","owned"]) assert.deepEqual(migrated.camp[key],old.camp[key],key);
  assert.equal(migrated.camp.equipped.feet,"weight-traveler");
  assert.equal(migrated.camp.equipped.broche,undefined);
  if (legacy !== "7.2.0") {
    assert.equal(migrated.camp.equipped.head,"boss-gear-7");
    assert.equal(migrated.camp.equipped.outfit,"indigo-tunic");
    assert.deepEqual(migrated.camp.equipped,old.camp.equipped);
  }
  if (["7.3.1","7.3.2"].includes(legacy)) assert.deepEqual(migrated.sportProfile, old.sportProfile);
  assert.equal(await page.evaluate(()=>FitnessRpgCampStorage.archives().length),archiveCount);
  assert.deepEqual(await session(),interrupt ? started : null);
  const bar = await page.locator("#mobilePrimaryNav").boundingBox();
  assert.ok(bar && bar.height>0 && bar.y+bar.height<=845);
  if (interrupt) {
    await page.evaluate(()=>FitnessRpgNavigation.goTraining());
    await page.locator("#resumeActiveProgramSessionButton").waitFor();
    await page.locator("#activeSessionResumeCard").evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
    await proof("camp-maj-reprise");
    await page.locator("#resumeActiveProgramSessionButton").click();
    await page.locator("#activeProgramSession").waitFor();
    assert.deepEqual(await session(),started);
  } else {
    assert.ok(migrated.totalXp>0);
    assert.equal(Object.values(migrated.completedByDate).flat().filter(e=>e.type==="program").length,1);
  }
  await context.setOffline(true);
  await page.reload();await ready(version);
  assert.deepEqual(await session(),interrupt ? started : null);
  assert.deepEqual((await profile()).camp,migrated.camp);
  await page.evaluate(()=>FitnessRpgNavigation.openPlanning());
  assert.equal(await page.locator("#planningToday .today").count(),1);
  assert.equal(await page.locator("#planningDayTabs button").count(),7);
  await page.locator("#planningTab3").tap();
  assert.ok(await page.locator("#planningPanel3").isVisible());
  assert.deepEqual(await session(),interrupt ? started : null);
  assert.deepEqual(errors,[]);
  console.log("R15 •",interrupt?"Reprise de la séance et de sa première coche":"Activation après validation, gain unique",
    "•",legacy,"→",version,"• caches et profil vérifiés •",browser.version());
  await context.close();
}

// Le script Dragon appelle ce parcours dans Chrome installé sur une deuxième
// origine locale. En mode sans interface, rejouer les mêmes contrôles en onglet.
async function checkInstalledUpdate(page,browser,install) {
  upgrade = false;
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const url = "http://127.0.0.1:"+server.address().port+"/";
  const run = async expression=>{
    const response = await page.send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if (response.exceptionDetails) throw Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
    return response.result.value;
  };
  const ready = v=>until(()=>run(`window.FitnessRpgApp?.ready && FitnessRpgConfig.version==="${v}"
    && !!navigator.serviceWorker.controller && !!FitnessRpgPwa.registration`),"Version absente "+v);
  try {
    await page.send("Page.navigate",{url});
    await until(()=>run(`location.href === "${url}"`),"Origine de test absente");
    await ready(legacy);
    if (install) {
      page = await install(page,browser,url,legacy);
      await ready(legacy);
    }
    await run(`(async()=>{
      const s=FitnessRpgState;
      s.createProfile({name:"Alix",gender:"femme"});
      FitnessRpgCamp.resolveOvernight();
      s.startProgramSession("tour-mage",1,1);
      const first=FitnessRpgPrograms.getActiveProgramWorkout().exercises[0];
      s.completeProgramSessionExercise("0-"+first.exerciseId);
      FitnessRpgNavigation.goTraining();
    })()`);
    upgrade = true;
    await run("FitnessRpgPwa.checkForUpdate(true)");
    await until(()=>run('FitnessRpgPwa.waitingWorker?.state==="installed"'),"Mise à jour non préparée");
    assert.ok(await run('document.querySelector("#pwaUpdateButton").disabled'));
    const snapshot = await run(`(()=>{
      const s=FitnessRpgState, progs=FitnessRpgPrograms;
      FitnessRpgPwa.applyUpdate();
      if (s.getActiveProgramSession()?.completedExerciseKeys.length!==1) throw Error("Séance perdue");
      progs.getActiveProgramWorkout().exercises.forEach((ex,i)=>s.completeProgramSessionExercise(i+"-"+ex.exerciseId));
      progs.finishProgramSession();
      FitnessRpgPwa.refreshPrompt();
      const p=s.getProfile();
      return [p.id,p.totalXp,p.camp.gold,p.completedByDate];
    })()`);
    assert.ok(snapshot[1]>0);
    assert.ok(await run('!document.querySelector("#pwaUpdateButton").disabled'));
    await run('document.querySelector("#pwaUpdateButton").click()');
    await ready(version);
    if (install) assert.ok(await run('matchMedia("(display-mode: standalone)").matches'));
    assert.deepEqual(await run(`(()=>{
      const p=FitnessRpgState.getProfile();
      return [p.id,p.totalXp,p.camp.gold,p.completedByDate];
    })()`),snapshot);
    console.log("R15 • Mise à jour différée depuis la V7.2.0 et séance conservée",install?"en PWA installée.":"dans un onglet.");
  } finally {server.closeAllConnections();server.close();}
}
module.exports = {checkInstalledUpdate};

if (require.main===module) (async()=>{
  const { chromium } = require("playwright");
  assert.ok(["7.2.0","7.3.0","7.3.1","7.3.2"].includes(legacy),"Référence V7.2.0, V7.3.0, V7.3.1 ou V7.3.2 attendue");
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
  try {
    for(const interrupt of [false,true]) await scenario(browser,"http://127.0.0.1:"+server.address().port+"/",interrupt);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>server.close());
