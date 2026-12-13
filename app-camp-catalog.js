/* Huit séries. Une case peut accepter plusieurs identifiants historiques. */
window.FitnessRpgCollections = (() => {
  const slots = ["head","belt","outfit","cape","arm","feet"];
  const bases = ["Diadème","Ceinture","Plastron","Cape","Brassards","Bottes"];
  const prices = {feet:40,arm:75,outfit:100,cape:150};
  const definitions = [
    ["jade","Dragon d’émeraude","du Dragon d’émeraude","Souffle de jade","#4bffb5","dragon-apprenti","✧"],
    ["braise","Forge du guerrier","des braises","Étincelles","#ff6538","forge-guerrier","✴"],
    ["lune","Archimage lunaire","du clair de lune","Halo de lune","#c195ff","archimage-corps","☾"],
    ["sylphe","Gardien des sylphes","des frondaisons","Vent des bois","#bcf65d","ballet-sylphes","❧"],
    ["bastion","Chevalier du Rempart","du bastion","Cercle du bastion","#67a9ff","rempart-heros","♜"],
    ["aube","Champion solaire","du soleil impérial","Aube impériale","#ffba41","champion-arenes","☀"],
    ["givre","Seigneur des glaces","des glaces","Givre","#99f5ff","grand-maitre-arcanes","❄"],
    ["pins","Rôdeur des frontières","des frontières","Brume des pins","#80d7cd","marche-aventurier","✦"]
  ];
  const existing = {
    jade:{arm:["dragon-scales-arm"],cape:["emerald-cloak"],
      belt:["belt-dragon-apprenti","belt-dragon-disciple","belt-dragon-maitre"]},
    braise:{cape:["trophy-forge-cape"]},
    bastion:{head:["trophy-rampart-knight"]}
  };
  const sets = definitions.map(([id,name,suffix,aura,color,program,sigil],index)=>{
    const pieces = slots.map((slot,i)=>{
      const old = existing[id]?.[slot];
      const ids = old || ["set-"+id+"-"+slot];
      const source = slot==="head"?"boss":slot==="belt" || ids[0]==="trophy-forge-cape"?"campaign":"shop";
      return {ids,slot,source,item:old?null:{
        id:ids[0],slot,name:bases[i]+" "+suffix,style:slot==="feet"?"traveler":"collection-"+slot,
        ...(source==="shop"?{price:prices[slot]}:{})
      }};
    });
    return {id,index,name,color,program,sigil,pieces,
      aura:{id:"aura-"+id,name:aura,slot:"aura",style:"collection-aura",color,sigil}};
  });
  const items = new Map(), membership = new Map();
  for(const set of sets){
    for(const piece of set.pieces){
      if(piece.item) items.set(piece.item.id,piece.item);
      for(const id of piece.ids) membership.set(id,{set,piece});
    }
    items.set(set.aura.id,set.aura);
    membership.set(set.aura.id,{set,piece:{slot:"aura",source:"set"}});
  }
  function progress(set,owned){
    return set.pieces.filter(piece=>piece.ids.some(id=>owned.includes(id))).length;
  }
  // Traiter les acquisitions sur la copie de travail de la commande, avant son unique écriture.
  function grant(camp){
    const owned=new Set(camp.owned);
    const added=[];
    function give(id){
      if(!owned.has(id)) { owned.add(id); added.push(id); }
    }
    for(const set of sets){
      for(const piece of set.pieces){
        if(piece.source==="boss" && camp.claims[JSON.stringify(["boss",set.program,2])]) give(piece.ids[0]);
        if(piece.source==="campaign"){
          for(const id of piece.ids){
            const program=set.id==="jade"?id.slice(5):set.program;
            const historical = {"forge-guerrier":"trophy-forge-cape","marche-aventurier":"trophy-trail-compass",
              "ballet-sylphes":"trophy-sylph-ribbon"}[program] || "trophy-campaign-"+program;
            if(camp.claims[JSON.stringify(["campaign",program])] || owned.has(historical)) give(id);
          }
        }
      }
      if(set.pieces.every(p=>p.ids.some(id=>owned.has(id)))) give(set.aura.id);
    }
    if(added.length) camp.owned.push(...added);
    return added;
  }
  function valid(camp){
    return sets.every(set=>!camp.owned.includes(set.aura.id) ||
      (progress(set,camp.owned)===6 && camp.owned.indexOf(set.aura.id)===camp.owned.lastIndexOf(set.aura.id)));
  }
  function restore(camp){
    const copy={...camp,owned:[...camp.owned]};
    return grant(copy).length?copy:camp;
  }
  const rarityNames=["● Commun","◆ Peu commun","✦ Rare","✪ Épique","♛ Légendaire","✵ Mythique"];
  function rarity(item){
    if(item.price!==undefined) return item.price<=40?0:item.price<=75?1:2;
    const source=membership.get(item.id)?.piece.source;
    if(source==="set") return 5;
    return source==="campaign" || item.id.startsWith("trophy-campaign-")?4:3;
  }
  function origin(item){
    const member=membership.get(item.id);
    if(!member) return null;
    const {set,piece}=member;
    const api=window.FitnessRpgPrograms;
    const program=set.id==="jade" && piece.slot==="belt"?item.programId:set.program;
    const title=api?.getProgram?.(program)?.title || program;
    switch(piece.source){
      case "set":return "Posséder les six pièces de la collection "+set.name+".";
      case "boss":return "Vaincre "+(api?.getProgramBoss?.(program,2)?.title || "le boss")+" · "+title+" · semaine 2.";
      case "campaign":return "Terminer le programme "+title+".";
      default:return "Boutique du campement";
    }
  }
  return {sets,slots,items,membership,progress,grant,valid,restore,origin,rarity,rarityNames};
})();
