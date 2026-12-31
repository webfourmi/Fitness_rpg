/* Salle des trophées. Les séances, droits et objets restent les seules sources sportives. */
window.FitnessRpgTrophies = (() => {
  const camp = () => window.FitnessRpgCamp;
  const programs = () => window.FitnessRpgPrograms;
  const config = window.FitnessRpgConfig;
  const astral = window.FitnessRpgAstral;
  const esc = value => window.FitnessRpgRender.escapeHtml(String(value));
  const series = {
    "eveil-heros":0, "coeur-dragon":4, "ballet-sylphes":8, "cavalier-route":12,
    "champion-arenes":16, "forge-guerrier":20, "rempart-heros":24, "sanctuaire-voyageur":28,
    "tour-mage":32, "maitre-flux":36, "archimage-corps":40, "grand-maitre-arcanes":44,
    "marche-aventurier":48, "epreuves-forge":52, "dragon-apprenti":56, "dragon-disciple":64, "dragon-maitre":72, "phenix-ardent":80
  };
  const metals = {"dragon-apprenti":"Bronze","dragon-disciple":"Argent","dragon-maitre":"Or"};
  const filters = {all:"Tous",won:"Obtenus",pinned:"Au camp"};
  const keyOf = (id,week) => JSON.stringify(["boss",id,week]);
  let registry;
  function catalog(){
    if (registry) return registry;
    const rows = new Map();
    for(const [id,offset] of Object.entries(series)){
      const program = programs().getProgram(id);
      const bosses = programs().getProgramBosses(id);
      const campaign = camp().campaignTrophy(id);
      const set = window.FitnessRpgCollections.sets.find(s=>s.program===id);
      for(const boss of bosses){
        const week = Number(boss.week || boss.weekNumber);
        const key = keyOf(id,week);
        const image = offset + (id==="epreuves-forge"?Math.floor((week-1)/2):week-1);
        const badge = window.FitnessRpgData.badges.find(b=>b.id===boss.badgeId);
        const direct = camp().getTrophyForVictory({type:"program-boss",programId:id,weekNumber:week,badgeId:boss.badgeId});
        const pieces = set?.pieces.filter(p=>p.source==="boss" && week===2).map(p=>p.ids[0]) || [];
        if(direct && direct!==campaign && !pieces.includes(direct.id)) pieces.push(direct.id);
        const final = week===bosses.length;
        const prizes = final && campaign ? [campaign.id] : [];
        if(final && metals[id]) prizes.push("belt-"+id);
        else if(final && set){
          for(const piece of set.pieces.filter(p=>p.source==="campaign")){
            if(!prizes.includes(piece.ids[0])) prizes.push(piece.ids[0]);
          }
        }
        rows.set(key,{key,id,week,boss,program,tier:config.getProgramTier(program),badge,pieces,prizes,campaign,
          art:id==="phenix-ardent"?boss.image:"assets/camp/statues/"+String(image).padStart(2,"0")+".webp"});
      }
    }
    registry=rows;
    return rows;
  }

  // Une séance ancienne peut porter sa semaine dans son titre. Ne jamais supposer la semaine 1.
  function victories(profile){
    const dates = new Map();
    for(const entries of Object.values(profile.completedByDate || {})){
      if(!Array.isArray(entries)) continue;
      for(const e of entries){
        if(e?.type!=="program-boss" || !Object.hasOwn(series,e.programId)) continue;
        const n = e.weekNumber ?? String(e.title || "").match(/semaine\s+(\d+)/i)?.[1];
        const key = keyOf(e.programId,Number(n));
        const row = catalog().get(key);
        if(!row || (e.badgeId && e.badgeId!==row.badge?.id)) continue;
        if(!dates.has(key)) dates.set(key,null);
        if(camp().isDate(e.date) && (!dates.get(key) || e.date<dates.get(key))) dates.set(key,e.date);
      }
    }
    const c=profile.camp, owned=new Set(c.owned), badges=new Set(Array.isArray(profile.badges)?profile.badges:[]);
    return Array.from(catalog().values(),row=>{
      const {id,key,badge,campaign}=row;
      const complete=!!c.claims[JSON.stringify(["campaign",id])] || owned.has(campaign?.id);
      const won=!!c.claims[key] || dates.has(key) || (key===astral.boss && astral.won(c))
        || (badge?.type==="program-boss" && badges.has(badge.id))
        || row.pieces.some(piece=>owned.has(piece));
      return {...row,won,complete,date:dates.get(key)||null,pinned:c.legends?.showcase?.includes(key) || false};
    });
  }
  function validPins(c){
    const pins=c.legends?.showcase;
    return pins===undefined || (Array.isArray(pins) && pins.length<=3 && new Set(pins).size===pins.length
      && pins.every(key=>catalog().has(key)));
  }
  function verifiedPins(profile){
    const pins=profile.camp?.legends?.showcase;
    if(!pins?.length) return true;
    return validPins(profile.camp) && victories(profile).every(row=>!row.pinned || row.won);
  }
  function toggle(profile,key){
    const pins=profile.camp.legends.showcase || [];
    if(pins.includes(key)) return pins.filter(k=>k!==key);
    if(pins.length>=3 || !victories(profile).some(row=>row.key===key && row.won)) return null;
    return [...pins,key];
  }

  let view;
  function reset(saved={}){
    view={key:catalog().has(saved.key)?saved.key:astral.boss,
      id:Object.hasOwn(series,saved.id)?saved.id:"",
      tier:Object.hasOwn(config.programTierLabels,saved.tier)?saved.tier:"",
      filter:Object.hasOwn(filters,saved.filter)?saved.filter:"all"};
  }
  function select(profile){
    const all=victories(profile).filter(row=>row.won);
    if(!all.some(row=>row.id===view.id)) view.id="";
    if(!all.some(row=>row.tier===view.tier)) view.tier="";
    const list=all.filter(row=>(!view.id || row.id===view.id) && (!view.tier || row.tier===view.tier)
      && (view.filter==="all" || (view.filter==="won" && row.won) ||
        (view.filter==="pinned" && row.pinned)));
    const at=Math.max(0,list.findIndex(row=>row.key===view.key));
    if(list.length) view.key=list[at].key;
    return {all,list,at,row:list[at]};
  }
  function filter(field,value){
    if(field==="tier") view.id="";
    reset({...view,[field]:value,key:view.key});
    if(field==="id" || field==="tier") view.key="";
  }
  function handle(action,value,p,revision,owner){
    if(owner!==p.id) return "Le héros a changé. Rouvre la salle.";
    const {row,list,at}=select(p);
    if(action==="hall-clear") reset();
    if(action==="hall-id" || action==="hall-tier") filter(action.slice(5),value);
    if(action==="hall-filter"){
      if(value==="pinned") reset({filter:value,key:view.key});
      else filter("filter",value);
    }
    if(action==="hall-select" && list.some(r=>r.key===value)) view.key=value;
    if(action==="hall-step" && list.length) view.key=list[(at+(value==="1"?1:-1)+list.length)%list.length].key;
    if(action==="hall-dragon" && Object.hasOwn(metals,value) && victories(p).some(r=>r.id===value && r.week===8 && r.won)) reset({id:value,key:keyOf(value,8)});
    if(action==="pin"){
      if(!row?.won || row.key!==value || !astral.customize(p,"pin",value,revision))
        return "Choix indisponible. Vérifie les statues exposées.";
      return row.pinned?"Statue retirée du camp.":"Statue exposée au camp.";
    }
    return "";
  }
  function pins(p,btn){
    const keys=p.camp.legends.showcase;
    if(!keys?.length) return "";
    return '<div class="hall-pins">'+keys.filter(key=>victories(p).some(row=>row.key===key && row.won)).map(key=>{
      const row=catalog().get(key);
      const label=esc(row.boss.title+" · "+row.program.title+" · semaine "+row.week);
      return btn("hall-open",key,`<img src="${row.art}" alt="">`,`class="astral-pin" aria-label="${label}"`);
    }).join("")+"</div>";
  }
  function dropdown(field,label,options){
    return `<select data-hall="${field}" aria-label="${label}">`+
      options.map(([value,name])=>`<option value="${esc(value)}" ${view[field]===value?"selected":""}>${esc(name)}</option>`).join("")+"</select>";
  }
  function scene(p,btn){
    const {all,list,at,row}=select(p);
    const groups=new Map(all.filter(r=>!view.tier || r.tier===view.tier).map(r=>[r.id,r.program.title]));
    const bar=`<div class="hall-selectors">
      ${dropdown("tier","Niveau",[["","Tous niveaux"],...Object.entries(config.programTierLabels).filter(([id])=>all.some(row=>row.tier===id))])}
      ${dropdown("id","Campagne",[["","Toutes les campagnes"],...groups])}</div>
      <div class="hall-filters">${Object.entries(filters).map(([id,name])=>
        btn("hall-filter",id,name,`aria-pressed="${view.filter===id}"`)).join("")}</div>`;
    const dragon=`<div class="hall-dragon" role="group" aria-label="Ceinture du Dragon">${Object.entries(metals).filter(([id])=>all.some(r=>r.id===id && r.week===8 && r.complete)).map(([id,name])=>{
      const end=all.find(r=>r.id===id && r.week===8);
      const img=window.FitnessRpgProgress.getBadgeImagePath(end.badge);
      return btn("hall-dragon",id,`<img src="${img}" alt="">${name}${end.complete?" ✓":""}`,`aria-pressed="${row?.key===end.key}"`);
    }).join("")}</div>`;
    const footer=(all.some(r=>Object.hasOwn(metals,r.id) && r.week===8 && r.complete)?dragon:"")+btn("badges","","Tous mes badges");
    // Les anciennes récompenses de campagne peuvent être acquises sans preuve d’une victoire précise.
    const represented=new Set(all.flatMap(row=>[...row.pieces,...row.prizes]));
    const acquired=p.camp.owned.filter(id=>!represented.has(id)).map(id=>camp().getTrophy(id)).filter(Boolean);
    const collection=acquired.length?`<div class="hall-record"><div><strong>Mes trophées acquis</strong>
      ${acquired.map(item=>`<div class="hall-reward">${camp().itemArtwork(item)}<small>${esc(item.name)}</small></div>`).join("")}</div></div>`:"";
    if(!row) return ["",(all.length?bar:"")+`<p>${view.filter==="pinned"?"Aucune statue exposée pour cette sélection. Choisis une victoire puis « Exposer au camp ».":all.length?"Aucun trophée ne correspond à ces filtres.":acquired.length?"Tes trophées acquis sont conservés ci-dessous.":"Aucun trophée remporté pour le moment."}</p>`+(all.length?btn("hall-clear","","Effacer les filtres"):"")+collection+footer];
    const {id,week,boss,won,complete,badge,program}=row;
    const arrow=(direction,label)=>btn("hall-step",String(direction),direction===1?"›":"‹",
      `class="hall-arrow" aria-label="${label}" ${list.length===1?"disabled":""}`);
    const image=`<div class="hall-display ${complete?"gilded":""}" data-hall-stage>
        <img class="astral-statue" src="${row.art}" alt="${esc(boss.title)}">
        <span class="hall-base"></span></div>
        ${arrow(-1,"Combat précédent")}${arrow(1,"Combat suivant")}
        <div class="hall-caption" aria-live="polite"><b>${esc(boss.title)}</b>
        <span>${esc(program.title)} · S${week} &nbsp; ${at+1} / ${list.length}</span></div>`;
    const strip=list.filter(r=>r.id===id).map(r=>btn("hall-select",r.key,
      `<img alt="" src="${r.art}">${r.pinned?"★ ":""}S${r.week}`,
      `aria-label="${esc(r.boss.title)}, semaine ${r.week}, obtenu" aria-pressed="${r.key===row.key}"`)).join("");
    const date=row.date?row.date.split("-").reverse().join("/"):"Date inconnue";
    const status="Victoire · "+date;
    const shownBadge=badge && (badge.type!=="program" || complete) ? badge : null;
    const badgeText=shownBadge?(badge.type==="program"?"Badge de campagne":"Badge")+" · "+esc(badge.title):"Médaillon de la semaine "+week;
    const medal=shownBadge?window.FitnessRpgProgress.getBadgeImagePath(shownBadge):row.art;
    const rewards=(ids)=>ids.filter(itemId=>p.camp.owned.includes(itemId)).map(itemId=>{
      const item=camp().getItem(itemId);
      const state=camp().isEquipped(itemId)?"Porté":"Acquis";
      const art=item.id===astral.cape
        ? '<span class="trophy-display">'+window.FitnessRpgCampViews.itemIcon(item)+"</span>"
        : camp().itemArtwork(item);
      return `<div class="hall-reward">${art}<small>${esc(item.name)} · ${state}</small></div>`;
    }).join("");
    const title=metals[id] && week===8 && p.camp.owned.includes(row.campaign?.id)?window.FitnessRpgDragon.rewards[id].title:"";
    const full=!row.pinned && p.camp.legends.showcase?.length===3;
    const pin=full?btn("hall-filter","pinned","Trois places occupées · Gérer mes statues"):
      btn("pin",row.key,row.pinned?"Retirer du camp":"Exposer au camp",'class="astral-primary"');
    const actions=pin;
    const prize=[...row.pieces,...row.prizes].some(item=>p.camp.owned.includes(item))?btn("view","bag","Vestiaire"):"";
    const chest=row.key===astral.boss && astral.chest(p.camp)?btn("view","chest","Coffre astral"):"";
    return [image,`${bar}<div class="hall-strip">${strip}</div>
      <div class="hall-record"><img src="${medal}" alt="" >
      <div><small>${badgeText}</small><p>${status}</p>
      <small>${config.programTierLabels[row.tier]} · ${complete?"Campagne terminée":"Victoire enregistrée"}</small></div></div>
      ${rewards(row.pieces)}${rewards(row.prizes)}
      ${title?`<p>Titre · ${esc(title)} · ${p.camp.owned.includes(row.campaign.id)?"Acquis":"Fin de campagne"}</p>`:""}
      <div class="astral-row">${actions}${prize}${chest}</div>
      ${collection}${footer}`];
  }
  return {catalog,victories,validPins,verifiedPins,toggle,reset,snapshot:()=>({...view}),handle,pins,scene};
})();
