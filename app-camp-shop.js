/* Le marchand et les tenues utilisent le portefeuille, le vestiaire et les portraits du jeu. */
window.FitnessRpgCampShop = (() => {
  const camp = window.FitnessRpgCamp;
  const catalog = window.FitnessRpgCollections;
  const esc = value => window.FitnessRpgRender.escapeHtml(String(value));
  const sheets = [
    ["assets/equipements/tenue-dragon.webp",1254,1254],
    ["assets/camp/collections-a.webp",1774,887],
    ["assets/camp/collections-b.webp",1536,1024]
  ];
  // Dans l'ordre des six emplacements du catalogue. Marges transparentes comprises.
  const regions = [
    [[130,70,405,162],[700,87,425,158],[155,316,374,449],[671,296,485,480],[238,800,184,388],[815,797,187,402]],
    [[25,74,296,110],[353,76,301,141],[687,13,224,266],[959,9,316,269],[1347,11,146,258],[1582,9,139,265]],
    [[22,361,300,124],[353,377,299,131],[686,301,229,271],[947,298,339,279],[1348,299,145,261],[1587,300,139,267]],
    [[20,658,305,108],[352,658,303,128],[687,594,228,281],[945,592,344,278],[1352,600,135,264],[1582,595,147,271]],
    [[22,50,262,127],[308,52,258,137],[601,13,199,234],[834,9,278,239],[1154,11,121,225],[1361,6,115,235]],
    [[22,287,262,139],[309,305,259,127],[599,260,204,239],[829,258,288,243],[1154,261,122,226],[1362,256,114,237]],
    [[23,548,262,132],[307,564,263,129],[598,511,205,241],[830,510,287,241],[1153,509,124,233],[1357,508,122,242]],
    [[23,827,261,109],[309,824,259,120],[593,765,214,248],[832,764,282,254],[1154,769,125,234],[1357,763,121,247]]
  ];
  const poses = {
    femme:{
      cape:[[28,196,583,610]],head:[[288,68,106,38,-5]],
      outfit:[[208,196,241,248]],belt:[[272,378,139,49,1]],
      arm:[[179,358,74,133,19],[410,356,71,134,-16]],
      feet:[[157,793,119,218,3,true],[351,793,137,218,-3]]
    },
    homme:{
      cape:[[14,148,618,662]],head:[[285,39,110,38,-5]],
      outfit:[[169,147,287,304]],belt:[[240,370,192,50]],
      arm:[[150,343,81,142,8],[413,336,81,147,-15]],
      feet:[[150,793,124,218,4,true],[345,793,146,218,-4]]
    }
  };
  // Masques relatifs dans le repère du vêtement, pour ne montrer que la face portée.
  const masks = {
    head:"0,0 100,0 100,76 65,67 50,100 35,67 0,76",
    belt:"0,30 28,30 40,0 60,0 72,30 100,30 100,100 0,100",
    outfit:"0,0 33,0 36,13 50,20 64,13 67,0 100,0 100,100 0,100",
    cape:"0,12 50,7 100,12 100,100 0,100",
    arm:"0,0 100,0 100,97 50,94 0,97",
    feet:"0,4 50,8 100,4 100,100 0,100"
  };
  const jadeMasks = {
    head:"0,69 15,53 39,46 51,0 64,46 85,53 100,69 100,80 62,68 51,100 40,68 0,80",
    belt:"0,37 28,27 38,0 66,0 74,27 100,37 100,86 72,76 62,100 35,100 26,76 0,86",
    outfit:"0,0 24,0 34,13 50,18 66,13 74,0 100,0 100,100 0,100"
  };
  function piece(item, placement, preview) {
    const {set} = catalog.membership.get(item.id);
    const slot = item.slot;
    const [url,width,height] = sheets[set.index===0?0:set.index<=3?1:2];
    const [sx,sy,sw,sh] = regions[set.index][catalog.slots.indexOf(slot)];
    const [x,y,w,h,angle=0,mirror=false] = placement || [0,0,sw,sh];
    const path = placement ? (set.index===0 && jadeMasks[slot]) || masks[slot] : "0,0 100,0 100,100 0,100";

    const tint = item.id==="set-jade-feet"?"hue-rotate(25deg) saturate(1.6) brightness(1.25)":item.id==="belt-dragon-apprenti"?"sepia(.7) saturate(1.7)":item.id==="belt-dragon-disciple"?"grayscale(1) brightness(1.3)":"none";
    const clip = path.split(" ").map(pair=>{
      const [a,b]=pair.split(",");
      return (sx+sw*a/100)+"px "+(sy+sh*b/100)+"px";
    }).join(",");
    const art = `<g style="filter:${tint}">
      <svg x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" overflow="hidden"
        viewBox="${sx} ${sy} ${sw} ${sh}" preserveAspectRatio="none">
        <image href="${url}" width="${width}" height="${height}" style="clip-path:polygon(${clip})"/>
      </svg></g>`;
    const styled=window.FitnessRpgCampForge?.decorate(item,art,w,h,preview) || art;
    const g=`<g transform="translate(${x+w/2} ${y+h/2}) rotate(${angle}) scale(${mirror?-1:1} 1)">${styled}</g>`;
    return placement?g:`<svg class="gear-art" aria-hidden="true" viewBox="0 0 ${sw} ${sh}">${g}</svg>`;
  }
  function icon(item,preview) {
    if(!catalog.membership.has(item.id)) return camp.classicArt(item,false,window.FitnessRpgState.getProfile()?.gender==="femme");
    return item.slot==="aura"?`<span aria-hidden="true" class="gear-orb" style="color:${item.color}">${item.sigil}</span>`:piece(item,null,preview);
  }
  function layers(outfit,female,preview) {
    const pose=poses[female?"femme":"homme"];
    const aura=catalog.membership.get(outfit.aura)?.set;
    let html=aura?`<span class="gear-halo" style="--shine:${aura.color}" aria-hidden="true">
      <i>${aura.sigil}</i><i>${aura.sigil}</i><i>${aura.sigil}</i></span>`:"";
    for(const slot of ["cape","feet","outfit","belt","arm","head"]) {
      const id=outfit[slot];
      if(!catalog.membership.has(id)) continue;
      const item=camp.getItem(id);
      html+=`<svg aria-hidden="true" class="astral-layer gear-${slot} ${slot==="cape"?"astral-back":"astral-front"}" viewBox="0 0 660 1024">
        ${pose[slot].map(rect=>piece(item,rect,preview)).join("")}</svg>`;
    }
    return html;
  }

  const availability={buy:"À acheter",owned:"Possédé",level:"Niveau requis",earn:"À gagner"};
  const labels={set:"Collection",slot:"Emplacement",rare:"Rareté",stock:"Disponibilité",budget:"Budget"};
  const filters={
    set:Object.fromEntries(catalog.sets.map(set=>[set.id,set.name])),slot:camp.slots,
    rare:{...catalog.rarityNames},stock:availability,budget:{yes:"À ma portée"}
  };
  let selected, page, chosen, quote, criteria, filtersOpen, acquired, scroll, fromSets;
  function reset(){
    selected=catalog.sets[0]; page=0; chosen=null; quote=null; criteria={};
    filtersOpen=false; acquired=false; scroll=0; fromSets=false;
  }
  reset();
  function stock(item,p) {
    if(p.camp.owned.includes(item.id)) return "owned";
    if(item.price===undefined) return "earn";
    return item.minLevel>camp.getLevel(p)?"level":"buy";
  }
  const visible=(item,p)=>!!item && (!camp.getTrophy(item.id) || p.camp.owned.includes(item.id));
  function matches(item,p) {
    return (!criteria.set || catalog.membership.get(item.id)?.set.id===criteria.set)
      && (!criteria.slot || item.slot===criteria.slot)
      && (!criteria.rare || String(catalog.rarity(item))===criteria.rare)
      && (!criteria.stock || stock(item,p)===criteria.stock)
      && (!criteria.budget || (stock(item,p)==="buy" && item.price<=p.camp.gold));
  }
  function picker(field,options,value,all=true){
    return `<select data-market-filter="${field}" aria-label="${labels[field]||"Série"}">
      ${all?`<option value="">${labels[field]}</option>`:""}
      ${Object.entries(options).map(([id,name])=>`<option value="${id}" ${value===id?"selected":""}>${esc(name)}</option>`).join("")}</select>`;
  }
  function card(item,p,btn){
    const status=stock(item,p);
    const label=status==="buy"?item.price+" PO":status==="level"?"Niv. "+item.minLevel:availability[status];
    const art=icon(item) || window.FitnessRpgCampViews.itemIcon(item)
      || `<span aria-hidden="true" class="gear-orb">${item.mark || ({head:"♛",outfit:"✥",broche:"◈",aura:"☀",cape:"❖"})[item.slot] || "✧"}</span>`;
    const short=({head:"Diadème",arm:"Brassards",feet:"Bottes",outfit:"Plastron",cape:"Cape",belt:"Ceinture"})[item.slot];
    const labelName=fromSets?(item.id==="trophy-rampart-knight"?"Bandeau":short):item.name;
    return btn("shop-try",item.id,`${art}<span>${esc(labelName)}</span><b>${label}</b>`,
      `class="gear-card gear-r${catalog.rarity(item)}" aria-label="Essayer · ${esc(item.name)} · ${label}"`);
  }
  function grid(items,p,btn){
    return `<div class="market-grid">${items.map(item=>card(item,p,btn)).join("")}</div>`;
  }
  function portrait(item) {
    return camp.avatar("Aperçu de la tenue","","",null,item);
  }
  function collection(p,btn){
    const {owned,equipped}=p.camp;
    const count=catalog.progress(selected,owned);
    const items=selected.pieces.map(({ids,slot})=>camp.getItem(ids.includes(equipped[slot])?equipped[slot]:ids.find(id=>owned.includes(id))||ids[0])).filter(item=>visible(item,p));
    const previewOutfit={...equipped,...Object.fromEntries(items.map(i=>[i.slot,i.id])),aura:selected.aura.id};
    const aura=selected.aura;
    return [portrait({previewOutfit}),`
      <div class="market-switch">${btn("shop-step","-1","‹",'aria-label="Série précédente"')}
      ${picker("series",filters.set,selected.id,false)}
      ${btn("shop-step","1","›",'aria-label="Série suivante"')}</div>
      <div class="astral-row"><strong>${count} / 6 pièces</strong><small>Aperçu de la série</small></div>
      ${grid(items,p,btn)}
      <div class="gear-unlock">${icon(aura)}<div><strong>${aura.name}</strong>
      <p>${owned.includes(aura.id)?"Aura mythique obtenue":"Aura mythique offerte à 6 pièces"}</p></div></div>

      ${count===6?btn("shop-wear",selected.id,"Équiper les six pièces",'class="astral-primary"'):""}
      ${owned.includes(aura.id)?btn("shop-toggle",aura.id,camp.isEquipped(aura.id)?"Retirer l’aura":"Équiper l’aura"):""}
      ${btn("shop-mode","browse","Retour à la boutique")}`];
  }
  function listing(p,btn){
    const items=camp.shopCatalog(p).filter(item=>visible(item,p) && matches(item,p));
    const pages=Math.max(1,Math.ceil(items.length/6));
    page=Math.min(page,pages-1);
    const count=Object.values(criteria).filter(Boolean).length;
    return [portrait(),`
      <div class="astral-row"><strong>${p.camp.gold} PO</strong>
        ${btn("shop-mode","sets","Mes collections",'class="market-link"')}</div>
      <div class="market-filters">${picker("set",filters.set,criteria.set)}
      ${btn("shop-filters","","Filtres"+(count?" · "+count:""),`aria-expanded="${filtersOpen}"`)}
      ${filtersOpen?["slot","rare","stock","budget"].map(k=>picker(k,filters[k],criteria[k])).join(""):""}</div>
      ${count?btn("shop-clear","","Réinitialiser · "+items.length+" résultat"+(items.length>1?"s":""),'class="market-clear"'):""}
      ${items.length?grid(items.slice(page*6,page*6+6),p,btn):"<p>Aucun objet ne correspond à ces filtres.</p>"}
      ${pages>1?`<div class="market-switch">${btn("shop-page","-1","‹",`aria-label="Page précédente" ${page?"":"disabled"}`)}
        <span>Page ${page+1} / ${pages}</span>
        ${btn("shop-page","1","›",`aria-label="Page suivante" ${page+1<pages?"":"disabled"}`)}</div>`:""}`];
  }
  function detail(p,btn){
    const item=chosen;
    const status=stock(item,p);
    const set=catalog.membership.get(item.id)?.set;
    const gold=p.camp.gold;
    const tag=catalog.rarityNames[catalog.rarity(item)];
    const missing=item.price-gold;
    const equipped=camp.isEquipped(item.id);
    const actions=status==="owned"?btn("shop-toggle",item.id,equipped?"Retirer":"Équiper",'class="astral-primary"'):
      status==="buy"?btn(quote?"shop-pay":"shop-buy",item.id,missing>0?`Il manque ${missing} PO`:
        (quote?"Confirmer · ":"Acheter · ")+item.price+" PO",`class="astral-primary" ${missing>0?"disabled":""}`):"";
    return [portrait(item),`
      <div class="astral-row"><strong>${esc(item.name)}</strong><small>${gold} PO</small></div>
      <div class="market-info">${icon(item)}<div><b>${tag} · ${camp.slots[item.slot]}</b>
        <p>${esc(set?.name || "Campement")} · ${availability[status]}</p></div></div>
      <p>${esc(camp.itemOrigin(item))}</p>
      ${item.price!==undefined && status!=="owned"?`<p>Prix · ${item.price} PO${missing<=0 && status==="buy"?` · Solde après achat · ${gold-item.price} PO`:""}</p>`:""}
      ${quote?"<p>Confirmer cet achat avec tes pièces d’or ?</p>":acquired?"<p>Objet ajouté au vestiaire.</p>":equipped?"<p>Équipement porté</p>":"<small>Essayage · Ta tenue reste enregistrée.</small>"}
      <div class="astral-row">${btn(quote?"shop-cancel":"shop-back","",quote?"Annuler":acquired?"Garder":"Retour")}${actions}</div>
      ${status==="owned" && window.FitnessRpgCampForge?.compatible(item.id)?btn("smith",item.id,"Personnaliser à la Forge"):""}
      ${set && !fromSets && !quote?btn("shop-mode",set.id,"Voir la collection"):""}`];
  }
  // L’historique ne transporte ni ordre d’achat, ni prix, ni tenue simulée.
  function snapshot(){
    return {selected:selected.id,page,fromSets,criteria:{...criteria},filtersOpen,item:chosen?.id};
  }
  function restore(view){
    reset();
    if(!view) return;
    selected=catalog.sets.find(s=>s.id===view.selected) || selected;
    if(Number.isSafeInteger(view.page) && view.page>=0) page=view.page;
    fromSets=!!view.fromSets;filtersOpen=!!view.filtersOpen;
    for(const key of Object.keys(filters)){
      if(Object.hasOwn(filters[key],view.criteria?.[key])) criteria[key]=view.criteria[key];
    }
    if(typeof view.item==="string") chosen=camp.getItem(view.item);
  }
  function scene(p,btn){
    if(chosen && !visible(chosen,p)){chosen=null;quote=null;}
    return chosen?detail(p,btn):fromSets?collection(p,btn):listing(p,btn);
  }
  function filter(target){
    const key=target.dataset.marketFilter;
    if(key==="series") selected=catalog.sets.find(set=>set.id===target.value) || selected;
    else if(Object.hasOwn(filters,key)) {
      criteria[key]=target.value;page=0;
    } else return;
    camp.render();
    document.querySelector(`[data-market-filter="${key}"]`)?.focus({preventScroll:true});
  }
  function handle(action,value,p,rev){
    const id=chosen?.id;
    switch(action){
      case "shop-mode":
        fromSets=value!=="browse";
        selected=catalog.sets.find(s=>s.id===value) || catalog.sets.find(s=>s.id===criteria.set) || selected;
        chosen=null;quote=null;break;
      case "shop-filters":filtersOpen=!filtersOpen;break;
      case "shop-clear":criteria={};page=0;break;
      case "shop-page":page=Math.max(0,page+Number(value));break;
      case "shop-step":selected=catalog.sets[(selected.index+Number(value)+catalog.sets.length)%catalog.sets.length];break;
      case "shop-try":
        if(!visible(camp.getItem(value),p)) break;
        scroll=window.scrollY;chosen=camp.getItem(value);quote=null;acquired=false;break;
      case "shop-back":chosen=null;quote=null;break;
      case "shop-cancel":quote=null;break;
      case "shop-buy":
        if(value===id && stock(chosen,p)==="buy" && p.camp.gold>=chosen.price)
          quote={id,price:chosen.price,gold:p.camp.gold,profileId:p.id,revision:rev};
        break;
      case "shop-pay":{
        if(!quote || value!==id) break;
        const offer=quote;quote=null;
        const message=camp.mutate("buy",id,offer);
        acquired=p.camp.owned.includes(id);
        return message;
      }
      case "shop-wear":return camp.mutate("equip-set",value);
      case "shop-toggle":
        if(value!==(chosen?.id || selected.aura.id)) break;
        acquired=false;
        return camp.mutate(camp.isEquipped(value)?"remove":"equip",value);
    }
    return "";
  }
  return {scene,handle,icon,layers,filter,reset,regions,snapshot,restore,listingScroll:()=>scroll,
    showingSets:()=>fromSets && !chosen};
})();
