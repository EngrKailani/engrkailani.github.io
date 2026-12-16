/* Explicit activation of prepared media, only after exact reviewed bytes are present. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const file=p=>path.join(root,p);
const read=p=>fs.readFileSync(file(p),'utf8');
const plan=JSON.parse(read('data/nasa-media-plan.json'));
const errors=[];
for(const entry of plan){
 if(!fs.existsSync(file(entry.src))){errors.push('Missing '+entry.src);continue;}
 if(crypto.createHash('sha256').update(fs.readFileSync(file(entry.src))).digest('hex')!==entry.sha256)errors.push('Hash mismatch '+entry.src);
}
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
const slots=JSON.parse(read('data/media-slots.json'));
for(const {slot,sha256,...item} of plan){
 if(slot==='hero')continue;
 const target=slots.find(s=>s.id===slot);
 if(!target)throw Error('Missing gallery '+slot);
 if(!target.items.some(x=>x.src===item.src))target.items.push(item);
}
const hero=plan.find(x=>x.slot==='hero');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const index=read('index.html');
if(!/<figure class="hero-photo">[\s\S]*?<\/figure>/.test(index))throw Error('Missing homepage portrait');
const updated=index.replace(/<figure class="hero-photo">[\s\S]*?<\/figure>/,`<figure class="hero-photo">\n        <img src="${esc(hero.src)}" alt="${esc(hero.alt)}" width="${hero.width}" height="${hero.height}" fetchpriority="high" decoding="async">\n        <figcaption>${esc(hero.caption)}</figcaption>\n      </figure>`);
fs.writeFileSync(file('data/media-slots.json'),JSON.stringify(slots,null,2)+'\n');
fs.writeFileSync(file('index.html'),updated);
require('./portfolio-layout.js').syncLayout('--write');
console.log('Activated ten verified NASA media files. Review and commit the generated changes.');
