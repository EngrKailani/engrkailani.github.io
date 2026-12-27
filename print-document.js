/* Progressive enhancement: expose print actions only after the handler is bound.
   Browser print CSS already handles Save as PDF in light and dark modes. */
(function(){
  'use strict';
  // Expand evidence for native printing, including browsers without
  // ::details-content support; restore the reader's original state afterward.
  let openedForPrint=[];
  window.addEventListener('beforeprint',function(){
    document.querySelectorAll('details.case-detail-disclosure:not([open])').forEach(function(detail){
      detail.open=true;
      openedForPrint.push(detail);
    });
  });
  window.addEventListener('afterprint',function(){
    openedForPrint.forEach(function(detail){detail.open=false});
    openedForPrint=[];
  });
  document.querySelectorAll('button[data-print-page]').forEach(function(button){
    button.addEventListener('click',function(){window.print()});
    button.hidden=false;
  });
}());
