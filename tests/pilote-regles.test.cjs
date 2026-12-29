const test=require('node:test');
const assert=require('node:assert/strict');
const d=require('../pilote/rules.js');
test('gain de campagne garanti, choix unique et aucun second paiement',()=>{
  const p=d.fresh();
  assert.equal(d.apply(p,'choose','egg'),p);
  const win=d.apply(p,'victory');
  assert.equal(win.gold,370);assert(win.owned.includes('stars'));
  for(const id of d.loot){
    const claim=d.apply(win,'choose',id);
    assert.equal(claim.prize,id);assert.equal(claim.gold,win.gold);
    for(const choice of d.loot) assert.equal(d.apply(claim,'choose',choice),claim);
    assert.equal(d.apply(claim,'victory'),claim);
  }
});
test('les évolutions persistent et l’œuf éclot après cinq séances',()=>{
  let p=d.apply(d.apply(d.fresh(),'victory'),'choose','egg');
  for(let i=0;i<76;i++){
    assert.equal(d.available(p,'astral'),i>=5);
    d.thresholds.forEach((v,j)=>assert.equal(d.available(p,d.stages[j]),i+10>=v));
    p=d.apply(p,'train');
  }
  assert.equal(d.apply(p,'pet','legend').pet,'legend');
});
test('achats, forge et retours gratuits',()=>{
  let p=d.fresh();
  for(const id of Object.keys(d.prices)){
    p=d.apply(p,'buy',id);assert.equal(d.apply(p,'buy',id),p);
  }
  assert.equal(d.apply(p,'upgrade',{tier:4,tint:0}),p);
  for(const t of [2,3]){
    p=d.apply(p,'upgrade',{tier:t,tint:2});assert.equal(d.apply(p,'upgrade',{tier:t,tint:2}),p);assert.equal(p.tint,2);
  }
  assert.throws(()=>d.apply(p,'upgrade',{tier:4,tint:0}),/Solde/);
  const q=d.apply(d.apply(p,'level',1),'finish',3);
  assert.equal(q.level,3);assert.equal(q.gold,p.gold);
});
test('profil réel isolé, double envoi, quota et données illisibles',()=>{
  const db=new Map([['fitnessRpgV5Profile','témoin']]);
  const storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
  const p=d.commit(storage,0,'buy','sun');
  assert.throws(()=>d.commit(storage,0,'buy','sun'),/ailleurs/);
  storage.setItem=()=>{throw Error('quota')};
  assert.throws(()=>d.commit(storage,1,'train'),/quota/);
  assert.deepEqual(d.read(storage),p);
  db.set(d.key,'{"gold":0}');
  assert.throws(()=>d.read(storage),/illisible/);
  assert.equal(db.get('fitnessRpgV5Profile'),'témoin');
});
