'use strict';
// État de démonstration autonome. Aucune clé du profil Fitness RPG.
const CampDemo = (() => {
  const key = 'camp-legendes-demo-v1';
  const base = ['head','outfit','feet','cape','arm','belt'];
  const slots = Object.fromEntries(base.map(id=>[id,id]));
  Object.assign(slots,{moon:'aura',sun:'aura',garnet:'head',stars:'cape',crown:'head'});
  const prices = {garnet:40,moon:35,sun:50};
  const fees = [0,30,60,100];
  const loot = ['crown','stars','egg'];
  const stages = ['pet','young','adult','legend','astral'];
  const thresholds = [0,10,30,75];
  const fresh = () => ({
    rev:0, model:'femme', gold:300, owned:[...base], gear:Object.fromEntries(base.map(k=>[k,k])),
    tier:1, level:1, tint:0, sessions:9, pet:'pet', victory:false, prize:null, hatch:0
  });
  function available(p,id) {
    return id==='astral'?p.hatch===5:thresholds[stages.indexOf(id)]<=p.sessions;
  }
  function valid(p) {
    const natural=n=>Number.isSafeInteger(n)&&n>=0;
    return !!p && natural(p.rev) && ['femme','homme'].includes(p.model) && natural(p.gold)
      && Array.isArray(p.owned) && p.owned.every(id=>typeof id==='string' && Object.hasOwn(slots,id))
      && p.owned.length===new Set(p.owned).size && base.every(id=>p.owned.includes(id))
      && p.gear && Object.entries(p.gear).every(([slot,id])=>p.owned.includes(id)&&slots[id]===slot)
      && [1,2,3,4].includes(p.tier) && [1,2,3,4].includes(p.level) && p.level<=p.tier
      && [0,1,2,3].includes(p.tint) && (!p.tint||p.tier>1)
      && natural(p.sessions) && natural(p.hatch) && p.hatch<=5 && available(p,p.pet)
      && typeof p.victory==='boolean' && p.owned.includes('stars')===p.victory
      && (p.prize===null || (p.victory && loot.includes(p.prize)))
      && (p.prize==='crown')===p.owned.includes('crown') && (!p.hatch||p.prize==='egg');
  }
  function apply(current,action,id) {
    const p=structuredClone(current);
    const pay=cost=>{
      if (p.gold<cost) throw Error('Solde insuffisant.');
      p.gold-=cost;
    };
    switch(action) {
      case 'reset': Object.assign(p,fresh(),{rev:current.rev}); break;
      case 'model': p.model=p.model==='femme'?'homme':'femme';break;
      case 'buy':
        if (!Object.hasOwn(prices,id)||p.owned.includes(id)) return current;
        pay(prices[id]); p.owned.push(id);break;
      case 'wear':
        if (!p.owned.includes(id)) return current;
        if(p.gear[slots[id]]===id) delete p.gear[slots[id]];
        else p.gear[slots[id]]=id;
        break;
      case 'set': for(const k of base) p.gear[k]=k;break;
      case 'clear': p.gear={};break;
      case 'upgrade':
        if(p.tier===4||id?.tier!==p.tier+1||![0,1,2,3].includes(id.tint))return current;
        p.tint=id.tint;
        pay(fees[p.tier]);p.level=++p.tier;p.gear.arm='arm';break;
      case 'finish':
        if(!Number.isInteger(id)||id<0||id>3||p.tier<2) return current;
        p.tint=id;p.level=p.tier;p.gear.arm='arm';break;
      case 'level':
        if(!Number.isInteger(id)||id<1||id>p.tier) return current;
        p.level=id;p.gear.arm='arm';break;
      case 'victory':
        if(p.victory) return current;
        p.victory=true;p.owned.push('stars');p.gold+=20+50;p.sessions++;break;
      case 'choose':
        if(!p.victory||p.prize||!loot.includes(id)) return current;
        p.prize=id;
        if(id==='crown') p.owned.push('crown');
        if(id!=='egg') p.gear[slots[id]]=id;
        break;
      case 'train':
        p.sessions++;p.gold+=10;
        if(p.prize==='egg' && p.hatch<5) p.hatch++;
        break;
      case 'pet':
        if(!available(p,id))return current;
        p.pet=id;break;
      default:return current;
    }
    p.rev++;
    if(!valid(p)) throw Error('Choix invalide.');
    return p;
  }
  function read(storage) {
    const raw=storage.getItem(key);
    if(raw===null)return fresh();
    const p=JSON.parse(raw);
    if(!valid(p))throw Error('Sauvegarde de démo illisible.');
    return p;
  }
  function commit(storage,rev,action,id) {
    const p=read(storage);
    if(p.rev!==rev)throw Error('Démo modifiée ailleurs. Actualise la page.');
    const next=apply(p,action,id);
    if(next!==p) {
      const raw=JSON.stringify(next);
      storage.setItem(key,raw);
      if(storage.getItem(key)!==raw) throw Error('Écriture non confirmée. Actualise la page.');
    }
    return next;
  }
  return {key,fresh,apply,read,commit,slots,fees,prices,stages,thresholds,available,loot};
})();
if(typeof module!=='undefined')module.exports=CampDemo;
