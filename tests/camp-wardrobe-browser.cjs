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
  const bag=async()=>{await openCamp();await click("view","bag")};
  const paint=where=>page.locator(where+" .gear-arm").innerHTML();
  const worn=()=>paint(".astral-stage .bag-model");
  const proof=async name=>{
    if(!process.env.CAMP_PROOF)return;
    await page.waitForTimeout(140);
    await page.locator(".astral").screenshot({quality:90,style:".app-header,#mobilePrimaryNav,#pwaPrompt{visibility:hidden!important}",path:process.env.CAMP_PROOF+name+".jpg"});
  };
  await page.goto(url);await ready();
  await page.evaluate(gender=>{
    FitnessRpgState.createProfile({name:"Alix",gender});
    FitnessRpgCamp.resolveOvernight();
  },gender);
  await bag();
  await click("bag-tab","favorites");
  assert.match(await page.locator(".astral-panel").innerText(),/étoile/);
  await click("view","camp");
  const refs=await page.evaluate(()=>{
    const d=FitnessRpgData,ids=new Set(d.getExerciseList().map(e=>e.id));
    let count=0;const broken=new Set();
    function walk(v){
      if(v && typeof v==="object"){
        if(typeof v.exerciseId==="string"){count++;if(!ids.has(v.exerciseId))broken.add(v.exerciseId)}
        Object.values(v).forEach(walk);
      }
    }
    walk(d.programDetails);
    return [ids.size,Object.keys(d.programDetails).length,count,[...broken]];
  });
  assert.deepEqual(refs[3],[]);assert.ok(refs[2]>0);console.log("Références",refs);
  await page.evaluate(()=>{
    const s=FitnessRpgState,p=s.getProfile();
    p.camp.owned=[...FitnessRpgCollections.sets.slice(0,3).flatMap(set=>set.pieces.map(piece=>piece.ids[0])),
      "dragon-clasp","weight-traveler","boss-gear-12","indigo-tunic"];
    p.camp.equipped.broche="dragon-clasp";
    p.camp.legends.forge={"dragon-scales-arm":{maxTier:4,shownTier:3,tint:0}};
    p.camp.gold=120;
    s.saveProfile();
    FitnessRpgCamp.mutate("equip-set","jade");
    FitnessRpgCamp.mutate("equip","aura-jade");
    FitnessRpgCamp.mutate("remove","dragon-scales-arm");
    FitnessRpgCamp.mutate("remove","belt-dragon-apprenti");
  });
  await click("view","bag");
  const initial=await profile(), owned=new Set();
  for(let n=0;n<Math.ceil(initial.camp.owned.length/6);n++){
    for(const id of await page.locator(".bag-tabs ~ .market-grid button").evaluateAll(els=>els.map(el=>el.dataset.value))) owned.add(id);
    await page.locator(".astral [aria-label='Page suivante']").click();
  }
  assert.deepEqual(owned,new Set(initial.camp.owned));
  for(const [key,id] of [["arm",arm],["belt","belt-dragon-apprenti"]]){
    await click("bag-slot",key);
    await click("bag-try",id);
    await click("bag-equip",id);
    assert.equal((await profile()).camp.equipped[key],id);
  }
  await click("bag-tab","items");
  if(gender==="femme")await proof("vestiaire");
  const jade=await profile();
  await page.locator(".bag-extras summary").click();
  await click("bag-slot","broche");
  assert.ok(await button("bag-try","dragon-clasp").isVisible());
  await click("bag-slot","aura");
  assert.ok(await button("bag-try","aura-jade").isVisible());
  const cape="set-lune-cape";
  await click("bag-slot","cape");
  await click("bag-try",cape);
  await page.locator(".bag-compare .bag-zoom").last().click();
  await page.locator("#imageOverlay:not(.hidden)").waitFor();
  await page.keyboard.press("Escape");
  await page.waitForFunction(()=>!history.state.fitnessRpgView.overlay);
  assert.ok(await button("bag-equip",cape).isVisible());
  await page.goBack();
  await button("bag-try",cape).waitFor();
  assert.deepEqual((await profile()).camp,jade.camp);
  await click("bag-try",cape);
  await page.keyboard.press("Escape");
  await button("bag-try",cape).waitFor();
  await click("bag-try",cape);await click("bag-star",cape);
  assert.deepEqual((await profile()).camp.equipped,jade.camp.equipped);
  if(gender==="homme")await proof("essayage");
  await click("bag-equip",cape);
  await click("bag-tab","favorites");
  assert.equal(await page.locator(".astral .gear-card").count(),1);
  assert.match(await button("bag-try",cape).innerText(),/Équipé/);
  await click("bag-tab","outfits");
  const edit=async(place,name,action="bag-save")=>{
    await click("bag-edit",place);await page.fill("[data-bag-name]",name);await click(action,place);
  };
  await edit("1","Lune");
  await edit("1","Clair de lune","bag-rename");
  const look=await worn(), saved=await profile();
  assert.equal(saved.camp.legends.outfits[1].name,"Clair de lune");
  assert.equal(Object.keys(saved.camp.legends.outfits[1].equipped).length,8);
  await click("bag-zoom");
  await page.locator("#imageOverlay:not(.hidden)").waitFor();
  assert.equal(await paint("#imageOverlayAvatar"),look);
  await page.click("#closeImageOverlayButton");
  await page.waitForFunction(()=>!history.state.fitnessRpgView.overlay);
  await page.evaluate(()=>FitnessRpgNavigation.openMobileDestination("progression"));
  assert.equal(await paint("#heroEvolutionCarousel"),look);
  await bag();await click("bag-slot","cape");
  await click("bag-try",cape);await click("bag-remove",cape);
  await page.evaluate(()=>{
    const p=FitnessRpgState.getProfile(),f=FitnessRpgCampForge;
    f.apply(p,f.quote(p,"dragon-scales-arm",2,3));FitnessRpgCamp.render();
  });
  await click("bag-tab","outfits");
  await edit("2","En voyage");await edit("3","LumièreSurLaMontagneBleue");
  const changed=await profile();
  assert.equal(changed.camp.equipped.cape,undefined);
  assert.notEqual(await worn(),look);
  await click("bag-preview","1");
  assert.equal(await paint(".bag-model:last-child"),look);
  assert.deepEqual((await profile()).camp,changed.camp);
  await page.evaluate(()=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key===FitnessRpgConfig.storageKeys.profile)throw new DOMException("Complet","QuotaExceededError");
      return write.call(this,key,value);
    };
    window.restoreStorage=()=>{Storage.prototype.setItem=write};
  });
  await click("bag-wear","1");
  assert.match(await page.locator(".astral [role=status]").innerText(),/Échec/);
  assert.deepEqual((await profile()).camp,changed.camp);
  assert.deepEqual(await page.evaluate(()=>FitnessRpgState.getProfile().camp),changed.camp);
  await page.evaluate(()=>window.restoreStorage());
  await click("bag-wear","1");
  assert.equal(await worn(),look);
  const after=await profile();
  assert.deepEqual(after.camp.equipped,saved.camp.equipped);
  assert.deepEqual(after.camp.legends.forge,saved.camp.legends.forge);
  for(const key of ["totalXp","badges","journal","activeFamiliarId"])assert.deepEqual(after[key],initial[key]);
  for(const key of ["owned","gold","heroTitle"])assert.deepEqual(after.camp[key],initial.camp[key]);
  await click("bag-preview","2");
  assert.match(await page.locator(".astral-panel").innerText(),/retireront/);
  await click("bag-cancel");
  assert.deepEqual((await profile()).camp,after.camp);
  for(const [width,height] of [[320,568],[360,800],[390,844],[412,915],[768,1024],[1366,768],[844,390]]){
    await page.setViewportSize({width,height});
    for(const mode of ["outfits","items","preview"]){
      if(mode==="preview")await click("bag-try",arm);
      else await click("bag-tab",mode);
      const issues=await page.evaluate(()=>{
        const el=document.querySelector(".astral"),issues=[];
        const nav=document.querySelector("#mobilePrimaryNav").getBoundingClientRect();
        if(el.scrollWidth>el.clientWidth+1 || document.documentElement.scrollWidth>innerWidth+1) issues.push("débordement");
        for(const t of el.querySelectorAll(".bag-model .camp-avatar"))
          if(Math.abs(t.clientWidth/t.clientHeight-660/1024)>.012)issues.push("proportions");
        for(const t of el.querySelectorAll(".bag-side button,.astral-panel button,.bag-zoom"))
          if(t.getClientRects().length && (t.offsetWidth<44 || t.offsetHeight<44))issues.push([t.dataset.astral,t.offsetWidth,t.offsetHeight]);
        if(innerWidth<700 && (!nav.height||nav.bottom>innerHeight+1))issues.push("navigation");
        return issues;
      });
      assert.deepEqual(issues,[],width+" "+mode+" "+JSON.stringify(issues));
      if([320,1366].includes(width))await shot(width+"-"+mode);
    }
    await click("bag-cancel");
  }
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>{
    const b=FitnessRpgBackup, checked=b.validateBackupObject(b.buildBackup());
    if(!checked.valid)return checked.errors;
    b.applyRecordsTransaction(checked.records);return true;
  }),true);
  if(gender==="femme"){
    await page.waitForFunction(()=>navigator.serviceWorker.controller);
    await page.waitForFunction(async()=>!!await caches.match("./assets/camp/echoppe.webp"));
    await page.context().setOffline(true);
  }
  await page.reload();await ready();await bag();
  assert.deepEqual((await profile()).camp,after.camp);
  assert.equal(await worn(),look);
  await page.evaluate(async()=>{
    for(const file of ["assets/camp/echoppe.webp","assets/equipements/tenue-dragon.webp",document.querySelector(".bag-model img").src]){
      const img=new Image();img.src=file;await img.decode();
    }
  });
  await click("bag-tab","outfits");await click("bag-preview","2");await click("bag-wear","2");
  assert.deepEqual((await profile()).camp.equipped,changed.camp.equipped);
  await page.context().setOffline(false);
  await page.evaluate(()=>{
    const p=FitnessRpgState.getProfile();
    p.gender=p.gender==="femme"?"homme":"femme";
    FitnessRpgState.saveProfile();
    FitnessRpgCamp.render();
  });
  await click("bag-preview","1");await click("bag-wear","1");
  assert.equal(await page.locator(".astral-stage .camp-avatar--heroine").count(),gender==="homme"?1:0);
  assert.deepEqual((await profile()).camp.equipped,saved.camp.equipped);
  assert.equal((await profile()).camp.gold,initial.camp.gold);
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
