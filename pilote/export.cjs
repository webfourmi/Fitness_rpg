// Exporte une page autonome que l'on peut ouvrir sans serveur ni réseau.
const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.resolve(__dirname,file));
const text=file=>read(file).toString('utf8');
const assets=[...fs.readdirSync(__dirname).filter(s=>s.endsWith('.webp')),
  '../assets/heros-campement/heroine.webp','../assets/heros-campement/heros.webp',
  '../assets/badges/badge_dragonastral.webp','../assets/badges/badge_tourdumage.webp'];
const sources=Object.fromEntries(assets.map(file=>[file,read(file).toString('base64')]));
const bundle=`<script>
const files = ${JSON.stringify(sources)};
for (const path of Object.keys(files)) {
  const bytes=Uint8Array.from(atob(files[path]),c=>c.charCodeAt(0));
  files[path]=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
}
const css=document.createElement('style');
css.textContent=${JSON.stringify(text('camp.css'))}.replace(/url\\('([^']+)'\\)/g,(_,name)=>'url('+files[name]+')');
document.head.append(css);
</script>`;
const output=text('index.html').replace('<link rel="stylesheet" href="camp.css">',()=>bundle)
  .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>{
    const code=text(file).replace(/(src|href)="([^"]+?)"/g,(_,attr,url)=>attr+'="${files[`'+url+'`]}"');
    return '<script>\n'+code+'\n</script>';
  });
fs.writeFileSync(process.argv[2]||'Camp-Dragon.html',output);
