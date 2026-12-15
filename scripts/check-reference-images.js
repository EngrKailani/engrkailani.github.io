/* Review remote image availability without interpreting temporary network blocks as broken files. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const slots=JSON.parse(fs.readFileSync(path.join(root,'data/media-slots.json'),'utf8'));
const refs=slots.flatMap(slot=>slot.items.filter(x=>x.reference).map(x=>({slot:slot.id,src:x.src,source:x.source})));
async function check(ref){try{
 const response=await fetch(ref.src,{redirect:'follow',signal:AbortSignal.timeout(12000),headers:{'User-Agent':'KailaniPortfolioLinkReview/1.0','Range':'bytes=0-1023'}});
 const type=response.headers.get('content-type')||'';
 if(response.body)await response.body.cancel();
 return {...ref,status:response.status,type,review:response.ok&&type.startsWith('image/')?'available':'review'};
 }catch(error){return {...ref,status:null,review:'review',error:String(error.message)}}}
(async()=>{const result=await Promise.all(refs.map(check));const dir=path.join(root,'quality-artifacts');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'reference-images.json'),JSON.stringify(result,null,2)+'\n');for(const x of result)console.log(x.review.toUpperCase(),x.slot,x.status??x.error,x.src);if(result.some(x=>x.review==='review'))console.warn('Some source images require review; the portfolio retains original source links.')})();
