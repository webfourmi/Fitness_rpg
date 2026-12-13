"use strict";
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const server = require("./camp-server.cjs");
const serve = server.listeners("request")[0];
let disconnected = false, failStarter = true;
const traffic = [];
server.off("request",serve);
server.on("request",(req,res) => {
  if (disconnected) return res.writeHead(503).end();
  if (failStarter && req.url.endsWith("tenue-dragon.webp")) return res.writeHead(404).end();
  if (req.url.endsWith(".webp")) traffic.push(req.url.slice(1));
  serve(req,res);
});

async function test(browser,url) {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on("pageerror",error => { console.error(error);errors.push(error.message); });
  await page.addInitScript(()=>localStorage.setItem("fitnessRpgPwaInstallGuideDismissed","1"));
  const box = page.locator("#campOffline"), action = box.locator("button");
  const phase = name => page.waitForFunction(name=>document.querySelector("#campOffline")?.dataset.state===name,name);
  const ready = async () => {
    await page.waitForFunction(()=>window.FitnessRpgApp?.ready && navigator.serviceWorker.controller);
    await page.evaluate(()=>document.querySelector("#sportProfilePrompt")?.close());
  };
  const profile = () => page.evaluate(()=>{
    // Le moteur actualise la date technique à chaque réouverture.
    const {updatedAt,...data} = JSON.parse(localStorage.getItem(FitnessRpgConfig.storageKeys.profile));
    return data;
  });
  const open = () => page.evaluate(()=>FitnessRpgNavigation.openMobileDestination("camp"));
  const proof = async name => {
    if (!process.env.CAMP_PROOF) return;
    await box.evaluate(el=>el.scrollIntoView({block:"center"}));
    await box.screenshot({path:process.env.CAMP_PROOF+name+".jpg",quality:90});
  };
  const offline = async value => {
    disconnected = value;
    await page.context().setOffline(value);
  };
  const scenes = async () => {
    for (const place of ["camp","shop","chest","bag","trophy","pet","camp","forge"]) {
      await page.locator('.astral [data-astral="view"][data-value="'+place+'"]').first().click();
      assert.equal(await page.locator(".astral").getAttribute("data-place"),place);
      assert.ok(await page.locator(".astral-panel").innerText());
    }
  };
  await page.goto(url);await ready();
  await page.evaluate(()=>{
    FitnessRpgState.createProfile({name:"Alix",gender:"femme"});
    FitnessRpgCamp.resolveOvernight();
    FitnessRpgState.saveProfile();
  });
  const initial = await profile();
  failStarter = false;
  await offline(true);
  await page.reload();await ready();await open();await phase("idle");
  assert.ok(await action.isDisabled());
  assert.ok(await box.locator("progress").evaluate(el=>el.value < el.max));
  await scenes();
  assert.deepEqual(await profile(),initial);
  console.log("R14 • Installation avec décor indisponible, sept lieux hors ligne, profil intact.");
  await offline(false);
  await phase("idle");
  await action.click();
  await page.waitForFunction(()=>document.querySelector("#campOffline progress").value>12);
  await action.click();
  await phase("partial");
  await page.reload();await ready();await open();await phase("partial");
  const retained = await page.evaluate(async () => {
    const store = await caches.open(FitnessRpgCampPack.cache);
    return (await store.keys()).map(k=>FitnessRpgCampPack.find(k.url)).filter(Boolean);
  });
  traffic.length = 0;
  await action.click();await phase("complete");
  assert.deepEqual(traffic.filter(k=>retained.includes(k)),[]);
  assert.match(await box.innerText(),/Disponible hors connexion/);
  await proof("camp-hors-ligne");
  console.log("R14 • Pause, fermeture et reprise sans retélécharger les",retained.length,"images conservées.");
  await offline(true);await page.reload();await ready();await open();await phase("complete");
  await scenes();
  const decoded = await page.evaluate(async () => {
    for (const key of FitnessRpgCampPack.paths) {
      const img = new Image();
      img.src = key;
      await img.decode().catch(()=>{throw Error(key)});
      if (img.naturalWidth===0 || img.naturalWidth===150) throw Error(key);
    }
    return FitnessRpgCampPack.paths.length;
  });
  console.log("R14 • Sept lieux, décodage hors ligne de",decoded,"images.");
  const broken = ["assets/camp/statues/59.webp","assets/camp/refuge/familier-11.webp"];
  await page.evaluate(async ([one,two])=>{
    const cache = await caches.open(FitnessRpgCampPack.cache);
    if (!await cache.delete(one)) throw Error(one);
    const copy = await cache.match(two);
    const bytes = new Uint8Array(await copy.arrayBuffer());
    bytes[70] ^= 1;
    await cache.put(two,new Response(bytes,{headers:copy.headers}));
  },broken);
  await action.click();await phase("repair");
  assert.match(await box.innerText(),/2 images à réparer/);
  assert.ok(await action.isDisabled());
  assert.deepEqual(await profile(),initial);
  await proof("camp-reparation");
  await offline(false);await phase("repair");
  traffic.length = 0;
  await action.click();await phase("complete");
  assert.deepEqual(traffic.sort(),broken.sort());
  assert.deepEqual(await profile(),initial);
  assert.deepEqual(errors,[]);
  console.log("R14 • Deux réparations ciblées après éviction et corruption. Profil inchangé.",browser.version());
}
(async () => {
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
  try { await test(browser,"http://127.0.0.1:"+server.address().port+"/"); }
  finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>server.close());
