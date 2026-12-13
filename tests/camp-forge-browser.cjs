const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const server = require("./camp-server.cjs");

async function scenario(browser,url,gender){
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:gender==="femme"?"allow":"block"});
  page.setDefaultTimeout(9000);
  const errors=[];
  page.on("pageerror",error=>{console.error(error);errors.push(error.message)});
  const ready=async()=>{
    await page.waitForFunction(()=>window.FitnessRpgApp?.ready);
    await page.evaluate(()=>document.querySelector("#sportProfilePrompt")?.close());
  };
  const button=(act,val)=>page.locator('.astral [data-astral="'+act+'"]'+(val?'[data-value="'+val+'"]':"")).first();
  const click=(act,val)=>button(act,val).click();
  const shot=async label=>{
    if(!process.env.CAMP_SHOTS) return;
    await page.waitForTimeout(120);
    await page.locator(".astral").screenshot({style:".app-header,#mobilePrimaryNav,#pwaPrompt{visibility:hidden!important}",path:process.env.CAMP_SHOTS+gender+"-"+label+".png"});
  };
  const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(FitnessRpgConfig.storageKeys.profile)));
  const arm="dragon-scales-arm";
  const openCamp=()=>page.evaluate(()=>FitnessRpgNavigation.openMobileDestination("camp"));
  const select=id=>page.selectOption("[data-forge-select]",id);
  const look=last=>page.locator(".smith-model:"+(last?"last":"first")+"-of-type .gear-arm").innerHTML();
  const confirm=()=>button("forge-confirm").evaluate(el=>{el.click();el.click()});
  await page.goto(url);await ready();
  await page.evaluate(gender=>{
    FitnessRpgState.createProfile({name:"Alix",gender});
    FitnessRpgCamp.resolveOvernight();
  },gender);
  await openCamp();
  await click("view","forge");
  assert.equal(await page.locator("[data-forge-select]").count(),0);
  await click("view","camp");
  await page.evaluate(()=>{
    const s=FitnessRpgState,p=s.getProfile();
    p.camp.owned=FitnessRpgCollections.sets[0].pieces.map(piece=>piece.ids[0]);
    p.camp.gold=29;s.saveProfile();
    FitnessRpgCamp.mutate("equip-set","jade");
  });
  await click("view","forge");
  await select(arm);
  assert.ok(await button("forge-apply").isDisabled());
  assert.equal(await button("forge-apply").innerText(),"Il manque 1 PO");
  await click("view","camp");
  await page.evaluate(()=>{
    FitnessRpgState.getProfile().camp.gold=245;
    FitnessRpgState.saveProfile();
  });
  await click("view","shop");
  await click("shop-mode","sets");
  await click("shop-try",arm);
  await click("smith",arm);
  assert.equal(await page.locator("[data-forge-select]").inputValue(),arm);
  const initial=await profile(), untouched=await look(false);
  assert.ok(await button("forge-tier","3").isDisabled());
  assert.ok(await button("forge-tier","4").isDisabled());
  for(const color of ["0","1","2","3"]){
    await click("forge-tone",color);
    assert.ok((await look(true)).includes("forge-tone-"+color));
    assert.equal(await look(false),untouched);
  }
  await click("forge-cancel");
  assert.equal(await look(true),untouched);
  await click("forge-tone","1");
  await shot("saphir");
  const sapphire=await look(true);
  await click("forge-apply");
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.astral),"forge-dismiss");
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.astral),"forge-apply");
  assert.deepEqual((await profile()).camp,initial.camp);
  await click("forge-apply");
  await page.evaluate(()=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key===FitnessRpgConfig.storageKeys.profile) throw new DOMException("Complet","QuotaExceededError");
      return write.call(this,key,value);
    };
    window.restoreStorage=()=>{Storage.prototype.setItem=write};
  });
  await click("forge-confirm");
  assert.match(await page.locator(".astral [role=status]").innerText(),/impossible/);
  assert.deepEqual((await profile()).camp,initial.camp);
  assert.deepEqual(await page.evaluate(()=>FitnessRpgState.getProfile().camp),initial.camp);
  await page.evaluate(()=>window.restoreStorage());
  await click("forge-apply");await confirm();
  assert.equal(await look(false),sapphire);
  assert.equal((await profile()).camp.gold,215);
  await click("forge-tier","3");await click("forge-tone","2");
  await click("forge-apply");await confirm();
  const ruby=await look(false);
  await click("forge-tier","1");await click("forge-apply");
  assert.equal(await look(false),untouched);
  assert.deepEqual((await profile()).camp.legends.forge[arm],{maxTier:3,shownTier:1,tint:2});
  await click("forge-tier","3");await click("forge-apply");
  assert.equal(await look(false),ruby);
  assert.equal((await profile()).camp.gold,155);
  await click("forge-tier","4");await click("forge-tone","3");
  await shot("amethyste");
  const final=await look(true);
  for(const [width,height] of [[320,568],[360,800],[390,844],[412,915],[768,1024],[1366,768],[844,390]]){
    await page.setViewportSize({width,height});
    for(const mode of ["forge","confirmation"]){
      if(mode==="confirmation")await click("forge-apply");
      const ok=await page.evaluate(()=>{
        const el=document.querySelector(".astral");
        const nav=document.querySelector("#mobilePrimaryNav").getBoundingClientRect();
        const avatars=[...el.querySelectorAll(".smith-model .camp-avatar")];
        const targets=[...el.querySelectorAll(".astral-panel button,.astral-panel select")];
        return el.scrollWidth<=el.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1
          && avatars.length===2 && avatars.every(a=>Math.abs(a.clientWidth/a.clientHeight-660/1024)<0.012)
          && targets.every(t=>t.offsetWidth>=44 && t.offsetHeight>=44)
          && (!matchMedia("(max-width:699px)").matches || (nav.height>0 && nav.bottom<=innerHeight+1));
      });
      assert.ok(ok,width+" "+mode);
      if(mode==="forge" && [320,844,1366].includes(width))await shot(String(width));
    }
    await click("forge-dismiss");
  }
  await page.setViewportSize({width:390,height:844});
  await click("forge-apply");await confirm();
  const after=await profile();
  assert.equal(after.camp.gold,55);
  assert.deepEqual(after.camp.legends.forge[arm],{maxTier:4,shownTier:4,tint:3});
  assert.equal(after.totalXp,initial.totalXp);
  assert.deepEqual(after.journal,initial.journal);
  assert.deepEqual(after.camp.equipped,initial.camp.equipped);
  assert.equal(await look(false),final);
  await click("view","bag");
  assert.equal(await page.locator(".astral-stage .gear-arm").innerHTML(),final);
  await click("view","forge");
  await select(arm);await click("forge-tier","2");
  await click("view","camp");await page.goBack();
  await page.locator("[data-forge-select]").waitFor();
  assert.equal(await page.locator("[data-forge-select]").inputValue(),arm);
  assert.equal(await look(true),final);
  assert.equal(await page.evaluate(()=>{
    const b=FitnessRpgBackup, checked=b.validateBackupObject(b.buildBackup());
    if(!checked.valid) return checked.errors;
    b.applyRecordsTransaction(checked.records);return true;
  }),true);
  if(gender==="femme"){
    await page.waitForFunction(()=>navigator.serviceWorker.controller);
    await page.waitForFunction(async()=>!!await caches.match("./assets/camp/atelier.webp"));
    await page.context().setOffline(true);
  }
  await page.reload();await ready();await openCamp();
  await click("view","forge");await select(arm);
  assert.deepEqual((await profile()).camp,after.camp);
  assert.equal(await look(false),final);
  await page.evaluate(async()=>{
    for(const file of ["assets/camp/atelier.webp","assets/equipements/tenue-dragon.webp",
      document.querySelector(".smith-model img").src]){
      const img=new Image();img.src=file;await img.decode();
    }
  });
  await page.context().setOffline(false);
  assert.deepEqual(errors,[]);
  console.log("OK",gender,await browser.version());
  await page.close();
}
(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const url="http://127.0.0.1:"+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
  try {for(const gender of ["femme","homme"])await scenario(browser,url,gender)}
  finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());
