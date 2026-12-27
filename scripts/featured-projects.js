/* Keep the curated homepage cards in one editable data file. No runtime dependency. */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function card(p){const e=escapeHtml;return `        <article class="work-card${p.spotlight?" work-card--spotlight":""}">
          <figure><img class="fit-contain" src="${e(p.image)}" alt="${e(p.alt)}" width="${p.width}" height="${p.height}" loading="eager" decoding="async"><figcaption class="work-media-note">${e(p.provenance)}</figcaption></figure>
          <div class="work-card-content">
            <p class="project-meta">${e(p.context)}</p>
            <h3><a href="${e(p.href)}">${e(p.title)}</a></h3>
            <p class="work-result"><strong>${e(p.evidenceLabel)}:</strong> ${e(p.evidence)}</p>
            <a class="case-link" href="${e(p.href)}">${e(p.action)} <span aria-hidden="true">→</span></a>
          </div>
        </article>`}
function syncFeatured(mode='--check'){
  const projects=JSON.parse(fs.readFileSync(path.join(root,'data/featured-projects.json'),'utf8'));
  if(projects.length!==3 || new Set(projects.map(p=>p.href)).size!==3)throw Error('Expected three unique featured projects');
  for(const p of projects){
    if(!['My contribution','Outcome'].includes(p.evidenceLabel))throw Error('Missing or invalid evidence label: '+p.title);
    const dest=p.href.split('#')[0];
    if(!fs.existsSync(path.join(root,dest))||!fs.existsSync(path.join(root,p.image)))throw Error('Missing featured project asset: '+p.title);
  }
  const page=path.join(root,'index.html');
  const html=fs.readFileSync(page,'utf8');
  const marker=/<!-- featured-projects:start -->[\s\S]*?<!-- featured-projects:end -->/;
  if(!marker.test(html))throw Error('Featured projects markers missing');
  const expected='<!-- featured-projects:start -->\n'+projects.map(card).join('\n\n')+'\n      <!-- featured-projects:end -->';
  const output=html.replace(marker,()=>expected);
  if(mode==='--write'){fs.writeFileSync(page,output,'utf8');return true;}
  return output===html;
}
if(require.main===module){
  const ok=syncFeatured(process.argv[2]||'--check');
  console.log(ok?'Featured projects synchronized':'Featured projects stale; run node scripts/featured-projects.js --write');
  if(!ok)process.exitCode=1;
}
module.exports={syncFeatured};
