/* Member-owned homepage skins and private rank chip. No public rankings or user totals. */
(()=>{'use strict';
 const client=window.LEGENDS_SUPABASE_CLIENT;if(!client)return;
 const levels=[{xp:0,name:'تازه‌وارد'},{xp:100,name:'هوادار'},{xp:250,name:'پیشاهنگ'},{xp:500,name:'کاپیتان'},{xp:900,name:'اسطوره'},{xp:1500,name:'نماد فوتبال'},{xp:2500,name:'تالار افتخار'}];
 const levelFor=x=>{let v=levels[0];for(const row of levels)if(x>=row.xp)v=row;return v};
 async function paint(session){
  const link=document.getElementById('authPanelNav');
  if(!session?.user){document.body.removeAttribute('data-fan-skin');if(link)link.textContent='پنل کاربری ↗';return}
  const {data,error}=await client.rpc('get_my_fan_progress');if(error){console.warn('[LEGENDS] fan profile unavailable',error.message);return}
  const skin=data?.active_home_skin||'default';if(skin==='default')document.body.removeAttribute('data-fan-skin');else document.body.dataset.fanSkin=skin;
  if(link)link.textContent='پنل کاربری · '+levelFor(Number(data?.xp_total||0)).name+' ↗';
 }
 client.auth.getSession().then(({data})=>paint(data?.session));
 client.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>paint(session),0)});
})();