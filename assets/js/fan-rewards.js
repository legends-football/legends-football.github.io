/* Member-owned homepage skins and private rank chip. No public rankings or user totals. */
(()=>{'use strict';
 const levels=[{xp:0,name:'تازه‌وارد'},{xp:100,name:'هوادار'},{xp:250,name:'پیشاهنگ'},{xp:500,name:'کاپیتان'},{xp:900,name:'اسطوره'},{xp:1500,name:'نماد فوتبال'},{xp:2500,name:'تالار افتخار'}];
 const levelFor=x=>{let v=levels[0];for(const row of levels)if(x>=row.xp)v=row;return v};
 const validSkins=new Set(['default','skin_cyan','skin_violet','skin_crimson','skin_stadium']);
 function applySkin(value){
  const skin=validSkins.has(value)?value:'default';
  for(const node of [document.documentElement,document.body]){
   if(!node)continue;
   if(skin==='default')node.removeAttribute('data-fan-skin');
   else node.dataset.fanSkin=skin;
  }
 }
 let client=null,attempts=0,refreshTimer=0;
 async function paint(session){
  const link=document.getElementById('authPanelNav');
  if(!session?.user){applySkin('default');if(link)link.textContent='پنل کاربری ↗';return}
  if(!client)return;
  const {data,error}=await client.rpc('get_my_fan_progress');
  if(error){console.warn('[LEGENDS] fan profile unavailable',error.message);return}
  applySkin(data?.active_home_skin||'default');
  if(link)link.textContent='پنل کاربری · '+levelFor(Number(data?.xp_total||0)).name+' ↗';
 }
 function schedulePaint(session){
  clearTimeout(refreshTimer);
  refreshTimer=setTimeout(()=>paint(session).catch(e=>console.warn('[LEGENDS] skin refresh failed',e)),0);
 }
 function connect(){
  client=window.LEGENDS_SUPABASE_CLIENT||null;
  if(!client){
   if(++attempts<40)setTimeout(connect,100);
   else console.warn('[LEGENDS] account client was not ready; homepage skin could not be loaded');
   return;
  }
  client.auth.getSession().then(({data,error})=>{
   if(error)console.warn('[LEGENDS] session lookup failed',error.message);
   schedulePaint(data?.session||null);
  }).catch(e=>console.warn('[LEGENDS] session lookup failed',e));
  client.auth.onAuthStateChange((_event,session)=>schedulePaint(session));
  document.addEventListener('visibilitychange',()=>{
   if(document.visibilityState==='visible')client.auth.getSession().then(({data})=>schedulePaint(data?.session||null));
  });
 }
 connect();
})();