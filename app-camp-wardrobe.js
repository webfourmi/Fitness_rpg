/* Vestiaire. Les emplacements absents d'une tenue sont volontairement vides. */
window.FitnessRpgWardrobe = (() => {
  const camp=window.FitnessRpgCamp, forge=window.FitnessRpgCampForge;
  const astral=window.FitnessRpgAstral, shop=window.FitnessRpgCampShop;
  const esc=text=>window.FitnessRpgRender.escapeHtml(String(text));
  const places=["1","2","3"];
  const record=obj=>obj && typeof obj==="object" && !Array.isArray(obj);
  const known=id=>typeof id==="string" && camp.getItem(id)?.id===id;
  const keys=obj=>Object.keys(obj);
  const clean=name=>[...name.replace(/[<>\u0000-\u001f]/g,"").trim()].slice(0,24).join("").trimEnd();
  const same=(a,b)=>a.length===b.length && a.every(id=>b.includes(id));
  function valid(c){
    const {outfits,favorites}=c.legends || {};
    if(favorites!==undefined){
      const owned=new Set(c.owned);
      if(!Array.isArray(favorites) || favorites.length>owned.size ||
        new Set(favorites).size!==favorites.length || !favorites.every(id=>owned.has(id))) return false;
    }
    if(outfits===undefined) return true;
    return record(outfits) && Object.entries(outfits).every(([place,s])=>{
      if(!places.includes(place) || !record(s) || typeof s.name!=="string" || !s.name || clean(s.name)!==s.name
        || !record(s.equipped) || !record(s.finishes) || typeof s.constellation!=="boolean"
        || (s.constellation && s.equipped.cape!==astral.cape)) return false;
      const ids=Object.values(s.equipped);
      return Object.entries(s.equipped).every(([slot,id])=>known(id) && camp.getItem(id).slot===slot)
        && same(keys(s.finishes),ids.filter(forge.compatible))
        && Object.values(s.finishes).every(f=>record(f) && Number.isInteger(f.shownTier) && f.shownTier>=1 && f.shownTier<=4
          && Number.isInteger(f.tint) && f.tint>=0 && f.tint<4);
    });
  }
  function capture(c,name){
    const equipped={...c.equipped}, finishes={};
    for(const id of Object.values(equipped).filter(forge.compatible)){
      const {shownTier,tint}=forge.read(c,id);
      finishes[id]={shownTier,tint};
    }
    return {name,equipped,finishes,constellation:equipped.cape===astral.cape && c.legends.constellation===true};
  }
  function missing(c,suit){
    return Object.values(suit.equipped).filter(id=>!c.owned.includes(id)
      || (id===astral.cape && suit.constellation && c.legends.constellation===undefined)
      || (forge.compatible(id) && forge.read(c,id).maxTier<suit.finishes[id].shownTier));
  }
  // Aucun droit de Forge n'est lu dans une tenue. Les rangs acquis restent ceux du profil.
  function command(p,request){
    const {profileId,revision,action,value,name}=request, current=p?.camp;
    if(!current || p!==window.FitnessRpgState.getProfile() || profileId!==p.id || revision!==current.legends.revision)
      return {error:"Le camp a changé. Vérifie ton choix."};
    const next=structuredClone(current), l=next.legends;
    let message;
    if(action==="star" || action==="unstar"){
      if(!current.owned.includes(value)) return {error:"Objet indisponible."};
      const favorites=new Set(l.favorites);
      if(action==="star") favorites.add(value);
      else favorites.delete(value);
      l.favorites=[...favorites];
      message=action==="star"?"Objet ajouté aux favoris.":"Objet retiré des favoris.";
    } else {
      if(!places.includes(value)) return {error:"Emplacement inconnu."};
      const suit=l.outfits?.[value];
      if(action==="save" || action==="rename"){
        const title=typeof name==="string"?clean(name):"";
        if(!title) return {error:"Donne un nom à ta tenue."};
        if(action==="rename" && !suit) return {error:"Tenue introuvable."};
        l.outfits ||= {};
        l.outfits[value]=action==="rename"?{...suit,name:title}:capture(current,title);
        message=title+(action==="rename"?" · Tenue renommée.":" · Tenue enregistrée.");
      } else if(action==="wear" && suit){
        if(!valid(current) || missing(current,suit).length) return {error:"Pièce ou finition indisponible. Tenue inchangée."};
        next.equipped={...suit.equipped};
        if(next.equipped.cape===astral.cape && l.constellation!==undefined) l.constellation=suit.constellation;
        for(const [id,f] of Object.entries(suit.finishes)){
          const old=forge.read(current,id);
          if(old.maxTier>1) l.forge[id]={...old,shownTier:f.shownTier,tint:f.tint};
        }
        message=suit.name+" · Tenue équipée.";
      } else return {error:"Tenue indisponible."};
    }
    if(!camp.hasValidSave(next)) return {error:"Modification refusée."};
    p.camp=next;
    try { window.FitnessRpgState.saveProfile(); }
    catch {
      p.camp=current;
      return {error:"Échec de sauvegarde. Aucun changement enregistré."};
    }
    return {message};
  }

  const size=6;
  let mode,slot,page,detail,drawer;
  function reset(view={}){
    mode=["items","favorites","outfits"].includes(view.mode)?view.mode:"items";
    slot=Object.hasOwn(camp.slots,view.slot)?view.slot:"";
    page=Number.isSafeInteger(view.page) && view.page>=0?view.page:0;
    drawer=!!view.drawer;
    detail=null;
  }
  reset();
  const snapshot=()=>({mode,slot,page,drawer,open:!!detail});
  function handle(button,p,revision){
    const {astral:action,value}=button.dataset;
    const owner=button.closest(".astral")?.dataset.bagOwner;
    if(owner!==String(p.id) || revision!==p.camp.legends.revision || detail && detail.revision!==revision){
      reset();
      return "Le camp a changé. Vérifie ton choix.";
    }
    const c=p.camp, suit=c.legends.outfits?.[value];
    const act=action.slice(4);
    if(act==="cancel") detail=null;
    if(act==="tab") reset({mode:value});
    if(act==="slot" && Object.hasOwn(camp.slots,value)){
      reset({slot:value,drawer:["broche","aura"].includes(value)});
    }
    if(act==="page" && Number.isSafeInteger(+value) && +value>=0) page=+value;
    if(act==="try" && c.owned.includes(value)) detail={kind:"item",value,revision};
    if(act==="edit" && places.includes(value)) detail={kind:"edit",value,revision};
    if(act==="preview" && places.includes(value) && suit) detail={kind:"outfit",value,revision};
    if(act==="equip" || act==="remove"){
      if(detail?.kind!=="item" || detail.value!==value || !c.owned.includes(value)) return "Objet indisponible.";
      const notice=camp.mutate(act,value);
      if(camp.isEquipped(value)===(act==="equip")) detail=null;
      return notice;
    }
    if(["save","rename","wear","star","unstar"].includes(act)){
      const kind=act==="wear"?"outfit":act==="save" || act==="rename"?"edit":"item";
      if(detail?.kind!==kind || detail.value!==value) return "Vérifie ton choix.";
      const name=button.closest(".astral-panel").querySelector("[data-bag-name]")?.value;
      const result=command(p,{profileId:p.id,revision,action:act,value,name});
      if(result.error && kind==="edit") detail.draft=name;
      if(!result.error){
        if(kind==="item") detail.revision=p.camp.legends.revision;
        else detail=null;
      }
      return result.error || result.message;
    }
    return "";
  }

  // Les objets historiques qui n'ont pas de planche reprennent le calque CSS du portrait.
  const parts={broche:"clasp",head:"headband",arm:"arm",outfit:"tunic",cape:"cloak",aura:"aura"};
  function illustration(c,id,finish){
    if(!id) return '<span class="bag-empty" aria-hidden="true">+</span>';
    const item=camp.getItem(id);
    const icon=shop.icon(item,finish) || window.FitnessRpgCampViews.itemIcon(item);
    if(icon) return id===astral.cape && c.legends.constellation?`<span class="bag-lit">${icon}</span>`:icon;
    if(id==="weight-traveler") return `<svg viewBox="815 797 187 402" overflow="hidden" aria-hidden="true">
      <image href="assets/equipements/tenue-dragon.webp" width="1254" height="1254" style="clip-path:inset(797px 252px 55px 815px)"/></svg>`;
    const mark=item.mark?`data-camp-ornament="${esc(item.mark)}" style="--ornament-color:${item.color}"`:"";
    const classes=[item.style,item.variant].filter(Boolean).map(s=>"camp-avatar--"+s).join(" ");
    return `<span class="bag-legacy ${classes}" style="--camp-${item.slot}-hue:${item.hue||0}deg" aria-hidden="true">
      <span class="camp-avatar-${parts[item.slot]}" ${mark}></span></span>`;
  }
  function slotButton(c,key,btn){
    const id=c.equipped[key], label=camp.slots[key];
    return btn("bag-slot",key,`<span class="bag-icon">${illustration(c,id)}</span>${label}`,
      `class="bag-slot" aria-pressed="${key===slot}" aria-label="${label} · ${id?esc(camp.getItem(id).name):"Vide"}"`);
  }
  function model(label,preview){
    return `<div class="bag-model">${camp.avatar(label || "Tenue du héros","","",null,preview)}
      <button type="button" class="bag-zoom" data-astral="bag-zoom" aria-label="Agrandir · ${label || "Tenue du héros"}"></button>
      ${label?`<span>${label}</span>`:""}</div>`;
  }
  function stage(c,btn){
    const side=slots=>`<div class="bag-side">${slots.map(k=>slotButton(c,k,btn)).join("")}</div>`;
    return side(["head","outfit","arm"])+model()+side(["cape","belt","feet"]);
  }
  function comparison(preview){
    return `<div class="bag-compare">${model("Actuelle")+model("Aperçu",preview)}</div>`;
  }
  function itemScene(c,btn,id,cancel){
    const item=camp.getItem(id),worn=camp.isEquipped(id);
    const favorite=c.legends.favorites?.includes(id);
    const previewOutfit={...c.equipped};
    if(worn) delete previewOutfit[item.slot];
    else previewOutfit[item.slot]=id;
    const old=camp.getItem(c.equipped[item.slot]);
    const caption=worn?"Sans cette pièce":old?"Remplace "+esc(old.name):"Emplacement libre";
    return [comparison({previewOutfit}),`<div class="bag-detail">
      <span class="bag-icon">${illustration(c,id)}</span>
      <div><strong>${esc(item.name)}</strong><p>${caption}</p></div>
      ${btn(favorite?"bag-unstar":"bag-star",id,favorite?"★":"☆",
        `class="bag-star" aria-label="${favorite?"Retirer des favoris":"Ajouter aux favoris"}" aria-pressed="${!!favorite}"`)}
      </div>
      <div class="astral-row">${cancel}${btn(worn?"bag-remove":"bag-equip",id,worn?"Retirer":"Équiper",'class="astral-primary"')}</div>
      ${forge.compatible(id)?btn("smith",id,"Personnaliser à la Forge"):""}
      <small>${esc(camp.itemOrigin(item))}</small>`];
  }
  function outfitScene(c,btn,suit,place,cancel){
    const absent=missing(c,suit);
    if(absent.length) return [stage(c,btn),`<strong>${esc(suit.name)}</strong>
      <p>Pièces ou finitions indisponibles · ${absent.map(id=>esc(camp.getItem(id).name)).join(", ")}</p>
      <p>La tenue actuelle reste équipée.</p>${cancel}`];
    const slots=keys(camp.slots);
    const count=keys(suit.equipped).length;
    const list=slots.map(k=>`<li>${camp.slots[k]} · ${esc(camp.getItem(suit.equipped[k])?.name || "Vide")}</li>`).join("");
    return [comparison({previewOutfit:suit.equipped,forgePreview:{finishes:suit.finishes},constellation:suit.constellation}),
      `<strong>${esc(suit.name)}</strong><p>${count} / 8 emplacements occupés.${count<8?" Les emplacements vides retireront les pièces correspondantes.":""}</p>
       <div class="astral-row">${cancel}${btn("bag-wear",place,"Porter cette tenue",'class="astral-primary"')}</div>
       <details><summary>Voir les huit emplacements</summary><ul>${list}</ul></details>`];
  }
  function editScene(c,btn,suit,place,cancel){
    return [stage(c,btn),`<strong>${suit?"Gérer la tenue":"Enregistrer la tenue portée"} · ${place}/3</strong>
      <label>Nom de la tenue<input type="text" data-bag-name maxlength="24" value="${esc(detail.draft ?? suit?.name ?? "Tenue "+place)}"></label>
      ${suit?btn("bag-rename",place,"Renommer sans changer les pièces"):""}
      <p>${suit?"Le remplacement écrasera les pièces et finitions mémorisées dans cet emplacement.":"Les huit emplacements et leurs finitions seront mémorisés."}</p>
      ${btn("bag-save",place,suit?"Remplacer par la tenue portée":"Enregistrer",'class="astral-primary"')}${cancel}`];
  }
  function outfits(c,btn){
    return places.map(value=>{
      const suit=c.legends.outfits?.[value];
      return `<div class="bag-saved"><span>${value}</span><div><strong>${esc(suit?.name || "Place libre")}</strong>
       <p>${suit?keys(suit.equipped).length+" / 8 pièces":"Tenue à créer"}</p></div>
       ${suit?btn("bag-preview",value,"Essayer",'class="astral-primary"'):""}
       ${btn("bag-edit",value,suit?"Gérer":"Enregistrer")}</div>`;
    }).join("")+"<small>Ton titre et ton familier restent indépendants de tes tenues.</small>";
  }
  function grid(c,btn){
    const favorites=new Set(c.legends.favorites);
    const list=[...new Set(c.owned)].filter(id=>(!slot || camp.getItem(id).slot===slot) &&
      (mode!=="favorites" || favorites.has(id)));
    const priority=id=>camp.isEquipped(id)?2:favorites.has(id)?1:0;
    list.sort((a,b)=>priority(b)-priority(a));
    const total=Math.ceil(list.length/size);
    page=Math.max(0,Math.min(page,total-1));
    const title=slot?camp.slots[slot]:mode==="favorites"?"Favoris":"Inventaire";
    const heading=`<div class="astral-row bag-heading"><strong>${title} · ${list.length}</strong>
      ${slot?btn("bag-tab","items","Tout voir"):""}</div>`;
    if(!list.length) return heading+(mode==="favorites"?
      "<p>Choisis un objet, puis touche l’étoile pour le retrouver ici.</p>"+btn("bag-tab","items","Voir mes objets"):
      "<p>Les pièces achetées ou gagnées apparaîtront ici.</p>"+btn("view","shop","Découvrir la boutique"));
    const cards=list.slice(page*size,(page+1)*size).map(id=>{
      const item=camp.getItem(id),worn=camp.isEquipped(id);
      const note=(favorites.has(id)?"★ ":"")+(worn?"✓ Équipé":camp.slots[item.slot]);
      const rarity=window.FitnessRpgCollections.rarity(item);
      return btn("bag-try",id,`<span class="bag-icon">${illustration(c,id)}</span><span>${esc(item.name)}</span><b>${note}</b>`,
        `class="gear-card gear-r${rarity}" aria-label="${esc(item.name)} · ${note}"`);
    }).join("");
    const controls=total>1?`<div class="market-switch">
      ${btn("bag-page",String((page+total-1)%total),"‹",'aria-label="Page précédente"')}
      <span>Page ${page+1} / ${total}</span>${btn("bag-page",String((page+1)%total),"›",'aria-label="Page suivante"')}</div>`:"";
    return heading+`<div class="market-grid">${cards}</div>`+controls;
  }
  function scene(p,btn){
    const c=p.camp, l=c.legends;
    const cancel=btn("bag-cancel","","Annuler");
    if(detail && detail.revision!==l.revision) detail=null;
    const place=detail?.value, suit=l.outfits?.[place];
    if(detail?.kind==="item" && c.owned.includes(place)) return itemScene(c,btn,place,cancel);
    if(detail?.kind==="outfit" && suit) return outfitScene(c,btn,suit,place,cancel);
    if(detail?.kind==="edit") return editScene(c,btn,suit,place,cancel);
    const tabs=[["items","Objets"],["favorites","★ Favoris"],["outfits","Mes tenues"]].map(([key,title])=>
      btn("bag-tab",key,title,`aria-pressed="${mode===key}"`)).join("");
    const toggle=typeof l.constellation==="boolean"?btn("finish","",l.constellation?"Retirer la finition Constellation":"Appliquer la finition Constellation"):"";
    return [stage(c,btn),`<details class="bag-extras" ${drawer?"open":""}><summary>Accessoire et aura · ${Number(!!c.equipped.broche)+Number(!!c.equipped.aura)}/2</summary>
      <div class="astral-row">${slotButton(c,"broche",btn)}${slotButton(c,"aura",btn)}</div></details>
      <div class="bag-tabs">${tabs}</div>${mode==="outfits"?outfits(c,btn):grid(c,btn)}
      ${toggle}<div class="astral-row">${btn("bag-titles","","Titres")}${btn("view","pet","Familier")}${btn("view","forge","La Forge")}</div>
      ${btn("all","","Inventaire détaillé")}`];
  }
  return {valid,command,capture,missing,reset,snapshot,scene,handle};
})();
