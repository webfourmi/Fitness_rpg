/* Scènes du Dragon Astral. Le vestiaire, les gains et les portraits restent ceux du jeu. */
window.FitnessRpgCampViews = (() => {
  const rules = window.FitnessRpgAstral;
  const camp = () => window.FitnessRpgCamp;
  const state = () => window.FitnessRpgState;
  const esc = text => window.FitnessRpgRender.escapeHtml(String(text));
  const hall = window.FitnessRpgTrophies;
  const wardrobe = window.FitnessRpgWardrobe;
  const forge = window.FitnessRpgCampForge;
  const shop = window.FitnessRpgCampShop;
  const places = {camp:"Camp",shop:"Boutique",chest:"Coffre",bag:"Tenue",trophy:"Trophées",pet:"Refuge"};
  const titles = {forge:"La Forge",shop:"La Boutique",camp:"Le Camp des Légendes",chest:"Le Coffre des récompenses",
    bag:"Le Vestiaire",trophy:"La Salle des trophées",pet:"Le Refuge des familiers"};
  const labels = {crown:"Diadème des constellations",finish:"Finition Constellation",egg:"Œuf astral"};
  const refuge = window.FitnessRpgCampRefuge;
  const areas = {
    pet:[29,8,563,592], young:[87,8,507,556], adult:[638,1,592,580],
    legend:[34,580,600,654], astral:[668,618,566,605], crown:[24,665,583,519],
    finish:[625,26,607,594], egg:[695,667,480,563]
  };
  const masks = {
    finish:"M625 114Q930 31 1232 115V620H625Z",
    crown:"M24 662H607V1018Q514 988 356 975L338 1180H287L275 975Q116 985 24 1018Z"
  };
  let bagTrigger=null;
  let view="camp", pick="finish", preview=false, notice="", owner=null;
  function reset(next,petId) {
    bagTrigger=null;
    shop.reset();
    owner=state().getProfile()?.id;
    view=Object.hasOwn(titles,next)?next:"camp";
    if(view==="bag") wardrobe.reset();
    if(view==="trophy") hall.reset();
    if(view==="forge") forge.reset(state().getProfile());
    if(view==="pet") refuge.reset(state().getProfile(),petId);
    pick="finish";preview=false;notice="";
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
  function btn(action,value,label,attrs="") {
    return `<button type="button" data-astral="${action}" data-value="${esc(value)}" ${attrs}>${label}</button>`;
  }
  const go=(place,text)=>btn("view",place,text);
  function portrait(item) {
    return camp().avatar("Tenue du héros","","",null,item);
  }
  function campScene(p,box) {
    const active=window.FitnessRpgRewards.getFamiliarById(p.activeFamiliarId);
    const companion=active && p.camp.showFamiliar
      ? btn("view","pet",refuge.figure(p,active.id),'class="astral-pet-link" aria-label="Ouvrir le Refuge"'):"";
    return [portrait()+companion+hall.pins(p,btn),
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
  function html(p) {
    if(owner!==p.id) reset();
    const box=rules.chest(p.camp);
    const [image,body]=({forge:()=>forge.scene(p,btn),shop:()=>shop.scene(p,btn),camp:campScene,chest:chestScene,bag:()=>wardrobe.scene(p,btn),trophy:()=>hall.scene(p,btn),pet:()=>refuge.scene(p,btn)})[view](p,box);
    const status=`<div role="status" aria-live="off">${esc(notice)}</div>`;
    return `<section class="astral" data-place="${view}" data-collection="${view==="shop" && shop.showingSets()}" data-revision="${p.camp.legends.revision}" data-bag-owner="${esc(p.id)}">
      <h2 tabindex="-1">${view==="shop" && shop.showingSets()?"Les collections":titles[view]}</h2>
      <div class="astral-stage">${image}</div>
      <nav aria-label="Lieux du camp">${Object.entries(places).map(([id,label])=>
        btn("view",id,label+(id==="chest" && box?.status==="pending"?" •":""),id===view?'aria-current="page"':"")).join("")}</nav>
      <div class="astral-panel">${view==="bag"?status:""}${body}${view==="bag"?"":status}</div></section>`;
  }
  function reveal(root) {
    // Certains navigateurs mobiles ignorent la marge de défilement du cadre.
    const header = document.querySelector(".app-header");
    const align=()=>{
      const top = root.getBoundingClientRect().top + window.scrollY - (header?.getBoundingClientRect().bottom || 0) - 8;
      window.scrollTo({top:Math.max(0,top),behavior:"instant"});
    };
    align();
    // Après rotation, le navigateur peut encore rétablir son ancre de lecture.
    requestAnimationFrame(()=>{
      if (root.isConnected && root.getBoundingClientRect().top < (header?.getBoundingClientRect().bottom || 0)) align();
    });
  }
  function handle(button) {
    const fieldName=button.dataset.hall;
    const action=fieldName?"hall-"+fieldName:button.dataset.astral;
    const value=fieldName?button.value:button.dataset.value;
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
      if (action==="view") reset(value,view==="chest" && value==="pet"?rules.dragon:undefined);
      else if(action==="hall-open" && p.camp.legends.showcase?.includes(value)){
        reset("trophy");hall.reset({key:value});
      } else if(view==="trophy" && (action.startsWith("hall-") || action==="pin")){
        notice=hall.handle(action,value,p,rev,button.closest(".astral")?.dataset.bagOwner);
      }
      else if(view==="pet" && ["pet-pick","pet-page","look","form","name","activate"].includes(action)){
        const source=button.closest(".astral")?.querySelector("[data-refuge-id]")?.dataset.refugeId;
        const input=action==="name"?button.closest("details").querySelector("input").value:value;
        notice=refuge.choose(action,input,p,rev,source);
      }
      else if(view==="bag" && action==="bag-zoom"){
        const model=button.closest(".bag-model");
        const avatar=model.querySelector(".camp-avatar");
        window.FitnessRpgMedia.openImageOverlay(avatar.querySelector("img").src,button.getAttribute("aria-label"),avatar);
        return;
      } else if(view==="bag" && action==="bag-titles"){
        const titles=document.querySelector("#campTitles");
        if(titles){
          titles.open=true;
          titles.querySelector("summary").focus({preventScroll:true});
          titles.scrollIntoView({block:"center"});
        }
        return;
      } else if(view==="bag" && action.startsWith("bag-")){
        if (["bag-edit","bag-try","bag-preview"].includes(action)) bagTrigger={action,value};
        notice=wardrobe.handle(button,p,rev);
      }
      else if(action==="smith"){reset("forge");forge.reset(p,value);}
      else if(action.startsWith("forge-") && view==="forge") notice=forge.handle(action,value,p,rev);
      else if(action.startsWith("shop-") && view==="shop") notice=shop.handle(action,value,p,rev);
      else if(action==="all"){
        document.querySelector("#campContent .camp-equipment")?.scrollIntoView({block:"start"});
        return;
      } else if (action==="program") {
        const fight=hall.catalog().get(value);
        if(fight) window.FitnessRpgPrograms.openProgramDetail(fight.id,{weekNumber:fight.week});
        return;
      } else if (["badges","familiars"].includes(action)) {
        window.FitnessRpgNavigation.openMobileDestination(action);return;
      } else if (action==="pick" && rules.chest(p.camp)?.options.includes(value)){
        pick=value;preview=false;
      } else if(action==="preview") preview=!preview;
      else if(action==="claim" && value===pick){
        const receipt=rules.choose(p,value,rev);
        notice=receipt?"Choix enregistré.":"Le coffre a changé. Vérifie ton choix.";
        preview=false;
      } else if(action==="equip" || action==="remove" || action==="visibility"){
        notice=action==="visibility"?camp().mutate(p.camp.showFamiliar?"familiar-hide":"familiar-show"):
          camp().mutate(action,value);
      } else {
        notice=action==="finish" && rules.customize(p,action,value,rev)?"Modification enregistrée.":"Choix indisponible.";
      }
    } catch {
      notice="Enregistrement impossible. Vérifie l’espace disponible et réessaie.";
    }
    camp().render();
    // L’annonce persiste en dehors de la scène reconstruite à chaque action.
    const announcement=document.querySelector("#campAnnouncement");
    if (announcement) announcement.textContent=notice || "";
    const root=document.querySelector("#campContent .astral");
    const focus=[...root.querySelectorAll("button")].find(b=>b.dataset.astral===action && b.dataset.value===value);
    if (view==="trophy" && action!=="view"){
      const field=(fieldName && root.querySelector('[data-hall="'+fieldName+'"]')) || focus || root.querySelector(".hall-strip [aria-pressed=true]") || root.querySelector("h2");
      field.focus({preventScroll:true});
      if(notice) root.querySelector("[role=status]").scrollIntoView({block:"nearest"});
      else if(["hall-open","hall-step","hall-select","hall-dragon","hall-clear"].includes(action)) reveal(root);
      else field.scrollIntoView({block:"nearest"});
    } else if (view==="bag" && action.startsWith("bag-")) {
      const trigger=action==="bag-cancel" && bagTrigger && [...root.querySelectorAll("button")].find(b=>
        b.dataset.astral===bagTrigger.action && b.dataset.value===bagTrigger.value);
      const field=action==="bag-edit"?root.querySelector("[data-bag-name]"):trigger ||
        root.querySelector(".bag-detail .bag-star") || focus || root.querySelector('[data-astral="bag-cancel"]');
      (field || root.querySelector("h2")).focus({preventScroll:true});
      if(["bag-try","bag-preview","bag-equip","bag-remove","bag-wear"].includes(action)) reveal(root);
      else if(action==="bag-slot" || action==="bag-tab" || action==="bag-page") {
        (root.querySelector(".bag-tabs") || root).scrollIntoView({block:"nearest"});
      } else if(field) field.scrollIntoView({block:"nearest"});
    } else if (view==="pet" && action!=="view") {
      const field=action==="name"?root.querySelector(".refuge-name summary"):
        root.querySelector('.forms [aria-pressed="true"]');
      const direction=button.getAttribute("aria-label");
      const target=action==="pet-page"?[...root.querySelectorAll(".refuge-arrow")].find(el=>el.getAttribute("aria-label")===direction):
        action==="pet-pick"?root.querySelector('.refuge-card[aria-pressed="true"]'):field;
      (target || root.querySelector("h2")).focus({preventScroll:true});
      if(action==="pet-pick" || action==="look") reveal(root);
      else if(action==="pet-page") target?.scrollIntoView({block:"nearest"});
      else if(notice) root.querySelector("[role=status]")?.scrollIntoView({block:"nearest"});
    } else if (action==="shop-buy" || action==="shop-cancel") {
      const field=root.querySelector('[data-astral="shop-cancel"],[data-astral="shop-buy"]') || root.querySelector("h2");
      field.focus({preventScroll:true});
      field.scrollIntoView({block:"nearest"});
    } else if (action.startsWith("forge-")) {
      const field = root.querySelector('[data-astral="forge-dismiss"]') || focus ||
        root.querySelector('[data-astral="forge-apply"]') ||
        root.querySelector('[data-astral="forge-tier"][aria-pressed=true]') || root.querySelector("h2");
      field.focus({preventScroll:true});
      const visible = root.querySelector(".smith-confirm") || (notice && root.querySelector('[role="status"]')) || field;
      visible.scrollIntoView({block:"nearest"});
    } else (action!=="view" && focus || root.querySelector("h2")).focus({preventScroll:true});
    if (action==="shop-back") window.scrollTo({top:shop.listingScroll(),behavior:"instant"});
    if (["view","smith","claim","shop-mode","shop-try","shop-step","shop-page"].includes(action)) reveal(root);
  }
  function itemIcon(item){
    if (item.id===rules.crown) return sprite("crown");
    if (item.id===rules.cape) return sprite("finish");
    return "";
  }
  return { itemIcon,current:()=>view,reset,html,handle,layers,sprite };
})();
