const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const dir = path.join(__dirname,'../pilote');
const portrait = vm.runInNewContext(fs.readFileSync(path.join(dir,'portrait.js'),'utf8')+'\nPortrait');
for (const model of ['femme','homme']) {
  test(model+' • 64 tenues, ancrages et fichiers',()=>{
    for (let mask=0;mask<64;mask++) {
      const worn=portrait.slots.filter((_,i)=>mask & (1<<i));
      const html=portrait.draw(model,Object.fromEntries(worn.map(id=>[id,id])));
      const count=worn.reduce((n,id)=>n+(['feet','arm'].includes(id)?2:1),1);
      const images=[...html.matchAll(/href="([^"]+)"/g)];
      assert.equal(images.length,count);
      assert(!/NaN|undefined/.test(html));
      for (const [,file] of images) assert(fs.existsSync(path.resolve(dir,file)));
    }
  });
}
test('les masques sont réservés au rendu porté et ne se recouvrent pas entre portraits',()=>{
  const worn=Object.fromEntries(portrait.slots.map(id=>[id,id]));
  const scenes=[portrait.draw('femme',worn),portrait.draw('homme',{...worn,head:'crown',cape:'stars'})];
  const references=new Set();
  for(const scene of scenes){
    assert.match(scene,/height="834" overflow="hidden"/);
    const clips=[...scene.matchAll(/<clipPath id="([^"]+)"/g)];
    assert.equal(clips.length,8);
    for(const [,id] of clips){
      assert(!references.has(id));
      references.add(id);
      assert(scene.includes('clip-path="url(#'+id+')"'));
    }
  }
  assert.match(portrait.draw('femme',{}),/height="1024" overflow="hidden"/);
  for(const id of [...portrait.slots,'crown','stars','garnet'])assert(!portrait.icon(id).includes('clipPath'));
});
