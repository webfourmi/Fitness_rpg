// R17. Même moteur de test pour deux répertoires Git. Aucun profil réel.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const assert=require("node:assert/strict");
const reference=process.argv[2];
assert.ok(reference,"Indiquer le répertoire de la V7.2.0 comme premier argument.");
function load(dir){
  const window={addEventListener(){},setTimeout(){}},records=new Map();
  const localStorage={getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)};
  const document={readyState:"loading",addEventListener(){},querySelector:()=>null};
  const ctx=vm.createContext({window,document,localStorage,console,structuredClone});
  const html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
  for(const [,file] of html.matchAll(/<script src="(?:\.\/)?(app[-\w]*\.js)\?/g)){
    if(!/^app(?:-(?:config|data|dragon-(?:exercises|program)|program-.*|rewards|state|camp(?!-(?:storage|manifest|pack|offline)).*|progress|programs))?\.js$/.test(file))continue;
    vm.runInContext(fs.readFileSync(path.join(dir,file),"utf8"),ctx,{filename:file});
  }
  window.FitnessRpgApp.applyDataUpdates();
  window.FitnessRpgPrograms.showMessage=()=>{};
  window.FitnessRpgState.todayKey=()=>"2026-12-13";
  window.FitnessRpgRewards.drawChestFamiliarReward=()=>null;
  window.FitnessRpgData.pickRandomFamiliar=()=>null;
  return {window,records};
}
function run(dir){
  const {window:w,records}=load(dir),s=w.FitnessRpgState,a=w.FitnessRpgPrograms;
  const trace=[],counts={programs:0,days:0,bosses:0,essential:0,optional:0,dragonBosses:0};
  for(const {id} of w.FitnessRpgConfig.programs){
    const dragon=id.startsWith("dragon-");
    records.clear();
    const p=s.createDefaultProfile({name:"Alix",gender:"femme"});
    s.setProfile(p);w.FitnessRpgCamp.resolveOvernight();
    counts.programs++;
    for(const {week} of a.getProgramWeeks(id)){
      const boss=a.getProgramBoss(id,week);
      function finish(day){
        const label=id+" / "+week+" / "+(day?.day || "boss");
        if(day)s.startProgramSession(id,day.day,week);
        else s.startProgramBossSession(id,week,dragon?"standing":"indoor");
        const exercises=a.getActiveProgramWorkout()?.exercises;
        assert.ok(exercises?.length,label);
        exercises.forEach((e,i)=>s.completeProgramSessionExercise(i+"-"+e.exerciseId));
        const xp=p.totalXp,gold=p.camp.gold;
        a.finishProgramSession();
        assert.equal(s.getActiveProgramSession(),null,label);
        const row={label,xp:p.totalXp-xp,gold:p.camp.gold-gold,badges:[...p.badges],
          journal:p.journal.map(j=>[j.type,j.title,j.xp,j.gold]),entryCount:s.getAllEntries().length,
          steps:exercises.map(e=>[e.exerciseId,e.amount,e.unit]),open:boss?a.isProgramBossUnlocked(id,week):null};
        if(dragon && day && day.day<=3) assert.equal(row.open,day.day===3,label);
        trace.push(row);
      }
      for(const day of a.getProgramDaysForWeek(id,week)){
        counts.days++;
        if(dragon)counts[day.optional?"optional":"essential"]++;
        finish(day);
      }
      if(boss){
        assert.ok(a.isProgramBossUnlocked(id,week),id);
        counts.bosses++;
        if(dragon)counts.dragonBosses++;
        finish(null);
      }
    }
    assert.ok(a.getProgramProgressDetails(id).campaignComplete,id);
  }
  console.log(w.FitnessRpgConfig.version,counts);
  assert.deepEqual([counts.essential,counts.optional,counts.dragonBosses,counts.bosses],[72,48,24,84]);
  return structuredClone(trace);
}
const before=run(reference),after=run(path.resolve(__dirname,".."));
assert.equal(before.length,after.length);
for(const [i,row] of after.entries()){
  const old=before[i];
  if(row.label==="tour-mage / 4 / boss"){
    // V7.2.0 confondait la Cape étoilée déjà obtenue et une victoire facultative.
    assert.equal(old.xp,0);assert.ok(row.xp>0 && row.gold>=20);
    assert.deepEqual(row.steps,old.steps);
    console.log("Correction du Dragon Astral",old.xp,row.xp,old.gold,row.gold);
  }else assert.deepEqual(row,old,row.label);
}
console.log(after.length,"validations comparées");
