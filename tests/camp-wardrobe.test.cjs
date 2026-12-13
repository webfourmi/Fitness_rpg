const assert=require("node:assert/strict");
const test=require("node:test");
const boot=require("./camp-fixture.cjs");
const arm="dragon-scales-arm";
function setup(records){
  const app=boot(records,"2026-12-13",["camp-astral","camp-refuge","camp-forge","camp-shop","camp-wardrobe","camp-views"],
    ["dragon-exercises","dragon-program","camp-catalog"]);
  app.camp.resolveOvernight();
  const p=app.state.getProfile(), w=app.window.FitnessRpgWardrobe;
  if(!records){
    p.camp.owned=app.window.FitnessRpgCollections.sets[0].pieces.map(piece=>piece.ids[0]);
    p.camp.owned.push("dragon-clasp","weight-traveler","set-lune-cape");
    p.camp.equipped.broche="dragon-clasp";
    p.camp.legends.forge={[arm]:{maxTier:3,shownTier:3,tint:1}};
    app.state.saveProfile();
    app.camp.mutate("equip-set","jade");
    app.camp.mutate("equip","aura-jade");
    assert.equal(Object.keys(p.camp.equipped).length,8);
  }
  const act=(action,value,name,override)=>w.command(p,{profileId:p.id,revision:p.camp.legends.revision,action,value,name,...override});
  return {...app,p,w,act};
}

test("E03 • trois tenues, retrait, renommage, finition antérieure et relecture",()=>{
  const {act,p,records}=setup();
  const full=structuredClone(p.camp.equipped);
  assert.ok(act("save","1","Jade").message);
  p.camp.equipped.cape="set-lune-cape";
  p.camp.equipped.feet="weight-traveler";
  p.camp.legends.forge[arm]={maxTier:4,shownTier:2,tint:3};
  assert.ok(act("save","2","Lune").message);
  p.camp.equipped={};
  assert.ok(act("save","3","Repos").message);
  assert.ok(act("rename","1","  <Émeraude> ").message);
  assert.ok(act("save","4","Autre").error);
  assert.ok(act("save","1","  ").error);
  p.activeFamiliarId="familier-02";
  p.camp.showFamiliar=false;
  p.camp.heroTitle="dragon-apprenti";
  const invariant=()=>JSON.stringify([p.totalXp,p.journal,p.badges,p.camp.gold,p.camp.owned,p.camp.heroTitle,p.activeFamiliarId,p.camp.showFamiliar]);
  const before=invariant();
  assert.ok(act("wear","1").message);
  assert.deepEqual({...p.camp.equipped},full);
  assert.deepEqual({...p.camp.legends.forge[arm]},{maxTier:4,shownTier:3,tint:1});
  assert.ok(act("wear","3").message);
  assert.deepEqual(Object.keys(p.camp.equipped),[]);
  assert.ok(act("wear","2").message);
  assert.equal(p.camp.equipped.feet,"weight-traveler");
  assert.deepEqual({...p.camp.legends.forge[arm]},{maxTier:4,shownTier:2,tint:3});
  assert.equal(invariant(),before);
  const loaded=setup(records);
  assert.equal(loaded.p.camp.legends.outfits[1].name,"Émeraude");
  assert.ok(loaded.act("wear","1").message);
  assert.deepEqual({...loaded.p.camp.equipped},full);
});
test("E03 • favoris uniques, anciens objets et commandes périmées",()=>{
  const {act,p,records}=setup();
  for(let n=0;n<2;n++)assert.ok(act("star","weight-traveler").message);
  assert.ok(act("star",arm,undefined,{profileId:"absent"}).error);
  assert.ok(act("star",arm,undefined,{revision:p.camp.legends.revision+1}).error);
  assert.ok(act("star","indigo-tunic").error);
  assert.deepEqual([...setup(records).p.camp.legends.favorites],["weight-traveler"]);
  assert.ok(act("unstar","weight-traveler").message);
  assert.equal(p.camp.legends.favorites.length,0);
});
test("R03 • les tenues importées ne débloquent ni pièce ni rang",()=>{
  const {act,p,camp}=setup();
  assert.ok(camp.hasValidSave(p.camp));
  act("save","1","Jade");
  const c=p.camp, suit=c.legends.outfits[1];
  suit.finishes[arm].shownTier=4;
  assert.ok(camp.hasValidSave(c));
  assert.match(act("wear","1").error,/indisponible/);
  assert.equal(p.camp,c);
  suit.finishes[arm].shownTier=1;
  suit.equipped.feet="weight-traveler";
  c.owned=c.owned.filter(id=>id!=="weight-traveler");
  delete suit.finishes["set-jade-feet"];
  assert.ok(camp.hasValidSave(c));
  assert.match(act("wear","1").error,/indisponible/);
  assert.equal(p.camp,c);
  for(const delta of [{name:"<svg>"},{equipped:{feet:arm}},{equipped:{feet:"inconnu"}},{finishes:{}},{constellation:true},
    {finishes:{...suit.finishes,[arm]:{shownTier:3,tint:4}}}]){
    c.legends.outfits[1]={...suit,...delta};
    assert.equal(camp.hasValidSave(c),false);
  }
  c.legends.outfits={4:suit};
  assert.equal(camp.hasValidSave(c),false);
  delete c.legends.outfits;
  for(const favorites of [[arm,arm],null,["inconnu"]]){
    c.legends.favorites=favorites;
    assert.equal(camp.hasValidSave(c),false);
  }
});
test("R05 • restauration atomique si l’écriture échoue",()=>{
  const {act,p,state,records}=setup();
  act("save","1","Jade");
  const c=p.camp;
  state.saveProfile=()=>{throw new Error("quota")};
  for(const args of [["star",arm],["save","1","Autre"],["rename","1","Autre"],["wear","1"]]){
    assert.match(act(...args).error,/Échec/);
    assert.equal(p.camp,c);
    assert.equal(JSON.stringify(setup(records).p.camp),JSON.stringify(c));
  }
});
test("E03 • Constellation est restituée sans rouvrir le coffre",()=>{
  const {p,state,window,act}=setup(), r=window.FitnessRpgAstral;
  state.addTrainingEntry({type:"program-boss",programId:"tour-mage",weekNumber:4,xp:100},{campGold:20});
  assert.ok(r.choose(p,"finish",p.camp.legends.revision));
  if(!p.camp.owned.includes(r.cape))p.camp.owned.push(r.cape);
  p.camp.equipped.cape=r.cape;
  const receipt=JSON.stringify(r.chest(p.camp));
  assert.ok(act("save","1","Astrale").message);
  assert.ok(r.customize(p,"finish","",p.camp.legends.revision));
  assert.ok(act("save","2","Sobre").message);
  for(const id of ["1","2"]){
    assert.ok(act("wear",id).message);
    assert.equal(p.camp.legends.constellation,id==="1");
    assert.equal(JSON.stringify(r.chest(p.camp)),receipt);
  }
});
