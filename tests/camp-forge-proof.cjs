// Planche R13. Rendu réel sur deux profils de démonstration, aucun achat dans un profil utilisateur.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const server=require("./camp-server.cjs");
(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:1540},serviceWorkers:"block"});
    await page.goto("http://127.0.0.1:"+server.address().port);
    await page.waitForFunction(()=>window.FitnessRpgApp?.ready);
    await page.evaluate(()=>{
      const p=FitnessRpgState.createProfile({name:"Alix",gender:"femme"});
      FitnessRpgCamp.resolveOvernight();
      const sheet=document.createElement("section");
      sheet.id="proof";
      sheet.style.cssText="width:1440px;display:grid;grid-template-columns:repeat(4,1fr);background:#071225;gap:12px;padding:20px";
      const set=FitnessRpgCollections.sets[0];
      const previewOutfit=Object.fromEntries(set.pieces.map(piece=>[piece.slot,piece.ids.at(-1)]));
      p.camp.owned=Object.values(previewOutfit);
      const tile=(shownTier,tint,label)=>{
        const div=document.createElement("div");
        div.className="astral";
        div.style.cssText="width:100%;margin:0;max-width:none";
        const scene=document.createElement("div");
        scene.className="astral-stage";
        scene.style.cssText="height:332px;grid-template-columns:1fr 1fr;background:radial-gradient(ellipse at 50% 70%,#574971,#2e253f 65%,#131323)";
        const title=document.createElement("h2");
        title.style.fontSize="23px";
        title.textContent=label;
        scene.append(title);
        p.camp.legends.forge=Object.fromEntries(p.camp.owned.map(id=>[id,{maxTier:4,shownTier,tint}]));
        for(const gender of ["femme","homme"]){
          p.gender=gender;
          scene.insertAdjacentHTML("beforeend",FitnessRpgCamp.avatar(gender,"","",null,{previewOutfit}));
        }
        div.append(scene);sheet.append(div);
      };
      for(const [i,label] of ["I · Original","II · Gravures","III · Gemme","IV · Lueur"].entries()){
        tile(i+1,0,label);
      }
      for(const tier of [2,3,4]){
        for(const [tint,label] of ["Émeraude et or","Saphir et argent","Rubis et bronze","Améthyste et or"].entries()){
          tile(tier,tint,["","","II","III","IV"][tier]+" · "+label);
        }
      }
      document.querySelector("#sportProfilePrompt")?.close();
      document.body.replaceChildren(document.querySelector("#forge-tone-0").closest("svg"),sheet);
      document.body.style.cssText="display:block;margin:0;padding:0";
    });
    assert.equal(await page.locator("#proof .astral-layer").count(),192);
    assert.equal(await page.locator("#proof [data-forged]").count(),240);
    await page.waitForLoadState("networkidle");
    await page.locator("#proof").screenshot({type:"jpeg",quality:90,path:process.env.CAMP_PROOF||"../forge.jpg"});
    console.log("4 rangs, 4 teintes, 32 portraits, 192 calques");
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());
