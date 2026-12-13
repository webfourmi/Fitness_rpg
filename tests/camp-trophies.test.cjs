const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const boot = require("./camp-fixture.cjs");
const key=(id,week)=>JSON.stringify(["boss",id,week]);
const astral=key("tour-mage",4), knight=key("rempart-heros",2);
function setup(records){
  const app=boot(records,"2026-12-13",["camp-astral","camp-trophies"],["dragon-exercises","dragon-program","camp-catalog"]);
  const {window:w,state,camp}=app, hall=w.FitnessRpgTrophies;
  camp.resolveOvernight();
  const p=state.getProfile();
  const pin=(value,revision=p.camp.legends.revision)=>w.FitnessRpgAstral.customize(p,"pin",value,revision);
  const find=k=>hall.victories(p).find(row=>row.key===k);
  return {...app,p,hall,pin,find};
}

test("E05 • tous les combats, images, objets, insignes et quatre revanches",()=>{
  const {p,window:w,hall,programs,camp}=setup();
  const rows=hall.victories(p);
  assert.equal(rows.length,84);
  assert.equal(new Set(rows.map(r=>r.art)).size,80);
  assert.equal(rows.filter(r=>!r.badge).length,28);
  assert.equal(rows.filter(r=>r.won).length,0);
  for(const program of w.FitnessRpgConfig.programs){
    for(const boss of programs.getProgramBosses(program.id)){
      const r=hall.catalog().get(key(program.id,boss.week));
      assert.equal(r.boss,boss);
      assert.equal(r.tier,w.FitnessRpgConfig.getProgramTier(program));
      assert.ok(fs.existsSync(path.join(__dirname,"..",r.art)));
      if(boss.badgeId){
        assert.equal(r.badge.id,boss.badgeId);
        assert.ok(fs.existsSync(path.join(__dirname,"..",w.FitnessRpgProgress.getBadgeImagePath(r.badge))));
      }
      for(const item of [...r.prizes,...r.pieces]) assert.ok(camp.getItem(item),item);
    }
  }
  p.badges=["forge-maitre"];
  p.camp.claims[key("epreuves-forge",1)]=true;
  const forge=hall.victories(p).filter(r=>r.id==="epreuves-forge");
  assert.equal(forge.filter(r=>r.won).length,1);
  assert.equal(forge[0].art,forge[1].art);
});

test("E05 • reprise du Chevalier et campagne sans Dragon Astral, sans second gain",()=>{
  const {hall,find,camp,p,state,window:w}=setup();
  p.camp.trophiesMigrated=false;
  p.camp.claims['["campaign","tour-mage"]']=true;
  p.badges=["rempart-chevalier"];
  camp.resolveOvernight();
  const before=JSON.stringify(p);
  for(let n=0;n<2;n++){
    assert.ok(find(knight).won);
    assert.equal(find(knight).date,null);
    assert.ok(find(astral).complete);
    assert.equal(find(astral).won,false);
    assert.equal(w.FitnessRpgAstral.chest(p.camp),undefined);
    assert.ok(p.camp.owned.includes("trophy-rampart-knight"));
    assert.ok(p.camp.owned.includes("trophy-astral-dragon"));
    assert.equal(hall.toggle(p,astral),null);
    assert.equal(state.getAllEntries().length,0);
  }
  assert.equal(JSON.stringify(p),before);
});

test("E05 • première date attestée, titre historique, variantes et semaines absentes",()=>{
  const {p,find}=setup();
  const e={programId:"tour-mage",type:"program-boss",title:"Semaine 4 · Le Dragon Astral"};
  p.completedByDate={archive:[{...e,date:"2026-02-31"},{...e,date:"2026-12-12",weekNumber:4},
    {...e,date:"2026-09-10",bossVariant:"outdoor"},{...e,type:"program",date:"2025-01-01"},
    {...e,title:"inconnu",date:"2025-01-01"},{...e,weekNumber:2,badgeId:"tour-mage-vaincu"}]};
  assert.equal(find(astral).date,"2026-09-10");
  assert.equal(find(key("tour-mage",1)).won,false);
  assert.equal(find(key("tour-mage",2)).won,false);
});

test("E05 • trois épingles, import invalide, relecture, quota et révision",()=>{
  const {records,p,hall,pin,camp,state,backup}=setup();
  const keys=[astral,knight,key("dragon-apprenti",8),key("epreuves-forge",2)];
  for(const k of keys) p.camp.claims[k]=true;
  assert.ok(pin(""));
  assert.ok(pin(knight));
  assert.ok(pin(keys[2]));
  assert.equal(pin(keys[3]),false);
  assert.equal(pin(astral,-1),false);
  assert.ok(hall.verifiedPins(p));
  assert.deepEqual(Array.from(setup(records).p.camp.legends.showcase),keys.slice(0,3));
  for(const bad of [[astral,astral],keys,["inconnu"],"tour-mage"]){
    const c=structuredClone(p.camp);c.legends.showcase=bad;
    assert.equal(camp.hasValidSave(c),false);
  }
  const invalid=structuredClone(p);
  invalid.camp.legends.showcase=[key("tour-mage",3)];
  const errors=[];backup.validateProfile(invalid,errors);
  assert.match(errors.join(" "),/statue/);
  const before=JSON.stringify(p),save=state.saveProfile;
  state.saveProfile=()=>{throw Error("Quota")};
  assert.throws(()=>pin(knight),/Quota/);
  assert.equal(JSON.stringify(p),before);
  state.saveProfile=save;
  assert.ok(pin(knight));assert.ok(pin(keys[3]));
  assert.deepEqual(Array.from(p.camp.legends.showcase),[astral,keys[2],keys[3]]);
});

test("E05 • réinitialisation avec et sans preuve durable de la victoire",()=>{
  const {state,p,pin,find,hall}=setup();
  const id="epreuves-forge";
  p.completedByDate={"2026-12-12":[1,2].map(weekNumber=>({type:"program-boss",date:"2026-12-12",weekNumber,programId:id}))};
  p.camp.claims[key(id,1)]=true;
  assert.ok(pin(key(id,1)));assert.ok(pin(key(id,2)));
  state.resetProgramProgress(id);
  assert.ok(hall.verifiedPins(p));
  assert.equal(find(key(id,1)).pinned,true);
  assert.equal(find(key(id,2)).pinned,false);
  assert.equal(find(key(id,1)).date,null);
});

test("E05 • trois étapes du Dragon, titres et ceintures indépendants",()=>{
  const {p,hall}=setup();
  p.camp.owned.push("trophy-campaign-dragon-disciple","belt-dragon-disciple");
  const rows=hall.victories(p).filter(r=>r.id.startsWith("dragon-") && r.week===8);
  assert.equal(rows.length,3);
  assert.deepEqual(Array.from(rows,r=>r.complete),[false,true,false]);
  for(const r of rows){
    assert.equal(r.won,false);
    assert.deepEqual(Array.from(r.prizes),["trophy-campaign-"+r.id,"belt-"+r.id]);
  }
});
