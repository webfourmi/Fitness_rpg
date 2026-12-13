const assert=require("node:assert/strict");
const test=require("node:test");
const fs=require("node:fs");
const path=require("node:path");
const boot=require("./camp-fixture.cjs");
function setup(records){
  const app=boot(records,"2026-12-13",["camp-astral","camp-refuge","camp-shop","camp-views"],["camp-catalog"]);
  const {state,camp,window}=app, p=state.getProfile(), r=window.FitnessRpgAstral;
  camp.resolveOvernight();
  const rewards=window.FitnessRpgRewards;
  const change=(id,key,value)=>r.customize(p,key,value,p.camp.legends.revision,id);
  const train=id=>state.addTrainingEntry({type:"custom-program",id,programId:"mine",xp:1});
  return {...app,p,r,change,rewards,train,refuge:window.FitnessRpgCampRefuge};
}
test("E06 • les 31 familles ont 124 formes, plus une forme astrale",()=>{
  const {p,r,rewards,refuge,change,camp}=setup();
  const ids=rewards.getRewardFamiliars().map(item=>item.id);
  assert.equal(new Set(ids).size,31);
  p.familiars=ids;
  const images=new Set();
  for(const id of ids){
    assert.ok(refuge.supports(id));
    if(id!==r.dragon){
      const data=fs.readFileSync(path.join(__dirname,"../assets/camp/refuge/"+id+".webp"));
      assert.equal(data.toString("ascii",8,12),"WEBP");
      assert.equal(data.toString("ascii",12,16),"VP8X");
      assert.ok(data[20]&16,"transparence "+id);
      assert.equal(data.readUIntLE(24,3)+1,1280);
      assert.equal(data.readUIntLE(27,3)+1,320);
    }
    assert.ok(change(id,"name","Soleil"));
    assert.equal(change(id,"form","young"),false);
    p.camp.legends.pets[id].rank=3;
    for(const [index,key] of r.forms.slice(0,4).entries()){
      assert.ok(change(id,"form",key));
      assert.equal(r.pet(p,id).shown,index);
      images.add(refuge.illustration(id,index));
    }
    assert.equal(change(id,"form","astral"),false);
  }
  assert.equal(images.size,124);
  assert.ok(!images.has(refuge.illustration(r.dragon,4)));
  assert.ok(camp.hasValidSave(p.camp));
});
test("E06 • à 10, 30, 75 séances, déblocage individuel sans modifier l’affinité ni le passif",()=>{
  const {p,r,change,rewards,train,records,state}=setup();
  const a="familier-03",b="familier-31";
  p.familiars=[a,{id:b}];p.activeFamiliarId=a;
  p.familiarAffinity={[a]:49,[b]:6};
  p.camp.showFamiliar=false;
  for(let n=1;n<=75;n++){
    train("mine-"+n);
    const rank=n>=75?3:n>=30?2:n>=10?1:0;
    assert.equal(r.pet(p,a).rank,rank);
    if([9,29,74].includes(n))assert.equal(change(a,"form",r.forms[rank+1]),false);
    if([10,30,75].includes(n))assert.ok(change(a,"form",r.forms[rank]));
  }
  assert.ok(change(a,"name","Flamme"));
  assert.ok(change(b,"activate",b));
  train("mine-75");state.addTrainingEntry({type:"exercise",xp:3});
  train("new");
  assert.equal(p.camp.showFamiliar,false);
  assert.equal(rewards.getFamiliarPassiveXp(rewards.getFamiliarLevelInfo(a).level),1);
  assert.deepEqual(p.familiarAffinity,{[a]:49,[b]:6});
  const fresh=setup(records);
  assert.equal(fresh.p.activeFamiliarId,b);
  assert.ok(fresh.change(a,"activate",a));
  assert.deepEqual({...fresh.r.pet(fresh.p,a)},{sessions:75,rank:3,shown:3,nickname:"Flamme"});
  assert.equal(fresh.r.pet(fresh.p,b).sessions,1);
});
test("E06 • les prénoms sont nettoyés, réversibles et distincts, y compris les caractères Unicode",()=>{
  const {p,change,r,refuge}=setup();
  const a="familier-02",b="familier-16";
  p.familiars=[a,b];
  assert.ok(change(a,"name"," <Lune>\u0001 "));
  assert.equal(r.pet(p,a).nickname,"Lune");
  assert.ok(change(b,"name","🐾".repeat(26)));
  assert.equal(r.pet(p,b).nickname,"🐾".repeat(24));
  assert.ok(change(a,"name"," "));
  assert.equal(r.pet(p,a).nickname,"");
  assert.equal(refuge.label({id:a,name:"Hibou"}),"Hibou");
  assert.ok(!change("familier-10","name","Inconnu"));
  assert.ok(!change("familier-10","activate","familier-10"));
  assert.ok(!change("familier-10","form","pet"));
  assert.ok(!r.customize(p,"name","test",p.camp.legends.revision+1,b));
});
test("R05 • échec de sauvegarde et écran périmé, ni changement de compagnon ni changement de forme",()=>{
  const {state,p,change,rewards,refuge}=setup(),a="familier-05",b="familier-09";
  p.familiars=[a,b];p.activeFamiliarId=a;
  change(a,"name","Plume");
  p.camp.legends.pets[a].rank=2;
  const snapshot=JSON.stringify(p);
  refuge.reset(p,a);
  assert.match(refuge.choose("name","Test",p,p.camp.legends.revision,b),/changé/);
  state.saveProfile=()=>{throw Error("quota")};
  for(const op of [()=>change(b,"activate",b),()=>change(a,"form","young"),
    ()=>change(a,"name","Autre"),()=>rewards.setActiveFamiliar(b)]){
    assert.throws(op,/quota/);
    assert.equal(JSON.stringify(p),snapshot);
  }
});
test("R08 • migration d’un historique tronqué avec source répétée et ancienne affinité",()=>{
  const {p,camp,r}=setup(),a="familier-12",b="familier-15";
  p.familiars=[a,b];p.activeFamiliarId=b;
  p.familiarAffinity={[a]:{points:100},[b]:20};
  p.familiarAffinityHistory=[{familiarId:a,sourceSessionId:"s1"},{familiarId:a,sourceSessionId:"s2"}];
  p.completedByDate={"2026-11-30":["s1","s2","s3"].map(id=>({id,type:"program",programId:"tour-mage",weekNumber:1,dayNumber:1,xp:4}))};
  delete p.camp.legends.historyRead;
  camp.resolveOvernight();camp.resolveOvernight();
  assert.equal(r.pet(p,a).sessions,1);
  assert.equal(r.pet(p,a).rank,3);
  assert.equal(r.pet(p,b).sessions,0);
  assert.equal(r.pet(p,b).rank,1);
});
