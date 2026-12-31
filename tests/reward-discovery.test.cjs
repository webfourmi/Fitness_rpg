const assert=require("node:assert/strict");
const test=require("node:test");
const boot=require("./camp-fixture.cjs");
const key=(id,week)=>JSON.stringify(["boss",id,week]);
const btn=(a,v,html,attrs="")=>`<button data-astral="${a}" data-value='${v}' ${attrs}>${html}</button>`;
function setup(records){
  const app=boot(records,"2026-12-31",["camp-astral","camp-refuge","camp-shop","camp-trophies","camp-views","render"],["dragon-exercises","dragon-program","camp-catalog"]);
  const {window:w,camp,state}=app;camp.resolveOvernight();
  return {...app,p:state.getProfile(),hall:w.FitnessRpgTrophies,refuge:w.FitnessRpgCampRefuge,rewards:w.FitnessRpgRewards,shop:w.FitnessRpgCampShop};
}
test("Refuge vide : aucune identité ni image de familier, même avec un lien ancien",()=>{
  const {p,refuge,rewards}=setup();
  for(const id of rewards.getRewardFamiliars().map(x=>x.id)){
    refuge.reset(p,id);
    const html=refuge.scene(p,btn).join("");
    assert.match(html,/Aucun compagnon/);
    assert.ok(!html.includes(id));
    assert.doesNotMatch(html,/refuge-card|dragons\.webp|À trouver|Page suivante/);
  }
  p.camp.legends.incubation=2;
  const html=refuge.scene(p,btn).join("");
  assert.match(html,/Œuf astral · 2 \/ 5 séances/);
  assert.doesNotMatch(html,/Pyrolins|familier-08|refuge-card|dragons\.webp/);
});
test("Refuge partiel : sélection et pagination ne montrent que les compagnons acquis",()=>{
  const {p,refuge,rewards,state,records}=setup();
  const owned=["familier-03","familier-16"];
  p.familiars=owned;p.activeFamiliarId=owned[0];
  const before=JSON.stringify(p);
  refuge.reset(p,"familier-04");
  assert.equal(refuge.current(),owned[0]);
  const html=refuge.scene(p,btn).join("");
  assert.equal((html.match(/class="refuge-card"/g)||[]).length,2);
  assert.doesNotMatch(html,/31|À trouver|familier-04/);
  assert.match(refuge.choose("pet-pick","familier-04",p,p.camp.legends.revision,refuge.current()),/indisponible/);
  assert.equal(refuge.current(),owned[0]);
  assert.equal(JSON.stringify(p),before);
  state.saveProfile();
  const restored=setup(records);restored.refuge.reset(restored.p);
  assert.equal(restored.refuge.current(),owned[0]);
  assert.deepEqual(Array.from(restored.rewards.getUnlockedFamiliarIds()),owned);
});
test("Salle vide : pas de statue, de titre, de filtres révélateurs ou de récompense de programme",()=>{
  const {p,hall,camp}=setup();
  hall.reset({key:key("dragon-maitre",8),filter:"locked"});
  const [image,body]=hall.scene(p,btn);
  assert.equal(image,"");
  assert.match(body,/Aucun trophée/);
  assert.doesNotMatch(body,/hall-dragon|hall-select|statues\/|À découvrir|Dragon Astral|Sceau du Dragon/);
  assert.equal(camp.programTrophyHtml("dragon-maitre"),"");
});
test("Victoire acquise : seule sa statue est affichée et les filtres anciens restent sans fuite",()=>{
  const {p,hall,camp}=setup(),won=key("rempart-heros",2),unknown=key("tour-mage",4);
  p.camp.claims[won]=true;
  const before=JSON.stringify(p);
  hall.reset({key:unknown,id:"tour-mage",filter:"locked"});
  const rendered=hall.scene(p,btn).join("");
  assert.match(rendered,/Chevalier du Rempart/);
  assert.doesNotMatch(rendered,/Dragon Astral|À découvrir|Sceau du Dragon|hall-dragon|Fin de campagne/);
  assert.equal(hall.snapshot().key,won);
  hall.handle("hall-select",unknown,p,p.camp.legends.revision,p.id);
  assert.equal(hall.snapshot().key,won);
  assert.equal(hall.toggle(p,unknown),null);
  assert.equal(JSON.stringify(p),before);
  p.camp.owned.push("trophy-campaign-dragon-disciple","belt-dragon-disciple");
  hall.reset();
  assert.match(hall.scene(p,btn).join(""),/Anneau des Spires/);
  assert.match(camp.programTrophyHtml("dragon-disciple"),/Anneau des Spires/);
});
test("Boutique : un ancien lien vers un trophée non acquis ne révèle ni son nom ni son aperçu",()=>{
  const {p,shop,camp}=setup();
  shop.restore({item:"belt-dragon-maitre",fromSets:true,selected:"jade"});
  let html=shop.scene(p,btn).join("");
  assert.doesNotMatch(html,/belt-dragon-maitre|Ceinture du Dragon d’or|Ceinture du Dragon de bronze/);
  p.camp.owned.push("belt-dragon-maitre");
  shop.restore({item:"belt-dragon-maitre"});
  html=shop.scene(p,btn).join("");
  assert.match(html,/Ceinture du Dragon d’or/);
});
test("Le coffre fermé ne contient pas le nom ou l’image ; l’ouverture révèle sans compteur total",()=>{
  const {window:w,rewards}=setup();
  const familiar=rewards.getRewardFamiliars()[0],reward={success:true,familiar,isNew:true,unlockedCount:1,totalCount:31};
  const closed=w.FitnessRpgRender.renderChestRewardHtml(reward,false);
  assert.ok(!closed.includes(familiar.name));assert.ok(!closed.includes(familiar.image));
  const open=w.FitnessRpgRender.renderChestRewardHtml(reward,true);
  assert.ok(open.includes(familiar.name));assert.match(open,/reward-discovery/);
  assert.doesNotMatch(open,/1 \/ 31/);
  const level=w.FitnessRpgRender.renderLevelUpChestHtml({},familiar);
  assert.ok(!level.includes(familiar.name));assert.ok(!level.includes(familiar.image));
});
