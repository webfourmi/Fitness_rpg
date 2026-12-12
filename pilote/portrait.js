'use strict';
// Repères en pixels sur les canevas de 660 × 1024 du jeu.
// Un atlas par famille. Les vignettes et les pièces portées partagent les mêmes dessins.
const Portrait = (() => {
  const regions = {
    young:[87,8,507,556],adult:[638,1,592,580],legend:[34,580,600,654],astral:[668,618,566,605],
    head:[130,70,405,162], belt:[700,87,425,158], outfit:[155,316,374,449],
    cape:[671,296,485,480], arm:[238,800,184,388], feet:[815,797,187,402],
    pet:[29,8,563,592], stars:[625,26,607,594], crown:[24,665,583,519], egg:[695,667,480,563]
  };
  const names = {head:'Diadème',belt:'Ceinture',outfit:'Plastron',cape:'Cape',arm:'Brassards',feet:'Bottes',
    pet:'Pyrolins',stars:'Cape étoilée',crown:'Diadème des constellations',egg:'Œuf astral'};
  Object.assign(names,{young:'Jeune',adult:'Adulte',legend:'Légendaire',astral:'Astral',moon:'Aura lunaire',sun:'Aura solaire',garnet:'Bandeau grenat'});
  const slots = ['head','outfit','feet','cape','arm','belt'];
  const anchors = {
    femme:{
      cape:[[64,196,520,668]],head:[[288,68,106,38,-5]],crown:[[280,12,119,91,-5]],
      outfit:[[208,196,241,248]],belt:[[272,378,139,49,1]],
      arm:[[179,358,74,133,19],[410,356,71,134,-16]],
      feet:[[147,794,131,217,5,true],[348,797,151,213,-5]]
    },
    homme:{
      cape:[[44,148,563,719]],head:[[285,39,110,38,-5]],crown:[[280,-2,119,79,-5]],
      outfit:[[169,147,287,304]],belt:[[240,370,192,50]],
      arm:[[150,343,81,142,8],[413,336,81,147,-15]],
      feet:[[142,793,142,219,7,true],[344,795,160,214,-6]]
    }
  };
  function piece(id,placement,style='') {
    const [x,y,w,h,angle=0,mirror=false]=placement;
    if(id==='garnet'){ id='head'; style='filter:hue-rotate(-128deg)'; }
    const source=slots.includes(id)?'tenue.webp':['young','adult','legend','astral'].includes(id)?'dragons.webp':'astral.webp';
    return `<g transform="translate(${x+w/2} ${y+h/2}) rotate(${angle}) scale(${mirror?-1:1} 1)" style="${style}">
      <svg x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" overflow="hidden"
        viewBox="${regions[id].join(' ')}" preserveAspectRatio="none">
        <image href="${source}" width="1254" height="1254"/>
      </svg></g>`;
  }
  function icon(id) {
    if(['moon','sun'].includes(id))return `<span aria-hidden="true" class="orb ${id}">${id==='sun'?'☀':'☾'}</span>`;
    const [,,w,h]=regions[id==='garnet'?'head':id],scale=94/Math.max(w,h);
    return `<svg aria-hidden="true" viewBox="0 0 100 100">${piece(id,[50-w*scale/2,50-h*scale/2,w*scale,h*scale])}</svg>`;
  }
  function draw(model,gear,styles={}) {
    const pose=anchors[model];
    function layer(slot) {
      const id=gear[slot];
      if (!id) return '';
      return (pose[id]||pose[slot]).map(rect=>piece(id,rect,styles[id])).join('');
    }
    const label=(model==='femme'?'Héroïne':'Héros')+' · '+(Object.values(gear).map(id=>names[id]).join(', ')||'Tenue de base');
    return `<svg role="img" aria-label="${label}" viewBox="0 0 660 1024">
      ${layer('cape')}<image href="../assets/heros-campement/${model==='femme'?'heroine':'heros'}.webp" width="660" height="1024"/>
      ${['feet','outfit','belt','arm','head'].map(layer).join('')}</svg>`;
  }
  return {draw,icon,names,slots};
})();
