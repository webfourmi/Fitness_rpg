const assert = require("node:assert/strict");
const test = require("node:test");
const boot = require("./camp-fixture.cjs");
const boss = { type:"program-boss", programId:"tour-mage", weekNumber:4, xp:100 };
function setup(records) {
  const app=boot(records,"2026-12-12",["camp-astral"]);
  app.window.setTimeout=()=>{};
  app.window.FitnessRpgRender={queueWorkoutSummary:value=>app.summary=value};
  app.programs.showMessage=value=>app.message=value;
  app.camp.resolveOvernight();
  const p=app.state.getProfile();
  const r=app.window.FitnessRpgAstral;
  const choose=id=>r.choose(p,id,p.camp.legends.revision);
  const win=()=>app.state.addTrainingEntry(boss,{campGold:20});
  const train=id=>app.state.addTrainingEntry({type:"custom-program",id,programId:"mine",xp:1});
  return Object.assign(app,{p,r,win,choose,train});
}

test("R06 • première victoire, nouveau passage et révision de semaine",()=>{
  const app=setup();
  const {p,state,programs,r}=app;
  for(const d of programs.getProgramDaysForWeek("tour-mage",4).filter(d=>!d.optional))
    state.addTrainingEntry({...boss,type:"program",dayNumber:d.day,xp:1,planningSource:"hero"},{campGold:10});
  assert.equal(programs.isProgramBossUnlocked("tour-mage",4),true);
  assert.equal(r.chest(p.camp),undefined);
  let draws=0;
  app.window.FitnessRpgRewards.drawChestFamiliarReward=()=>{draws++};
  function finish(mode){
    state.startProgramBossSession("tour-mage",4,mode);
    programs.getActiveProgramWorkout().exercises.forEach(({exerciseId},i)=>state.completeProgramSessionExercise(i+"-"+exerciseId));
    programs.finishProgramBossSession();
  }
  finish("indoor");
  assert.ok(app.summary.astralChest);
  assert.equal(r.chest(p.camp).status,"pending");
  const values=()=>JSON.stringify([p.totalXp,p.journal,p.badges,p.camp,state.getAllEntries()]);
  const before=values();
  finish("outdoor");
  assert.equal(app.message.title,"Mission rejouée");
  assert.ok(programs.startRepeatWeek("tour-mage",4));
  assert.equal(values(),before);
  assert.equal(draws,1);
});

test("R05 • choix atomique, refus de révision périmée, double clic et reçu non interchangeable",()=>{
  const {p,r,choose,state,win,camp}=setup();
  win();
  const before=JSON.stringify(p.camp);
  assert.equal(r.choose(p,"egg",p.camp.legends.revision+1),null);
  const save=state.saveProfile;
  state.saveProfile=()=>{throw Error("quota")};
  assert.throws(()=>choose("crown"),/quota/);
  assert.equal(JSON.stringify(p.camp),before);
  state.saveProfile=save;
  const receipt=choose("crown");
  assert.equal(choose("crown"),receipt);
  assert.equal(choose("finish"),null);
  assert.equal(p.camp.owned.filter(id=>id===r.crown).length,1);
  assert.equal(camp.getPurchaseDetails(r.crown),null);
  assert.ok(camp.hasValidSave(p.camp));
  for (const corrupt of [
    c=>c.legends.exchange.seals++,
    c=>r.chest(c).options.push("extra"),
    c=>delete c.claims[r.boss],
    c=>c.legends.pets={unknown:{}},
    c=>delete c.owned
  ]) {
    const copy=structuredClone(p.camp);
    corrupt(copy);
    assert.equal(camp.hasValidSave(copy),false);
  }
});

test("La reprise exige une victoire marquée, les anciens badges et la cape ne créent aucun coffre",()=>{
  const {p,r,win,camp}=setup();
  p.camp.owned.push(r.cape);
  assert.equal(r.won(p.camp),false);
  p.badges=["tour-mage-vaincu"];
  delete p.camp.legends.historyRead;
  camp.resolveOvernight();
  assert.ok(r.won(p.camp));
  assert.equal(r.chest(p.camp),undefined);
  assert.ok(r.customize(p,"pin","",p.camp.legends.revision));
  const fresh=setup();
  const entry=fresh.win();
  delete fresh.p.camp.legends.chests;
  fresh.camp.resolveOvernight();
  assert.equal(r.chest(fresh.p.camp).sourceId,entry.id);
  fresh.choose("finish");
  fresh.camp.resolveOvernight();
  assert.equal(r.chest(fresh.p.camp).status,"closed");
});

