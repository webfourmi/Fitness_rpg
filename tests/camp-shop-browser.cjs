const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const server = require("./camp-server.cjs");

async function scenario(browser,url,gender){
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:"block"});
  page.setDefaultTimeout(5000);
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
  const select=(key,value)=>page.locator('[data-market-filter="'+key+'"]').selectOption(value);
  await page.goto(url);await ready();
  await page.evaluate(gender=>{
    const p=FitnessRpgState.createProfile({name:"Alix",gender});
    FitnessRpgCamp.resolveOvernight();
    p.camp.gold=119;
    FitnessRpgState.saveProfile();
    FitnessRpgNavigation.openMobileDestination("camp");
  },gender);
  await click("view","shop");
  await shot("shop");
  const original=await profile();
  await click("shop-page","1");
  await page.locator(".gear-card").first().click();
  await page.goBack();
  await page.locator(".market-grid").waitFor();
  assert.match(await page.locator(".market-switch").innerText(),/Page 2/);
  await click("shop-mode","sets");
  for(const name of ["jade","braise","lune","sylphe","bastion","aube","givre","pins"]){
    await select("series",name);
    const visible=await page.evaluate(()=>{const s=FitnessRpgCollections.sets.find(x=>x.id===FitnessRpgCampShop.snapshot().selected);return s.pieces.filter(piece=>!FitnessRpgCamp.getTrophy(piece.ids[0])).length});
    assert.equal(await page.locator(".astral .gear-card").count(),visible);
    assert.equal(await page.locator(".astral-stage .astral-layer").count(),visible);
    await shot(name);
  }
  await select("series","jade");
  await click("shop-try","dragon-scales-arm");
  await shot("try");
  assert.ok(await button("shop-buy").isDisabled());
  assert.equal(await button("shop-buy").innerText(),"Il manque 1 PO");
  await click("shop-back");
  assert.deepEqual((await profile()).camp,original.camp);
  await page.evaluate(()=>{
    FitnessRpgState.getProfile().camp.gold=120;
    FitnessRpgState.saveProfile();
  });
  await click("shop-mode","browse");
  await click("shop-filters");
  await select("slot","arm");
  await select("rare","2");
  await select("stock","buy");
  await select("set","jade");
  await select("budget","yes");
  assert.equal(await page.locator(".gear-card").count(),1);
  await click("shop-try","dragon-scales-arm");
  await click("shop-buy");
  await shot("payment");
  await click("shop-cancel");
  assert.equal((await profile()).camp.gold,120);
  await click("shop-buy");
  await button("shop-pay").evaluate(el=>{el.click();el.click()});
  const after=await profile();
  assert.equal(after.camp.gold,0);
  assert.equal(after.camp.owned.filter(id=>id==="dragon-scales-arm").length,1);
  assert.equal(after.totalXp,original.totalXp);
  assert.deepEqual(after.journal,original.journal);
  assert.deepEqual(after.camp.equipped,original.camp.equipped);
  await click("shop-toggle");
  await click("shop-back");
  assert.equal(await page.locator('[data-market-filter="slot"]').inputValue(),"arm");
  await click("shop-clear");
  await page.reload();await ready();
  assert.equal((await profile()).camp.equipped.arm,"dragon-scales-arm");
  await page.evaluate(()=>{
    const p=FitnessRpgState.getProfile();
    p.camp.owned.push("emerald-cloak","set-jade-feet","set-jade-outfit","belt-dragon-maitre","dragon-clasp");
    p.camp.equipped.broche="dragon-clasp";
    p.camp.claims['["boss","dragon-apprenti",2]']=true;
    FitnessRpgCamp.resolveOvernight();
    FitnessRpgNavigation.openMobileDestination("camp");
  });
  await click("view","shop");
  await click("shop-mode","sets");
  await click("shop-wear");
  await click("shop-toggle","aura-jade");
  const p=await profile();
  assert.equal(p.camp.equipped.aura,"aura-jade");
  assert.equal(p.camp.equipped.belt,"belt-dragon-maitre");
  assert.equal(p.camp.equipped.broche,"dragon-clasp");
  assert.equal(p.camp.owned.filter(id=>id==="aura-jade").length,1);
  await click("view","camp");
  await shot("camp");
  const zoom=await page.evaluate(()=>{
    const source=document.querySelector(".astral .camp-avatar");
    const media=FitnessRpgMedia;
    media.openImageOverlay(source.querySelector("img").src,"Tenue",source);
    const overlay=document.querySelector("#imageOverlayAvatar");
    const count=overlay.querySelectorAll(".astral-layer").length;
    media.closeImageOverlay();
    media.openImageOverlay(source.querySelector("img").src,"Autre image");
    const cleared=overlay.querySelectorAll(".astral-layer").length;
    media.closeImageOverlay();
    return [count,cleared];
  });
  assert.deepEqual(zoom,[6,0]);
  await click("view","shop");await shot("worn");
  for(const [width,height] of [[320,568],[360,800],[390,844],[412,915],[768,1024],[1366,768],[844,390]]){
    await page.setViewportSize({width,height});
    await click("view","shop");
    for(const mode of ["shop","sets","item"]){
      if(mode==="sets")await click("shop-mode","sets");
      if(mode==="item")await click("shop-try","emerald-cloak");
      const ok=await page.evaluate(()=>{
        const el=document.querySelector(".astral");
        const nav=document.querySelector("#mobilePrimaryNav").getBoundingClientRect();
        return el.scrollWidth<=el.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1
          && (!matchMedia("(max-width:699px)").matches || (nav.height>0 && nav.bottom<=innerHeight+1));
      });
      assert.ok(ok,width+" "+mode);
      if(width===844 && mode==="shop") await shot("landscape");
      if(width===320 && mode==="shop") await shot("small");
    }
  }
  const check=await page.evaluate(()=>{
    const b=FitnessRpgBackup, checked=b.validateBackupObject(b.buildBackup());
    if(!checked.valid) return checked.errors;
    b.applyRecordsTransaction(checked.records);return true;
  });
  assert.equal(check,true);
  await page.reload();await ready();
  assert.deepEqual((await profile()).camp,p.camp);
  assert.deepEqual(errors,[]);
  console.log("OK",gender);
  await page.close();
}
(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const url="http://127.0.0.1:"+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
  try {for(const gender of ["femme","homme"])await scenario(browser,url,gender)}
  finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());
