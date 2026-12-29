// Exécuter avec Playwright et CHROME_PATH si nécessaire. Profil éphémère, hors connexion.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
  try {
    const errors=[];
    const page=await browser.newPage({offline:true,reducedMotion:'reduce'});
    page.setDefaultTimeout(4000);
    page.on('pageerror',err=>errors.push(err.message));
    page.on('requestfailed',r=>errors.push(r.url().slice(0,80)));
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'pilote/index.html')).href);
    const click=async selector=>{await page.locator(selector).first().click();await page.evaluate(()=>navigator.locks?.request(CampDemo.key,()=>true))};
    const act=(name,id)=>click('[data-act="'+name+'"]'+(id?'[data-id="'+id+'"]':''));
    const nav=name=>click('nav [data-go="'+name+'"]');
    const status=()=>page.evaluate(()=>CampDemo.read(localStorage));
    for (const [width,height] of [[320,568],[360,800],[390,844],[412,915],[768,1024],[1366,768],[844,390]]) {
      await page.setViewportSize({width,height});
      for (const screen of ['camp','bag','forge','shop','pet','trophy','chest']){
        await nav('camp');
        if(screen!=='camp')await click('[data-go="'+screen+'"]');
        const result=await page.evaluate(()=>{
          const rect=document.querySelector('nav').getBoundingClientRect();
          const scene=document.querySelector('.scene');
          const blocked=scene?[...scene.querySelectorAll('button')].filter(el=>{
            const b=el.getBoundingClientRect();
            return !el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
          }).map(b=>b.textContent):[];
          return [rect.bottom<=innerHeight+.1,document.body.scrollWidth<=innerWidth,
            document.querySelector('#stage').scrollWidth<=innerWidth,blocked];
        });
        assert.deepEqual(result,[true,true,true,[]],width+' / '+screen+' '+JSON.stringify(result));
        if(screen==='shop'){
          const merchant=await page.locator('.preview').evaluate(el=>{
            const layer=getComputedStyle(el,'::after');
            // Largeurs visibles des deux dessins après mise à l’échelle proportionnelle.
            const vendor=Math.min(parseFloat(layer.width),parseFloat(layer.height)*2/3);
            const hero=el.querySelector('.hero > svg').getBoundingClientRect();
            const model=Math.min(hero.width,hero.height*660/1024);
            return [layer.backgroundSize,layer.backgroundImage!=='none',vendor/model];
          });
          assert.deepEqual(merchant.slice(0,2),['contain',true]);
          assert.ok(merchant[2]>=1 && merchant[2]<1.25,width+' / taille du marchand '+merchant[2]);
        }
        if(screen==='pet'){
          for(const form of ['young','adult','legend','pet']){
            await act('form',form);
            const aligned=await page.locator('.loot > svg').evaluate(svg=>{
              const pen=svg.closest('.preview').getBoundingClientRect();
              const cushion=pen.top-110+.89*(pen.height+122);
              return svg.getAttribute('preserveAspectRatio')==='xMidYMax meet' &&
                Math.abs(svg.getBoundingClientRect().bottom-cushion)<1;
            });
            assert.ok(aligned,width+' / '+form);
          }
        }
      }
    }
    await page.setViewportSize({width:390,height:844});
    // La doublure et son ourlet doivent traverser le centre du masque derrière le héros.
    for(const model of ['femme','homme']){
      for(const cape of ['cape','stars']){
        const visible=await page.evaluate(({model,cape})=>{
          const host=document.createElement('div');
          host.innerHTML=Portrait.draw(model,{cape});
          document.body.append(host);
          const mask=host.querySelector('clipPath path');
          const body=host.querySelector('svg[width="660"]');
          const points=cape==='cape'?[[913,600],[913,740]]:[[930,420],[930,566]];
          const ok=!!(mask.compareDocumentPosition(body)&Node.DOCUMENT_POSITION_FOLLOWING)
            && points.every(([x,y])=>mask.isPointInFill(Object.assign(mask.ownerSVGElement.createSVGPoint(),{x,y})));
          host.remove();
          return ok;
        },{model,cape});
        assert.ok(visible,model+' / '+cape);
      }
    }
    await nav('bag');await act('model');await act('clear');assert.deepEqual((await status()).gear,{});
    await act('set');await act('wear','feet');assert(!(await status()).gear.feet);
    await act('wear','feet');await nav('shop');await act('try','sun');await act('buy');await act('cancel');
    assert.equal((await status()).gold,300);
    await act('buy');await act('accept');await nav('bag');await act('wear','sun');
    await click('[data-go="forge"]');await act('tint','1');await act('upgrade');await act('accept');assert.equal((await status()).tint,1);
    await act('tint','2');await act('finish');await act('level','1');await act('level','2');
    assert.equal((await status()).gold,220);assert.equal((await status()).tint,2);
    await nav('camp');await act('win');await act('accept');
    await act('preview');await page.reload();await click('[data-go="chest"]');
    assert.equal((await status()).gold,290);
    await act('pick','egg');await act('claim');await act('accept');await nav('pet');
    for(let i=0;i<5;i++)await act('train');
    await act('form','astral');await act('pet');await page.reload();
    const final=await status();
    assert.equal(final.pet,'astral');assert.equal(final.model,'homme');assert.equal(final.prize,'egg');
    assert.equal(final.gold,340);assert.equal(final.sessions,15);
    await click('#back');await act('resetPrompt');await act('accept');assert.equal((await status()).gold,300);
    for (const id of ['stars','crown']) {
      await act('win');await act('accept');await act('pick',id);await act('preview');
      await act('claim');await act('accept');
      assert.equal((await status()).prize,id);
      await nav('bag');await act('model');await nav('camp');
      await click('#back');await act('resetPrompt');await act('accept');
    }
    assert.deepEqual(errors,[]);
    console.log(browser.version(), '• sept formats, achat, forge, coffre, rechargement, éclosion et remise à zéro OK');
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