test("R07 à R09 • complément, planning et compagnon actif, reprise sur la cinquième séance",()=>{
  const {p,r,state,win,choose,train,records,window:w}=setup();
  // Le passage au niveau 2 pourrait aussi tirer Pyrolins avant l’éclosion.
  w.FitnessRpgData.pickRandomFamiliar=()=>({familiar:w.FitnessRpgRewards.getFamiliarById("familier-03")});
  p.familiars=["familier-01","familier-02"];
  p.activeFamiliarId="familier-01";
  win();choose("egg");
  state.completeProgramComplement("tour-mage",1,4);
  state.addTrainingEntry({type:"program",programId:"tour-mage",weekNumber:1,dayNumber:4,planningSource:"hero",xp:1},{campGold:5});
  state.addTrainingEntry({type:"exercise",xp:3});
  state.addTrainingEntry({type:"custom-program",xp:0});
  assert.equal(p.camp.legends.incubation,1);
  assert.equal(r.pet(p,"familier-01").sessions,2);
  p.activeFamiliarId="familier-02";
  for(const id of ["a","b","c","c"])train(id);
  assert.equal(p.camp.legends.incubation,4);
  const save=state.saveProfile;
  state.saveProfile=()=>{throw Error("quota")};
  assert.throws(()=>train("d"),/quota/);
  state.saveProfile=save;
  assert.equal(p.camp.legends.incubation,4);
  assert.ok(!p.familiars.includes(r.dragon));
  train("d");
  const again=setup(records);
  again.train("d");
  assert.equal(again.p.activeFamiliarId,"familier-02");
  assert.equal(again.p.camp.legends.incubation,5);
  assert.equal(again.p.familiars.filter(id=>id===r.dragon).length,1);
  assert.equal(r.pet(again.p,"familier-02").sessions,4);
  assert.equal(r.pet(again.p,"familier-01").sessions,2);
});

test("R09 • Pyrolins déjà gagné au niveau 2 reste unique après éclosion et relecture",()=>{
  const {p,r,win,choose,train,records,window:w}=setup();
  w.FitnessRpgData.pickRandomFamiliar=()=>({familiar:w.FitnessRpgRewards.getFamiliarById(r.dragon)});
  win();
  assert.equal(p.levelFamiliarRewards["2"].familiarId,r.dragon);
  choose("egg");
  for(let i=0;i<5;i++)train("oeuf-"+i);
  const again=setup(records);
  assert.equal(again.p.camp.legends.incubation,5);
  assert.equal(again.p.familiars.filter(item=>(item?.id || item)===r.dragon).length,1);
});

test("Le rang historique est conservé sans créer de séances fictives",()=>{
  const {p,r,camp}=setup();
  delete p.camp.legends.historyRead;
  p.familiarAffinity={[r.dragon]:50};
  camp.resolveOvernight();
  assert.equal(r.pet(p,r.dragon).rank,2);
  assert.equal(r.pet(p,r.dragon).sessions,0);
});

test("Les formes sont acquises à 10, 30, 75 séances et les reçus dépassent les 80 dernières",()=>{
  const {p,r,train,records}=setup();
  p.familiars=[r.dragon];
  p.activeFamiliarId=r.dragon;
  const set=(action,value)=>r.customize(p,action,value,p.camp.legends.revision);
  assert.equal(set("form","legend"),false);
  for(let i=1;i<=82;i++){
    train("s"+i);
    assert.equal(r.pet(p,r.dragon).rank,i<10?0:i<30?1:i<75?2:3);
  }
  assert.ok(set("form","legend"));
  assert.ok(set("name","<Drako>"));
  assert.equal(set("form","astral"),false);
  const again=setup(records);
  again.train("s1");
  const pet=r.pet(again.p,r.dragon);
  assert.equal(pet.sessions,82);
  assert.equal(pet.shown,3);
  assert.equal(pet.nickname,"Drako");
});

test("R06 • les deux véritables variantes du boss de marche partagent le même reçu de séance",()=>{
  const {p,state,programs,r}=setup();
  const finish=mode=>{
    const session=state.startProgramBossSession("marche-aventurier",4,mode);
    assert.equal(session.bossVariant,mode);
    programs.getActiveProgramWorkout().exercises.forEach(({exerciseId},i)=>state.completeProgramSessionExercise(i+"-"+exerciseId));
    programs.finishProgramBossSession();
  };
  finish("indoor");
  const values=()=>JSON.stringify([p.totalXp,p.journal,p.camp,state.getAllEntries()]);
  const before=values();
  finish("outdoor");
  assert.equal(values(),before);
  assert.equal(Object.keys(p.camp.legends.events).length,1);
  assert.equal(r.chest(p.camp),undefined);
});
