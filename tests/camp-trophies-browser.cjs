const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const server = require("./camp-server.cjs");

async function scenario(browser,url,gender){
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:gender==="femme"?"allow":"block"});
  page.setDefaultTimeout(7500);
  const errors=[];
  page.on("pageerror",error=>{console.error(error);errors.push(error.message)});
  const ready=async()=>{
    await page.waitForFunction(()=>window.FitnessRpgApp?.ready);
    await page.evaluate(()=>document.querySelector("#sportProfilePrompt")?.close());
  };
  const button=(act,val)=>page.locator('.astral [data-astral="'+act+'"]'+(val?'[data-value="'+val+'"]':"")).first();
  const click=(act,val)=>button(act,val).click();
  const select=(field,value)=>page.selectOption('[data-hall="'+field+'"]',value);
  const caption=()=>page.locator(".hall-caption").innerText();
  const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(FitnessRpgConfig.storageKeys.profile)));
  const openCamp=()=>page.evaluate(()=>FitnessRpgNavigation.openMobileDestination("camp"));
  const proof=async name=>{
    if(!process.env.CAMP_PROOF || gender!=="femme") return;
    await page.waitForTimeout(140);
    await page.locator(".astral").screenshot({quality:90,style:".app-header,#mobilePrimaryNav,#pwaPrompt{visibility:hidden!important}",path:process.env.CAMP_PROOF+name+".jpg"});
  };
  await page.goto(url);await ready();
  await page.evaluate(gender=>{
    FitnessRpgState.createProfile({name:"Alix",gender});
    FitnessRpgCamp.resolveOvernight();
  },gender);
  await openCamp();await click("view","trophy");
  assert.equal(await page.locator(".astral-statue.locked").count(),1);
  await click("hall-filter","won");
  assert.match(await page.locator(".astral-panel").innerText(),/Aucun combat/);
  await click("hall-clear");await select("tier","advanced");
  assert.equal(await page.locator('[data-hall="id"] option').count(),5);
  await select("id","grand-maitre-arcanes");
  assert.match(await caption(),/Djinn/);
  await click("hall-step","-1");assert.match(await caption(),/S4/);
  const stage=await page.locator(".astral-stage").boundingBox();
  await page.mouse.move(stage.x+240,stage.y+140);await page.mouse.down();
  await page.mouse.move(stage.x+115,stage.y+135,{steps:5});await page.mouse.up();
  assert.match(await caption(),/Djinn/);
  await click("program");
  await page.waitForFunction(()=>FitnessRpgState.getPage()==="programs");
  await page.goBack();
  await page.waitForFunction(()=>FitnessRpgState.getPage()==="camp");
  assert.match(await caption(),/Djinn/);
  await click("view","camp");
  const count=await page.evaluate(async()=>{
    const s=FitnessRpgState,p=s.getProfile();
    p.camp.claims['["campaign","tour-mage"]']=true;
    p.camp.claims['["campaign","dragon-apprenti"]']=true;
    p.camp.owned.push("trophy-astral-dragon","trophy-campaign-dragon-apprenti","belt-dragon-apprenti");
    p.camp.equipped.cape="trophy-astral-dragon";
    for(const [id,week] of [["tour-mage",4],["rempart-heros",2],["dragon-apprenti",8],["dragon-maitre",8]]){
      p.camp.claims[JSON.stringify(["boss",id,week])]=true;
    }
    p.completedByDate={"2026-12-10":[{type:"program-boss",programId:"tour-mage",weekNumber:4,date:"2026-12-10",xp:50}]};
    s.saveProfile();
    FitnessRpgCamp.resolveOvernight();
    FitnessRpgCamp.render();
    const images=new Set();
    for(const r of FitnessRpgTrophies.catalog().values()){
      images.add(r.art);
      if(r.badge)images.add(FitnessRpgProgress.getBadgeImagePath(r.badge));
    }
    for(const url of images){
      const img=new Image();img.src=url;await img.decode().catch(()=>{throw Error("Décodage impossible "+url)});
    }
    return images.size;
  });
  console.log("Images décodées",count);
  const initial=await profile();
  await click("view","trophy");
  assert.match(await page.locator(".hall-record").innerText(),/10\/12\/2026/);
  assert.match(await page.locator(".hall-reward").innerText(),/Porté/);
  assert.equal(await page.locator(".hall-display.gilded").count(),1);
  await proof("trophees");
  assert.equal(await page.evaluate(()=>{
    const seen=new Set(), hall=FitnessRpgTrophies;
    for(let i=0;i<84;i++){
      const key=hall.snapshot().key;
      const row=hall.catalog().get(key);
      const stage=document.querySelector(".astral-stage");
      if(!stage.querySelector(".hall-caption").innerText.includes(row.boss.title)
        || stage.querySelector(".astral-statue").getAttribute("src")!==row.art) throw Error(key);
      seen.add(key);
      stage.querySelector('[data-astral="hall-step"][data-value="1"]').click();
    }
    return seen.size;
  }),84);
  await click("view","camp");await click("view","trophy");
  assert.deepEqual(await profile(),initial);
  await click("pin");
  await select("id","rempart-heros");
  await page.locator(".hall-strip button").nth(1).click();
  assert.match(await page.locator(".hall-record").innerText(),/Date inconnue/);
  await page.evaluate(()=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key===FitnessRpgConfig.storageKeys.profile)throw new DOMException("Complet","QuotaExceededError");
      return write.call(this,key,value);
    };
    window.restoreStorage=()=>{Storage.prototype.setItem=write};
  });
  await click("pin");
  assert.match(await page.locator(".astral [role=status]").innerText(),/impossible/);
  assert.equal((await profile()).camp.legends.showcase.length,1);
  assert.equal(await page.evaluate(()=>FitnessRpgState.getProfile().camp.legends.showcase.length),1);
  await page.evaluate(()=>window.restoreStorage());
  await click("pin");await click("hall-dragon","dragon-apprenti");
  assert.match(await page.locator(".astral-panel").innerText(),/Écaille des Braises/);
  await proof("trophees-bronze");
  await click("pin");await click("hall-dragon","dragon-maitre");
  assert.equal(await button("pin").count(),0);
  await page.getByText("Trois places occupées",{exact:false}).click();
  assert.match(await caption(),/1 \/ 3/);
  await click("view","camp");
  assert.equal(await page.locator(".astral-pin").count(),3);
  await proof("statues-camp");
  await page.locator(".astral-pin").nth(1).click();
  assert.match(await caption(),/Chevalier du Rempart/);
  await click("pin");
  assert.equal((await profile()).camp.legends.showcase.length,2);
  await click("pin");
  for(const [width,height] of [[320,568],[360,800],[390,844],[412,915],[768,1024],[1366,768],[844,390]]){
    await page.setViewportSize({width,height});
    const dismiss=page.locator("#pwaPromptDismissButton:visible");
    if(await dismiss.count())await dismiss.click();
    await click("view","camp");
    for(const place of ["camp","trophy"]){
      if(place==="trophy"){
        await click("view","trophy");
        if(await dismiss.count())await dismiss.click();
        await click("hall-dragon","dragon-disciple");
        await click("hall-step","-1");

      }
      const issues=await page.evaluate(()=>{
        const el=document.querySelector(".astral"),issues=[];
        const nav=document.querySelector("#mobilePrimaryNav").getBoundingClientRect();
        if(el.scrollWidth>el.clientWidth+1 || document.documentElement.scrollWidth>innerWidth+1) issues.push("débordement");
        for(const t of el.querySelectorAll(".astral-stage button,.astral-panel button,.astral-panel select")){
          if(t.getClientRects().length && (t.offsetWidth<44 || t.offsetHeight<44))issues.push([t.dataset.astral,t.offsetWidth,t.offsetHeight]);
        }
        if(innerWidth<700 && (!nav.height||nav.bottom>innerHeight+1))issues.push("navigation");
        return issues;
      });
      assert.deepEqual(issues,[],width+" "+place+" "+JSON.stringify(issues));
    }
  }
  await page.setViewportSize({width:390,height:844});
  const after=await profile();
  for(const key of ["totalXp","badges","journal","completedByDate"])assert.deepEqual(after[key],initial[key]);
  for(const key of ["owned","claims","gold","equipped"])assert.deepEqual(after.camp[key],initial.camp[key]);
  assert.equal(await page.evaluate(()=>{
    const b=FitnessRpgBackup,checked=b.validateBackupObject(b.buildBackup());
    if(!checked.valid)return checked.errors;
    b.applyRecordsTransaction(checked.records);return true;
  }),true);
  if(gender==="femme"){
    await page.waitForFunction(()=>navigator.serviceWorker.controller);
    await page.waitForFunction(async()=>!!await caches.match("./assets/camp/statues/35.webp"));
    await page.context().setOffline(true);
  }
  await page.reload();await ready();await openCamp();
  for(let n=0;n<10;n++){
    const badge=page.locator("#closeBadgeRewardButton:visible");
    if(!await badge.count())break;
    await badge.click();
  }
  assert.equal(await page.locator(".astral-pin").count(),3);
  await page.locator(".astral-pin").first().click();
  await page.locator(".astral-statue").evaluate(img=>img.decode());
  assert.match(await caption(),/Dragon Astral/);
  assert.deepEqual((await profile()).camp,after.camp);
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
