(()=> {
  'use strict';
  const ENDPOINT='https://mrkcarjkwmioljvdsbpl.supabase.co/functions/v1/legend-ai';
  const PUBLIC_KEY='sb_publishable_Zo5EYx1Yl5wMGc1GWcQBBA_I-lF9ZDR';
  const $=id=>document.getElementById(id);
  const fab=$('legendAiFab'),panel=$('legendAiPanel'),close=$('legendAiClose'),form=$('legendAiForm'),input=$('legendAiInput'),messagesEl=$('legendAiMessages'),status=$('legendAiStatus'),remaining=$('legendAiRemaining');
  if(!fab||!panel||!form||!input||!messagesEl)return;
  let history=[],busy=false,quotaBlocked=false;\n  const client=window.LEGENDS_SUPABASE_CLIENT;
  function getVisitorId(){
    try{
      let id=localStorage.getItem('legends-legend-ai-visitor-v1');
      if(!id){id=crypto.randomUUID();localStorage.setItem('legends-legend-ai-visitor-v1',id);}
      return id;
    }catch(_){return crypto.randomUUID();}
  }
  const visitorId=getVisitorId();
  async function showPanel(){panel.hidden=false;fab.setAttribute('aria-expanded','true');const session=await getSession();if(!session){requireLogin();return;}input.disabled=quotaBlocked;form.querySelector('button[type="submit"]').disabled=quotaBlocked;setTimeout(()=>input.focus(),40);}
  function hidePanel(){panel.hidden=true;fab.setAttribute('aria-expanded','false');fab.focus();}
  fab.addEventListener('click',()=>panel.hidden?showPanel():hidePanel());
  close.addEventListener('click',hidePanel);
  $('legendAiNewChat')?.addEventListener('click',()=>{history=[];messagesEl.innerHTML='';addBubble('assistant','سلام! من Legend AI هستم. هر سؤالی داری بپرس.');status.textContent='گفتگوی تازه';});
  function addBubble(role,text){
    const row=document.createElement('div');row.className='legend-ai-bubble '+role;
    const label=document.createElement('small');label.textContent=role==='user'?'شما':'LEGEND AI';
    const body=document.createElement('div');body.className='legend-ai-bubble-text';body.textContent=text;
    row.append(label,body);messagesEl.appendChild(row);messagesEl.scrollTop=messagesEl.scrollHeight;return row;
  }
  function setBusy(value){busy=value;form.querySelector('button[type="submit"]').disabled=value||quotaBlocked;input.disabled=value||quotaBlocked;status.textContent=value?'در حال فکر کردن…':quotaBlocked?'سهمیه امروز تمام شده':'آماده پاسخ‌گویی';}
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(busy)return;
    const text=input.value.trim();if(!text)return;
    input.value='';addBubble('user',text);history.push({role:'user',content:text});
    setBusy(true);
    const loading=addBubble('assistant','در حال دریافت پاسخ…');
    try{
      const session=await getSession();if(!session){loading.querySelector('.legend-ai-bubble-text').textContent='برای پرسیدن سؤال باید وارد حساب کاربری شوی.';requireLogin();return;}\n      const response=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','apikey':PUBLIC_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({messages:history.slice(-8)})});
      const data=await response.json().catch(()=>({}));
      loading.querySelector('.legend-ai-bubble-text').textContent=data.answer||data.message||'پاسخی دریافت نشد.';
      if(response.ok&&data.answer){history.push({role:'assistant',content:data.answer});if(Number.isFinite(data.remaining))remaining.textContent='سهمیه باقی‌مانده امروز: '+data.remaining+' از ۱۰';}
      else if(data.error==='user_limit'||data.error==='global_limit'){quotaBlocked=true;input.disabled=true;form.querySelector('button[type="submit"]').disabled=true;}
    }catch(_){loading.querySelector('.legend-ai-bubble-text').textContent='ارتباط با Legend AI برقرار نشد. اینترنت را بررسی کن و دوباره تلاش کن.';}
    finally{setBusy(false);messagesEl.scrollTop=messagesEl.scrollHeight;}
  });
  client?.auth?.onAuthStateChange((_event,session)=>{if(session){quotaBlocked=false;messagesEl.innerHTML='';history=[];addBubble('assistant','خوش آمدی! من Legend AI هستم. درباره فوتبال یا موضوعات عمومی سؤال بپرس.');input.disabled=false;form.querySelector('button[type="submit"]').disabled=false;status.textContent='آماده پاسخ‌گویی';}else requireLogin();});\n  getSession().then(session=>{if(!session)requireLogin();else addBubble('assistant','خوش آمدی! من Legend AI هستم. درباره فوتبال یا موضوعات عمومی سؤال بپرس. اگر اطلاعات لحظه‌ای را نداشته باشم، صادقانه می‌گویم.');});
})();