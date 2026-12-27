/* Accessible photo previews with ordinary source links as the no-JS fallback. */
(()=>{'use strict';
 const header=document.querySelector('.cosmic-site-header'),reading=document.querySelector('nav.detail-jump,nav.project-reading-shortcuts');
 function measure(){if(header)document.documentElement.style.setProperty('--portfolio-header-height',header.offsetHeight+'px');if(reading)document.documentElement.style.setProperty('--portfolio-reading-height',reading.offsetHeight+'px')}
 measure();if('ResizeObserver'in window){const observer=new ResizeObserver(measure);if(header)observer.observe(header);if(reading)observer.observe(reading)}else window.addEventListener('resize',measure);
 if(typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal)return;
 let dialog,viewport,image,caption,source,prev,next,minus,plus,reset,close,items=[],index=0,zoom=100,origin;
 const make=(tag,className,text)=>{const e=document.createElement(tag);if(className)e.className=className;if(text)e.textContent=text;return e};
 const control=(label,action)=>{const b=make('button','',label);b.type='button';b.addEventListener('click',action);return b};
 function resizeImage(){image.style.width=zoom+'%';minus.disabled=zoom<=100;plus.disabled=zoom>=300;reset.textContent=zoom+'%';}
 function display(){const item=items[index];image.src=item.src;image.alt=item.alt;caption.textContent=item.caption;source.href=item.href;source.textContent=item.reference?'Original source':'Open original file';prev.disabled=items.length<2;next.disabled=items.length<2;zoom=100;resizeImage();viewport.scrollTop=0;viewport.scrollLeft=0;}
 function advance(n){index=(index+n+items.length)%items.length;display()}
 function build(){
  dialog=make('dialog','portfolio-preview');dialog.setAttribute('aria-label','Image preview');
  const toolbar=make('div','portfolio-preview-toolbar');prev=control('Previous',()=>advance(-1));next=control('Next',()=>advance(1));minus=control('Zoom out',()=>{zoom=Math.max(100,zoom-50);resizeImage()});plus=control('Zoom in',()=>{zoom=Math.min(300,zoom+50);resizeImage()});reset=control('100%',()=>{zoom=100;resizeImage()});reset.setAttribute('aria-label','Reset zoom');close=control('Close',()=>dialog.close());close.className='preview-close';toolbar.append(prev,next,minus,plus,reset,close);
  viewport=make('div','portfolio-preview-viewport');image=make('img');viewport.append(image);caption=make('p','portfolio-preview-caption');source=make('a','portfolio-preview-source','Open original file');dialog.append(toolbar,viewport,caption,source);document.body.append(dialog);
  dialog.addEventListener('close',()=>{image.removeAttribute('src');origin?.focus()});dialog.addEventListener('click',e=>{if(e.target===dialog){const box=dialog.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close()}});
  dialog.addEventListener('keydown',e=>{if(items.length>1&&['ArrowLeft','ArrowRight'].includes(e.key)&&!e.target.closest('.portfolio-preview-viewport')){e.preventDefault();advance(e.key==='ArrowRight'?1:-1)}});
 }
 document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const link=e.target.closest('.portfolio-gallery figure>a');if(!link)return;
  const img=link.querySelector('img');if(!img||!img.complete||!img.naturalWidth)return;
  const gallery=link.closest('.portfolio-gallery');items=[...gallery.querySelectorAll('figure>a')].map(a=>({a,img:a.querySelector('img')})).filter(o=>o.img&&o.img.complete&&o.img.naturalWidth).map(o=>({a:o.a,src:o.img.currentSrc||o.img.src,alt:o.img.alt,caption:o.a.closest('figure').querySelector('figcaption')?.textContent.trim()||o.img.alt,href:o.a.href,reference:o.a.hasAttribute('data-reference-src')}));
  index=items.findIndex(item=>item.a===link);if(index<0)return;e.preventDefault();origin=link;if(!dialog)build();display();dialog.showModal();close.focus();
 });
})();
/* Open a collapsed section when a link points inside it. */
(()=>{'use strict';
 function reveal(id){const target=id&&document.getElementById(id);if(!target)return;let changed=false;
  for(let d=target.closest('details');d;d=d.parentElement.closest('details'))if(!d.open){d.open=true;changed=true}
  if(changed)target.scrollIntoView();}
 const fromHash=()=>reveal(decodeURIComponent(location.hash.slice(1)));
 document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a)reveal(a.getAttribute('href').slice(1))},true);
 addEventListener('hashchange',fromHash);fromHash();
})();
