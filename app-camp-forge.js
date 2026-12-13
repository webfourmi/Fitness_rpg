/* Atelier de Brunhilde. Le rang acquis et l'apparence affichée restent indépendants. */
window.FitnessRpgCampForge = (() => {
  const catalog=window.FitnessRpgCollections;
  const state=()=>window.FitnessRpgState;
  const camp=()=>window.FitnessRpgCamp;
  const ranks=["","I","II","III","IV"];
  const effects=["","Original","Gravures","Gemme","Lueur"];
  const fees=[0,0,30,60,100];
  const tones=[
    {name:"Émeraude",metal:"Or",stone:"#16e3a9",edge:"#ffda77"},
    {name:"Saphir",metal:"Argent",stone:"#4094ff",edge:"#e6f4ff"},
    {name:"Rubis",metal:"Bronze",stone:"#ff395a",edge:"#f6a065"},
    {name:"Améthyste",metal:"Or",stone:"#c677ff",edge:"#ffda77"}
  ];
  const original=Object.freeze({maxTier:1,shownTier:1,tint:0});
  const tier=n=>Number.isInteger(n) && n>=1 && n<=4;
  const color=n=>Number.isInteger(n) && n>=0 && n<tones.length;
  const compatible=id=>catalog.slots.includes(catalog.membership.get(id)?.piece.slot);
  const read=(c,id)=>c?.legends?.forge?.[id] || original;
  function valid(c) {
    const records=c.legends?.forge;
    if(records===undefined) return true;
    return !!records && typeof records==="object" && !Array.isArray(records)
      && Object.entries(records).every(([id,r])=>compatible(id) && c.owned.includes(id)
        && r && typeof r==="object" && !Array.isArray(r) && tier(r.maxTier) && tier(r.shownTier) && r.shownTier<=r.maxTier
        && color(r.tint) && (r.maxTier>1 || r.tint===0));
  }
  function quote(p,id,target,tint){
    if(!p?.camp?.owned.includes(id) || !compatible(id) || !tier(target) || !color(tint)) return null;
    const c=p.camp, old=read(c,id);
    if(target>old.maxTier+1) return null;
    return {profileId:p.id,id,revision:c.legends.revision,gold:c.gold,from:old.maxTier,
      target,tint:target===1?old.tint:tint,cost:target>old.maxTier?fees[target]:0};
  }
  function apply(p,request){
    if(!request || !p || p!==state().getProfile() || request.profileId!==p.id) return "Profil indisponible.";
    const {id,target,tint}=request;
    const current=quote(p,id,target,tint);
    if(!current) return "Recette indisponible.";
    const before=p.camp, old=read(before,id);
    // L'identifiant de la pièce et le rang maximal constituent le reçu permanent de l'achat.
    if(request.cost>0 && old.maxTier>=target) return "Rang déjà acquis. Aucun débit.";
    if(Object.keys(current).some(key=>request[key]!==current[key])) return "Le camp a changé. Vérifie ton choix.";
    if(before.gold<current.cost) return "Solde insuffisant.";
    if(target===old.shownTier && tint===old.tint) return "Cette apparence est déjà active.";
    const next=structuredClone(before);
    next.gold-=current.cost;
    next.legends.forge ||= {};
    next.legends.forge[id]={...old,maxTier:Math.max(target,old.maxTier),shownTier:target,tint};
    if(!camp().hasValidSave(next)) return "Modification refusée.";
    p.camp=next;
    try { state().saveProfile(); }
    catch {
      p.camp=before;
      return "Sauvegarde impossible. Aucun débit. Vérifie le stockage et réessaie.";
    }
    return current.cost ? `Rang ${ranks[target]} acquis · ${current.cost} PO dépensées.` : "Apparence appliquée gratuitement.";
  }

  // Positions sur la pièce seule. Les gemmes d'une cape restent visibles de part et d'autre du corps.
  const sockets={
    head:[[.5,.51,.21]],belt:[[.5,.51,.25]],outfit:[[.5,.33,.15]],
    arm:[[.5,.35,.31]],feet:[[.42,.19,.26]],cape:[[.18,.75,.072],[.82,.75,.072]]
  };
  function decorate(item,art,w,h,preview){
    const settings=preview?.id===item.id?preview:
      preview?.finishes?.[item.id] || read(state().getProfile()?.camp,item.id);
    const {shownTier,tint}=settings;
    if(shownTier===1 || !compatible(item.id)) return art;
    const {edge,stone}=tones[tint];
    const glow=shownTier===4?` style="filter:drop-shadow(0 0 ${Math.max(3,Math.min(w,h)*.07)}px ${stone})"`:"";
    const gems=sockets[item.slot].map(([x,y,r])=>{
      const scale=Math.min(w,h)*r/10;
      return `<g transform="translate(${(x-.5)*w} ${(y-.5)*h}) scale(${scale})">
        <g fill="none" stroke="#291817" stroke-width="2.7">
          <path d="M-12 -6 L0 7 12 -6 M-10 4 0 15 10 4" />
        </g>
        <path fill="none" stroke="${edge}" stroke-width="1.45" d="M-12 -6 L0 7 12 -6 M-10 4 0 15 10 4"/>
        ${shownTier>=3?`<path fill="${stone}" stroke="#2b1425" stroke-width="2.5" d="M0 -12 9 -1 0 11 -9 -1Z"/>
          <path fill="none" stroke="${edge}" stroke-width="1.6" d="M0 -12 9 -1 0 11 -9 -1Z"/>
          <path fill="#fff" opacity=".85" d="M0 -10 0 -3 -7 -1Z"/>
          <path fill="#160836" opacity=".48" d="M0 9 0 -3 7 -1Z"/>`:""}
        ${shownTier===4?'<path fill="white" d="M5 -16 6 -9 12 -8 6 -7 5 -1 4 -7 -2 -8 4 -9Z"/>':""}
      </g>`;
    }).join("");
    return `<g data-forged="${shownTier}" data-finish="${tint}"${glow}>
      <g filter="url(#forge-tone-${tint})">${art}</g>${gems}</g>`;
  }

  // L'essayage est éphémère. Aucun ordre de paiement dans le profil ou dans l'historique.
  let selection=null, target=1, tint=0, pending=null;
  function reset(p,id){
    const ids=p?.camp?.owned.filter(compatible) || [];
    selection=ids.includes(id)?id:ids.find(key=>camp().isEquipped(key)) || ids[0] || null;
    const old=read(p?.camp,selection);
    target=old.maxTier===1?2:old.shownTier;
    tint=old.tint;
    pending=null;
  }
  function handle(action,value,p,revision){
    if(!selection || revision!==p.camp.legends.revision){
      reset(p,selection);
      return "Le camp a changé. Vérifie ton choix.";
    }
    const old=read(p.camp,selection);
    if(action==="forge-confirm"){
      const request=pending;pending=null;
      if(!request || request.id!==value) return "Confirme à nouveau ton choix.";
      return apply(p,request);
    }
    pending=null;
    if(action==="forge-tier" && tier(+value) && +value<=old.maxTier+1) target=+value;
    if(action==="forge-tone" && color(+value)){
      tint=+value;
      if(target===1) target=Math.max(2,old.maxTier);
    }
    if(action==="forge-cancel"){target=old.shownTier;tint=old.tint}
    if(action==="forge-apply" && value===selection){
      const request=quote(p,selection,target,tint);
      if(!request || p.camp.gold<request.cost) return "Recette indisponible.";
      if(request.cost) pending=request;
      else return apply(p,request);
    }
    if(action==="forge-equip" && value===selection) return camp().mutate("equip",selection);
    return "";
  }
  function scene(p,btn){
    const c=p.camp;
    const ids=c.owned.filter(compatible);
    if(!ids.length) return ["",`<strong>L’atelier de Brunhilde</strong>
      <p>Apporte une pièce de collection pour y faire graver un motif, sertir une gemme ou ajouter une lueur.</p>
      ${btn("view","shop","Découvrir les collections",'class="astral-primary"')}`];
    if(!ids.includes(selection)) reset(p);
    const id=selection, item=camp().getItem(id), old=read(c,id);
    if(!quote(p,id,target,tint) || (pending && pending.revision!==c.legends.revision)) reset(p,id);
    const request=quote(p,id,target,tint);
    const portrait=(rank,finish,label)=>{
      const forgePreview={id,shownTier:rank,tint:finish};
      return `<div class="smith-model">${camp().avatar(label+" · "+item.name,"","",null,{...item,forgePreview})}
        <span>${label} · ${ranks[rank]}</span></div>`;
    };
    const image=portrait(old.shownTier,old.tint,"Actuel")+portrait(target,tint,"Aperçu");
    const swatches=tones.map(({name,metal,stone,edge},i)=>btn("forge-tone",String(i),
      `<i style="--stone:${stone};--edge:${edge}"></i>${name}<small>${metal}</small>`,
      `aria-pressed="${tint===i && target>1}"`)).join("");
    const tiers=[1,2,3,4].map(n=>btn("forge-tier",String(n),
      `<b>${ranks[n]}</b>${effects[n]}<small>${n<=old.maxTier?"Acquis":fees[n]+" PO"}</small>`,
      `aria-pressed="${target===n}" ${n>old.maxTier+1?"disabled":""}`)).join("");
    const unchanged=old.shownTier===target && (target===1 || old.tint===tint);
    const missing=request.cost-c.gold;
    const label=missing>0?`Il manque ${missing} PO`:request.cost?`Forger au rang ${ranks[target]} · ${request.cost} PO`:
      "Appliquer gratuitement";
    const compare=(rank,finish)=>`<div>${window.FitnessRpgCampShop.icon(item,{id,shownTier:rank,tint:finish})}</div>`;
    const details=`<div class="smith-comparison" aria-hidden="true">${compare(old.shownTier,old.tint)}
      <span>➜</span>${compare(target,tint)}</div>`;
    const actions=pending?`<div class="smith-confirm"><strong>${item.name} · ${ranks[target]}</strong>
      <p>${effects[target]} · ${tones[tint].name} et ${tones[tint].metal.toLowerCase()}</p>
      <p>Solde après achat · ${pending.gold-pending.cost} PO</p>
      <div class="astral-row">${btn("forge-dismiss","","Annuler")}
      ${btn("forge-confirm",id,"Confirmer · "+pending.cost+" PO",'class="astral-primary"')}</div></div>`:
      `<div class="smith-choices">${tiers}</div>
      <div class="smith-choices smith-colors">${swatches}</div>
      <small>Les quatre teintes sont incluses dès le rang II.</small>
      ${unchanged?`<p>Apparence active · ${effects[target]}</p>`:
        `<div class="astral-row">${btn("forge-cancel","","Annuler")}${btn("forge-apply",id,label,
          'class="astral-primary" '+(missing>0?"disabled":""))}</div>`}
      ${!camp().isEquipped(id) && unchanged?btn("forge-equip",id,"Équiper cette pièce"):""}`;
    return [image,`<div class="astral-row"><strong>Atelier de Brunhilde</strong><span>${c.gold} PO</span></div>
      <select aria-label="Pièce à forger" data-forge-select ${pending?"disabled":""}>
      ${ids.map(key=>`<option value="${key}" ${id===key?"selected":""}>${camp().getItem(key).name} · ${ranks[read(c,key).maxTier]}</option>`).join("")}</select>
      ${details}${actions}`];
  }
  return {valid,compatible,read,quote,apply,decorate,reset,scene,handle};
})();
