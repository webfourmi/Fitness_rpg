// R13. Même portrait que le camp, sans écriture sur un profil utilisateur.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const server=require("./camp-server.cjs");
const path=require("node:path");
(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
  try {
    const page=await browser.newPage({viewport:{width:1320,height:1550},serviceWorkers:"block"});
    await page.goto("http://127.0.0.1:"+server.address().port);
    await page.waitForFunction(()=>window.FitnessRpgApp?.ready);
    const stats=await page.evaluate(()=>{
      const p=FitnessRpgState.createProfile({name:"Alix",gender:"femme"});
      FitnessRpgCamp.resolveOvernight();
      const sets=FitnessRpgCollections.sets,camp=FitnessRpgCamp;
      const equipped=new Set(),historic=new Set(["weight-strength","weight-traveler","weight-phoenix","weight-rest","astral-crown"]);
      for(const row of FitnessRpgTrophies.catalog().values())
        for(const id of [...row.pieces,...row.prizes])historic.add(id);
      for(const pr of FitnessRpgConfig.programs)historic.add(camp.campaignTrophy(pr.id).id);
      for(const item of camp.shopCatalog(p))historic.add(item.id);
      for(let i=2;i<=11;i++)historic.add("boss-gear-"+i);
      const old=Array.from(historic).filter(id=>!FitnessRpgCollections.membership.has(id));
      const labels=["Original","Gravures","Gemme","Lueur"];
      const tones=["Émeraude","Saphir","Rubis","Améthyste"];
      let checked=0;
      const portraits=(outfit,shownTier=1,tint=0)=>{
        const finishes=Object.fromEntries(Object.values(outfit).filter(FitnessRpgCampForge.compatible).map(id=>[id,{shownTier,tint}]));
        const tile=document.createElement("div");
        tile.className="astral-stage";
        tile.style.cssText="height:216px;grid-template-columns:1fr 1fr;background:radial-gradient(ellipse at 50% 70%,#574971,#2e253f 65%,#131323)";
        for(const gender of ["femme","homme"]){
          p.gender=gender;
          tile.insertAdjacentHTML("beforeend",camp.avatar(gender,"","",null,{previewOutfit:outfit,forgePreview:{finishes}}));
          const model=tile.lastElementChild;
          for(const [slot,id] of Object.entries(outfit)){
            if(camp.getItem(id).slot!==slot)throw Error(id);
            equipped.add(slot);
            if(!finishes[id])continue;
            const layer=model.querySelector(".gear-"+slot);
            if(!layer || (shownTier>1 && !layer.querySelector('[data-forged="'+shownTier+'"][data-finish="'+tint+'"]')))throw Error(id);
            checked++;
          }
        }
        return tile;
      };
      const sheet=(id,n)=>{
        const grid=document.createElement("section");grid.id=id;
        grid.style.cssText="width:1320px;display:grid;grid-template-columns:repeat("+n+",1fr);background:#071225;gap:8px;padding:12px";
        return grid;
      };
      function add(grid,caption,tile){
        const div=document.createElement("div");div.className="astral";div.style.cssText="margin:0;width:100%;text-align:center";
        const title=document.createElement("div");title.style.cssText="padding:6px;color:#ffe2a0;font:600 14px/1.2 Arial,sans-serif";
        title.textContent=caption;div.append(title,tile);grid.append(div);
      }
      const classic=sheet("ancien",5),modern=sheet("series",4);
      for(const id of old){
        const item=camp.getItem(id);
        add(classic,item.name,portraits({[item.slot]:id}));
      }
      for(const set of sets){
        const outfits=set.id==="jade"?[0,1,2]:[0];
        for(const variant of outfits){
          const outfit={broche:"dragon-clasp",aura:set.aura.id};
          for(const piece of set.pieces) outfit[piece.slot]=piece.ids[variant] || piece.ids[0];
          for(let rank=1;rank<=4;rank++){
            for(let tone=0;tone<(rank===1?1:4);tone++){
              const tile=portraits(outfit,rank,tone);
              if(!variant && (rank===1 || tone===(rank-1+set.index)%4))
                add(modern,set.name+" · "+labels[rank-1]+(rank===1?"":" · "+tones[tone]),tile);
            }
          }
        }
      }
      document.querySelector("#sportProfilePrompt")?.close();
      document.body.replaceChildren(document.querySelector("#forge-tone-0").closest("svg"),classic,modern);
      document.body.style.cssText="display:block;margin:0;padding:0";
      return {slots:equipped.size,old:old.length,checked,series:modern.childElementCount};
    });
    assert.equal(stats.slots,8);assert.equal(stats.series,32);assert.equal(stats.checked,1560);
    await page.waitForLoadState("networkidle");
    for(const id of ["ancien","series"])await page.locator("#"+id).screenshot({type:"jpeg",quality:86,path:path.join(process.env.CAMP_PROOF||"..",id+".jpg")});
    console.log(stats);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());
