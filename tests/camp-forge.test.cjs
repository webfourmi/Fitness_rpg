const assert=require("node:assert/strict");
const test=require("node:test");
const boot=require("./camp-fixture.cjs");
const arm="dragon-scales-arm";
function setup(records){
  const app=boot(records,"2026-12-13",["camp-astral","camp-forge","camp-shop","camp-views"],
    ["dragon-exercises","dragon-program","camp-catalog"]);
  app.camp.resolveOvernight();
  const p=app.state.getProfile(), forge=app.window.FitnessRpgCampForge;
  if(!records){
    p.camp.owned.push(arm,"emerald-cloak");
    p.camp.gold=190;
    app.state.saveProfile();
  }
  const choose=(rank,color=0,id=arm)=>forge.apply(p,forge.quote(p,id,rank,color));
  return {...app,p,forge,choose};
}
test("E04 • achats successifs, rang porté indépendant, retour gratuit et sauvegarde",()=>{
  const {p,forge,choose,records}=setup();
  const invariant=()=>JSON.stringify([p.totalXp,p.journal,p.badges,p.camp.owned,p.camp.equipped]);
  const before=invariant();
  assert.equal(forge.quote(p,arm,3,1),null);
  const first=forge.quote(p,arm,2,1);
  assert.match(forge.apply(p,first),/30 PO/);
  assert.match(forge.apply(p,first),/déjà acquis/);
  assert.equal(p.camp.gold,160);
  assert.match(choose(3,2),/60 PO/);
  assert.equal(p.camp.gold,100);
  assert.match(choose(1),/gratuit/);
  const saved=setup(records);
  assert.deepEqual({...saved.forge.read(saved.p.camp,arm)},{maxTier:3,shownTier:1,tint:2});
  assert.match(choose(3,3),/gratuit/);
  assert.equal(p.camp.gold,100);
  assert.match(choose(4,3),/100 PO/);
  for(let i=0;i<4;i++)assert.match(choose(4,i),/gratuit/);
  assert.equal(p.camp.gold,0);
  assert.equal(forge.read(p.camp,"emerald-cloak").maxTier,1);
  assert.equal(invariant(),before);
  assert.deepEqual({...setup(records).p.camp.legends.forge[arm]},{maxTier:4,shownTier:4,tint:3});
});
test("R05 • ordre périmé, mauvais profil, tarif modifié, recette absente ou pièces insuffisantes",()=>{
  const {p,forge}=setup();
  const q=forge.quote(p,arm,2,0);
  for(const delta of [{profileId:"absent"},{revision:q.revision+1},{from:2},{gold:300},{cost:0},{target:3},{tint:5}])
    assert.doesNotMatch(forge.apply(p,{...q,...delta}),/acquis|appliquée/);
  assert.match(forge.apply(structuredClone(p),q),/Profil/);
  for(const id of ["set-jade-feet","aura-jade","inconnu"]) assert.equal(forge.quote(p,id,2,1),null);
  assert.equal(p.camp.gold,190);
  p.camp.gold=29;
  assert.match(forge.apply(p,q),/changé/);
  assert.match(forge.apply(p,forge.quote(p,arm,2,0)),/insuffisant/);
  assert.equal(p.camp.gold,29);
  assert.equal(forge.read(p.camp,arm).maxTier,1);
});
test("R05 • échec de sauvegarde sur un achat et sur un changement gratuit",()=>{
  const {state,p,choose,records}=setup(), save=state.saveProfile;
  for(const rank of [2,1]){
    const before=JSON.stringify(p.camp);
    state.saveProfile=()=>{throw new Error("quota")};
    assert.match(choose(rank,2),/impossible/);
    assert.equal(JSON.stringify(p.camp),before);
    assert.equal(JSON.stringify(setup(records).p.camp),before);
    state.saveProfile=save;
    assert.match(choose(rank,2),/acquis|gratuit/);
  }
});
test("R03 • anciennes sauvegardes lisibles et états de forge incohérents rejetés",()=>{
  const {p,camp}=setup();
  const c=p.camp;
  assert.ok(camp.hasValidSave(c));
  const ok={maxTier:2,shownTier:1,tint:3};
  for(const entry of [null,[],{unknown:ok},{"set-jade-feet":ok},...[null,{maxTier:5},{maxTier:1},{shownTier:3},
    {tint:4},{tint:"1"},{shownTier:1.2}].map(r=>({[arm]:r&&{...ok,...r}}))]){
    c.legends.forge=entry;
    assert.equal(camp.hasValidSave(c),false,JSON.stringify(entry));
  }
  c.legends.forge={[arm]:ok};
  assert.ok(camp.hasValidSave(c));
});
test("E04 • la finition du coffre astral ne donne aucun rang payant",()=>{
  const {p,state,window,forge,choose}=setup();
  const r=window.FitnessRpgAstral;
  state.addTrainingEntry({type:"program-boss",programId:"tour-mage",weekNumber:4,xp:100},{campGold:20});
  assert.ok(r.choose(p,"finish",p.camp.legends.revision));
  const receipt=JSON.stringify(r.chest(p.camp));
  assert.equal(forge.compatible(r.cape),false);
  assert.equal(forge.read(p.camp,"emerald-cloak").maxTier,1);
  assert.match(choose(2,2,"emerald-cloak"),/30 PO/);
  assert.equal(JSON.stringify(r.chest(p.camp)),receipt);
});
test("R12 et R13 • 50 références, quatre rangs et quatre teintes sur chaque modèle",()=>{
  const {p,camp,window,forge}=setup();
  const ids=new Set();
  for(const set of window.FitnessRpgCollections.sets){
    assert.equal(forge.compatible(set.aura.id),false);
    for(const id of set.pieces.flatMap(piece=>piece.ids)){
      assert.ok(forge.compatible(id));ids.add(id);
      const item=camp.getItem(id);
      for(const gender of ["homme","femme"]){
        p.gender=gender;
        const original=camp.avatar("A","","",null,item);
        for(let shownTier=1;shownTier<=4;shownTier++)for(let tint=0;tint<4;tint++){
          const html=camp.avatar("A","","",null,{...item,forgePreview:{id,shownTier,tint}});
          if(shownTier===1){assert.equal(html,original);continue}
          assert.equal(html.match(/<img [^>]+>/)[0],original.match(/<img [^>]+>/)[0]);
          assert.equal(html.split(`filter="url(#forge-tone-${tint})"`).length-1,["arm","feet"].includes(item.slot)?2:1);
          assert.equal(html.includes('opacity=".85"'),shownTier>=3);
          assert.equal(html.includes("drop-shadow("),shownTier===4);
        }
      }
    }
  }
  assert.equal(ids.size,50);
});
