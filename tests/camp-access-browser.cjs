"use strict";
const assert = require("node:assert/strict");
const { chromium, devices } = require("playwright");
const server = require("./camp-server.cjs");
const formats = [[320,568],[360,800],[390,844],[412,915],[768,1024],[1366,768],[844,390]];
const places = ["camp","shop","forge","chest","bag","trophy","pet"];
const arm = "dragon-scales-arm";
const observe = () => {
  const root = document.querySelector(".astral");
  const errors = [];
  if (root.scrollWidth>root.clientWidth+1 || document.documentElement.scrollWidth>innerWidth+1)
    errors.push("débordement horizontal");
  const bar = document.querySelector("#mobilePrimaryNav").getBoundingClientRect();
  if (innerWidth<700 && (!bar.height || bar.bottom>innerHeight+1)) errors.push("barre basse");
  const targets = [];
  for (const el of root.querySelectorAll("button,select,input,summary")) {
    if (!el.getClientRects().length) continue;
    const rect = el.getBoundingClientRect();
    const label = el.getAttribute("aria-label") || el.innerText || el.labels?.[0]?.innerText;
    if (!label?.trim()) errors.push("sans libellé "+el.outerHTML.slice(0,100));
    if (rect.height<44 || rect.width<44) errors.push([label,rect.width,rect.height]);
    if (el.scrollWidth>el.clientWidth+2 && el.tagName==="BUTTON") errors.push(["texte",label]);
    // En paysage, la fiche et ses commandes défilent dans un panneau
    // distinct, dont la partie hors cadre ne recouvre pas la navigation.
    const panel = el.closest(".astral-panel");
    const layer = panel && getComputedStyle(panel).overflowY==="auto" ? panel : null;
    for (const [other,r,otherLayer] of targets) {
      if (layer!==otherLayer) continue;
      if (Math.min(rect.right,r.right)-Math.max(rect.left,r.left)>1 &&
          Math.min(rect.bottom,r.bottom)-Math.max(rect.top,r.top)>1) errors.push(["chevauchement",label,other]);
    }
    targets.push([label,rect,layer]);
  }
  return {count:targets.length,errors};
};

