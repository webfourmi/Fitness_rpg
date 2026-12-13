const test=require("node:test");
const assert=require("node:assert/strict");
const boot=require("./camp-fixture.cjs");

function setup(records){
  const app=boot(records,"2026-12-13",["camp-astral","camp-forge","camp-shop","camp-wardrobe","camp-trophies"],
    ["dragon-exercises","dragon-program","camp-catalog"]);
  app.camp.resolveOvernight();
  return {...app,p:app.state.getProfile(),forge:app.window.FitnessRpgCampForge,r:app.window.FitnessRpgAstral};
}

test("R12 • parcourir la boutique et les 150 paliers payants sans acheter un trophée",()=>{
  const {p,window:w,camp,forge}=setup();
  p.totalXp=w.FitnessRpgConfig.totalXpForLevel(12);
  camp.resolveOvernight();
  p.camp.gold=50000;
  const sets=w.FitnessRpgCollections.sets;
  for(const item of camp.shopCatalog(p)){
    const before=p.camp.gold;
    camp.mutate("buy",item.id);
    const available=item.price!==undefined && !(item.minLevel>camp.getLevel(p));
    assert.equal(p.camp.owned.includes(item.id),available,item.id);
    assert.equal(p.camp.gold,before-(available?item.price:0));
  }
  for(const {id} of w.FitnessRpgConfig.programs){
    p.camp.claims[JSON.stringify(["campaign",id])]=true;
    p.camp.claims[JSON.stringify(["boss",id,2])]=true;
    if(camp.campaignTrophy(id))assert.equal(camp.getPurchaseDetails(camp.campaignTrophy(id).id),null);
  }
  camp.resolveOvernight();
  assert.ok(sets.every(set=>p.camp.owned.includes(set.aura.id)));
  const ids=p.camp.owned.filter(forge.compatible);
  assert.equal(ids.length,50);
  const gold=p.camp.gold;
  for(const id of ids){
    for(const tier of [2,3,4]){
      for(let tint=0;tint<4;tint++){
        const quote=forge.quote(p,id,tier,tint);
        assert.equal(quote.cost,tint===0?[0,0,30,60,100][tier]:0);
        forge.apply(p,quote);
        assert.equal(forge.read(p.camp,id).shownTier,tier);
        assert.equal(forge.read(p.camp,id).tint,tint);
      }
    }
  }
  assert.equal(p.camp.gold,gold-190*ids.length);
  assert.equal(new Set(p.camp.owned).size,p.camp.owned.length);
  assert.ok(camp.hasValidSave(p.camp));
});

// Interrompre la commande à la frontière de chaque écriture durable et repartir de sa copie.
for(const choice of ["crown","finish","egg"])test("R18 • redémarrage, réimport et 81 séances après "+choice,()=>{
  const a=setup(), {p,state,records,r,profileKey}=a;
  const snapshots=[new Map(records)],set=records.set.bind(records);
  records.set=(key,value)=>{
    set(key,value);
    if(key===profileKey)snapshots.push(new Map(records));
    return records;
  };
  const entry={id:"source",type:"program-boss",programId:"tour-mage",weekNumber:4,xp:1};
  state.addTrainingEntry(entry,{campGold:20});
  const afterWin=snapshots.length;
  assert.ok(afterWin>1);
  assert.ok(r.choose(p,choice,p.camp.legends.revision));
  assert.equal(snapshots.length,afterWin+1);
  for(const cut of snapshots){
    const b=setup(cut);
    if(!b.r.chest(b.p.camp)) b.state.addTrainingEntry(entry,{campGold:20});
    const receipt=b.r.choose(b.p,choice,b.p.camp.legends.revision);
    assert.equal(receipt.status,"closed");
    assert.equal(b.p.camp.gold,p.camp.gold);
    assert.equal(b.p.totalXp,1);
    assert.equal(b.p.journal.filter(j=>j.sessionId==="source").length,1);
    for(let i=0;i<81;i++)b.state.addTrainingEntry({type:"custom-program",id:"suite-"+i,xp:1});
    const backup=b.backup.validateBackupObject(b.backup.buildBackup());
    assert.equal(backup.valid,true,JSON.stringify(backup.errors));
    b.backup.applyRecordsTransaction(backup.records);
    const c=setup(cut),before=JSON.stringify(c.p);
    assert.deepEqual(structuredClone(c.r.choose(c.p,choice,0)),structuredClone(receipt));
    assert.equal(c.p.camp.legends.exchange.seals,1);
    assert.equal(c.p.camp.owned.filter(id=>id===r.crown).length,Number(choice==="crown"));
    assert.equal(c.p.camp.legends.incubation,choice==="egg"?5:undefined);
    assert.equal(c.p.camp.legends.constellation,choice==="finish"?true:undefined);
    assert.equal(JSON.stringify(c.p),before);
  }
});
