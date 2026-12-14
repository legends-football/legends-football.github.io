/* Load archive interactions after the first page render. */
(()=>{'use strict';
 let started=false;
 function loadFeatures(){
  if(started)return;started=true;
  const script=document.createElement('script');
  script.src='assets/js/site-features.js?v=9';
  script.async=true;
  script.onerror=()=>{started=false;console.warn('[LEGENDS] optional archive interactions could not be loaded')};
  document.head.appendChild(script);
 }
 function schedule(){
  if('requestIdleCallback' in window)requestIdleCallback(loadFeatures,{timeout:3500});
  else setTimeout(loadFeatures,1400);
 }
 if(document.readyState==='complete')schedule();
 else window.addEventListener('load',schedule,{once:true});
})();