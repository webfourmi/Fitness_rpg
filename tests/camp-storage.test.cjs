const assert = require("node:assert/strict");
const test = require("node:test");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const key = "fitnessRpgV5Profile";
const session = "fitnessRpgV54ActiveProgramSession";
const journal = "camp-legendes:import";
function legacy() {
  return {id:"hero-lot3",name:"Nora",totalXp:200,streak:3,unknown:["ok"],
    journal:[{title:"Marche"}],badges:["rat-caves-vaincu"],camp:{
      startedOn:"2026-07-14",gold:93,claims:{'["boss","tour-mage",4]':true},
      owned:["weight-traveler","boss-gear-12","dragon-clasp","trophy-astral-dragon"],
      equipped:{broche:"weight-traveler",head:"boss-gear-12"},
      heroTitle:"squats",protectedThrough:null,restedSinceWorkout:false,lastFreeze:null,
      months:{"2026-12":{bought:1,paidUsed:0,freeUsed:1}},extra:{untouched:1}
    }};
}
function seed() {
  return new Map([[key,JSON.stringify(legacy())],[session,JSON.stringify({programId:"tour-mage",weekNumber:4})],
    ["fitnessRpgV5Weights","[]"],["unrelated","untouched"]]);
}
function boot(records=seed(),fail=()=>false){
  const window={navigator:{locks:{request:(name,options,callback)=>callback({name})}},addEventListener(){}};
  const document={readyState:"loading",addEventListener(){}};
  const localStorage={
    get length(){return records.size},key:i=>[...records.keys()][i],
    getItem:k=>records.get(k)??null,
    setItem(k,v){if(fail(k,v))throw new Error("quota");records.set(k,v)},
    removeItem(k){records.delete(k)}
  };
  const ctx=vm.createContext({window,document,localStorage,console,structuredClone,Blob});
  for(const name of ["config","state","camp","backup","camp-storage"]){
    const filename="app-"+name+".js";
    vm.runInContext(fs.readFileSync(path.resolve(__dirname,"..",filename),"utf8"),ctx,{filename});
  }
  const {FitnessRpgCampStorage:storage,FitnessRpgState:state,FitnessRpgCamp:camp,FitnessRpgBackup:backup}=window;
  storage.start(()=>{});
  return {records,storage,state,camp,backup};
}
test("R02 • les bottes libèrent la broche, sans modifier la source, les gels ni les droits",()=>{
  const {storage,camp,records}=boot();
  const original=legacy();
  const converted=camp.convert(original.camp);
  assert.deepEqual(original,legacy());
  const raw=records.get(key);
  const loaded=storage.read();
  assert.equal(JSON.stringify(loaded.camp),JSON.stringify(converted));
  assert.equal(loaded.camp.equipped.feet,"weight-traveler");
  assert.equal(loaded.camp.equipped.broche,undefined);
  assert.equal(loaded.camp.legends.revision,0);
  assert.equal(JSON.parse(records.get(storage.archives()[0]))[key],raw);
  const expected=legacy();
  expected.camp.legends={schema:1,revision:0};
  expected.camp.equipped={head:"boss-gear-12",feet:"weight-traveler"};
  assert.deepEqual(JSON.parse(records.get(key)),expected);
  assert.deepEqual(JSON.parse(JSON.stringify(camp.convert(converted))),expected.camp);
});
test("R03 • deux cycles d’import/export sont stables, la séance en cours reste intacte",()=>{
  const {records,storage,backup}=boot();
  const initial=backup.buildBackup();
  const active=records.get(session);
  storage.read();
  const first=records.get(key);
  for(const candidate of [initial,backup.buildBackup(),backup.buildBackup()]){
    const checked=backup.validateBackupObject(candidate);
    assert.deepEqual([...checked.errors],[]);
    backup.applyRecordsTransaction(checked.records);
    assert.equal(records.get(key),first);
    assert.equal(records.get(session),active);
    assert.equal(records.get("unrelated"),"untouched");
    assert.equal(records.has(journal),false);
    assert.equal(storage.archives().length,1);
  }
});
test("R04 • une révision périmée ou un autre rédacteur ne peuvent écraser un achat",()=>{
  const {records,storage}=boot();
  const a=storage.read(),b=structuredClone(a);
  a.camp.gold-=35;a.camp.owned.push("moon-aura");storage.save(a);
  assert.equal(a.camp.legends.revision,1);
  assert.throws(()=>storage.save(b),/périmée/);
  const foreign=records.get(key)+" ";
  records.set(key,foreign);
  assert.throws(()=>storage.save(a),/changé/);
  assert.equal(records.get(key),foreign);
});
test("R05 • quota avant copie ou pendant conversion, aucun écrasement",()=>{
  for(const target of ["camp-legendes:avant:",key]){
    const {storage,records}=boot(seed(),name=>name.startsWith(target));
    assert.throws(()=>storage.read(),/quota/);
    for(const [name,value] of seed())assert.equal(records.get(name),value);
  }
});
test("R05 • commande refusée, ni coût ni reçu ni révision ne sont publiés",()=>{
  let full=false;
  const {storage,records,state,camp}=boot(seed(),k=>full&&k===key);
  state.loadProfile();
  camp.resolveOvernight();
  const previous=records.get(key);
  full=true;
  assert.match(camp.mutate("buy","moon-aura"),/échoué/);
  for(const field of ["forge","chests"]){
    const copy=structuredClone(state.profile);
    copy.camp.legends[field]={test:{status:"closed"}};
    copy.camp.gold-=30;
    assert.throws(()=>storage.save(copy),/quota/);
  }
  assert.equal(records.get(key),previous);
  assert.equal(JSON.stringify(state.profile.camp),JSON.stringify(JSON.parse(previous).camp));
  full=false;
  assert.match(camp.mutate("buy","moon-aura"),/rejoint/);
});
test("R05 • une clé en échec rétablit même les enregistrements déjà remplacés",()=>{
  let full=false;
  const {storage,records,backup}=boot(seed(),k=>full&&k===key);
  storage.read();
  const original=backup.collectRecords();
  const incoming={...original,[key]:original[key]+" ".repeat(120),[session]:'{"programId":"autre"}'};
  delete incoming.fitnessRpgV5Weights;
  full=true;
  assert.throws(()=>backup.applyRecordsTransaction(incoming),/quota/);
  assert.deepEqual(backup.collectRecords(),original);
  assert.equal(records.has(journal),false);
});
test("R05 • reprise après fermeture en plein import, sans toucher les autres applications",()=>{
  const records=seed();
  const previous=Object.fromEntries([...records].filter(([k])=>k.startsWith("fitnessRpg")));
  records.set(journal,JSON.stringify({version:1,previous}));
  records.set(key,"incomplet");records.set("fitnessRpgExtra","1");
  boot(records);
  assert.deepEqual(records,seed());
});
test("R10 • rejet avant écriture du format futur, des références inconnues et des blocs invalides",()=>{
  for(const change of [p=>p.camp.legends={schema:2,revision:0},p=>p.camp.owned.push("inconnu"),
      p=>p.camp.equipped.feet="inconnues",p=>p.camp.claims.fake=1,p=>p.camp.gold=-1,
      p=>p.camp.legends={schema:1,revision:1.5},p=>p.camp.legends=null]){
    const profile=legacy();change(profile);
    const records=seed();
    records.set(key,JSON.stringify(profile));
    const {storage,backup}=boot(records);
    const previous=new Map(records);
    assert.throws(()=>storage.read());
    assert.equal(backup.validateBackupObject(backup.buildBackup()).valid,false);
    assert.deepEqual(records,previous);
  }
});
test("R05 • une relecture incohérente remet les octets précédents en place",()=>{
  const records=seed();
  const {storage}=boot(records);
  const p=storage.read();
  const previous=records.get(key);
  const set=records.set.bind(records);
  let once=true;
  records.set=(name,value)=>{
    if(name===key && once){once=false;return set(name,"incomplet")}
    return set(name,value);
  };
  p.camp.gold--;
  assert.throws(()=>storage.save(p),/relecture/);
  assert.equal(records.get(key),previous);
  assert.equal(p.camp.legends.revision,0);
});
test("R10 • un minuteur illisible ne disparaît pas avant la conversion",()=>{
  const {storage,records}=boot();
  records.set("fitnessRpgV55ActiveTimer","{");
  const previous=new Map(records);
  assert.throws(()=>storage.read());
  assert.deepEqual(records,previous);
});
test("R15 • la protection de mise à jour couvre la conversion et est libérée après un échec",()=>{
  const flags=[];
  let full=false;
  const {storage}=boot(seed(),name=>{
    flags.push(storage.isWriting());
    return full && name===key;
  });
  const hero=storage.read();
  assert.ok(flags.length>=2);
  assert.ok(flags.every(Boolean));
  assert.equal(storage.isWriting(),false);
  full=true;
  assert.throws(()=>storage.save(hero),/quota/);
  assert.equal(storage.isWriting(),false);
  full=false;
  storage.save(hero);
  assert.ok(flags.every(Boolean));
  assert.equal(storage.isWriting(),false);
});
