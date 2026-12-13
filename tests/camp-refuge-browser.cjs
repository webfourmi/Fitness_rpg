const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const server=require("./camp-server.cjs");

async function scenario(browser,url,gender){
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:gender==="femme"?"allow":"block"});
  page.setDefaultTimeout(7500);
  const errors=[];
  page.on("pageerror",e=>{errors.push(e.message);console.error(e.message)});
  const ready=async()=>{
    await page.waitForFunction(()=>window.FitnessRpgApp?.ready);
    await page.evaluate(()=>document.querySelector("#sportProfilePrompt")?.close());
  };
  const button=(act,val)=>page.locator(`.astral [data-astral="${act}"]`+(val?`[data-value="${val}"]`:"")).first();
  const click=(act,val)=>button(act,val).click();
  const shot=async label=>{
    if(process.env.CAMP_SHOTS) {
      await page.waitForTimeout(100);
      await page.locator(".astral").screenshot({style:".app-header,#mobilePrimaryNav,#pwaPrompt{visibility:hidden!important}",path:process.env.CAMP_SHOTS+gender+"-"+label+".png"});
    }
  };
  const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(FitnessRpgConfig.storageKeys.profile)));
  const camp=()=>page.evaluate(()=>FitnessRpgNavigation.openMobileDestination("camp"));
  const selected=()=>page.locator("[data-refuge-id]").getAttribute("data-refuge-id");
  const a="familier-03",b="familier-01";
  await page.goto(url);await ready();
  await page.evaluate(gender=>{
    FitnessRpgState.createProfile({name:"Alix",gender});
    FitnessRpgCamp.resolveOvernight();
    FitnessRpgNavigation.openMobileDestination("familiars");
  },gender);
  await page.locator("#familiarCollectionSummary [data-open-refuge]").click();
  assert.equal(await selected(),b);
  assert.equal(await button("activate").count(),0);
  await click("look","legend");
  assert.equal(await button("form").count(),0);
  assert.match(await page.locator(".astral-panel").innerText(),/coffre de familier/);
  const roster=new Set();
  for(let i=0;i<8;i++){
    const ids=await page.locator(".refuge-card").evaluateAll(cards=>cards.map(c=>c.dataset.value));
    ids.forEach(id=>roster.add(id));
    await page.locator('[aria-label="Page suivante"]').click();
  }
  assert.equal(roster.size,31);
  assert.equal(await selected(),b);
  await page.evaluate(()=>{
    const s=FitnessRpgState,p=s.getProfile();
    p.familiars=FitnessRpgRewards.getRewardFamiliars().map(x=>x.id);
    p.activeFamiliarId="familier-03";p.camp.showFamiliar=true;
    p.familiarAffinity["familier-03"]=158;
    p.camp.legends.pets={"familier-03":{rank:2,shown:2,nickname:"",sessions:74}};
    s.saveProfile();
    s.addTrainingEntry({type:"custom-program",id:"only-once",programId:"mine",xp:1});
  });
  await camp();await click("view","pet");
  assert.equal(await selected(),a);
  const before=await profile();
  assert.equal(before.camp.legends.pets[a].sessions,75);
  await click("look","legend");
  assert.deepEqual((await profile()).camp,before.camp);
  await click("form","legend");
  await shot("flambis");
  assert.equal((await profile()).camp.legends.pets[a].shown,3);
  const name=async text=>{
    await page.locator(".refuge-name summary").click();
    await page.locator(".refuge-name input").fill(text);
    await click("name");
  };
  await name('<b>"Flamme" & Lune');
  assert.equal(await page.locator(".refuge-title strong").innerText(),'b"Flamme" & Lune');
  assert.equal(await page.locator(".refuge-title strong b").count(),0);
  await name("");
  assert.equal(await page.locator(".refuge-title strong").innerText(),"Flambis");
  await name("Lumière");
  await click("visibility");
  await click("pet-pick",b);
  await click("activate",b);
  await click("view","camp");
  assert.equal(await page.locator(".astral-pet-link").count(),0);
  assert.equal((await profile()).activeFamiliarId,b);
  await click("view","pet");
  await click("visibility");
  await click("view","camp");
  await page.locator(".astral-pet-link").click();
  assert.equal(await selected(),b);
  await click("pet-pick",a);
  await click("activate",a);
  await click("familiars");
  await page.locator('.familiar-card[data-familiar-id="familier-03"]').click();
  await page.locator('#familiarDetailOverlay [data-open-refuge]').click();
  assert.equal(await selected(),a);
  assert.match(await page.locator(".refuge-title").innerText(),/Lumière/);
  await click("pet-pick",b);
  await click("view","bag");
  await page.goBack();
  await page.locator(".astral[data-place=pet]").waitFor();
  assert.equal(await selected(),b);
  await click("pet-pick",a);
  for(const [width,height] of [[320,568],[360,800],[390,844],[412,915],[768,1024],[1366,768],[844,390]]){
    await page.setViewportSize({width,height});
    await click("look","pet");
    await click("look","legend");
    const ok=await page.evaluate(()=>{
      const el=document.querySelector(".astral");
      const nav=document.querySelector("#mobilePrimaryNav").getBoundingClientRect();
      const f=el.querySelector(".refuge-figure").getBoundingClientRect();
      const stage=el.querySelector(".astral-stage").getBoundingClientRect();
      return el.scrollWidth<=el.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1
        && Math.abs((f.bottom-stage.top)/stage.height-.88)<.01
        && [...el.querySelectorAll(".astral-panel button")].filter(t=>t.offsetWidth).every(t=>t.offsetWidth>=44 && t.offsetHeight>=44)
        && (!matchMedia("(max-width:699px)").matches || (nav.height>0 && nav.bottom<=innerHeight+1));
    });
    assert.ok(ok,gender+" "+width);
    if([320,844,1366].includes(width)) await shot(width);
  }
  const after=await profile();
  for(const k of ["totalXp","familiarAffinity","journal","badges"]) assert.deepEqual(after[k],before[k]);
  assert.equal(after.camp.gold,before.camp.gold);
  assert.equal(after.camp.legends.pets[a].sessions,75);
  assert.equal(await page.evaluate(()=>{
    const b=FitnessRpgBackup, checked=b.validateBackupObject(b.buildBackup());
    if(!checked.valid)return checked.errors;
    b.applyRecordsTransaction(checked.records);return true;
  }),true);
  if(gender==="femme"){
    await page.waitForFunction(()=>navigator.serviceWorker.controller);
    await page.waitForFunction(async()=>!!await caches.match("./assets/camp/refuge/familier-03.webp"));
    await page.context().setOffline(true);
  }
  await page.reload();await ready();await camp();
  for(let i=0;i<10;i++){
    const badge=page.locator("#closeBadgeRewardButton:visible");
    if(!await badge.count())break;
    await badge.click();
  }
  await click("view","pet");
  assert.equal(await selected(),a);
  assert.deepEqual((await profile()).camp,after.camp);
  assert.equal(await page.locator(".refuge-figure").getAttribute("data-shape"),"legend");
  assert.equal(await page.evaluate(async()=>{
    const img=new Image();img.src=document.querySelector(".refuge-figure image").getAttribute("href");
    await img.decode();return img.naturalWidth;
  }),1280);
  await page.context().setOffline(false);
  assert.deepEqual(errors,[]);
  console.log("OK",gender,browser.version());
  await page.close();
}
(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const url="http://127.0.0.1:"+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
  try {for(const gender of ["femme","homme"])await scenario(browser,url,gender)}
  finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());
