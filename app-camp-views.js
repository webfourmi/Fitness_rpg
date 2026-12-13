/* Scènes du Dragon Astral. Le vestiaire, les gains et les portraits restent ceux du jeu. */
window.FitnessRpgCampViews = (() => {
  const rules = window.FitnessRpgAstral;
  const camp = () => window.FitnessRpgCamp;
  const state = () => window.FitnessRpgState;
  const esc = text => window.FitnessRpgRender.escapeHtml(String(text));
  const forge = window.FitnessRpgCampForge;
  const shop = window.FitnessRpgCampShop;
  const places = {camp:"Camp",shop:"Boutique",chest:"Coffre",bag:"Tenue",trophy:"Trophées",pet:"Refuge"};
  const titles = {forge:"La Forge",shop:"La Boutique",camp:"Le Camp des Légendes",chest:"Le Coffre des récompenses",
    bag:"Le Vestiaire",trophy:"La Salle des trophées",pet:"Le Refuge des familiers"};
  const labels = {crown:"Diadème des constellations",finish:"Finition Constellation",egg:"Œuf astral"};
  const names = ["Bébé","Jeune","Adulte","Légende","Astral"];
  const areas = {
    pet:[29,8,563,592], young:[87,8,507,556], adult:[638,1,592,580],
    legend:[34,580,600,654], astral:[668,618,566,605], crown:[24,665,583,519],
    finish:[625,26,607,594], egg:[695,667,480,563]
  };
  const masks = {
    finish:"M625 114Q930 31 1232 115V620H625Z",
    crown:"M24 662H607V1018Q514 988 356 975L338 1180H287L275 975Q116 985 24 1018Z"
  };
  let view="camp", pick="finish", preview=false, selectedForm=null, notice="", owner=null;
  function reset(next) {
    shop.reset();
    owner=state().getProfile()?.id;
    view=Object.hasOwn(titles,next)?next:"camp";
    if(view==="forge") forge.reset(state().getProfile());
    pick="finish";preview=false;selectedForm=null;notice="";
  }
  function sprite(id,worn=false) {
    const source=["young","adult","legend","astral"].includes(id)?"assets/camp/dragons.webp":"assets/camp/astral.webp";
    const [x,y,w,h]=areas[id];
    const crop=worn?masks[id]:`M${x} ${y}h${w}v${h}h-${w}Z`;
    return `<svg viewBox="${areas[id].join(" ")}" overflow="hidden" aria-hidden="true"
        preserveAspectRatio="${worn?"none":"xMidYMax meet"}">
      <image href="${source}" width="1254" height="1254" style="clip-path:path('${crop}')"/>
    </svg>`;
  }
  function layers(profile,outfit,show) {
    const female=profile.gender==="femme";
    const slot=(id,coords,cls)=>{
      const [x,y,w,h,angle=0]=coords;
      return `<svg class="astral-layer ${cls}" viewBox="0 0 660 1024" aria-hidden="true">
        <g transform="rotate(${angle} ${x+w/2} ${y+h/2})">${sprite(id,true).replace("<svg ",`<svg x="${x}" y="${y}" width="${w}" height="${h}" `)}</g>
      </svg>`;
    };
    const stars=outfit.cape===rules.cape;
    const glow=stars && (show ?? profile.camp?.legends?.constellation);
    return (stars ?
      slot("finish",female?[28,196,583,610]:[14,148,618,662],"astral-back"+(glow?" lit":"")):"")
      + (outfit.head===rules.crown?slot("crown",female?[275,34,124,75,-5]:[278,9,121,67,-5],"astral-front"):"");
  }
  function smallDragon(profile) {
    return `<span class="camp-avatar-familiar">${sprite(rules.forms[rules.pet(profile,rules.dragon).shown])}</span>`;
  }
  function btn(action,value,label,attrs="") {
    return `<button type="button" data-astral="${action}" data-value="${esc(value)}" ${attrs}>${label}</button>`;
  }
  const go=(place,text)=>btn("view",place,text);
  function portrait(item) {
    return camp().avatar("Tenue du héros","","",null,item);
  }
  function dragon(profile,form) {
    const id=rules.forms[form ?? rules.pet(profile,rules.dragon).shown];
    return `<div class="astral-dragon" data-shape="${id}">${sprite(id)}</div>`;
  }
  function campScene(p,box) {
    const active=window.FitnessRpgRewards.getFamiliarById(p.activeFamiliarId);
    const pin=p.camp.legends.showcase?.length;
    const companion=active && p.camp.showFamiliar
      ? btn("view","pet",active.id===rules.dragon?dragon(p):`<img alt="" src="${esc(active.image)}">`,'class="astral-pet-link" aria-label="Ouvrir le Refuge"'):"";
    return [portrait()+companion+(pin?btn("view","trophy",'<img src="assets/badges/badge_dragonastral.webp" alt="Dragon Astral">','class="astral-pin"'):""),
      `<div class="astral-row"><strong>${esc(p.name)}</strong><span>${p.camp.gold} PO</span></div>
      <div class="astral-row">${btn("view","shop","Boutique",'class="astral-primary"')}${go("forge","La Forge")}</div>
      ${box?.status==="pending"?go("chest","Ouvrir le coffre du Dragon Astral"):
        box?go("chest","Revoir mon butin"):go("trophy","Découvrir le Dragon Astral")}`];
  }
  function chestScene(p,box) {
    if (!box) return ["",`<strong>Aucun coffre en attente</strong>
      <p>La première victoire contre le Dragon Astral en semaine 4 de la Tour du Mage ouvre ce coffre. Les anciennes victoires restent dans la salle des trophées.</p>
      ${go("trophy","Voir le trophée")}`];
    const chosen=box.chosenId;
    const id=chosen || pick;
    const icon=`<div class="astral-loot">${sprite(id)}</div>`;
    if (chosen) return [icon,`<strong>${labels[id]}</strong>
      <p>Butin obtenu · ${p.camp.legends.exchange.seals} sceau de collection</p>
      ${id==="egg"?go("pet","Suivre l’éclosion"):go("bag","Voir ma tenue")}`];
    const item=id==="crown"?camp().getItem(rules.crown):{...camp().getItem(rules.cape),constellation:true};
    const options=box.options.map(k=>btn("pick",k,sprite(k)+labels[k],`aria-pressed="${id===k}"`)).join("");
    const description=id==="egg"?"Après cinq nouvelles séances, Pyrolins pourra prendre sa forme astrale.":
      id==="finish"?"Un halo et des reflets lumineux pour la Cape étoilée.":"Un bijou à porter sur le front.";
    return [preview && id!=="egg"?portrait(item):icon,`
      <small>${p.camp.owned.includes(rules.cape)?"Cape étoilée déjà acquise":"Cape étoilée offerte à la fin de la campagne"} · Un seul choix</small>
      <div class="astral-options">${options}</div>
      <p>${description}</p>
      <div class="astral-row">${id!=="egg"?btn("preview","",preview?"Voir l’objet":"Essayer"):""}
      ${go("camp","Plus tard")}</div>
      ${btn("claim",id,"Confirmer · "+labels[id],'class="astral-primary"')}`];
  }
  function bagScene(p) {
    const l=p.camp.legends;
    const list=[rules.cape,rules.crown,"weight-traveler","emerald-cloak"].filter(id=>p.camp.owned.includes(id));
    const actions=list.map(id=>{
      const active=camp().isEquipped(id);
      return btn(active?"remove":"equip",id,(active?"Retirer · ":"Équiper · ")+esc(camp().getItem(id).name));
    });
    if (typeof l.constellation==="boolean") actions.push(btn("finish","",l.constellation?"Retirer la finition Constellation":"Appliquer la finition Constellation"));
    return [portrait(),`<strong>Ma tenue</strong>${actions.join("")}
      ${!list.length?"<p>Les équipements du Dragon apparaîtront ici.</p>":""}
      ${go("forge","Personnaliser à la Forge")}${btn("all","","Ouvrir tout le vestiaire")}`];
  }
  function trophyScene(p) {
    const won=rules.won(p.camp);
    const dates=state().getAllEntries().filter(e=>rules.sessionKey(e)===rules.boss)
      .map(e=>e.date).filter(camp().isDate).sort();
    const date=dates.length?dates[0].split("-").reverse().join("/"):"Date inconnue";
    return [`<img class="astral-statue${won?"":" locked"}" src="assets/badges/badge_dragonastral.webp" alt="Dragon Astral">`,
      `<div class="astral-row"><strong>Dragon Astral</strong><small>Tour du Mage · S4</small></div>
       <p>${won?"Victoire · "+date:"Termine les trois séances essentielles de la semaine 4 et bats le Dragon Astral."}</p>
       ${p.camp.owned.includes(rules.cape)?go("bag","Cape étoilée · Voir ma tenue"):""}
       ${won?btn("pin","",p.camp.legends.showcase?.length?"Retirer du camp":"Exposer au camp"):btn("program","","Voir la Tour du Mage")}
       ${btn("badges","","Tous mes badges")}`];
  }
  function refuge(p) {
    const owned=window.FitnessRpgRewards.hasFamiliar(rules.dragon);
    const pet=rules.pet(p,rules.dragon);
    const shape=selectedForm ?? pet.shown;
    const l=p.camp.legends;
    const egg=l.incubation;
    const next=rules.thresholds[pet.rank+1];
    const ready=shape<=pet.rank || (shape===4 && egg===5);
    const active=p.activeFamiliarId===rules.dragon;
    const affinity=p.familiarAffinity?.[rules.dragon];
    const cards=rules.forms.map((id,i)=>i===4 && egg===undefined?"":btn("look",id,
      sprite(id)+names[i]+(i>pet.rank && i<4?"<span>"+rules.thresholds[i]+"</span>":""),`aria-pressed="${i===shape}"`)).join("");
    return [egg!==undefined && !owned && selectedForm===null?`<div class="astral-egg">${sprite("egg")}</div>`:dragon(p,shape),
      `<div class="astral-row"><strong>${esc(pet.nickname || "Pyrolins")}</strong><small>${owned?pet.sessions+(pet.sessions===1?" séance":" séances")+" · ♥ "+esc(affinity?.points ?? affinity ?? 0):"Aperçu"}</small></div>
       ${egg!==undefined?`<p>${egg===5?"Éclosion réussie · Forme astrale disponible":"Œuf astral · "+egg+" / 5 séances"}</p><progress max="5" value="${egg}" aria-label="Incubation"></progress>`:""}
       <div class="astral-options forms">${cards}</div>
       ${owned?`<p>Pyrolins · ${next?"Prochaine forme à "+next+" séances":"Toutes les formes classiques débloquées"}</p>
         ${ready && shape!==pet.shown?btn("form",rules.forms[shape],"Adopter la forme · "+names[shape]):""}
         ${active?btn("visibility","",p.camp.showFamiliar?"Masquer sur le portrait":"Afficher sur le portrait"):btn("activate",rules.dragon,"Voyager avec Pyrolins")}
         <details><summary>Prénom de Pyrolins</summary><input aria-label="Prénom de Pyrolins" maxlength="24" value="${esc(pet.nickname)}" placeholder="Pyrolins">
         ${btn("name","","Enregistrer")}</details>`:"<p>Retrouve Pyrolins dans un coffre de familier ou fais éclore l’œuf astral.</p>"}
       ${btn("familiars","","Tous mes familiers")}`];
  }
  function html(p) {
    if(owner!==p.id) reset();
    const box=rules.chest(p.camp);
    const [image,body]=({forge:()=>forge.scene(p,btn),shop:()=>shop.scene(p,btn),camp:campScene,chest:chestScene,bag:bagScene,trophy:trophyScene,pet:refuge})[view](p,box);
    return `<section class="astral" data-place="${view}" data-collection="${view==="shop" && shop.showingSets()}" data-revision="${p.camp.legends.revision}">
      <div class="astral-stage"><h2 tabindex="-1">${view==="shop" && shop.showingSets()?"Les collections":titles[view]}</h2>${image}</div>
      <nav aria-label="Lieux du camp">${Object.entries(places).map(([id,label])=>
        btn("view",id,label+(id==="chest" && box?.status==="pending"?" •":""),id===view?'aria-current="page"':"")).join("")}</nav>
      <div class="astral-panel">${body}<div role="status">${esc(notice)}</div></div></section>`;
  }
  function handle(button) {
    const {astral:action,value}=button.dataset;
    const p=state().getProfile();
    if (!p) return;
    if (action==="later" || action==="open") {
      window.FitnessRpgRender.closeWorkoutSummaryOverlay();
      if(action==="open"){
        reset("chest");
        window.FitnessRpgNavigation.setPage("camp");
      }
      return;
    }
    if (action==="shop-back" && window.FitnessRpgNavigation.browserHistory.backToShelf()) return;
    const rev=Number(button.closest(".astral")?.dataset.revision);
    notice="";
    try {
      if (action==="view") reset(value);
      else if(action==="smith"){reset("forge");forge.reset(p,value);}
      else if(action.startsWith("forge-") && view==="forge") notice=forge.handle(action,value,p,rev);
      else if(action.startsWith("shop-") && view==="shop") notice=shop.handle(action,value,p,rev);
      else if(action==="all"){
        document.querySelector("#campContent .camp-equipment")?.scrollIntoView({block:"start"});
        return;
      } else if (action==="program") {
        window.FitnessRpgPrograms.openProgramDetail("tour-mage");return;
      } else if (["badges","familiars"].includes(action)) {
        window.FitnessRpgNavigation.openMobileDestination(action);return;
      } else if (action==="pick" && rules.chest(p.camp)?.options.includes(value)){
        pick=value;preview=false;
      } else if(action==="preview") preview=!preview;
      else if(action==="look" && rules.forms.includes(value)) selectedForm=rules.forms.indexOf(value);
      else if(action==="claim" && value===pick){
        const receipt=rules.choose(p,value,rev);
        notice=receipt?"Choix enregistré.":"Le coffre a changé. Vérifie ton choix.";
        preview=false;
      } else if(action==="equip" || action==="remove" || action==="visibility"){
        notice=action==="visibility"?camp().mutate(p.camp.showFamiliar?"familiar-hide":"familiar-show"):
          camp().mutate(action,value);
      } else {
        const input=action==="name"?button.closest("details").querySelector("input").value:value;
        notice=rules.customize(p,action,input,rev)?"Modification enregistrée.":"Choix indisponible.";
      }
    } catch {
      notice="Enregistrement impossible. Vérifie l’espace disponible et réessaie.";
    }
    camp().render();
    const root=document.querySelector("#campContent .astral");
    const focus=[...root.querySelectorAll("button")].find(b=>b.dataset.astral===action && b.dataset.value===value);
    if (action.startsWith("forge-")) {
      const field = root.querySelector('[data-astral="forge-dismiss"]') || focus ||
        root.querySelector('[data-astral="forge-apply"]') ||
        root.querySelector('[data-astral="forge-tier"][aria-pressed=true]') || root.querySelector("h2");
      field.focus({preventScroll:true});
      const visible = root.querySelector(".smith-confirm") || (notice && root.querySelector('[role="status"]')) || field;
      visible.scrollIntoView({block:"nearest"});
    } else (action!=="view" && focus || root.querySelector("h2")).focus({preventScroll:true});
    if (action==="shop-back") window.scrollTo({top:shop.listingScroll(),behavior:"instant"});
    if (["view","smith","claim","shop-mode","shop-try","shop-step","shop-page"].includes(action)) root.scrollIntoView({block:"start"});
  }
  function itemIcon(item){
    if (item.id===rules.crown) return sprite("crown");
    if (item.id===rules.cape) return sprite("finish");
    return "";
  }
  return { itemIcon,current:()=>view,reset,html,handle,layers,smallDragon };
})();
