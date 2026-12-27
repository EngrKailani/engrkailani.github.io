/* Static navigation and optional media galleries. Run --write after editing media-slots.json. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
function navLinks(page){const prefix=page.startsWith("projects/")?"../":"";const link=(href,label,current)=>`<a href="${href}"${current?' aria-current="page"':''}>${label}</a>`;return [link(prefix+"index.html","Home",page==="index.html"),link(prefix+"research.html","Research",page==="research.html"),link(prefix+"projects/index.html","Projects",page==="projects/index.html"),link(prefix+"about.html","About",page==="about.html"),link(prefix+"resume.html","Résumé",page==="resume.html"||page==="academic-cv.html")].join("\n      ")}
function updateNav(page,html){let out=html.replace(/<a class="cosmic-site-brand"[^>]*>/g,'<a class="cosmic-site-brand" href="'+(page==="index.html"?"#top":"/index.html")+'" aria-label="Kailani Alarcon portfolio home">').replace(/(<div class="cosmic-(?:desktop|mobile)-links">)[\s\S]*?<\/div>/g,(_,start)=>start+"\n      "+navLinks(page)+"\n    </div>");const prefix=page.startsWith("projects/")?"../":"";return out.replace(/(<nav class="site-footer-navigation" aria-label="Footer navigation">)[\s\S]*?<a href="(#[^"]+)">Back to top<\/a><\/nav>/g,(_,start,anchor)=>start+`<a href="${prefix}index.html">Home</a><a href="${prefix}research.html">Research</a><a href="${prefix}projects/index.html">Projects</a><a href="${prefix}about.html">About</a><a href="${prefix}resume.html">Résumé</a><a href="${anchor}">Back to top</a></nav>`)}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function figure(x,prefix){if(x.reference)return `<figure class="portfolio-reference"><a class="reference-image-link" href="${esc(x.source)}" data-reference-src="${esc(x.src)}" data-reference-alt="${esc(x.alt)}" data-reference-width="${x.width}" data-reference-height="${x.height}"><span class="reference-image-fallback">View original image</span></a><figcaption>${esc(x.caption)} <span class="reference-credit">${esc(x.credit)} · <a href="${esc(x.license)}">${esc(x.rights)}</a> · <a href="${esc(x.source)}">Source</a></span></figcaption></figure>`;return `<figure><a href="${prefix}${esc(x.src)}"><img src="${prefix}${esc(x.src)}" alt="${esc(x.alt)}" width="${x.width}" height="${x.height}" loading="lazy" decoding="async"></a><figcaption>${esc(x.caption)}</figcaption></figure>`}
function galleryHtml(slot,items,page){if(!items.length)return "";const prefix=page.startsWith("projects/")?"../":"";const heading=slot.level||2;return `<section class="portfolio-gallery${slot.portraits?" portfolio-gallery--portraits":""}${items.length===1?" portfolio-gallery--single":""}${items.every(x=>x.reference)?" portfolio-gallery--references":""}" aria-labelledby="media-${slot.id}"><h${heading} id="media-${slot.id}">${esc(slot.title)}</h${heading}><div class="portfolio-gallery-grid">\n${items.map(x=>figure(x,prefix)).join("\n")}\n</div></section>`}
function marker(slot,items,page){const html=galleryHtml(slot,items,page);return `<!-- media:${slot.id}:start -->${html?"\n"+html+"\n":""}<!-- media:${slot.id}:end -->`}
function syncLayout(mode='--check'){
 const slots=JSON.parse(fs.readFileSync(path.join(root,'data/media-slots.json'),'utf8'));
 const pages=[...fs.readdirSync(root).filter(p=>p.endsWith('.html')),...fs.readdirSync(path.join(root,'projects')).filter(p=>p.endsWith('.html')).map(p=>'projects/'+p)];
 const seen=new Set();for(const s of slots){
  if(!pages.includes(s.page)||seen.has(s.id)||!Array.isArray(s.items)||!/^[a-z0-9-]+$/.test(s.id))throw Error('Invalid media slot: '+s.id);seen.add(s.id);
  if(s.items.length>6)throw Error('Maximum six supporting images per gallery: '+s.id);
  for(const x of s.items){
   const local=/^(?:assets|projects)\/[\w./-]+\.(?:webp|png|jpe?g|svg)$/i.test(x.src)&&!x.src.split('/').includes('..')&&fs.existsSync(path.join(root,x.src));
   const allowed=new Set(['d2pn8kiwq2w21t.cloudfront.net','upload.wikimedia.org','thumb.wikimedia.org','images-assets.nasa.gov']);
   const https=v=>typeof v==='string'&&v.startsWith('https://');
   const external=x.reference===true&&https(x.src)&&allowed.has(new URL(x.src).hostname)&&https(x.source)&&https(x.license)&&x.credit?.trim()&&x.rights?.trim()&&/external/i.test(x.caption||'');
   if(!(local||external)||!x.alt?.trim()||!x.caption?.trim()||!Number.isInteger(x.width)||!Number.isInteger(x.height)||x.width<1||x.height<1)throw Error('Invalid or missing image: '+x.src);
  }
 }
 const stale=[];for(const p of pages){const target=path.join(root,p),original=fs.readFileSync(target,'utf8');let html=updateNav(p,original);
  for(const s of slots.filter(s=>s.page===p)){const re=new RegExp('<!-- media:'+s.id+':start -->[\\s\\S]*?<!-- media:'+s.id+':end -->');if(!re.test(html))throw Error('Missing slot '+s.id+' in '+p);html=html.replace(re,()=>marker(s,s.items,p));}
  if(html!==original){stale.push(p);if(mode==='--write')fs.writeFileSync(target,html,'utf8')}
 }
 if(mode!=='--write'&&stale.length)console.error('Stale layout: '+stale.join(', '));
 return mode==='--write'||stale.length===0;
}
if(require.main===module){const ok=syncLayout(process.argv[2]||'--check');if(!ok)process.exitCode=1;else console.log('Shared navigation and optional media slots synchronized')}
module.exports={syncLayout};
