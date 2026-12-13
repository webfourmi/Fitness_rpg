const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const boot = require("./camp-fixture.cjs");
function setup(records){
  const app=boot(records,"2026-12-13",["camp-astral","camp-shop","camp-views"],
    ["dragon-exercises","dragon-program","camp-catalog"]);
  app.camp.resolveOvernight();
  return {...app,p:app.state.getProfile(),catalog:app.window.FitnessRpgCollections,shop:app.window.FitnessRpgCampShop};
}
test("R12 • huit séries, 48 emplacements, conditions sportives et identifiants uniques",()=>{
  const {p,programs,catalog,camp}=setup();
  const ids=new Set();
  assert.equal(catalog.sets.length,8);
  const items=camp.shopCatalog(p);
  assert.equal(new Set(items.map(item=>item.id)).size,items.length);
  for(const set of catalog.sets){
    assert.ok(programs.getProgramBoss(set.program,2),set.program);
    assert.equal(new Set(set.pieces.map(piece=>piece.slot)).size,6);
    assert.equal(set.pieces.length,6);
    assert.equal(camp.getPurchaseDetails(set.aura.id),null);
    assert.equal(camp.getItem(set.aura.id).slot,"aura");
    for(const piece of set.pieces){
      for(const id of piece.ids){
        assert.ok(!ids.has(id),id);ids.add(id);
        const item=camp.getItem(id);
        assert.equal(item.slot,piece.slot);
        assert.ok(items.some(i=>i.id===id));
        assert.ok(camp.itemOrigin(item));
        if(piece.source==="shop") {
          const price=({"dragon-scales-arm":120,"emerald-cloak":100})[id]
            || {arm:75,feet:40,cape:150,outfit:100}[item.slot];
          assert.equal(item.price,price);
        } else {
          assert.equal(camp.getPurchaseDetails(id),null);
          p.camp.gold=9999;
          camp.mutate("buy",id);
          assert.equal(p.camp.gold,9999);
          assert.ok(!p.camp.owned.includes(id));
        }
      }
    }
  }
  assert.equal(ids.size,50); // Deux variantes de ceinture supplémentaires.
});

