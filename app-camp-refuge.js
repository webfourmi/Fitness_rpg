/* Le Refuge partage les reçus de séance et la collection du jeu. L’aperçu reste hors sauvegarde. */
window.FitnessRpgCampRefuge = (() => {
  const rules=window.FitnessRpgAstral;
  const rewards=window.FitnessRpgRewards;
  const esc=text=>window.FitnessRpgRender.escapeHtml(String(text));
  const names=["Bébé","Jeune","Adulte","Légende","Astral"];
  const perPage=4;
  let selection=null, preview=null;
  const revealedEgg=new Set();
  const catalog=()=>rewards.getRewardFamiliars();
  const supports=id=>id===rules.dragon || /^familier-(0[1-9]|[12]\d|3[01])$/.test(id);
  const sprite=key=>window.FitnessRpgCampViews.sprite(key);
  function illustration(id,form){
    if(id===rules.dragon) return sprite(rules.forms[form]);
    if(!supports(id)) return "";
    const src=`assets/camp/refuge/${id}.webp`;
    const x=form*320;
    return `<svg class="refuge-art" aria-hidden="true" viewBox="${x} 0 320 320" preserveAspectRatio="xMidYMax meet">
      <image href="${src}" width="1280" height="320" style="clip-path:inset(0 ${960-x}px 0 ${x}px)"/></svg>`;
  }
  function label(item){
    const p=window.FitnessRpgState.getProfile();
    const pet=p?.camp?.legends?.pets?.[item.id];
    return pet?.nickname ? pet.nickname+" · "+item.name : item.name;
  }
  function badge(p,item){
    const pet=rules.pet(p,item.id);
    return `<span class="camp-avatar-familiar" role="img" aria-label="${esc(pet.nickname || item.name)}">${illustration(item.id,pet.shown)}</span>`;
  }
  function figure(p,id,shape=rules.pet(p,id).shown){
    return `<div class="${id===rules.dragon?"astral-dragon":"refuge-figure"}" data-shape="${rules.forms[shape]}">${illustration(id,shape)}</div>`;
  }
  function reset(p,id){
    const ids=new Set(rewards.getUnlockedFamiliarIds());
    const first=catalog().find(item=>ids.has(item.id))?.id;
    selection=[id,p?.activeFamiliarId,first].find(value=>ids.has(value)) || null;
    preview=null;
  }
  function choose(action,value,p,revision,source){
    if(revision!==p.camp.legends.revision || source!==selection){
      reset(p,selection);
      return "Le Refuge a changé. Vérifie ton choix.";
    }
    if(action==="pet-pick" || action==="pet-page"){
      if(!rewards.hasFamiliar(value)) return "Compagnon indisponible.";
      reset(p,value);
      return "";
    }
    if(action==="look"){
      if(value==="astral" && rewards.hasFamiliar(rules.dragon)) reset(p,rules.dragon);
      const index=rules.forms.indexOf(value);
      if(index>=0 && selection && (index<4 || (selection===rules.dragon && p.camp.legends.incubation===5))) preview=index;
      return "";
    }
    if(action==="activate" && value!==selection) return "Compagnon indisponible.";
    if(action==="form" && rules.forms[preview]!==value) return "Choisis une apparence.";
    if(!rules.customize(p,action,value,revision,selection)) return "Choix indisponible.";
    preview=null;
    return action==="activate"?"Compagnon actif mis à jour.":action==="form"?"Apparence adoptée.":"Prénom enregistré.";
  }
  function gallery(p,btn,items){
    const page=Math.floor(items.findIndex(item=>item.id===selection)/perPage);
    const pages=Math.ceil(items.length/perPage);
    const arrow=(direction,label,symbol)=>{
      const start=((page+direction+pages)%pages)*perPage;
      return btn("pet-page",items[start].id,symbol,`aria-label="${label}" class="refuge-arrow" ${pages<=1?"disabled":""}`);
    };
    const cells=items.slice(page*perPage,(page+1)*perPage).map(item=>{
      const active=item.id===p.activeFamiliarId;
      const pet=rules.pet(p,item.id);
      const title=pet.nickname || item.name;
      return btn("pet-pick",item.id,
        illustration(item.id,pet.shown)+`<span>${esc(title)}</span>${active?"<b>Actif</b>":""}`,
        `class="refuge-card" data-found="true" aria-pressed="${selection===item.id}" aria-label="${esc(item.name)} · ${active?"Actif":"Acquis"}"`);
    }).join("");
    return `<div class="refuge-gallery">
      <div class="astral-row">${arrow(-1,"Page précédente","‹")}<span>${items.length} compagnon${items.length===1?"":"s"} · Page ${page+1}/${pages}</span>${arrow(1,"Page suivante","›")}</div>
      <div class="refuge-grid">${cells}</div></div>`;
  }
  function scene(p,btn){
    const owned=new Set(rewards.getUnlockedFamiliarIds());
    const items=catalog().filter(item=>owned.has(item.id));
    const egg=p.camp.legends.incubation;
    // Un œuf déjà acquis reste visible, mais son occupant demeure secret jusqu’à l’éclosion.
    const incubating=egg!==undefined && egg<5;
    const eggProgress=incubating?`<p>Œuf astral · ${egg} / 5 séances</p><progress max="5" value="${egg}" aria-label="Incubation"></progress>`:"";
    if(!items.some(x=>x.id===selection)) reset(p);
    if(!items.length) return [incubating?`<div class="astral-egg">${sprite("egg")}</div>`:"",
      "<p>Aucun compagnon rencontré pour le moment.</p>"+eggProgress+btn("familiars","","Tous mes familiers")];
    const id=selection, item=rewards.getFamiliarById(id);
    const active=p.activeFamiliarId===id,isDragon=id===rules.dragon;
    const pet=rules.pet(p,id);
    const shape=preview ?? pet.shown;
    const available=shape<=pet.rank || (isDragon && shape===4 && egg===5);
    const next=rules.thresholds[pet.rank+1];
    const info=rewards.getFamiliarLevelInfo(id);
    const title=pet.nickname || item.name;
    const species=rewards.getFamiliarSpecies(id);
    const status=shape!==pet.shown?"Essayage":active?"À tes côtés":"Au Refuge";
    const reveal=isDragon && egg===5 && !revealedEgg.has(p.id);
    if(reveal) revealedEgg.add(p.id);
    const image=reveal?figure(p,id,shape).replace('class="astral-dragon"','class="astral-dragon reward-discovery"'):figure(p,id,shape);
    const forms=rules.forms.map((key,i)=>{
      if(i===4 && !(isDragon && egg===5)) return "";
      const locked=i===4?egg!==5:i>pet.rank;
      const note=locked?(i===4?"Œuf":i===0?"Coffre":rules.thresholds[i]+" séances"):i===pet.shown?"✓ Portée":"Acquise";
      return btn("look",key,illustration(id,i)+names[i]+`<small>${note}</small>`,`aria-pressed="${i===shape}"`);
    }).join("");
    const progress=`<div class="refuge-stats">
      <div class="astral-row"><b>♥ ${info.points} · ${esc(info.title)}</b><span>${pet.sessions} séance${pet.sessions===1?"":"s"}</span></div>
      <progress aria-label="Affinité du rang actuel" value="${info.progress}" max="100"></progress>
      <small>${next?names[pet.rank+1]+" à "+next+" séances":"Toutes les formes classiques acquises"} · Passif +${rewards.getFamiliarPassiveXp(info.level)} XP</small>
    </div>`;
    const remaining=rules.thresholds[shape]-pet.sessions;
    const adopt=available && shape!==pet.shown ? btn("form",rules.forms[shape],"Adopter la forme · "+names[shape],'class="astral-primary"')
      :!available ? `<small>${shape===4?"Fais éclore l’œuf astral.":"Encore "+remaining+" séance"+(remaining===1?"":"s")+" avec "+esc(title)+" pour cette forme."}</small>`:"";
    const actions=`${active?btn("visibility","",p.camp.showFamiliar?"Masquer sur le portrait":"Afficher sur le portrait"):
      btn("activate",id,"Voyager avec "+esc(title),'class="astral-primary"')}
      <details class="refuge-name"><summary>Prénom de ${esc(item.name)}</summary>
      <input aria-label="Prénom de ${esc(item.name)}" maxlength="48" value="${esc(pet.nickname)}" placeholder="${esc(item.name)}">
      ${btn("name","","Enregistrer")}<p>24 caractères maximum. Un champ vide rétablit le nom d’origine.</p></details>`;
    const incubation=eggProgress || (egg===5 && owned.has(rules.dragon)?
      (isDragon?"<p>Éclosion réussie · Forme astrale disponible</p>":btn("look","astral","Voir le compagnon astral")):"");
    return [image,`<div class="refuge-title" data-refuge-id="${id}"><strong>${esc(title)}</strong><span>${status}</span>
      <small>${pet.nickname?esc(item.name)+" · ":""}${esc(species)}</small></div>
      ${progress}<div class="astral-options forms">${forms}</div>${adopt}${incubation}
      ${gallery(p,btn,items)}${actions}
      <details><summary>Affinité et bonus</summary>
      <p>Le compagnon actif gagne de l’affinité même masqué. Son bonus s’applique à la première nouvelle séance guidée de programme du jour. Il passe à +2 XP à 50 points puis +3 XP à 100 points.</p>
      <p>Pour ses formes, chaque nouvelle séance complète compte une fois, boss et compléments guidés compris. Changer d’apparence conserve les bonus.</p></details>
      ${btn("familiars","","Tous mes familiers")}`];
  }
  return {label,reset,current:()=>selection,scene,choose,badge,figure,illustration,supports};
})();
