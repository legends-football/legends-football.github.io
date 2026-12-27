(()=> {
  'use strict';
  const ENDPOINT='https://mrkcarjkwmioljvdsbpl.supabase.co/functions/v1/legend-ai';
  const PUBLIC_KEY='sb_publishable_Zo5EYx1Yl5wMGc1GWcQBBA_I-lF9ZDR';
  const $=id=>document.getElementById(id);
  const fab=$('legendAiFab'),panel=$('legendAiPanel'),close=$('legendAiClose'),form=$('legendAiForm'),input=$('legendAiInput'),messagesEl=$('legendAiMessages'),status=$('legendAiStatus'),remaining=$('legendAiRemaining');
  if(!fab||!panel||!form||!input||!messagesEl)return;
  const client=window.LEGENDS_SUPABASE_CLIENT;
  let history=[],busy=false,quotaBlocked=false;
  async function getSession(){
    if(!client?.auth)return null;
    const {data,error}=await client.auth.getSession();
    return error?null:data?.session||null;
  }
  function addBubble(role,text){
    const row=document.createElement('div');row.className='legend-ai-bubble '+role;
    const label=document.createElement('small');label.textContent=role==='user'?'شما':'LEGEND AI';
    const body=document.createElement('div');body.className='legend-ai-bubble-text';body.textContent=text;
    row.append(label,body);messagesEl.appendChild(row);messagesEl.scrollTop=messagesEl.scrollHeight;return row;
  }
  function requireLogin(){
    history=[];messagesEl.innerHTML='';
    addBubble('assistant','برای پرسیدن سؤال از Legend AI، وارد حساب کاربری‌ات شو یا یک حساب رایگان بساز. می‌توانی درباره سایت Legend Football، باشگاه‌ها، اسطوره‌ها، رقابت‌ها، تاریخ و دنیای فوتبال سؤال بپرسی.');
    const link=document.createElement('a');link.href='/account/?mode=signup';link.textContent='ثبت‌نام / ورود به حساب';link.className='legend-ai-login-link';messagesEl.appendChild(link);
    input.disabled=true;form.querySelector('button[type="submit"]').disabled=true;status.textContent='ورود به حساب لازم است';
  }
  async function refreshQuota(session){
    try{
      const response=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','apikey':PUBLIC_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({action:'quota'})});
      const data=await response.json().catch(()=>({}));
      if(response.ok&&Number.isFinite(data.remaining)){
        remaining.textContent='اعتبار سؤال‌های باقی‌مانده: '+data.remaining+' (اگر امروز استفاده نکنی، برای فردا می‌ماند؛ سقف ذخیره: ۲۰ سؤال)';
        quotaBlocked=data.remaining<=0;
        input.disabled=quotaBlocked||busy;form.querySelector('button[type="submit"]').disabled=quotaBlocked||busy;
        status.textContent=quotaBlocked?'اعتبار سؤال‌ها تمام شده':'آماده پاسخ‌گویی';
      }
    }catch(_){status.textContent='بررسی سهمیه ناموفق بود؛ هنگام ارسال دوباره بررسی می‌شود.';}
  }
  async function showPanel(){
    panel.hidden=false;fab.setAttribute('aria-expanded','true');
    const session=await getSession();
    if(!session){requireLogin();return;}
    await refreshQuota(session);
    if(!quotaBlocked)setTimeout(()=>input.focus(),40);
  }
  function hidePanel(){panel.hidden=true;fab.setAttribute('aria-expanded','false');fab.focus();}
  fab.addEventListener('click',()=>panel.hidden?showPanel():hidePanel());
  close.addEventListener('click',hidePanel);
  $('legendAiNewChat')?.addEventListener('click',async()=>{
    history=[];messagesEl.innerHTML='';
    if(await getSession())addBubble('assistant','گفتگوی تازه شروع شد. سؤال خودت را بپرس.');
    else requireLogin();
  });
  function setBusy(value){
    busy=value;form.querySelector('button[type="submit"]').disabled=value||quotaBlocked;
    input.disabled=value||quotaBlocked;
    status.textContent=value?'در حال فکر کردن…':quotaBlocked?'سهمیه امروز تمام شده':'آماده پاسخ‌گویی';
  }
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||quotaBlocked)return;
    const text=input.value.trim();if(!text)return;
    const session=await getSession();
    if(!session){requireLogin();return;}
    input.value='';addBubble('user',text);history.push({role:'user',content:text});
    setBusy(true);const loading=addBubble('assistant','در حال دریافت پاسخ…');
    try{
      const response=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','apikey':PUBLIC_KEY,'Authorization':'Bearer '+session.access_token},body:JSON.stringify({messages:history.slice(-8)})});
      const data=await response.json().catch(()=>({}));
      loading.querySelector('.legend-ai-bubble-text').textContent=data.answer||data.message||'پاسخی دریافت نشد.';
      if(Number.isFinite(data.remaining))remaining.textContent='اعتبار سؤال‌های باقی‌مانده: '+data.remaining+' (اگر امروز استفاده نکنی، برای فردا می‌ماند؛ سقف ذخیره: ۲۰ سؤال)';
      if(response.ok&&data.answer){history.push({role:'assistant',content:data.answer});}
      else if(data.error==='user_limit'||data.error==='global_limit'){quotaBlocked=true;}
      else if(data.error==='login_required'||data.error==='invalid_session'){requireLogin();}
    }catch(_){loading.querySelector('.legend-ai-bubble-text').textContent='ارتباط با Legend AI برقرار نشد. اینترنت را بررسی کن و دوباره تلاش کن.';}
    finally{setBusy(false);messagesEl.scrollTop=messagesEl.scrollHeight;}
  });
  client?.auth?.onAuthStateChange((_event,session)=>{
    if(session){history=[];messagesEl.innerHTML='';addBubble('assistant','حساب تو وصل شد. من Legend AI هستم؛ درباره سایت Legend Football، باشگاه‌ها، اسطوره‌ها، رقابت‌ها، تاریخ و دنیای فوتبال هر سؤالی داری بپرس. برای راهنمایی بخش‌های سایت هم آماده‌ام. اطلاعات زنده مسابقات یا اطلاعات خصوصی حساب‌ها را مستقیم نمی‌بینم؛ اگر مطمئن نباشم، صادقانه می‌گویم. ⚽');refreshQuota(session);}
    else requireLogin();
  });
  getSession().then(session=>{
    if(!session)requireLogin();
    else addBubble('assistant','سلام، خوش آمدی به Legend AI ✦\nمن دستیار هوشمند Legend Football هستم؛ درباره سایت Legend، باشگاه‌ها، اسطوره‌ها، رقابت‌ها، تاریخ فوتبال و دنیای فوتبال هر سؤالی داری بپرس. برای راهنمایی بخش‌های سایت هم آماده‌ام. اطلاعات زنده مسابقات یا اطلاعات خصوصی حساب‌ها را مستقیم نمی‌بینم و اگر درباره چیزی مطمئن نباشم، صادقانه می‌گویم.\n\nسؤالت را بپرس تا شروع کنیم! ⚽');
  });
})();