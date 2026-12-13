// Planche de recette hors application, avec les calques du véritable vestiaire.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const server=require("./camp-server.cjs");
(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
  try {
    const page=await browser.newPage({viewport:{width:980,height:1650},serviceWorkers:"block"});
    await page.goto("http://127.0.0.1:"+server.address().port);
    await page.waitForFunction(()=>window.FitnessRpgApp?.ready);
    await page.evaluate(()=>{
      const p=FitnessRpgState.createProfile({name:"Alix",gender:"femme"});
      FitnessRpgCamp.resolveOvernight();
      const sheet=document.createElement("section");
      sheet.id="proof";
      sheet.style.cssText="width:980px;display:grid;grid-template-columns:repeat(2,1fr);background:#071225;gap:12px;padding:16px";
      for(const set of FitnessRpgCollections.sets){
        const div=document.createElement("div");
        div.className="astral";
        div.dataset.collection="true";
        div.style.cssText="margin:0;max-width:none";
        const scene=document.createElement("div");
        scene.className="astral-stage";
        scene.style.cssText="height:370px;grid-template-columns:1fr 1fr";
        const title=document.createElement("h2");
        title.textContent=set.name;
        scene.append(title);
        const previewOutfit=Object.fromEntries(set.pieces.map(piece=>[piece.slot,piece.ids.at(-1)]));
        previewOutfit.aura=set.aura.id;
        for(const gender of ["femme","homme"]){
          p.gender=gender;
          scene.insertAdjacentHTML("beforeend",FitnessRpgCamp.avatar(gender,"","",null,{previewOutfit}));
        }
        div.append(scene);sheet.append(div);
      }
      document.querySelector("#sportProfilePrompt")?.close();
      document.body.replaceChildren(sheet);
      document.body.style.cssText="display:block;margin:0;padding:0";
    });
    assert.equal(await page.locator("#proof .astral-layer").count(),96);
    await page.waitForLoadState("networkidle");
    await page.locator("#proof").screenshot({type:"jpeg",quality:90,path:process.env.CAMP_PROOF||"../collections.jpg"});
    console.log("8 séries, 16 portraits, 96 calques");
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());
