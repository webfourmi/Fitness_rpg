const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const server = require("./camp-server.cjs");

async function scenario(browser,url,choice,gender) {
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:choice==="egg"?"allow":"block"});
  page.setDefaultTimeout(4500);
  const errors=[];
  page.on("pageerror",error=>{console.error(error);errors.push(error.message)});
  const ready=async()=>{
    await page.waitForFunction(()=>window.FitnessRpgApp?.ready);
    await page.evaluate(()=>document.querySelector("#sportProfilePrompt")?.close());
  };
  const button=(act,val)=>page.locator('[data-astral="'+act+'"]'+(val?'[data-value="'+val+'"]':""));
  const click=(act,val)=>button(act,val).first().click();
  const shot=async label=>{
    if(process.env.CAMP_SHOTS) {
      await page.waitForTimeout(100);
      await page.locator(".astral").screenshot({style:".app-header,#mobilePrimaryNav,#pwaPrompt{visibility:hidden!important}",path:process.env.CAMP_SHOTS+label+".png"});
    }
  };
  const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(FitnessRpgConfig.storageKeys.profile)));
  const invariant=p=>[p.totalXp,p.camp.gold,p.camp.claims,p.journal,p.badges];
  await page.goto(url);await ready();
  const unlock=await page.evaluate(gender=>{
    const s=FitnessRpgState, progs=FitnessRpgPrograms;
    const p=s.createProfile({name:"Alix",gender});
    FitnessRpgCamp.resolveOvernight();
    p.familiars=["familier-01"];
    p.activeFamiliarId="familier-01";
    p.totalXp=3900;
    s.saveProfile();
    const programId="tour-mage";
    for(let weekNumber=1;weekNumber<=4;weekNumber++) {
      const days=progs.getProgramDaysForWeek(programId,weekNumber).filter(d=>!d.optional);
      for(const day of days) s.addTrainingEntry({type:"program",programId,weekNumber,dayNumber:day.day,
        planningSource:"hero",xp:1},{campGold:10});
      if(weekNumber<4) s.addTrainingEntry({type:"program-boss",programId,weekNumber,xp:1},{campGold:20});
    }
    const unlocked=progs.isProgramBossUnlocked(programId,4);
    if (!p.camp.owned.includes("trophy-astral-dragon") || FitnessRpgAstral.won(p.camp)) throw Error("Campagne sans boss");
    s.startProgramBossSession(programId,4,"indoor");
    progs.getActiveProgramWorkout().exercises.forEach((item,i)=>s.completeProgramSessionExercise(i+"-"+item.exerciseId));
    progs.finishProgramBossSession();
    return unlocked;
  },gender);
  assert.ok(unlock);
  const victory=await profile();
  const boss='["boss","tour-mage",4]';
  assert.ok(victory.camp.owned.includes("trophy-astral-dragon"));
  assert.equal(victory.camp.legends.chests[boss].status,"pending");
  assert.equal(await button("open").count(),1);
  await click(choice==="egg"?"later":"open");
  if(choice!=="egg") assert.equal(await page.evaluate(()=>FitnessRpgCampViews.current()),"chest");
  if(choice==="crown"){
    for(let i=0;i<10;i++){
      const modal=page.locator("#closeLevelUpButton:visible,#closeBadgeRewardButton:visible,.close-chest-reward-modal-btn:visible");
      if(!await modal.count()) break;
      await modal.first().click();
    }
    await button("pick",choice).waitFor({state:"visible"});
  } else {
    await page.reload();await ready();
    await page.evaluate(()=>FitnessRpgNavigation.openMobileDestination("camp"));
    await shot("camp-"+gender);
    await click("view","chest");
  }
  await click("pick",choice);
  await shot(choice+"-offer");
  if(choice!=="egg") {
    await click("preview");
    await shot(choice+"-try");
  }
  assert.deepEqual(invariant(await profile()),invariant(victory));
  if(choice==="crown"){
    await page.evaluate(()=>{
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){
        if(key===FitnessRpgConfig.storageKeys.profile) throw new DOMException("Complet","QuotaExceededError");
        return write.call(this,key,value);
      };
      window.restoreStorage=()=>{Storage.prototype.setItem=write};
    });
    await click("claim",choice);
    assert.match(await page.locator(".astral [role=status]").innerText(),/impossible/);
    assert.deepEqual((await profile()).camp,victory.camp);
    await page.evaluate(()=>window.restoreStorage());
  }
  await click("claim",choice);
  const awarded=await profile();
  assert.equal(awarded.camp.legends.chests[boss].chosenId,choice);
  assert.deepEqual(invariant(awarded),invariant(victory));
  assert.equal(awarded.camp.legends.exchange.seals,1);
  await click("view","trophy");
  await click("pin");
  await shot("trophy");
  await click("view","bag");
  await click("bag-slot","cape");
  await click("bag-try","trophy-astral-dragon");
  await click("bag-equip","trophy-astral-dragon");
  if(choice==="crown"){
    await click("bag-slot","head");
    await click("bag-try","astral-crown");
    await click("bag-equip","astral-crown");
  }
  if(choice==="finish") {
    await click("finish");assert.equal((await profile()).camp.legends.constellation,false);
    await click("finish");assert.equal((await profile()).camp.legends.constellation,true);
  }
  await shot(choice+"-worn");
  if(choice==="egg") {
    await click("view","pet");
    await shot("egg-start");
    await page.evaluate(()=>{
      const s=FitnessRpgState;
      for(let i=0;i<5;i++)s.addTrainingEntry({type:"custom-program",id:"custom-"+i,programId:"mine",xp:3});
    });
    await page.reload();await ready();
    await page.evaluate(()=>FitnessRpgNavigation.openMobileDestination("camp"));
    await click("view","pet");
    assert.equal((await profile()).activeFamiliarId,"familier-01");
    await click("look","astral");
    await click("form","astral");
    await click("activate","familier-08");
    await shot("hatched");
    await click("view","camp");
    await shot("final");
    await page.waitForFunction(()=>navigator.serviceWorker.controller);
    await page.waitForFunction(async()=>!!await caches.match("./assets/camp/dragons.webp"));
    await page.context().setOffline(true);
    await page.reload();await ready();
    await page.evaluate(()=>FitnessRpgNavigation.openMobileDestination("camp"));
    await click("view","pet");
    assert.equal(await page.locator(".astral-dragon").getAttribute("data-shape"),"astral");
    await page.context().setOffline(false);
    for(const [width,height] of [[320,568],[360,800],[390,844],[412,915],[768,1024],[1366,768],[844,390]]){
      await page.setViewportSize({width,height});
      for (const screen of ["chest","trophy","pet","bag","camp"]) {
        await click("view",screen);
        const ok=await page.evaluate(()=>{
          const el=document.querySelector(".astral");
          const nav=document.querySelector("#mobilePrimaryNav").getBoundingClientRect();
          return el.scrollWidth<=el.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1
            && (!matchMedia("(max-width:699px)").matches || (nav.height>0 && nav.bottom<=innerHeight+1));
        });
        assert.ok(ok,width+" "+screen);
      }
    }
  }
  const last=await profile();
  const backupOK=await page.evaluate(()=>{
    const b=FitnessRpgBackup, saved=b.buildBackup(), check=b.validateBackupObject(saved);
    if(!check.valid) return check.errors;
    b.applyRecordsTransaction(check.records);return true;
  });
  assert.equal(backupOK,true);
  await page.reload();await ready();
  assert.deepEqual((await profile()).camp.legends,last.camp.legends);
  assert.deepEqual(errors,[]);
  console.log("OK",choice,gender);
  await page.close();
}

(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const url="http://127.0.0.1:"+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
  try {
    for(const pick of ["finish","crown","egg"])await scenario(browser,url,pick,pick==="crown"?"homme":"femme");
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());
