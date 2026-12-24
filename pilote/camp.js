'use strict';
(() => {
  const d=CampDemo, {icon,names}=Portrait;
  const $=id=>document.getElementById(id);
  const title={camp:'Le Camp des Légendes',bag:'L’Inventaire',shop:'La Boutique',forge:'La Forge',
    trophy:'La Salle des trophées',pet:'Le Refuge des familiers',chest:'Le Coffre des récompenses'};
  const glyphs={
    camp:'M2 20 12 4l10 16H2M8 20l4-8 4 8M9 2l3 2 3-2',
    bag:'M3 8h18v13H3z M8 8V5a4 4 0 0 1 8 0v3M3 13h18M10 12h4v4h-4z',
    shop:'M8 8 5 3l4 1 3-2 3 2 4-1-3 5M8 8h8c8 9 6 14-4 14S-1 17 8 8M9 14l3-3 3 3-3 4z',
    forge:'M2 6h13v6H2zM15 7h7l-4 4h-3M7 12v5l-4 3h15l-5-3v-5',
    trophy:'M6 3h12c0 8-2 12-6 12S6 11 6 3M6 5H2q0 7 6 7m10-7h4q0 7-6 7M12 15v5M7 21h10',
    chest:'M2 11Q2 5 7 5h10q5 0 5 6v9H2zM2 11h20M10 11v4h4v-4M6 5v15M18 5v15',
    pet:'M6 16q6-11 12 0c3 7-3 5-6 4s-9 4-6-4M3 9a1.5 2 0 1 0 .1 0M9 4a1.5 2 0 1 0 .1 0M15 4a1.5 2 0 1 0 .1 0M21 9a1.5 2 0 1 0 .1 0'
  };
  const pict=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" aria-hidden="true"><path d="${glyphs[k]}"/></svg>`;
  const btn=(text,action,id='',cls='',extra='')=>`<button data-act="${action}" data-id="${id}" class="${cls}" ${extra}>${text}</button>`;
  const go=(text,page,cls='')=>`<button class="${cls}" data-go="${page}">${text}</button>`;
  const card=(id,act,selected,label=names[id])=>btn(icon(id)+label,act,id,'item',`aria-pressed="${selected}"`);
  const tones=['Émeraude','Saphir','Rubis','Améthyste'];
  const colors=['#008951','#1661ce','#c31f34','#9133ad'];
  const lootName={stars:'Finition Constellation',egg:'Œuf astral',crown:names.crown};
  const forms=['Bébé','Jeune','Adulte','Légendaire','Astral'];
  const nav={bag:'Tenue',shop:'Boutique',camp:'Camp',pet:'Refuge',trophy:'Trophées'};
  let storage,p,temp=false;
  try {storage=window.localStorage; p=d.read(storage);}
  catch {
    // Une démo illisible reste intacte. Aucune opération sur le profil du jeu.
    temp=true;
    const map=new Map();
    storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
    p=d.fresh();
  }
  let screen='camp',pick='stars',shop='garnet',form=p.pet,tint=p.tint,tryOn=false,pending,timeout;
  function notice(message) {
    clearTimeout(timeout);$('notice').textContent=message;
    timeout=setTimeout(()=>$('notice').textContent='',2400);
  }
  function ask(question,detail,label,callback) {
    pending=callback;$('question').textContent=question;$('detail').innerHTML=detail;
    $('accept').hidden=!callback;$('accept').textContent=label||'Confirmer';
    $('dialog').showModal();
  }
  function about() {
    ask('Essayer le campement',`<p>Tu disposes de 300 PO fictives et des six pièces du Dragon. Change de modèle dans Tenue, essaie la forge ou simule une victoire.</p>
      <p>Cette démo ne lit ni ne modifie ton profil sportif. ${temp?'Stockage indisponible ou illisible. Démo temporaire.':'Les essais restent dans ce navigateur si le stockage local est disponible.'}</p>
      ${btn('Recommencer la démo','resetPrompt')}`);
  }
  function show(next) {
    clearTimeout(timeout);$('notice').textContent='';screen=next;tryOn=false;form=p.pet;tint=p.tint;pick=p.prize||'stars';
    render();$('title').focus({preventScroll:true});
  }
  async function change(action,id,message,next) {
    const rev=p.rev;
    const mutate=()=>d.commit(storage,rev,action,id);
    try {
      p=navigator.locks ? await navigator.locks.request(d.key,mutate) : mutate();
      if(['level','upgrade','finish'].includes(action)){tint=p.tint;tryOn=false;}
      if(next)show(next);else render(true);
      if(message)notice(message);
    } catch (e) {
      notice(e.message.includes('Solde')?e.message:'Écriture impossible. Recharge la démo.');
    }
  }
  function hero(preview='',forge=false) {
    const gear={...p.gear};
    if(preview)gear[d.slots[preview]]=preview;
    const level=forge&&(p.tier===1||tryOn)?Math.max(2,p.tier):p.level;
    const hue=level===1?0:[0,105,-120,160][forge?tint:p.tint];
    const arm=`filter:hue-rotate(${hue}deg) saturate(${1+level*.12}) brightness(${1+level*.035}) ${level>=3?'drop-shadow(0 0 '+(level===3?4:11)+'px #ffcd56)':''}`;
    const special=p.prize==='stars'||(preview==='stars'&&screen==='chest');
    const stars=special?'filter:drop-shadow(0 0 15px #8aeaff) saturate(1.6)':'';
    return `<div class="hero ${gear.aura||''}">${Portrait.draw(p.model,gear,{arm,stars})}</div>`;
  }
  const swap=()=>btn(p.model==='femme'?'Voir le héros':'Voir l’héroïne','model','','switch');
  function split(preview,panel,shine=false) {
    return `<section class="split"><div class="preview ${shine?'shine':''}">${preview}</div><div class="panel">${panel}</div></section>`;
  }
  function camp() {
    const pin=(label,key,cls)=>go(pict(key)+label,key,'pin '+cls);
    let mission=btn('Simuler la victoire · Dragon Astral','win','','mission primary');
    if(p.victory) mission=p.prize?go('Voir ma récompense','chest','mission'):go('Ouvrir mon coffre','chest','mission primary');
    return `<section class="scene">${hero()}${pin('Tenue','bag','tent')}${pin('Forge','forge','smith')}
      ${pin('Marchand','shop','shop')}${pin('Trophées','trophy','hall')}${pin('Coffre','chest','box')}
      <button class="pet" data-go="pet" aria-label="Retrouver Pyrolins">${icon(p.pet)}</button>${mission}</section>`;
  }
  function bag() {
    const complete=Portrait.slots.every(id=>p.gear[id]===id);
    return split(hero()+swap(),`
      <div class="row"><h3>Dragon d’émeraude</h3><small class="mint">${Portrait.slots.filter(id=>p.gear[id]===id).length} / 6</small></div>
      <div class="grid">${p.owned.map(id=>card(id,'wear',p.gear[d.slots[id]]===id)).join('')}</div>
      <div class="actions">${btn(complete?'Tout retirer':'Porter la série',complete?'clear':'set')}${go('À la forge','forge','primary')}</div>`);
  }
  function boutique() {
    const cost=d.prices[shop],owned=p.owned.includes(shop);
    return split(hero(shop)+swap(),`<div class="row"><h3>Essayage</h3><small>Aucun débit avant accord</small></div>
      <div class="grid">${Object.keys(d.prices).map(id=>card(id,'try',shop===id,names[id]+'<br>'+(p.owned.includes(id)?'Acquis':d.prices[id]+' PO'))).join('')}</div>
      <div class="actions">${go('Annuler','camp')}${owned?go('Ma tenue','bag','primary'):btn(cost>p.gold?'Il manque '+(cost-p.gold)+' PO':'Acheter · '+cost+' PO','buy',shop,'primary',cost>p.gold?'disabled':'')}</div>`);
  }
  function forge() {
    const cost=d.fees[p.tier];
    const hint=p.tier===1?'Essai du rang II · quatre teintes incluses.':p.level===1?'Finition originale. Appliquer une teinte rétablit le meilleur rang.':'Choisis une finition. Les teintes déjà acquises sont gratuites.';
    return split(hero('arm',true)+swap(),`
      <div class="row"><h3>Brassard des Écailles</h3><small>Rang ${p.tier} / 4</small></div>
      <p class="description">${hint}</p>
      <div class="grid four">${tones.map((name,i)=>btn(`<span class="dot" style="background:${colors[i]}"></span>${name}`,'tint',i,'item',`aria-pressed="${tint===i}"`)).join('')}</div>
      <div class="actions">${p.tier>1?btn('Appliquer','finish',tint,'primary'):''}
      ${cost?btn('Rang '+(p.tier+1)+' · '+cost+' PO','upgrade',p.tier+1,'primary',p.gold<cost?'disabled':''):'<small>Rang maximal</small>'}</div>
      ${p.tier>1?'<div class="actions">'+Array.from({length:p.tier},(_,i)=>btn(['Original','II','III','IV'][i],'level',i+1,'',`aria-pressed="${p.level===i+1}"`)).join('')+'</div>':''}`);
  }
  function trophy() {
    return split(`<div class="loot" style="${p.victory?'':'filter:grayscale(1)'}"><img src="../assets/badges/badge_dragonastral.webp" alt="Dragon Astral"></div>`,`
      <div class="row"><h2>Dragon Astral</h2><small class="mint">${p.victory?'Vaincu':'À vaincre'}</small></div>
      <p>Tour du Mage · Semaine 4</p>
      <div class="row"><img class="badge" src="../assets/badges/badge_tourdumage.webp" alt="Badge Tour du Mage"><div class="description">Fin de campagne simulée<br>Badge, Cape étoilée et 70 PO au total.</div></div>
      <div class="actions">${p.victory?go(p.prize?'Revoir le butin':'Ouvrir le coffre','chest','primary'):btn('Simuler la victoire','win','','primary')}</div>`,true);
  }
  function chest() {
    if(!p.victory)return trophy();
    const won=!!p.prize;
    const note={crown:'Diadème à porter sur le front.',stars:'Halo astral sur la Cape étoilée déjà acquise.',egg:'Après cinq séances, Pyrolins pourra prendre une forme astrale.'};
    const preview=tryOn&&pick!=='egg'?hero(pick):`<div class="loot">${icon(pick)}</div>`;
    return split(preview,`
      <h3>${won?'Butin obtenu':'Choisis une récompense'}</h3>
      ${won?'<p>'+lootName[pick]+'</p>':'<div class="grid">'+d.loot.map(id=>card(id,'pick',pick===id,lootName[id])).join('')+'</div>'}
      <p class="description">${note[pick]}</p>
      <div class="actions">${won?go(pick==='egg'?'Au refuge':'Ma tenue',pick==='egg'?'pet':'bag','primary'):
        (pick==='egg'?go('Plus tard','camp'):btn(tryOn?'Voir l’objet':'Essayer','preview'))+btn('Choisir','claim',pick,'primary')}</div>`,true);
  }
  function refuge() {
    const next=d.thresholds.find(v=>v>p.sessions);
    const count=p.prize==='egg'?5:4;
    return split(`<div class="loot" data-form="${form}">${icon(form,true)}</div>`,`
      <div class="row"><h2>Pyrolins</h2><small>${p.sessions} séances</small></div>
      <progress aria-label="Lien avec Pyrolins" value="${Math.min(75,p.sessions)}" max="${next||75}"></progress>
      <p class="description">${p.prize==='egg'?(p.hatch<5?'Œuf astral · '+p.hatch+' / 5 séances':'Forme astrale débloquée !'):next?'Prochaine évolution à '+next+' séances.':'Toutes les évolutions sont disponibles.'}</p>
      <div class="grid four">${d.stages.slice(0,count).map((id,i)=>card(id,'form',form===id,forms[i]+(d.available(p,id)?'':' · '+(d.thresholds[i]||'œuf')))).join('')}</div>
      <div class="actions">${btn(d.available(p,form)?p.pet===form?'Active':'Activer':'Aperçu','pet',form,'',p.pet===form||!d.available(p,form)?'disabled':'')}${btn('Simuler 1 séance','train','','primary')}</div>`,true);
  }
  function render(keep=false) {
    const panel=document.querySelector('.panel'), scroll=panel?.scrollTop||0;
    const active=document.activeElement, focus=active?.dataset;
    $('stage').dataset.view=screen==='chest'&&!p.victory?'trophy':screen;
    $('gold').textContent=p.gold;
    $('title').textContent=title[screen];
    $('back').textContent=screen==='camp'?'?':'←';
    $('back').setAttribute('aria-label',screen==='camp'?'Mode d’emploi':'Retour au camp');
    document.querySelector('nav').innerHTML=Object.entries(nav).map(([k,name])=>go(pict(k)+name,k)).join('');
    document.querySelector('nav [data-go="'+screen+'"]')?.setAttribute('aria-current','page');
    $('view').innerHTML=({camp,bag,shop:boutique,forge,trophy,chest,pet:refuge})[screen]();
    if(keep){
      if(panel&&document.querySelector('.panel'))document.querySelector('.panel').scrollTop=scroll;
      if(focus?.act)Array.from(document.querySelectorAll('main button')).find(b=>b.dataset.act===focus.act&&b.dataset.id===focus.id)?.focus({preventScroll:true});
    }
  }
  document.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b||b.disabled)return;
    const {act,id,go:target}=b.dataset;
    if(target){show(target);return;}
    switch(act){
      case 'about':return screen==='camp'?about():show('camp');
      case 'cancel':return $('dialog').close();
      case 'accept':$('dialog').close();return pending?.();
      case 'resetPrompt':
        $('dialog').close();
        return ask('Recommencer la démo ?','Les achats, le butin et les séances de cette démonstration seront réinitialisés. Ton profil sportif reste intact.','Recommencer',()=>change('reset',null,'Démo réinitialisée','camp'));
      case 'try':shop=id;break;
      case 'pick':pick=id;tryOn=false;break;
      case 'preview':tryOn=!tryOn;break;
      case 'form':form=id;break;
      case 'tint':tint=Number(id);if(p.level===1&&p.tier>1)tryOn=true;break;
      case 'win':return ask('Dragon Astral','Simuler une première victoire et la fin de la Tour du Mage ? Tu gagneras 20 + 50 PO fictives, la cape, le badge et un choix de butin.','Simuler',()=>change('victory',null,'Victoire ! Cape et 70 PO de démo acquises.','chest'));
      case 'claim':return ask(lootName[id],'Un seul choix pour ce coffre de démonstration. La Cape étoilée reste acquise.','Confirmer',()=>change('choose',id,'Butin enregistré','chest'));
      case 'upgrade':case 'buy':{
        const cost=act==='buy'?d.prices[id]:d.fees[p.tier];
        const choice=act==='buy'?id:{tier:Number(id),tint};
        return ask(act==='buy'?names[id]:'Brassard · Rang '+id,`Dépenser ${cost} PO de démo ? Il te restera ${p.gold-cost} PO.`,'Confirmer',()=>change(act,choice,act==='buy'?'Achat ajouté à l’inventaire':'Rang débloqué'));
      }
      case 'train':return change(act,id,'Séance simulée · +10 PO de démo');
      case 'level':case 'finish':return change(act,Number(id),'Brassard équipé');
      default:return change(act,id);
    }
    render(true);
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog').open&&screen!=='camp')show('camp')});
  window.addEventListener('storage',e=>{
    if(!temp&&e.key===d.key){
      try{p=d.read(storage);$('dialog').close();show('camp');notice('Démo actualisée');}catch{notice('Sauvegarde illisible.');}
    }
  });
  show('camp');
  if(temp)notice('Stockage indisponible. Démo temporaire.');
})();
