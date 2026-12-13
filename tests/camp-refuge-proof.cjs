// Planche de contrôle produite dans Chromium à partir des illustrations du Refuge.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const server=require("./camp-server.cjs");
(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
  try {
    const page=await browser.newPage({viewport:{width:1200,height:2800},serviceWorkers:"block"});
    await page.goto("http://127.0.0.1:"+server.address().port);
    await page.waitForFunction(()=>window.FitnessRpgApp?.ready);
    const count=await page.evaluate(async()=>{
      const items=FitnessRpgRewards.getRewardFamiliars();
      const sheet=document.createElement("section");
      sheet.id="proof";
      sheet.style.cssText="width:1200px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));background:#081627;gap:12px;padding:20px;color:#ffe5a0";
      const tile=(title,body)=>{
        const div=document.createElement("div");
        div.style.cssText="text-align:center;display:grid;align-content:center;gap:4px;padding:6px;border:1px solid #a87b41;border-radius:20px;background:radial-gradient(ellipse at 50% 100%,#1c5b61,#10243b 80%)";
        const heading=document.createElement("div");
        heading.style.cssText="font:bold 22px Georgia,serif";
        heading.textContent=title;
        div.append(heading);
        const row=document.createElement("div");
        row.style.cssText="display:flex;justify-content:space-around;align-items:center;color:#fff4db;font:600 16px system-ui";
        row.innerHTML=body;
        div.append(row);
        sheet.append(div);
      };
      for(const item of items){
        tile(item.name,[0,1,2,3].map(i=>FitnessRpgCampRefuge.illustration(item.id,i)).join(""));
      }
      tile("Pyrolins · Œuf astral",FitnessRpgCampRefuge.illustration(FitnessRpgAstral.dragon,4));
      for(const el of sheet.querySelectorAll("svg")) el.style.cssText="width:126px;height:126px;display:block";
      document.body.replaceChildren(sheet);
      document.body.style.cssText="display:block;margin:0;padding:0";
      const urls=new Set([...sheet.querySelectorAll("image")].map(el=>el.getAttribute("href")));
      await Promise.all([...urls].map(async url=>{
        const img=new Image();img.src=url;await img.decode();
        if(url.includes("refuge/") && (img.naturalWidth!==1280 || img.naturalHeight!==320))throw Error(url);
      }));
      return urls.size;
    });
    assert.equal(count,32);
    assert.equal(await page.locator("#proof svg").count(),125);
    await page.waitForLoadState("networkidle");
    await page.locator("#proof").screenshot({type:"jpeg",quality:86,path:process.env.CAMP_PROOF||"../refuge.jpg"});
    console.log("31 familles, 124 formes et une apparence spéciale, 32 fichiers décodés");
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());