async function check(browser,url,mobile) {
  const page = await browser.newPage({
    ...(mobile ? devices["Pixel 7"] : {}), deviceScaleFactor:1, locale:"fr-FR",
    reducedMotion:"reduce", serviceWorkers:"block", viewport:{width:390,height:844}
  });
  const errors = [];
  page.on("pageerror",e=>errors.push(e.message));
  page.setDefaultTimeout(12000);
  await page.addInitScript(()=>localStorage.setItem("fitnessRpgPwaInstallGuideDismissed","1"));
  await page.goto(url);
  await page.waitForFunction(()=>window.FitnessRpgApp?.ready);
  await page.evaluate(mobile=>{
    const s = FitnessRpgState;
    const p = s.createProfile({name:"Alix",gender:mobile?"femme":"homme"});
    FitnessRpgCamp.resolveOvernight();
    p.camp.owned = ["dragon-scales-arm","weight-traveler","dragon-clasp","set-lune-cape"];
    p.camp.equipped.arm = "dragon-scales-arm";
    p.camp.gold = 200;
    p.camp.showFamiliar = true;
    p.familiars = ["familier-01"];
    p.activeFamiliarId = "familier-01";
    s.saveProfile();
    FitnessRpgNavigation.openMobileDestination("camp");
  },mobile);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Accessibility.enable");
  const render = name=>page.evaluate(async name=>{
    if (name==="forge") document.querySelector('.astral nav [data-value="camp"]').click();
    document.querySelector('.astral [data-astral="view"][data-value="'+name+'"]').click();
    for(const detail of document.querySelectorAll(".astral details")) detail.open=true;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const title = document.querySelector(".astral h2").getBoundingClientRect();
    const header = document.querySelector(".app-header").getBoundingClientRect();
    if (title.top < header.bottom - 1) throw Error("Titre masqué • "+name+" • "+innerWidth+" px");
  },name);
  let checked=0, controls=0, accessible=0;
  for (const [width,height] of formats.filter(([w])=>(w!==1366)===mobile)) {
    await page.setViewportSize({width,height});
    for (const zoom of [100,200]) {
      await page.evaluate(async zoom=>{
        document.documentElement.style.fontSize=zoom+"%";
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      },zoom);
      for (const name of places) {
        await render(name);
        const result = await page.evaluate(observe);
        assert.deepEqual(result.errors,[],width+" × "+height+" à "+zoom+" % • "+name+" "+JSON.stringify(result.errors));
        checked++;
        controls+=result.count;
        if (width===390 && zoom===100) {
          const {nodes} = await cdp.send("Accessibility.getFullAXTree");
          const nav = nodes.find(n=>n.role.value==="navigation" && n.name?.value==="Lieux du camp");
          assert.ok(nav);
          const items = nodes.filter(n=>!n.ignored && n.parentId===nav.nodeId && n.role.value==="button");
          assert.equal(items.length,6);
          assert.ok(items.every(n=>n.name?.value));
          accessible+=items.length;
        }
        if (zoom===100 && name==="camp" && process.env.CAMP_PROOF) {
          await page.locator(".astral .camp-avatar img").first().evaluate(img=>img.decode());
          await page.screenshot({path:process.env.CAMP_PROOF+"camp-"+width+"x"+height+".jpg",quality:86});
        }
      }
    }
  }
  console.log("R16 •",mobile?"tactile simulé":"ordinateur",checked,"vues,",controls,"cibles.");
  if (mobile) console.log( accessible,"boutons de navigation nommés dans l’arbre à 390 px.");
  await page.evaluate(()=>document.documentElement.style.fontSize="100%");
  await page.setViewportSize({width:mobile ? 390 : 1366,height:mobile ? 844 : 768});
  if (mobile && process.env.CAMP_TIMING) {
    // Mesures indicatives dans Chromium. Deux images d’animation laissent
    // le temps d’un affichage, sans prétendre mesurer un écran physique.
    const timings = await page.evaluate(async () => {
      const sequence = ["camp","forge","shop","chest","trophy","pet","bag","camp","shop","bag"];
      const action=[], frames=[], portrait=[], decode=[];
      const tick = ()=>new Promise(resolve=>requestAnimationFrame(resolve));
      const p95 = values=>Number(values.sort((a,b)=>a-b)[Math.ceil(values.length*.95)-1].toFixed(1));
      for (let i=0;i<40;i++) {
        const name = sequence[i%sequence.length];
        const control = document.querySelector('.astral [data-astral="view"][data-value="'+name+'"]');
        const t = performance.now();
        control.click();
        const rendered = performance.now()-t;
        if (document.querySelector(".astral").dataset.place!==name) throw Error(name);
        await tick(); await tick();
        if (i<10) continue;
        frames.push(performance.now()-t);
        action.push(rendered);
        const start = performance.now();
        FitnessRpgCamp.avatar("Alix");
        portrait.push(performance.now()-start);
        const image = new Image();
        image.src = "assets/heros-campement/heroine.webp";
        const before = performance.now();
        await image.decode();
        decode.push(performance.now()-before);
      }
      return {passages:frames.length,action:p95(action),deuxImages:p95(frames),
        constructionPortrait:p95(portrait),decodageEnMemoire:p95(decode)};
    });
    console.log("R16 • 95e centile en millisecondes",timings);
  }
  const btn = (act,key)=>page.locator('.astral [data-astral="'+act+'"]'+(key?'[data-value="'+key+'"]':"")).first();
  const enter = async el=>{await el.focus();await page.keyboard.press("Enter");};
  const focused = async el=>assert.ok(await el.evaluate(n=>document.activeElement===n),"focus attendu sur "+el);
  await render("camp");
  await enter(btn("view","bag"));
  await focused(page.locator(".astral h2"));
  await enter(btn("bag-try",arm));
  await enter(btn("bag-zoom"));
  const close=page.locator("#closeImageOverlayButton");
  await focused(close);
  assert.ok(await page.getByRole("dialog",{name:/Agrandir/}).isVisible());
  for(const key of ["Tab","Shift+Tab"]) {
    await page.keyboard.press(key);
    await focused(close);
  }
  await page.keyboard.press("Escape");
  await page.waitForFunction(()=>!history.state.fitnessRpgView.overlay);
  await focused(btn("bag-zoom"));
  await page.keyboard.press("Escape");
  await focused(btn("bag-try",arm));
  await page.waitForFunction(()=>!history.state.fitnessRpgView.view.bag?.open);
  await enter(btn("view","shop"));
  await enter(btn("shop-try","set-bastion-outfit"));
  await enter(btn("shop-buy"));
  await focused(btn("shop-cancel"));
  await page.keyboard.press("Escape");
  await focused(btn("shop-buy"));
  await page.keyboard.press("Escape");
  await page.waitForFunction(()=>document.activeElement?.dataset.astral==="shop-try");
  await focused(btn("shop-try","set-bastion-outfit"));
  await enter(btn("view","pet"));
  await enter(page.locator(".refuge-name summary"));
  await page.keyboard.press("Tab");
  const input = page.locator(".refuge-name input");
  await focused(input);
  if (mobile) await page.setViewportSize({width:390,height:440});
  await input.fill("Luna");
  await input.evaluate(n=>n.scrollIntoView({block:"center",behavior:"instant"}));
  const rect = await input.boundingBox();
  assert.ok(rect.y>55 && rect.y+rect.height<(mobile?350:768));
  await page.keyboard.press("Tab");
  await focused(btn("name"));
  await page.evaluate(()=>{
    window.announcements = [];
    const live = document.querySelector("#campAnnouncement");
    new MutationObserver(()=>{ if (live.textContent) window.announcements.push(live.textContent); })
      .observe(live,{childList:true});
  });
  await page.keyboard.press("Enter");
  await focused(page.locator(".refuge-name summary"));
  assert.deepEqual(await page.evaluate(()=>window.announcements),["Prénom enregistré."]);
  assert.equal(await page.locator("#campAnnouncement").textContent(),"Prénom enregistré.");
  assert.equal(await page.evaluate(()=>FitnessRpgState.getProfile().camp.gold),200);
  assert.deepEqual(errors,[]);
  console.log("R16 • Clavier, loupe, retours, achat évité et prénom vérifiés.",browser.version());
  await page.close();
}

(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
  try {for(const mobile of [true,false])await check(browser,"http://127.0.0.1:"+server.address().port+"/",mobile);}
  finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>server.close());
