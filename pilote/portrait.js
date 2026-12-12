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
      cape:[[28,196,583,610]],head:[[288,68,106,38,-5]],crown:[[275,34,124,75,-5]],
      outfit:[[208,196,241,248]],belt:[[272,378,139,49,1]],
      arm:[[179,358,74,133,19],[410,356,71,134,-16]],
      feet:[[157,793,119,218,3,true],[351,793,137,218,-3]]
    },
    homme:{
      cape:[[14,148,618,662]],head:[[285,39,110,38,-5]],crown:[[278,9,121,67,-5]],
      outfit:[[169,147,287,304]],belt:[[240,370,192,50]],
      arm:[[150,343,81,142,8],[413,336,81,147,-15]],
      feet:[[150,793,124,218,4,true],[345,793,146,218,-4]]
    }
  };
  // Contours visibles sur le corps, en coordonnées de chaque planche.
  // Le V inversé des capes laisse passer le décor entre les jambes.
  const fronts = {
    cape:'M671 346Q915 304 1156 346V776H1037Q949 598 910 433Q875 598 785 776H671Z',
    stars:'M625 114Q930 31 1232 115V620H1080Q967 408 940 204Q890 438 773 620H625Z',
    head:'M130 182Q156 148 285 144L338 70L387 144Q499 146 535 182V199L379 180L337 231L292 180L130 199Z',
    crown:'M24 662H607V1018Q514 988 356 975L338 1180H287L275 975Q116 985 24 1018Z',
    belt:'M700 145Q755 133 820 130L860 87H981L1012 130L1125 145V223L1005 207L961 245H850L810 207L700 223Z',
    outfit:'M155 316H243Q279 391 339 396Q401 391 432 316H529V765H155Z',
    arm:'M238 800H422V1170Q330 1140 238 1170Z',
    feet:'M815 806Q904 837 1002 806V1199H815Z'
  };
  let maskId=0;
  function piece(id,placement,style='',worn=false) {
    const [x,y,w,h,angle=0,mirror=false]=placement;
    if(id==='garnet'){ id='head'; style='filter:hue-rotate(-128deg)'; }
    const source=slots.includes(id)?'tenue.webp':['young','adult','legend','astral'].includes(id)?'dragons.webp':'astral.webp';
    const clip=worn ? 'front-'+id+'-'+(++maskId) : '';
    return `<g transform="translate(${x+w/2} ${y+h/2}) rotate(${angle}) scale(${mirror?-1:1} 1)" style="${style}">
      <svg x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" overflow="hidden"
        viewBox="${regions[id].join(' ')}" preserveAspectRatio="none">
        ${clip?`<defs><clipPath id="${clip}"><path d="${fronts[id]}"/></clipPath></defs>`:''}
        <image href="${source}" width="1254" height="1254" ${clip?`clip-path="url(#${clip})"`:''}/>
      </svg></g>`;
  }
  function icon(id,grounded=false) {
    if(['moon','sun'].includes(id))return `<span aria-hidden="true" class="orb ${id}">${id==='sun'?'☀':'☾'}</span>`;
    const [,,w,h]=regions[id==='garnet'?'head':id],scale=94/Math.max(w,h);
    if(grounded)return `<svg aria-hidden="true" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax meet">${piece(id,[0,0,w,h])}</svg>`;
    return `<svg aria-hidden="true" viewBox="0 0 100 100">${piece(id,[50-w*scale/2,50-h*scale/2,w*scale,h*scale])}</svg>`;
  }
  function draw(model,gear,styles={}) {
    const pose=anchors[model];
    function layer(slot) {
      const id=gear[slot];
      if (!id) return '';
      return (pose[id]||pose[slot]).map(rect=>piece(id,rect,styles[id],true)).join('');
    }
    const label=(model==='femme'?'Héroïne':'Héros')+' · '+(Object.values(gear).map(id=>names[id]).join(', ')||'Tenue de base');
    return `<svg role="img" aria-label="${label}" viewBox="0 0 660 1024">
      ${layer('cape')}
      <svg width="660" height="${gear.feet?834:1024}" overflow="hidden">
        <image href="../assets/heros-campement/${model==='femme'?'heroine':'heros'}.webp" width="660" height="1024"/>
      </svg>
      ${['feet','outfit','belt','arm','head'].map(layer).join('')}</svg>`;
  }
  return {draw,icon,names,slots};
})();
