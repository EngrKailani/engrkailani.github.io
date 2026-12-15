/* Progressive reference-image loading: only insert a decoded image; source links remain usable offline. */
(()=>{'use strict';
 const links=[...document.querySelectorAll('[data-reference-src]')];
 const load=link=>{
  if(link.dataset.referenceRequested)return;
  link.dataset.referenceRequested='true';
  const img=new Image();
  img.alt=link.dataset.referenceAlt||'';
  img.width=Number(link.dataset.referenceWidth);img.height=Number(link.dataset.referenceHeight);
  img.decoding='async';img.referrerPolicy='no-referrer';
  img.onload=()=>{if(img.naturalWidth>0&&link.isConnected){link.replaceChildren(img);link.classList.add('reference-image-loaded')}};
  img.onerror=()=>{};img.src=link.dataset.referenceSrc;
 };
 if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){observer.unobserve(e.target);load(e.target)}}),{rootMargin:'180px'});links.forEach(link=>observer.observe(link));}
 else links.forEach(load);
})();
