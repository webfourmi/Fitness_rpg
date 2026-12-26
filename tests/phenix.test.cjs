const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname,"..");
const plain = x => JSON.parse(JSON.stringify(x));
const id = "phenix-ardent";
function boot(){
  const records = new Map(), localStorage={getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,String(v)),removeItem:k=>records.delete(k)};
  const window={addEventListener(){},setTimeout(){},alert(){}};
  const document={readyState:"loading",addEventListener(){},querySelector:()=>null};
  const context=vm.createContext({window,document,localStorage,console,structuredClone,Intl,Blob});
  const load = n=>vm.runInContext(fs.readFileSync(path.join(root,"app-"+n+".js"),"utf8"),context,{filename:n});
  for(const n of ["config","data","dragon-exercises","dragon-program","program-forge-exercises","program-forge","program-champion-arenes"])load(n);
  const old=plain(window.FitnessRpgData.programDetails), oldExercises=plain(window.FitnessRpgData.exercises);
  for(const n of ["phenix-exercises","program-phenix","rewards","state","camp-catalog","camp","camp-astral","camp-trophies",
    "progress","render","programs","exercise-adaptation","goal-rules","sport","weight-planning","adaptive-coach","hero-planning","hero-dashboard","dragon-tools","personalization"])load(n);
  const state=window.FitnessRpgState, programs=window.FitnessRpgPrograms, hero=window.FitnessRpgHeroPlanning;
  state.setProfile(state.createDefaultProfile({name:"Phénix",goalId:"perte-poids"}));
  const sport=state.updateSportProfile({level:"advanced",preferredDuration:50,sessionsPerWeek:5,equipment:["mat","dumbbells","bench","kettlebell","pull-up-bar","treadmill"],
    trainingProfile:{activity:"regular",availableDays:["mon","tue","wed","thu","fri","sat","sun"]},personalization:{physicalLevel:"advanced",optionalCount:2}});
  hero.saveRecovery("ready");
  return {window,load,old,oldExercises,state,sport,programs,hero,p:window.FitnessRpgPersonalization};
}
test("programme et exercices additionnels, aucun doublon ni programme historique modifié",()=>{
  const {window:w,old,oldExercises,load,programs}=boot();
  const data=w.FitnessRpgData, config=w.FitnessRpgConfig;
  for(const [key,value] of Object.entries(old))assert.deepEqual(plain(data.programDetails[key]),value);
  assert.deepEqual(plain(data.exercises.slice(0,oldExercises.length)),oldExercises);
  load("phenix-exercises");load("program-phenix");
  assert.equal(config.programs.filter(p=>p.id===id).length,1);
  assert.equal(data.exercises.length,oldExercises.length+8);
  assert.equal(new Set(data.exercises.map(e=>e.id)).size,data.exercises.length);
  assert.equal(config.getProgramTier(config.getProgramById(id)),"advanced");
  assert.ok(config.getGoalById("perte-poids").programProgression.includes(id));
  assert.equal(programs.getProgramWeeks(id).length,4);
  const workouts=programs.getProgramWeeks(id).flatMap(w=>w.days).concat(programs.getProgramBosses(id).map(b=>b.variants.indoor));
  assert.equal(workouts.length,24);
  for(const day of workouts)for(const item of day.exercises){
    assert.ok(data.getExerciseById(item.exerciseId),item.exerciseId);
    assert.ok(w.FitnessRpgExerciseAdaptation.getMetadata(item.exerciseId),item.exerciseId);
    assert.ok(item.amount>0);
  }
  for(const e of data.exercises.filter(x=>x.id.startsWith("phenix_")))for(const image of Object.values(e.images))assert.ok(fs.existsSync(path.join(root,image)),image);
  assert.ok(workouts.some(d=>d.exercises.some(e=>e.exerciseId==="dragon_suitcase_carry")));
});
test("planning standard : 3 essentielles, 2 compléments, 2 repos ; boss après les 3 essentielles",()=>{
  const {programs,state}=boot();
  state.getProfile().planningMode="standard";
  state.setActiveProgramId(id);
  const plan=programs.getCombinedWeeklyPlan("perte-poids");
  assert.deepEqual(plain(plan.map(x=>x[3])),["active-program","program-optional","active-program","program-optional","active-program","rest","rest"]);
  for(const week of programs.getProgramWeeks(id)){
    assert.equal(week.days.filter(d=>!d.optional).length,3);
    assert.equal(week.days.filter(d=>d.optional).length,2);
  }
  assert.equal(programs.isProgramBossUnlocked(id,1),false);
  for(const i of [1,2,3]){
    state.addTrainingEntry({type:"program",programId:id,weekNumber:1,dayNumber:i,title:"Test"});
    if(i<3)assert.equal(programs.isProgramBossUnlocked(id,1),false);
  }
  assert.equal(programs.isProgramBossUnlocked(id,1),true);
});
test("profil avancé : programme proposé, séances compatibles et plafonnées au créneau",()=>{
  const {window:w,programs,hero,sport,p,state}=boot();
  assert.equal(hero.programFor("perte-poids",sport),id);
  assert.equal(hero.saveSettings("perte-poids",sport),true);
  for(const week of programs.getProgramWeeks(id))for(const day of week.days){
    const result=hero.adaptWorkout(id,programs.getProgramDay(id,day.day,week.week),{sport,weekNumber:week.week,planningSource:day.optional?"hero-optional":undefined});
    assert.ok(result.exercises.length,"week "+week.week+" day "+day.day);
    assert.ok(p.estimate(result.exercises)<=50.00001);
    if(day.day<=3)assert.ok(result.exercises.some(x=>x.exerciseId==="phenix_treadmill_walk"),"tapis "+week.week+"-"+day.day);
  }
  const slots=hero.sessionSlots(sport,{essentialCount:3,optionalCount:2,blocked:[1,6]});
  assert.equal(slots.essentials.length,3); assert.equal(slots.extras.length,2);
  assert.ok(![...slots.essentials,...slots.extras].some(x=>[1,6].includes(x)));
  assert.equal(w.FitnessRpgWeightPlanning.enduranceByActivity([{exerciseId:"phenix_treadmill_walk",amount:10,unit:"min"}]).walk,10);
  const old=state.getProfile().totalXp;
  assert.ok(w.FitnessRpgCamp.campaignTrophy(id));
  assert.equal(state.getProfile().totalXp,old);
});
test("personnalisation : les disponibilités, quotas et repos restent prioritaires, le boss non planifié",()=>{
  const {window:w,state,hero,sport}=boot();
  const keys=["2026-12-21","2026-12-22","2026-12-23","2026-12-24","2026-12-25","2026-12-26","2026-12-27"];
  state.getWeekKeys=()=>keys; state.todayKey=()=>keys[0];
  const actual=state.updateSportProfile({...sport,sessionsPerWeek:3,trainingProfile:{...sport.trainingProfile,availableDays:["mon","tue","wed","thu","fri"]},personalization:{...sport.personalization,optionalCount:2}});
  hero.saveSettings("perte-poids",actual);
  hero.saveRecovery("rest");
  const sum={},grid={},extras={};
  hero.render(sum,grid,extras,{});
  const cards=grid.innerHTML.split('<article class="planning-day-card').slice(1);
  assert.equal(cards.length,7);
  assert.match(cards[0],/Repos confirmé/);
  assert.ok(!cards[0].includes('data-hero-plan="day"'));
  assert.equal(cards.filter(s=>s.includes("Essentielle ·")).length,3);
  assert.ok(cards.slice(5).every(s=>!s.includes("Essentielle ·")&&!s.includes("Complément facultatif")));
  assert.match(sum.innerHTML,/Mission sans créneau imposé/);
  const optionalDays=[...extras.innerHTML.matchAll(/data-optional-date="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(optionalDays.length,1);
  assert.ok(![keys[0],keys[5],keys[6]].includes(optionalDays[0]));
  const restricted=state.updateSportProfile({...actual,equipment:[],trainingProfile:{...actual.trainingProfile,medicalRestriction:true}});
  const result=w.FitnessRpgPersonalization.adapt(id,w.FitnessRpgPrograms.getProgramDay(id,1,1),{sport:restricted,focus:"perte-poids"});
  assert.equal(result.exercises.length,0);
});
test("récompenses réelles : douze essentielles, quatre boss, médaillon et pas de double gain",()=>{
  const {state,programs,window:w}=boot();
  w.FitnessRpgRender.renderAll=()=>{};
  w.FitnessRpgRender.queueWorkoutSummary=()=>{};
  programs.showMessage=()=>{};
  state.setActiveProgramId(id);
  const finish = boss => {
    const workout=programs.getActiveProgramWorkout();
    assert.ok(workout);
    workout.exercises.forEach((e,i)=>state.completeProgramSessionExercise(i+"-"+e.exerciseId));
    if(boss)programs.finishProgramBossSession();else programs.finishProgramSession();
    assert.equal(state.getActiveProgramSession(),null);
  };
  state.startProgramSession(id,4,1);
  const expectedEndurance=w.FitnessRpgWeightPlanning.enduranceByActivity(programs.getActiveProgramWorkout().exercises).walk;
  finish(false);
  assert.equal(state.getProgramComplementCompletion(id,1,4).enduranceByActivity.walk,expectedEndurance);
  assert.equal(programs.isProgramBossUnlocked(id,1),false);
  for(let week=1;week<=4;week++){
    for(let day=1;day<=3;day++){state.startProgramSession(id,day,week);finish(false);}
    assert.ok(programs.isProgramBossUnlocked(id,week));
    state.startProgramBossSession(id,week,"indoor");finish(true);
  }
  assert.ok(programs.getProgramProgressDetails(id).campaignComplete);
  assert.ok(state.getProfile().camp.owned.includes("trophy-campaign-"+id));
  for(let n=1;n<=4;n++)assert.ok(state.getProfile().badges.includes("phenix-badge-"+n));
  const owned=w.FitnessRpgTrophies.victories(state.getProfile()).filter(r=>r.id===id);
  assert.equal(owned.filter(r=>r.won).length,4);
  assert.equal(new Set(owned.map(r=>r.art)).size,4);
  const before=state.getProfile().totalXp;
  state.startProgramBossSession(id,4,"indoor");finish(true);
  assert.equal(state.getProfile().totalXp,before);
});
test("un parcours déjà commencé reste sélectionné jusqu'au choix explicite du Phénix",()=>{
  const {state,hero,programs,sport,window:w}=boot();
  state.getProfile().planningMode="personalized";
  state.getProfile().heroPlanning={focus:"perte-poids",goalId:"perte-poids",programId:"champion-arenes"};
  state.addTrainingEntry({type:"program",programId:"champion-arenes",weekNumber:1,dayNumber:1,title:"Historique",xp:5});
  const journal=plain(state.getAllEntries()),xp=state.getProfile().totalXp;
  assert.equal(hero.programFor("perte-poids",sport),"champion-arenes");
  w.FitnessRpgRender.renderAll=()=>{};
  programs.chooseProgram(id);
  assert.equal(state.getProfile().heroPlanning.programId,id);
  assert.equal(state.getActiveProgramId(),id);
  assert.deepEqual(plain(state.getAllEntries()),journal);
  assert.equal(state.getProfile().totalXp,xp);
});
