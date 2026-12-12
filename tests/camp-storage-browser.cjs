// CHROME_PATH=/chemin/chromium node tests/camp-storage-browser.cjs
// Origine éphémère, deux onglets réels, aucun profil utilisateur.
const assert = require("node:assert/strict");
const http = require("node:http");
const path = require("node:path");
const fs = require("node:fs");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "..");
const types = { ".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".webp":"image/webp", ".png":"image/png", ".json":"application/json" };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/seed") return res.end("<!doctype html>");
  const file = path.resolve(root, "." + (url.pathname === "/" ? "/index.html" : url.pathname));
  if (!file.startsWith(root+path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
    res.writeHead(404).end(); return;
  }
  res.setHeader("Content-Type",types[path.extname(file)] || "application/octet-stream");
  fs.createReadStream(file).pipe(res);
});
(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const url = "http://127.0.0.1:"+server.address().port;
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
  try {
    const context = await browser.newContext({ viewport:{width:390,height:844},serviceWorkers:"block" });
    const errors = [];
    context.on("weberror",e=>errors.push(e.error().message));
    const page = await context.newPage();
    const key = "fitnessRpgV5Profile";
    const ready = async p=>{
      await p.waitForFunction(()=>window.FitnessRpgApp?.ready || document.querySelector("#campRecovery"),null,{timeout:6000});
      assert.equal(await p.locator("#campRecovery").count(),0);
    };
    page.on("console",msg=>{if(msg.text().includes("ouverture interrompue"))console.log(msg.text())});
    await page.goto(url);
    await ready(page);
    const raw = await page.evaluate(()=>{
      const s=FitnessRpgState;
      s.createProfile({name:"Alix",gender:"femme"});
      FitnessRpgCamp.resolveOvernight();
      const p=structuredClone(s.profile);
      delete p.camp.legends;
      Object.assign(p.camp,{gold:140,owned:["weight-traveler","dragon-clasp","boss-gear-12"],
        equipped:{broche:"weight-traveler",head:"boss-gear-12"},heroTitle:"squats",extra:{a:42}});
      return JSON.stringify(p);
    });
    await page.evaluate(([key,raw])=>localStorage.setItem(key,raw),[key,raw]);
    await page.reload();await ready(page);
    const check = await page.evaluate(()=>{
      const camp = FitnessRpgState.profile.camp;
      FitnessRpgBackup.renderPage();
      const copy=FitnessRpgCampStorage.archives()[0];
      return {camp,raw:JSON.parse(localStorage.getItem(copy)).fitnessRpgV5Profile,
        buttons:document.querySelectorAll("#campArchives button").length};
    });
    assert.equal(check.raw,raw);
    assert.deepEqual(check.camp.equipped,{feet:"weight-traveler",head:"boss-gear-12"});
    assert.equal(check.camp.gold,140);
    assert.equal(check.buttons,1);
    assert.equal(check.camp.extra.a,42);
    assert.equal(check.camp.heroTitle,"squats");
    const originalDownload=page.waitForEvent("download",{timeout:5000});
    await page.evaluate(()=>document.querySelector("#campArchives button").click());
    const exported=await originalDownload;
    assert.equal(JSON.parse(fs.readFileSync(await exported.path(),"utf8")).data.records[key],raw);
    const result = await page.evaluate(()=>{
      const c=FitnessRpgCamp;
      document.querySelector("#sportProfilePrompt")?.close();
      c.mutate("equip","dragon-clasp");
      const node=document.createElement("section");
      node.id="controle";
      node.style.cssText="position:fixed;inset:0;z-index:100000;background:#ebd9b7";
      node.innerHTML=c.avatar("Contrôle",'style="width:330px;height:512px"');
      document.body.appendChild(node);
      return FitnessRpgState.profile.camp.equipped;
    });
    assert.equal(result.broche,"dragon-clasp");
    assert.equal(result.feet,"weight-traveler");
    if(process.env.CAMP_CAPTURE)await page.locator("#controle .camp-avatar").screenshot({path:process.env.CAMP_CAPTURE});
    await page.evaluate(()=>document.getElementById("controle").remove());
    const other=await context.newPage();
    await other.goto(url);
    await other.waitForSelector("#campRecovery");
    assert.match(await other.locator("#campRecovery").innerText(),/autre onglet/);
    const bought=await page.evaluate(()=>{
      const first=FitnessRpgCamp.mutate("buy","moon-aura");
      const second=FitnessRpgCamp.mutate("buy","moon-aura");
      return {first,second,gold:FitnessRpgState.profile.camp.gold};
    });
    assert.match(bought.first,/rejoint/);
    assert.match(bought.second,/déjà/);
    assert.equal(bought.gold,105);
    await page.close();
    await other.reload();await ready(other);
    assert.equal(await other.evaluate(()=>FitnessRpgState.profile.camp.gold),105);
    const future=JSON.parse(raw);
    future.camp.legends={schema:7,revision:0};
    for (const data of [JSON.stringify(future),"{illisible",raw.replaceAll("weight-traveler","inconnu")]){
      await other.evaluate(([k,v])=>localStorage.setItem(k,v),[key,data]);
      await other.reload();
      await other.waitForSelector("#campRecovery");
      assert.equal(await other.evaluate(k=>localStorage.getItem(k),key),data);
      const download = other.waitForEvent("download");
      await other.getByText("Exporter les données locales").click();
      const saved = await download;
      assert.equal(JSON.parse(fs.readFileSync(await saved.path(),"utf8")).data.records[key],data);
    }
    for (const width of [360,1280]) {
      const probe = await browser.newPage({viewport:{width,height:850},serviceWorkers:"block"});
      await probe.goto(url);
      await ready(probe);
      await probe.evaluate(require("./wardrobe-browser.cjs"));
      const status = await probe.evaluate(()=>document.body.dataset.wardrobeTest);
      console.log(width, status);
      assert.equal(status,"passed");
      await probe.close();
    }
    assert.deepEqual(errors,[]);
    console.log("Chromium",browser.version(), "• création, conversion, copie, médaillon, verrou, achat, relecture et 3 exports de secours OK");
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());
