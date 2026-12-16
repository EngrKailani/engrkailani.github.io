/* Educational models; all data are fabricated. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PortfolioResearchModels=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
function segment(threshold){
 const width=96,height=64,truth=[],image=[],mask=[],particles=[[18,16,8],[38,42,7],[62,22,11],[81,46,6],[49,11,4],[13,51,4]];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 const t=particles.some(([cx,cy,r])=>(x-cx)**2+(y-cy)**2<r*r),noise=((x*37+y*73+x*y*13)%31)-15,v=Math.max(0,Math.min(255,Math.round((t?72:190)+35*(x/width-.5)+noise)));
 truth.push(t);image.push(v);mask.push(v<threshold);
 }
 const count=mask.filter(Boolean).length,tp=mask.filter((m,i)=>m&&truth[i]).length,fp=count-tp,fn=truth.filter((t,i)=>t&&!mask[i]).length;
 return {width,height,image,mask,coverage:100*count/mask.length,iou:tp/(tp+fp+fn)};
}
function contact(k){const x=Array.from({length:41},(_,i)=>i*.25);return {x,raw:x.map(mm=>k*mm/1000),peak:k*.01};}
function baseline(offset){const x=Array.from({length:81},(_,i)=>i*.125),truth=x.map((v,i)=>i<10?0:2+1.2*Math.exp(-((v-2)**2)/.32)+.14*Math.sin(v*3)),raw=truth.map(v=>v+offset),zero=raw.slice(0,10).reduce((a,b)=>a+b,0)/10,corrected=raw.map(v=>v-zero);return {x,raw,corrected,zero,peak:Math.max(...corrected)};}
return {segment,contact,baseline};
});