test("R11 • chaque série se complète et s’équipe une seule fois sans écraser les accessoires",()=>{
  const {catalog,camp,p,state,records}=setup();
  p.camp.gold=10000;
  p.camp.owned.push("dragon-clasp","emerald-cloak","moon-aura");
  p.camp.equipped={broche:"dragon-clasp",aura:"moon-aura"};
  for(const set of catalog.sets){
    const c=p.camp;
    c.claims[JSON.stringify(["boss",set.program,2])]=true;
    c.claims[JSON.stringify(["campaign",set.program])]=true;
    camp.resolveOvernight();
    assert.ok(!p.camp.owned.includes(set.aura.id));
    for(const piece of set.pieces){
      if(piece.source==="shop" && !p.camp.owned.includes(piece.ids[0])) camp.mutate("buy",piece.ids[0]);
    }
    assert.equal(catalog.progress(set,p.camp.owned),6);
    const gold=p.camp.gold;
    for(let i=0;i<2;i++){
      camp.mutate("equip-set",set.id);
      camp.resolveOvernight();
      for(const piece of set.pieces) assert.ok(piece.ids.includes(p.camp.equipped[piece.slot]));
      assert.equal(p.camp.equipped.aura,"moon-aura");
      assert.equal(p.camp.equipped.broche,"dragon-clasp");
      assert.equal(p.camp.owned.filter(id=>id===set.aura.id).length,1);
      assert.equal(p.camp.gold,gold);
    }
  }
  state.saveProfile();
  const restored=setup(records);
  assert.deepEqual(JSON.parse(JSON.stringify(restored.p.camp)),JSON.parse(JSON.stringify(p.camp)));
  assert.equal(p.totalXp,0);
});
test("R11 • chacune des trois ceintures valide une case et la ceinture déjà portée est préservée",()=>{
  const {p,camp,catalog}=setup();
  const set=catalog.sets[0];
  const belts=set.pieces.find(piece=>piece.slot==="belt").ids;
  for(const id of belts){
    const c=structuredClone(p.camp);
    c.owned=set.pieces.map(piece=>piece.slot==="belt"?id:piece.ids[0]);
    assert.equal(catalog.progress(set,c.owned),6);
    assert.equal(catalog.grant(c)[0],set.aura.id);
    assert.equal(catalog.grant(c).length,0);
  }
  p.camp.owned=set.pieces.flatMap(piece=>piece.ids);
  p.camp.equipped.belt=belts[2];
  camp.mutate("equip-set",set.id);
  assert.equal(p.camp.equipped.belt,belts[2]);
});
test("R05 • prix, révision, profil, quota et double achat",()=>{
  const {p,camp,state}=setup();
  p.camp.gold=120;
  const id="dragon-scales-arm";
  const quote={profileId:p.id,id,price:120,gold:120,revision:p.camp.legends.revision};
  const before=JSON.stringify(p.camp);
  for(const override of [{price:0},{profileId:"autre"},{gold:121},{revision:20},{id:"x"}]){
    assert.match(camp.mutate("buy",id,{...quote,...override}),/changé/);
    assert.equal(JSON.stringify(p.camp),before);
  }
  const save=state.saveProfile;
  state.saveProfile=()=>{throw new Error("quota")};
  assert.match(camp.mutate("buy",id,quote),/échoué/);
  assert.equal(JSON.stringify(p.camp),before);
  state.saveProfile=save;
  camp.mutate("buy",id,quote);camp.mutate("buy",id,quote);
  assert.equal(p.camp.gold,0);
  assert.equal(p.camp.owned.filter(key=>key===id).length,1);
  assert.equal(p.totalXp,0);
});
test("Un boss de semaine 2 accorde la coiffe, les autres semaines ne la donnent pas",()=>{
  const {p,state,records}=setup();
  const fight=weekNumber=>state.addTrainingEntry({type:"program-boss",programId:"dragon-apprenti",weekNumber,xp:100},{campGold:20});
  fight(1);
  assert.ok(!p.camp.owned.includes("set-jade-head"));
  fight(2);
  assert.ok(p.camp.owned.includes("set-jade-head"));
  assert.equal(setup(records).p.camp.owned.filter(id=>id==="set-jade-head").length,1);
});
test("R13 • chaque calque et son icône utilisent une planche existante et respectent les deux modèles",()=>{
  const {catalog,shop,camp,p}=setup();
  for(const [id,{piece,set}] of catalog.membership){
    const item=camp.getItem(id);
    assert.ok(shop.icon(item));
    if(item.slot==="aura") continue;
    const rect=shop.regions[set.index][catalog.slots.indexOf(piece.slot)];
    for(const gender of ["homme","femme"]){
      p.gender=gender;
      const html=camp.avatar("Test","","",null,item);
      assert.ok(html.includes('viewBox="'+rect.join(" ")+'"'));
      assert.ok(!html.includes("NaN"));
      for(const [,asset] of html.matchAll(/(?:src|href)="(assets\/[^"]+)"/g))
        assert.ok(fs.existsSync(path.resolve(__dirname,"..",asset)),asset);
    }
  }
});
test("Les trophées historiques établissent le droit à la ceinture sans recréer de paiement",()=>{
  const {p,camp}=setup();
  p.camp.owned.push("trophy-sylph-ribbon","trophy-forge-cape","trophy-trail-compass","trophy-campaign-archimage-corps");
  const before=JSON.stringify([p.camp.claims,p.camp.gold,p.totalXp,p.journal]);
  camp.resolveOvernight();
  for(const set of ["sylphe","braise","pins","lune"]) assert.ok(p.camp.owned.includes("set-"+set+"-belt"));
  assert.equal(JSON.stringify([p.camp.claims,p.camp.gold,p.totalXp,p.journal]),before);
  const invalid=structuredClone(p.camp);
  invalid.owned.push("aura-pins");
  assert.equal(camp.hasValidSave(invalid),false);
});
