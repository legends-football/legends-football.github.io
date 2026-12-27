/* Source block 10 */
(function(){
  'use strict';
  const SUPABASE_URL = 'https://mrkcarjkwmioljvdsbpl.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Zo5EYx1Yl5wMGc1GWcQBBA_I-lF9ZDR';
  const $ = id => document.getElementById(id);
  const overlay = $('authOverlay');
  if (!overlay || !window.supabase || !window.supabase.createClient) {
    const btn = $('openAuth');
    if (btn) btn.addEventListener('click', () => { window.location.href = '/account/'; });
    return;
  }

  // Uses Supabase's default persistent browser storage. Keep the same project and
  // default auth storage key on /account/ so the same-origin pages share the session.
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  window.LEGENDS_SUPABASE_CLIENT = client;
  let mode = 'login';
  const msg = (text, kind='') => {
    const el = $('authMessage');
    el.textContent = text;
    el.className = 'auth-message show' + (kind ? ' ' + kind : '');
  };
  const clearMsg = () => {
    const el = $('authMessage');
    el.textContent = '';
    el.className = 'auth-message';
  };
  const signedInMsg = (text, kind='') => {
    const el = $('authSignedInMessage');
    el.textContent = text;
    el.className = 'auth-message show' + (kind ? ' ' + kind : '');
  };
  function setMode(next) {
    mode = next;
    const signup = mode === 'signup';
    $('authTabLogin').classList.toggle('active', !signup);
    $('authTabSignup').classList.toggle('active', signup);
    $('authTabLogin').setAttribute('aria-selected', String(!signup));
    $('authTabSignup').setAttribute('aria-selected', String(signup));
    $('authNameWrap').hidden = !signup;
    $('authTitle').textContent = signup ? 'ساخت حساب جدید' : 'ورود به حساب کاربری';
    $('authSubmit').textContent = signup ? 'ساخت حساب ↗' : 'ورود امن ↗';
    $('authPassword').setAttribute('autocomplete', signup ? 'new-password' : 'current-password');
    clearMsg();
  }
  function openModal() {
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => (client.auth.getSession().then(({data}) => {
      if (data && data.session) $('authLogout').focus();
      else $('authEmail').focus();
    })), 0);
  }
  function closeModal() {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
    $('openAuth')?.focus();
  }
  function paintSession(session) {
    const isIn = !!(session && session.user);
    $('authSignedOut').hidden = isIn;
    $('authSignedIn').hidden = !isIn;
    $('authUserEmail').textContent = isIn ? (session.user.email || 'حساب کاربری') : '';
    const btn = $('openAuth');
    if (btn) {
      btn.textContent = isIn ? 'حساب کاربری ✓' : 'ورود / ثبت‌نام';
      btn.classList.toggle('logged-in', isIn);
      btn.setAttribute('aria-label', isIn ? 'حساب کاربری و خروج' : 'ورود یا ثبت‌نام');
    }
    const panelLink = $('authPanelNav');
    if (panelLink) panelLink.hidden = !isIn;
  }
  $('openAuth')?.addEventListener('click', async () => {
    const {data, error} = await client.auth.getSession();
    if (error) { openModal(); msg('بررسی وضعیت ورود ممکن نشد. اتصال اینترنت را بررسی کن.', 'error'); return; }
    paintSession(data.session);
    openModal();
  });
  $('authClose').addEventListener('click', closeModal);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && overlay.classList.contains('open')) closeModal(); });
  $('authTabLogin').addEventListener('click', () => setMode('login'));
  $('authTabSignup').addEventListener('click', () => setMode('signup'));

  $('authForm').addEventListener('submit', async e => {
    e.preventDefault();
    clearMsg();
    const email = $('authEmail').value.trim();
    const password = $('authPassword').value;
    const displayName = $('authName').value.trim();
    if (password.length < 8) { msg('رمز عبور باید حداقل ۸ نویسه داشته باشد.', 'error'); return; }
    const submit = $('authSubmit');
    submit.disabled = true;
    submit.textContent = mode === 'signup' ? 'در حال ساخت حساب…' : 'در حال ورود…';
    try {
      if (mode === 'signup') {
        const {data, error} = await client.auth.signUp({
          email, password,
          options: {
            data: displayName ? {display_name: displayName} : {},
            emailRedirectTo: window.location.origin + '/account/?email_confirmed=1'
          }
        });
        if (error) throw error;
        if (data.session) {
          paintSession(data.session);
          signedInMsg('حساب ساخته شد و وارد شدی.', 'success');
        } else {
          msg('درخواست ثبت‌نام ثبت شد. اگر تأیید ایمیل در Supabase فعال باشد، ایمیلت را باز کن و لینک تأیید را بزن؛ سپس وارد شو.', 'success');
        }
      } else {
        const {data, error} = await client.auth.signInWithPassword({email, password});
        if (error) throw error;
        paintSession(data.session);
        $('authPassword').value = '';
        signedInMsg('با موفقیت وارد شدی.', 'success');
      }
    } catch (err) {
      msg(err && err.message ? err.message : 'عملیات انجام نشد. دوباره تلاش کن.', 'error');
    } finally {
      submit.disabled = false;
      submit.textContent = mode === 'signup' ? 'ساخت حساب ↗' : 'ورود امن ↗';
    }
  });

  $('authLogout').addEventListener('click', async () => {
    const btn = $('authLogout');
    btn.disabled = true;
    try {
      const {error} = await client.auth.signOut({scope:'local'});
      if (error) throw error;
      paintSession(null);
      setMode('login');
      signedInMsg('از حساب خارج شدی.', 'success');
    } catch (err) {
      signedInMsg(err && err.message ? err.message : 'خروج انجام نشد؛ دوباره تلاش کن.', 'error');
    } finally {
      btn.disabled = false;
    }
  });

  client.auth.getSession().then(({data, error}) => {
    if (!error) { paintSession(data.session); window.dispatchEvent(new CustomEvent('legends-auth-change', {detail:{session:data.session}})); }
  });
  client.auth.onAuthStateChange((_event, session) => {
    paintSession(session);
    window.dispatchEvent(new CustomEvent('legends-auth-change', {detail:{session}}));
  });
})();

/* Source block 11 */
/* LEGENDS PRO request guard: browser cache, in-tab deduplication, and bounded concurrency. */
(()=>{
 'use strict';
 const PREFIX='legends-api-v6:', inflight=new Map(), queue=[];let active=0;
 const now=()=>Date.now();
 function typeOf(url){try{return new URL(url,location.href).searchParams.get('type')||'matches'}catch(_){return'matches'}}
 function ttlFor(url,data){const type=typeOf(url);if(type==='standings'||type==='team-form')return 5*60*1000;if(type==='match'){const status=data?.match?.status;return ['IN_PLAY','PAUSED','LIVE'].includes(status)?15*1000:5*60*1000;}return 45*1000;}
 function maxStaleFor(url){const type=typeOf(url);return type==='standings'?6*60*60*1000:type==='team-form'?2*60*60*1000:type==='match'?6*60*60*1000:10*60*1000;}
 function read(key){try{const x=JSON.parse(localStorage.getItem(PREFIX+key)||'null');return x&&Number.isFinite(x.at)&&x.data!==undefined?x:null}catch(_){return null}}
 function makeResponse(data,status=200,headers={}){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json',...headers}})}
 function enqueue(task){return new Promise((resolve,reject)=>{queue.push({task,resolve,reject});pump()})}
 function pump(){while(active<3&&queue.length){const item=queue.shift();active++;Promise.resolve().then(item.task).then(item.resolve,item.reject).finally(()=>{active--;pump()})}}
 async function perform(url,options,key,cached,age,maxStale){
  try{
   const network=await fetch(url,options);
   const data=await network.clone().json().catch(async()=>({error:await network.clone().text().catch(()=> 'Invalid API response')}));
   if(network.ok){try{localStorage.setItem(PREFIX+key,JSON.stringify({at:now(),data}))}catch(_){}return {data,status:network.status,headers:{'X-LEGENDS-BROWSER-CACHE':'MISS'}};}
   if(cached&&age<maxStale&&(network.status===429||network.status>=500))return {data:{...cached.data,cacheNotice:'نمایش آخرین دادهٔ ذخیره‌شده به‌دلیل محدودیت یا اختلال موقت منبع'},status:200,headers:{'X-LEGENDS-BROWSER-CACHE':'STALE'}};
   return {data,status:network.status,headers:{'X-LEGENDS-BROWSER-CACHE':'MISS'}};
  }catch(error){if(cached&&age<maxStale)return {data:{...cached.data,cacheNotice:'نمایش آخرین دادهٔ ذخیره‌شده به‌دلیل اختلال موقت اتصال'},status:200,headers:{'X-LEGENDS-BROWSER-CACHE':'STALE'}};throw error;}
 }
 window.LEGENDS_API_FETCH=async function(url,options={}){
  const key=String(url),cached=read(key),age=cached?now()-cached.at:Infinity;
  if(cached&&age<ttlFor(url,cached.data))return makeResponse(cached.data,200,{'X-LEGENDS-BROWSER-CACHE':'HIT'});
  if(inflight.has(key)){const result=await inflight.get(key);return makeResponse(result.data,result.status,result.headers)}
  const task=enqueue(()=>perform(url,options,key,cached,age,maxStaleFor(url)));
  inflight.set(key,task);
  try{const result=await task;return makeResponse(result.data,result.status,result.headers)}finally{inflight.delete(key)}
 };
})();

/* Source block 12 */
/* LEGENDS MATCHDAY CENTER: live scores, official lineups, benches and match events. */
(()=>{
 const endpoint='https://mrkcarjkwmioljvdsbpl.supabase.co/functions/v1/live-football';
 // Public legacy Supabase anon JWT only. Never put service_role or FOOTBALL_DATA_TOKEN here.
 const supabaseAnonKey='sb_publishable_Zo5EYx1Yl5wMGc1GWcQBBA_I-lF9ZDR';
 const $=id=>document.getElementById(id); const list=$('lf-match-list'); if(!list)return;
 let matches=[],filter='all',competitionFilter='all',matchSearch='',busy=false,lastFetch=0,openMatch=null,showAllMatches=false,selectedDay='',userSelectedDay=false; const detailBusy=new Set(),detailLoaded=new Set(),detailErrors=new Map();
 window.LEGENDS_LIVE_MATCHES=matches;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
 const tehranDate=v=>{if(!v)return 'زمان نامشخص';const d=new Date(v);if(Number.isNaN(d.getTime()))return 'زمان نامشخص';return new Intl.DateTimeFormat('fa-IR',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d)+' · تهران'};
 const liveStates=['IN_PLAY','PAUSED','LIVE','HALFTIME','EXTRA_TIME','PENALTY_SHOOTOUT','SUSPENDED'];
 const finishedStates=['FINISHED','AWARDED'];
 const competitionFa={'Premier League':'لیگ برتر انگلیس','La Liga':'لالیگا','Primera Division':'لالیگا','Primera División':'لالیگا','LaLiga':'لالیگا','Bundesliga':'بوندس‌لیگا','Serie A':'سری آ','Ligue 1':'لیگ ۱ فرانسه','UEFA Champions League':'لیگ قهرمانان اروپا','UEFA Europa League':'لیگ اروپا','UEFA Conference League':'لیگ کنفرانس اروپا'};
  const competitionLabel=(name,code)=>{const key=String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();const known={'premier league':'لیگ برتر انگلیس','la liga':'لالیگا','laliga':'لالیگا','primera division':'لالیگا','primera division de espana':'لالیگا','bundesliga':'بوندس‌لیگا','serie a':'سری آ','ligue 1':'لیگ ۱ فرانسه','uefa champions league':'لیگ قهرمانان اروپا','uefa europa league':'لیگ اروپا','uefa conference league':'لیگ کنفرانس اروپا','fa cup':'جام حذفی انگلیس','efl cup':'جام اتحادیه انگلیس','league cup':'جام اتحادیه انگلیس','community shield':'سوپرجام انگلیس','copa del rey':'جام حذفی اسپانیا','super cup':'سوپرجام','dfb pokal':'جام حذفی آلمان','coppa italia':'جام حذفی ایتالیا','coupe de france':'جام حذفی فرانسه','trophee des champions':'سوپرجام فرانسه'};return known[key]||competitionFa[name]||({'PD':'لالیگا','PL':'لیگ برتر انگلیس','BL1':'بوندس‌لیگا','SA':'سری آ','FL1':'لیگ ۱ فرانسه','CL':'لیگ قهرمانان اروپا'}[String(code||'').toUpperCase()])||name||code||'رقابت فوتبال'};
 // Rolling match center: retain fixtures dated today and the previous two Tehran calendar days.
 // Future fixtures remain visible; older matchdays are discarded on every refresh/render.
 const resultTimestamp=m=>Date.parse(m?.utcDate||m?.lastUpdated||'');
 const isResultStillVisible=m=>{
  const date=m?.utcDate||m?.lastUpdated||'';
  if(!date)return false;
  const timestamp=Date.parse(date);
  if(!Number.isFinite(timestamp))return false;
  if(liveStates.includes(m?.status))return true;
  const day=tehranDayKey(date);
  return day>=shiftDay(-2);
 };
 const statusLabel=m=>{const s=m.status||'';if(s==='PENALTY_SHOOTOUT')return 'ضربات پنالتی';if(s==='SUSPENDED')return 'مسابقه متوقف شده';if(s==='PAUSED')return 'وقفه در مسابقه';if(s==='EXTRA_TIME')return 'وقت اضافه'+(m.minute!=null?' · دقیقه '+fa(m.minute):'');if(liveStates.includes(s))return 'زنده'+(m.minute!=null?' · دقیقه '+fa(m.minute):'');if(['FINISHED','AWARDED'].includes(s))return 'پایان بازی';if(s==='POSTPONED')return 'به تعویق افتاده';if(s==='CANCELLED')return 'لغو شده';return m.utcDate?new Date(m.utcDate).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'}):'برنامه‌ریزی‌شده'};

 function playerGroup(player){const p=String(player?.position||'').toLowerCase();if(/goalkeeper|keeper/.test(p))return'gk';if(/back|defen|defence|defense/.test(p))return'def';if(/forward|striker|wing|attack/.test(p))return'fwd';return'mid'}
 function renderPitchTeam(team,side){
  const lineup=Array.isArray(team?.lineup)?team.lineup:[];
  if(!lineup.length)return '<div class="lf-pitch-half '+side+' lf-pitch-empty"><span>'+esc(team?.name||'تیم')+'</span><small>ترکیب در منبع موجود نیست</small></div>';
  const playerHtml=p=>'<div class="lf-pitch-player" title="'+esc((p.position||'')+' · '+(p.name||''))+'"><span class="lf-shirt">'+esc(p.shirtNumber??'–')+'</span><span class="lf-player-name">'+esc(p.name||'بازیکن')+'</span></div>';
  const hasGrid=lineup.filter(p=>/^\d+:\d+$/.test(String(p.grid||''))).length>=8;
  let rows='';
  if(hasGrid){
   const grouped=new Map();
   lineup.forEach(p=>{const match=String(p.grid||'').match(/^(\d+):(\d+)$/);if(!match)return;const row=Number(match[1]),col=Number(match[2]);if(!grouped.has(row))grouped.set(row,[]);grouped.get(row).push({player:p,col});});
   const rowKeys=[...grouped.keys()].sort((a,b)=>side==='away'?a-b:b-a);
   rows=rowKeys.map(row=>'<div class="lf-pitch-line">'+grouped.get(row).sort((a,b)=>a.col-b.col).map(x=>playerHtml(x.player)).join('')+'</div>').join('');
  }else{
   const grouped={gk:[],def:[],mid:[],fwd:[]};lineup.forEach(p=>grouped[playerGroup(p)].push(p));
   const order=side==='away'?['gk','def','mid','fwd']:['fwd','mid','def','gk'];
   rows=order.filter(k=>grouped[k].length).map(k=>'<div class="lf-pitch-line">'+grouped[k].map(playerHtml).join('')+'</div>').join('');
  }
  return '<div class="lf-pitch-half '+side+'"><div class="lf-pitch-team-label">'+esc(team?.name||'')+' · '+esc(team?.formation||'آرایش ثبت نشده')+'</div>'+rows+'</div>';
 }
 function renderLineupSummary(team){
  const bench=Array.isArray(team?.bench)?team.bench:[];
  const coach=team?.coach?.name||'مربی در منبع ثبت نشده';
  return '<section class="lf-lineup-summary"><div class="lf-lineup-team-head">'+(team?.crest?'<img src="'+esc(team.crest)+'" alt="" loading="lazy">':'')+'<div><b>'+esc(team?.name||'تیم')+'</b><small>آرایش: '+esc(team?.formation||'ثبت نشده')+' · سرمربی: '+esc(coach)+'</small></div></div><div class="lf-bench-head"><b>نیمکت ذخیره‌ها</b><span>'+fa(bench.length)+' بازیکن</span></div>'+(bench.length?'<div class="lf-bench-list">'+bench.map(p=>'<span class="lf-bench-player"><b>'+esc(p.shirtNumber??'–')+'</b>'+esc(p.name||'بازیکن')+'</span>').join('')+'</div>':'<p class="lf-no-data">فهرست نیمکت در دادهٔ این مسابقه موجود نیست.</p>')+'</section>';
 }
 function matchEvents(m){
  const home=m.homeTeam||{},away=m.awayTeam||{},events=[];
  const sideName=t=>String(t?.id)===String(home.id)?(home.name||'میزبان'):String(t?.id)===String(away.id)?(away.name||'مهمان'):'';
  const minute=e=>Number(e?.minute??e?.time?.elapsed??0)+(Number(e?.injuryTime??e?.time?.injuryTime??0)||0);
  (Array.isArray(m.goals)?m.goals:[]).forEach(e=>events.push({kind:'goal',minute:minute(e),team:e.team,player:e.scorer?.name||'گلزن ثبت نشده',extra:e.assist?.name?'پاس گل: '+e.assist.name:'',label:e.type==='PENALTY'?'گل از روی پنالتی':e.type==='OWN_GOAL'?'گل به خودی':'گل'}));
  (Array.isArray(m.bookings)?m.bookings:[]).forEach(e=>events.push({kind:e.card==='RED'?'red':'yellow',minute:minute(e),team:e.team,player:e.player?.name||'بازیکن',extra:'',label:e.card==='RED'?'کارت قرمز':'کارت زرد'}));
  (Array.isArray(m.substitutions)?m.substitutions:[]).forEach(e=>events.push({kind:'sub',minute:minute(e),team:e.team,player:(e.playerIn?.name||'ورودی')+' ← '+(e.playerOut?.name||'خروجی'),extra:'تعویض',label:'تعویض'}));
  events.sort((a,b)=>a.minute-b.minute);if(!events.length)return '';
  return '<section class="lf-events"><div class="lf-section-title"><b>رویدادهای مسابقه</b><span>'+fa(events.length)+' رویداد ثبت‌شده</span></div><div class="lf-event-list">'+events.map(e=>'<div class="lf-event '+e.kind+'"><time>'+(e.minute?fa(e.minute)+"'":'—')+'</time><span class="lf-event-icon">'+(e.kind==='goal'?'⚽':e.kind==='yellow'?'🟨':e.kind==='red'?'🟥':'↔')+'</span><div><b>'+esc(e.player)+'</b><small>'+esc(e.label)+(sideName(e.team)?' · '+esc(sideName(e.team)):'')+'</small>'+(e.extra?'<small>'+esc(e.extra)+'</small>':'')+'</div></div>').join('')+'</div></section>';
 }
 function details(m){
  if(detailBusy.has(String(m.id)))return '<section class="lf-details"><p class="lf-no-data">در حال دریافت اطلاعات کامل مسابقه…</p></section>';
  const err=detailErrors.get(String(m.id)),home=m.homeTeam||{},away=m.awayTeam||{},teams=[home,away];
  const facts=[['ورزشگاه',m.venue],['مرحله',m.stage],['هفته',m.matchday!=null?'هفته '+fa(m.matchday):''],['فصل',m.season?.startDate&&m.season?.endDate?m.season.startDate.slice(0,4)+' / '+m.season.endDate.slice(0,4):''],['داور',Array.isArray(m.referees)&&m.referees.length?m.referees.map(x=>x.name).filter(Boolean).join('، '):''],['تماشاگران',m.attendance!=null?fa(m.attendance):'']].filter(x=>x[1]);
  const ht=m.score?.halfTime,halfTime=ht&&ht.home!=null&&ht.away!=null?'<div class="lf-half-time">نتیجه نیمه اول <b>'+fa(ht.home)+' – '+fa(ht.away)+'</b></div>':'';
  const hasLineup=teams.some(t=>Array.isArray(t.lineup)&&t.lineup.length);
  const lineup=hasLineup?'<section class="lf-lineups"><div class="lf-section-title"><b>ترکیب رسمی و آرایش تاکتیکی</b><span>'+esc(m.lineupSource||'منبع مسابقه')+'</span></div><div class="lf-pitch" role="group" aria-label="نمایش آرایش بازیکنان در زمین">'+renderPitchTeam(away,'away')+'<div class="lf-pitch-midline"><span>LEGENDS MATCHDAY</span></div>'+renderPitchTeam(home,'home')+'</div><div class="lf-lineup-summaries">'+teams.map(renderLineupSummary).join('')+'</div></section>':'<section class="lf-lineups"><div class="lf-section-title"><b>ترکیب مسابقه</b></div><p class="lf-no-data lf-lineup-unavailable">'+(m.lineupStatus==='plan_restricted'?'پلن فعلی API-Football به فصل جاری دسترسی ندارد؛ ترکیب فقط در بازه انتشار منبع دیگر قابل دریافت است.':m.lineupStatus==='not_configured'?'اتصال منبع دوم ترکیب هنوز فعال نشده است؛ کلید API-Football باید در Secrets سرور ثبت شود.':m.lineupStatus==='outside_window'?'Highlightly ترکیب را فقط از ۴۰ دقیقه پیش از شروع تا ۲ ساعت پس از شروع مسابقه ارائه می‌کند؛ برای بازی‌های قدیمی‌تر داده‌ای در دسترس نیست.':m.lineupStatus==='not_published'?'ترکیب رسمی هنوز از سوی منبع منتشر نشده است. معمولاً نزدیک شروع مسابقه یا پس از پایان آن در دسترس قرار می‌گیرد.':m.lineupStatus==='rate_limited'?'سهمیه درخواست‌های منبع ترکیب موقتاً تمام شده است؛ بعداً دوباره تلاش کن.':m.lineupStatus==='fixture_not_matched'?'مسابقه در منبع دوم با اطمینان کافی تطبیق داده نشد؛ برای جلوگیری از نمایش ترکیب اشتباه، داده‌ای نشان داده نمی‌شود.':m.lineupStatus==='provider_no_fixtures'?'منبع ترکیب برای این تاریخ و لیگ هیچ مسابقه‌ای برنگرداند؛ احتمالاً پوشش فصل یا دادهٔ این رقابت در پلن فعلی محدود است.':'ترکیب رسمی این مسابقه فعلاً در منابع متصل موجود نیست.')+'</p></section>';
  return '<section class="lf-details">'+(err?'<p class="lf-no-data">'+esc(err)+'</p>':'')+'<div class="lf-detail-head"><b>گزارش مسابقه</b><span>'+esc(competitionLabel(m.competition?.name,m.competition?.code))+'</span></div>'+(facts.length?'<div class="lf-detail-grid">'+facts.map(x=>'<div class="lf-detail-item"><small>'+esc(x[0])+'</small><strong>'+esc(x[1])+'</strong></div>').join('')+'</div>':'<p class="lf-no-data">اطلاعات تکمیلی عمومی در منبع ثبت نشده است.</p>')+halfTime+lineup+matchEvents(m)+'</section>';
 }
 const tehranDayKey=value=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
 const todayKey=()=>tehranDayKey(Date.now());
 const shiftDay=(offset)=>{const [y,m,d]=todayKey().split('-').map(Number);return new Date(Date.UTC(y,m-1,d+offset,12)).toISOString().slice(0,10)};
 function renderDayStrip(){
  const root=$('lf-day-strip');if(!root)return;
  const today=todayKey();if(!selectedDay)selectedDay=today;
  const [year,month,day]=today.split('-').map(Number);const todayUtc=new Date(Date.UTC(year,month-1,day,12));const days=Array.from({length:7},(_,i)=>{const date=new Date(todayUtc.getTime()+(i-2)*86400000);const key=date.toISOString().slice(0,10);return {key,label:new Intl.DateTimeFormat('fa-IR',{timeZone:'UTC',weekday:'short'}).format(date),number:new Intl.DateTimeFormat('fa-IR',{timeZone:'UTC',day:'numeric'}).format(date),month:new Intl.DateTimeFormat('fa-IR',{timeZone:'UTC',month:'short'}).format(date)}});
  root.innerHTML=days.map(d=>'<button type="button" class="lf-day-chip '+(selectedDay===d.key?'active':'')+'" data-day="'+d.key+'" aria-pressed="'+(selectedDay===d.key)+'"><span>'+d.label+'</span><b>'+d.number+'</b><small>'+d.month+'</small></button>').join('')+'<button type="button" class="lf-day-chip lf-upcoming-chip '+(selectedDay==='upcoming'?'active':'')+'" data-day="upcoming" aria-pressed="'+(selectedDay==='upcoming')+'"><span>برنامه</span><b>آینده</b><small>پیش‌رو</small></button>';
 }
 function updateMatchSummary(all){
  const live=all.filter(m=>liveStates.includes(m.status)).length,finished=all.filter(m=>finishedStates.includes(m.status)).length,scheduled=all.length-live-finished;
  const todayKey=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const today=all.filter(m=>m.utcDate&&new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(m.utcDate))===todayKey).length;
  if($('lf-kpi-live'))$('lf-kpi-live').textContent=fa(live);if($('lf-kpi-today'))$('lf-kpi-today').textContent=fa(today);if($('lf-kpi-scheduled'))$('lf-kpi-scheduled').textContent=fa(scheduled);if($('lf-kpi-finished'))$('lf-kpi-finished').textContent=fa(finished);
  if($('lf-live-pulse'))$('lf-live-pulse').textContent=live?fa(live)+' مسابقه در جریان':'در حال حاضر مسابقه زنده‌ای ثبت نشده';
 }
 function updateCompetitionOptions(all){
  const select=$('lf-competition-filter');if(!select)return;const choices=new Map();
  all.forEach(m=>{const key=m.competition?.code||m.competition?.name||'other';choices.set(key,competitionLabel(m.competition?.name,m.competition?.code))});
  if(competitionFilter!=='all'&&!choices.has(competitionFilter))competitionFilter='all';
  select.innerHTML='<option value="all">همه رقابت‌ها</option>'+Array.from(choices.entries()).sort((a,b)=>a[1].localeCompare(b[1],'fa')).map(([key,label])=>'<option value="'+esc(key)+'">'+esc(label)+'</option>').join('');select.value=competitionFilter;
 }
 const predictionClient=()=>window.LEGENDS_SUPABASE_CLIENT||null;
 let predictionUser=null,openPredictionId=null,predictionBusy=new Set(),myPredictions=new Map(),lastSettlementAttempt=0;
 const predictionEsc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function predictionCanSubmit(m){const t=Date.parse(m?.utcDate||'');return Number.isFinite(t)&&t>Date.now()+120000&&!liveStates.includes(m.status)&&!finishedStates.includes(m.status)&&!['POSTPONED','CANCELLED'].includes(m.status)}
 function predictionPanel(m){
  if(m?.sourceProvider==='api-football')return '<div class="lf-prediction-closed">پیش‌بینی این رقابت در حال حاضر فعال نیست.</div>';
  const id=String(m.id),saved=myPredictions.get(id),open=openPredictionId===id,home=m.homeTeam?.name||'میزبان',away=m.awayTeam?.name||'مهمان';
  if(saved){const settled=Boolean(saved.settled_at),reward=Number(saved.points||0);const actual=saved.actual_home_goals!==null&&saved.actual_home_goals!==undefined&&saved.actual_away_goals!==null&&saved.actual_away_goals!==undefined?' · نتیجه نهایی '+fa(saved.actual_home_goals)+' – '+fa(saved.actual_away_goals):'';const rewardText=!settled?'در انتظار نتیجه نهایی مسابقه…':reward>0?'جایزه دریافت شد: '+fa(reward)+' اعتبار و '+fa(reward)+' XP':'نتیجه نهایی ثبت شد؛ این بار جایزه‌ای نگرفتی';return '<div class="lf-prediction-saved'+(settled?' is-settled':'')+'"><span>✓ پیش‌بینی تو ثبت شده</span><b>'+fa(saved.home_goals)+' – '+fa(saved.away_goals)+'</b><small class="lf-prediction-reward">'+rewardText+predictionEsc(actual)+'</small></div>'}
  if(!predictionCanSubmit(m))return '<div class="lf-prediction-closed">مهلت پیش‌بینی این مسابقه به پایان رسیده است.</div>';
  if(!open)return '<div class="lf-prediction-action"><span>نتیجه دقیق این مسابقه را حدس بزن</span><button type="button" class="lf-predict-open" data-predict-open="'+predictionEsc(id)+'">⚽ پیش‌بینی مسابقه</button></div>';
  return '<form class="lf-prediction-form" data-predict-form="'+predictionEsc(id)+'"><div class="lf-prediction-form-title">پیش‌بینی نتیجه دقیق</div><div class="lf-prediction-score"><label><span>'+predictionEsc(home)+'</span><input name="homeGoals" type="number" min="0" max="20" inputmode="numeric" required aria-label="گل‌های '+predictionEsc(home)+'" value="1"></label><b>:</b><label><span>'+predictionEsc(away)+'</span><input name="awayGoals" type="number" min="0" max="20" inputmode="numeric" required aria-label="گل‌های '+predictionEsc(away)+'" value="1"></label></div><div class="lf-prediction-form-actions"><button class="lf-predict-submit" type="submit" '+(predictionBusy.has(id)?'disabled':'')+'>'+(predictionBusy.has(id)?'در حال ثبت…':'ثبت پیش‌بینی')+'</button><button class="lf-predict-cancel" type="button" data-predict-cancel="'+predictionEsc(id)+'">انصراف</button></div><p class="lf-prediction-message" data-predict-message="'+predictionEsc(id)+'" aria-live="polite"></p></form>';
 }
 function showPredictionSignup(){
  const overlay=$('authOverlay');if(!overlay){location.href='/account/?mode=signup';return}
  overlay.classList.add('open');document.body.style.overflow='hidden';$('authTabSignup')?.click();setTimeout(()=>$('authEmail')?.focus(),50);
 }
 async function refreshMyPredictions(){
  const client=predictionClient();if(!client)return;
  try{
   const {data:{session}}=await client.auth.getSession();predictionUser=session?.user||null;myPredictions.clear();
   if(!predictionUser){if(list)render();return}
   if(session?.access_token&&Date.now()-lastSettlementAttempt>120000){lastSettlementAttempt=Date.now();try{await fetch('https://mrkcarjkwmioljvdsbpl.supabase.co/functions/v1/settle-predictions',{method:'POST',headers:{'Content-Type':'application/json','apikey':'sb_publishable_Zo5EYx1Yl5wMGc1GWcQBBA_I-lF9ZDR','Authorization':'Bearer '+session.access_token},body:'{}'});}catch(settlementError){console.warn('[LEGENDS] prediction settlement check failed',settlementError?.message||settlementError)}}
   const ids=matches.map(m=>String(m.id)).filter(Boolean);
   if(ids.length){const {data,error}=await client.from('fan_predictions').select('match_id,home_goals,away_goals,actual_home_goals,actual_away_goals,points,settled_at').in('match_id',ids);if(error)throw error;(data||[]).forEach(p=>myPredictions.set(String(p.match_id),p))}
   render();
  }catch(error){console.warn('[LEGENDS] prediction history unavailable',error?.message||error)}
 }
 window.addEventListener('legends-auth-change',()=>refreshMyPredictions());
 predictionClient()?.auth.getSession().then(()=>refreshMyPredictions());
 window.addEventListener('legends-live-matches-updated',()=>{if(predictionUser)refreshMyPredictions()});
 function render(){
  matches=matches.filter(isResultStillVisible);window.LEGENDS_LIVE_MATCHES=matches;renderDayStrip();updateMatchSummary(matches);updateCompetitionOptions(matches);
  const query=matchSearch.trim().toLocaleLowerCase();
  const arr=matches.filter(m=>{
   const stateOk=filter==='all'||(filter==='live'?liveStates.includes(m.status):filter==='finished'?finishedStates.includes(m.status):!liveStates.includes(m.status)&&!finishedStates.includes(m.status));
   const matchDay=m.utcDate?tehranDayKey(m.utcDate):'';const dayOk=selectedDay==='upcoming'?matchDay>todayKey():matchDay===selectedDay;
   const compKey=m.competition?.code||m.competition?.name||'other',compOk=competitionFilter==='all'||compKey===competitionFilter;
   const names=[m.homeTeam?.name,m.awayTeam?.name,m.competition?.name,m.competition?.code].join(' ').toLocaleLowerCase();return stateOk&&dayOk&&compOk&&(!query||names.includes(query));
  });
  if(!arr.length){list.innerHTML='<div class="live-empty">'+(matches.length?'با این فیلترها مسابقه‌ای پیدا نشد.':'فهرست مسابقات از منبع خالی برگشت؛ اتصال برقرار است اما داده‌ای برای این بازه دریافت نشده است.')+'</div>';return;}
  const visible=showAllMatches?arr:arr.slice(0,15);
  list.innerHTML=visible.map(m=>{
   const h=m.homeTeam||{},a=m.awayTeam||{},sc=m.score||{},ft=sc.fullTime||sc.regularTime||{},isLive=liveStates.includes(m.status),has=ft.home!=null&&ft.away!=null,id=String(m.id),expanded=openMatch===id;
   const stateClass=isLive?'live':finishedStates.includes(m.status)?'finished':'scheduled';
   return '<div class="lf-match-card"><div class="live-league"><span>'+esc(competitionLabel(m.competition?.name,m.competition?.code))+'</span><span class="lf-match-state '+stateClass+'">'+esc(statusLabel(m))+'</span></div><div class="live-match"><div class="live-side away"><img loading="lazy" src="'+esc(a.crest||'')+'" alt=""><span class="live-team-name">'+esc(a.name||'تیم مهمان')+'</span></div><div class="live-score"><span>'+(has?fa(ft.home):'—')+'</span><i>–</i><span>'+(has?fa(ft.away):'—')+'</span><small class="'+(isLive?'is-live':'')+'">'+esc(statusLabel(m))+'</small><small class="lf-match-time">'+esc(tehranDate(m.utcDate))+'</small></div><div class="live-side home"><span class="live-team-name">'+esc(h.name||'تیم میزبان')+'</span><img loading="lazy" src="'+esc(h.crest||'')+'" alt=""></div></div><div class="lf-prediction-wrap">'+predictionPanel(m)+'</div>'+(m.sourceProvider==='api-football'?'<div class="lf-match-provider-note">جزئیات و ترکیب این مسابقه هنوز از منبع دوم در دسترس نیست.</div>':'<button type="button" class="lf-detail-toggle" data-match="'+esc(id)+'" aria-expanded="'+expanded+'">'+(expanded?'بستن گزارش مسابقه −':'ترکیب و جزئیات مسابقه ＋')+'</button>'+(expanded?details(m):''))+'</div>';
  }).join('')+(arr.length>15?'<button type="button" class="lf-detail-toggle lf-show-more" data-show-more="1">'+(showAllMatches?'نمایش کمتر ↑':'نمایش '+fa(arr.length-15)+' مسابقه دیگر ↓')+'</button>':'');
 }
 async function hydrateFinishedScores(items){
  const missing=(items||[]).filter(m=>finishedStates.has(m.status)&&!scoreOf(m)&&m.id!=null).slice(0,8);
  if(!missing.length)return;
  await mapLimit(missing,3,async m=>{
   try{
    const u=endpoint+'?type=match&matchId='+encodeURIComponent(String(m.id));
    const response=await window.LEGENDS_API_FETCH(u,{headers:{Accept:'application/json',apikey:supabaseAnonKey},cache:'no-store'});
    if(!response.ok)return;
    const payload=await response.json().catch(()=>({}));
    const detail=payload?.match||payload?.data?.match||payload;
    const score=detail?.score;
    if(score&&(score.fullTime?.home!=null&&score.fullTime?.away!=null||score.regularTime?.home!=null&&score.regularTime?.away!=null)){
     const target=matches.find(x=>String(x.id)===String(m.id));
     if(target){target.score=score;target.status=detail.status||target.status;target.lastUpdated=detail.lastUpdated||target.lastUpdated;}
    }
   }catch(error){console.warn('Finished match score enrichment failed',m.id,error)}
  });
  window.LEGENDS_LIVE_MATCHES=matches;
  window.dispatchEvent(new CustomEvent('legends-live-matches-updated',{detail:{matches}}));
  render();
 }
 async function load(force=false){if(busy)return;if(!force&&Date.now()-lastFetch<30000)return;busy=true;const btn=$('lf-refresh');btn.disabled=true;$('lf-live-status').textContent='در حال دریافت داده…';try{if(!supabaseAnonKey||supabaseAnonKey==='PASTE_YOUR_LEGACY_ANON_KEY_HERE')throw new Error('برای اتصال، کلید anon قدیمی Supabase را در تنظیم supabaseAnonKey وارد کن.');const r=await window.LEGENDS_API_FETCH(endpoint,{headers:{'Accept':'application/json','apikey':supabaseAnonKey},cache:'no-store'});if(!r.ok)throw new Error(r.status===401||r.status===403?'تابع live-football هنوز دسترسی عمومی خواندن ندارد؛ تنظیم Verify JWT را بررسی کن.':'خطای دریافت اطلاعات ('+r.status+')');const data=await r.json();if(!Array.isArray(data.matches))throw new Error(data.error||'پاسخ منبع معتبر نیست.');matches=data.matches.filter(isResultStillVisible);if(!userSelectedDay){selectedDay=todayKey();if(!matches.some(m=>m.utcDate&&tehranDayKey(m.utcDate)===selectedDay)){const availableDays=[...new Set(matches.filter(m=>m.utcDate).map(m=>tehranDayKey(m.utcDate)))].sort();selectedDay=availableDays.find(day=>day>todayKey())||availableDays.filter(day=>day<todayKey()).pop()||todayKey();}}window.LEGENDS_LIVE_MATCHES=matches;window.dispatchEvent(new CustomEvent('legends-live-matches-updated',{detail:{matches}}));lastFetch=Date.now();render();hydrateFinishedScores(matches).catch(e=>console.warn('Finished score refresh failed',e));$('lf-live-status').textContent='اتصال برقرار · '+fa(matches.length)+' مسابقه';const cupStatus=data.additionalCompetitions?.status;const cupNotice=cupStatus==='plan_restricted'?' · جام‌ها: پلن منبع به فصل جاری دسترسی ندارد':cupStatus==='connected'?' · منبع جام‌ها متصل':' · پوشش جام‌ها فعلاً تأیید نشده';$('lf-updated').textContent='آخرین بررسی: '+new Date().toLocaleString('fa-IR')+' · '+cupNotice+' · داده‌ها ممکن است تأخیر داشته باشند.';}catch(e){$('lf-live-status').textContent='اتصال برقرار نشد';if(!matches.length)list.innerHTML='<div class="live-empty">'+esc(e.message||'خطای اتصال')+'<br>برای فعال‌سازی، راهنمای تنظیم Supabase و کلید API را اجرا کن.</div>';else $('lf-updated').textContent='به‌روزرسانی ناموفق؛ آخرین دادهٔ دریافت‌شده حفظ شد.';}finally{busy=false;btn.disabled=false}}
 list.addEventListener('click',async e=>{
 const openPredict=e.target.closest('[data-predict-open]');if(openPredict){const client=predictionClient();if(!client){showPredictionSignup();return}const {data:{session}}=await client.auth.getSession();predictionUser=session?.user||null;if(!predictionUser){showPredictionSignup();return}openPredictionId=openPredict.dataset.predictOpen;render();list.querySelector('[data-predict-form] input')?.focus();return}
 const cancelPredict=e.target.closest('[data-predict-cancel]');if(cancelPredict){openPredictionId=null;render();return}
 const more=e.target.closest('[data-show-more]');if(more){showAllMatches=!showAllMatches;render();return;}const b=e.target.closest('[data-match]');if(!b)return;const id=b.dataset.match;openMatch=openMatch===id?null:id;render();if(openMatch!==id||detailLoaded.has(id)||detailBusy.has(id))return;detailBusy.add(id);render();try{const r=await window.LEGENDS_API_FETCH(endpoint+'?type=match&competition='+encodeURIComponent(matches.find(x=>String(x.id)===id)?.competition?.code||'PL')+'&matchId='+encodeURIComponent(id),{headers:{'Accept':'application/json','apikey':supabaseAnonKey},cache:'no-store'});if(!r.ok)throw new Error('جزئیات مسابقه از منبع دریافت نشد ('+r.status+')');const data=await r.json();if(!data.match)throw new Error(data.error||'پاسخ جزئیات مسابقه معتبر نیست.');const index=matches.findIndex(x=>String(x.id)===id);if(index>=0)matches[index]={...matches[index],...data.match};detailLoaded.add(id);detailErrors.delete(id);window.LEGENDS_LIVE_MATCHES=matches;window.dispatchEvent(new CustomEvent('legends-live-matches-updated',{detail:{matches}}));}catch(err){detailErrors.set(id,err.message||'دریافت جزئیات ناموفق بود.');}finally{detailBusy.delete(id);render();}});
 list.addEventListener('submit',async e=>{
  const form=e.target.closest('[data-predict-form]');if(!form)return;e.preventDefault();
  const id=form.dataset.predictForm,m=matches.find(x=>String(x.id)===id),client=predictionClient();if(!m||!client)return;
  const {data:{session}}=await client.auth.getSession();if(!session?.user){showPredictionSignup();return}
  if(!predictionCanSubmit(m)){openPredictionId=null;render();return}
  const home=Number(form.elements.homeGoals.value),away=Number(form.elements.awayGoals.value);
  if(!Number.isInteger(home)||!Number.isInteger(away)||home<0||away<0||home>20||away>20){const msg=form.querySelector('.lf-prediction-message');if(msg)msg.textContent='تعداد گل باید عددی بین صفر تا ۲۰ باشد.';return}
  predictionBusy.add(id);const submit=form.querySelector('.lf-predict-submit');if(submit){submit.disabled=true;submit.textContent='در حال ثبت…'}
  try{const {data,error}=await client.rpc('submit_fan_prediction',{p_match_id:id,p_match:m,p_home_goals:home,p_away_goals:away});if(error)throw error;myPredictions.set(id,{match_id:id,home_goals:home,away_goals:away,points:0,settled_at:null});openPredictionId=null;render()}
  catch(error){const msg=form.querySelector('.lf-prediction-message');if(msg)msg.textContent=error?.message||'ثبت پیش‌بینی انجام نشد؛ دوباره تلاش کن.';if(submit){submit.disabled=false;submit.textContent='ثبت دوباره'}console.warn('[LEGENDS] prediction submit failed',error)}
  finally{predictionBusy.delete(id)}
 });
 $('lf-day-strip')?.addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(!b)return;selectedDay=b.dataset.day;userSelectedDay=true;showAllMatches=false;render()}); $('lf-refresh').addEventListener('click',()=>load(true));$('lf-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-filter]');if(!b)return;filter=b.dataset.filter;showAllMatches=false;$('lf-tabs').querySelectorAll('.live-tab').forEach(x=>x.classList.toggle('active',x===b));render()});$('lf-competition-filter')?.addEventListener('change',e=>{competitionFilter=e.target.value;showAllMatches=false;render()});$('lf-match-search')?.addEventListener('input',e=>{matchSearch=e.target.value||'';showAllMatches=false;render()});renderDayStrip();load(true);setInterval(()=>{if(!document.hidden)load(false)},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load(true)});
})();

/* Source block 13 */
/* LEGENDS standings: compact mobile-first tables with transparent qualification zones. */
(()=>{
 const endpoint='https://mrkcarjkwmioljvdsbpl.supabase.co/functions/v1/live-football',anon='sb_publishable_Zo5EYx1Yl5wMGc1GWcQBBA_I-lF9ZDR';
 const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fa=v=>String(v??'—').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
 const select=$('lfs-competition'),table=$('lfs-table'),status=$('lfs-status'),updated=$('lfs-updated');if(!select||!table)return;let busy=false;
 function zoneFor(position,total,competition){const p=Number(position),n=Number(total);if(!Number.isFinite(p)||!Number.isFinite(n)||n<10)return '';if(p<=4)return 'ucl';if(p===5)return 'europa';if(p===6)return 'conference';if(competition==='BL1'||competition==='FL1'){if(p===n-2)return 'relegation-playoff';if(p>=n-1)return 'relegation'}else if(p>=n-2)return 'relegation';return ''}
 function draw(data){const groups=Array.isArray(data.standings)?data.standings:[],group=groups.find(x=>x.type==='TOTAL')||groups[0],rows=group&&Array.isArray(group.table)?group.table:[];if(!rows.length){table.innerHTML='<div class="lf-standings-empty">جدولی برای این رقابت در پاسخ منبع پیدا نشد. ممکن است پلن داده، جدول این رقابت را پوشش ندهد.</div>';return}
 const leader=rows[0]?.team?.id,competition=String(data.competition||select.value);
 table.innerHTML='<div class="lf-standings-scroll"><table class="lf-standings-table"><thead><tr><th title="رتبه">#</th><th>تیم</th><th title="بازی">ب</th><th title="برد">و</th><th title="مساوی">م</th><th title="باخت">ب</th><th title="تفاضل گل">تفاضل</th><th>امتیاز</th><th>۵ بازی</th></tr></thead><tbody>'+rows.map(r=>{const t=r.team||{},form=String(r.form||'').split(',').map(x=>x.trim().toUpperCase()).filter(x=>['W','D','L'].includes(x)).slice(-5),gd=Number(r.goalDifference),gdText=(gd>0?'+':'')+fa(gd),zone=zoneFor(r.position,rows.length,competition),zoneLabel=zone==='ucl'?'سهمیه لیگ قهرمانان':zone==='europa'?'سهمیه لیگ اروپا':zone==='conference'?'سهمیه لیگ کنفرانس':zone==='relegation-playoff'?'پلی‌آف بقا':zone==='relegation'?'سقوط':'';
 return '<tr class="'+(t.id===leader?'lf-table-leader ':'')+(zone?'lf-zone-'+zone:'')+'"><td><span class="lf-table-rank" title="'+zoneLabel+'">'+fa(r.position)+'</span></td><td><span class="lf-standings-team">'+(t.crest?'<img loading="lazy" decoding="async" src="'+esc(t.crest)+'" alt="">':'')+'<span>'+esc(t.name||'تیم')+'</span></span></td><td>'+fa(r.playedGames)+'</td><td>'+fa(r.won)+'</td><td>'+fa(r.draw)+'</td><td>'+fa(r.lost)+'</td><td class="lf-table-gd">'+gdText+'</td><td><b class="lf-table-points">'+fa(r.points)+'</b></td><td><span class="lf-table-form">'+(form.length?form.map(x=>'<i class="'+(x==='W'?'win':x==='L'?'loss':'draw')+'" title="'+(x==='W'?'برد':x==='L'?'باخت':'مساوی')+'">'+(x==='W'?'ب':x==='L'?'ب':'م')+'</i>').join(''):'—')+'</span></td></tr>'}).join('')+'</tbody></table></div><div class="lf-zone-legend"><span class="ucl">لیگ قهرمانان</span><span class="europa">لیگ اروپا</span><span class="conference">لیگ کنفرانس</span><span class="relegation">سقوط</span><span class="relegation-playoff">پلی‌آف بقا</span></div>'}
 const storageKey=()=> 'lf-standings-v3:'+select.value;function cached(){try{const v=JSON.parse(sessionStorage.getItem(storageKey())||'null');return v&&Array.isArray(v.standings)&&Date.now()-v.at<300000?v:null}catch(_){return null}}
 async function load(force=false){if(busy)return;const saved=!force?cached():null;if(saved){draw(saved);status.textContent='جدول ذخیره‌شده نمایش داده شد';updated.textContent='دادهٔ موقت · در حال بررسی تازه‌بودن جدول…'}busy=true;$('lfs-refresh').disabled=true;try{const r=await window.LEGENDS_API_FETCH(endpoint+'?type=standings&competition='+encodeURIComponent(select.value),{headers:{'Accept':'application/json','apikey':anon},cache:'default',signal:AbortSignal.timeout(18000)});const data=await r.json();if(!r.ok)throw new Error(data.error||'خطای دریافت جدول ('+r.status+')');if(!Array.isArray(data.standings))throw new Error(data.error||'ساختار پاسخ جدول معتبر نیست.');try{sessionStorage.setItem(storageKey(),JSON.stringify({...data,at:Date.now()}))}catch(_){}draw(data);status.textContent='جدول به‌روز شد';updated.textContent='آخرین به‌روزرسانی: '+new Date().toLocaleString('fa-IR')+' · منبع: football-data.org'}catch(e){if(!saved)table.innerHTML='<div class="lf-standings-empty">'+esc(e.message||'دریافت جدول ناموفق بود.')+'</div>';status.textContent=saved?'جدول ذخیره‌شده · اتصال به منبع برقرار نشد':'جدول دریافت نشد'}finally{busy=false;$('lfs-refresh').disabled=false}}
 select.addEventListener('change',()=>load(true));$('lfs-refresh').addEventListener('click',()=>load(true));setTimeout(()=>load(false),900);
})();


/* Source block 14 */
/* Recent and upcoming matches for the selected club. */
(()=>{
 const endpoint='https://mrkcarjkwmioljvdsbpl.supabase.co/functions/v1/live-football',anon='sb_publishable_Zo5EYx1Yl5wMGc1GWcQBBA_I-lF9ZDR';
 const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fa=v=>String(v??'—').replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
 const input=$('lftf-team-id'),search=$('lftf-team-search'),results=$('lftf-results'),status=$('lftf-status'),updated=$('lftf-updated'),button=$('lftf-refresh');if(!input||!results||!button)return;
 const clubs=Array.isArray(window.LEGENDS_CLUBS_DATA)?window.LEGENDS_CLUBS_DATA:(Array.isArray(window.LEGENDS_CLUBS)?window.LEGENDS_CLUBS:[]),stat=$('statClubs');if(stat)stat.textContent=String(clubs.length);
 const providerId=c=>Number(c.apiId||String(c.crest||'').match(new RegExp('/([0-9]+)[.]png'))?.[1]||0);
 const getOrdered=()=>[...clubs].sort((a,b)=>String(a.fa).localeCompare(String(b.fa),'fa'));
 const normalizeSearch=v=>String(v||'').normalize('NFKC').toLocaleLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[ۀة]/g,'ه').replace(/[أإآ]/g,'ا').replace(/[ـًٌٍَُِّْ]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const clubAliases={'بارسا':'بارسلونا','بارسلونا':'بارسا','بارسلونا اف سی':'بارسلونا','اف سی بارسلونا':'بارسلونا','رئال':'رئال مادرید','منچستر سیتی':'منچسترسیتی','سیتی':'منچسترسیتی','بایرن':'بایرن مونیخ','پاریس':'پاری سن ژرمن','پی اس جی':'پاری سن ژرمن'};
 const clubByProviderId=()=>new Map(clubs.map(c=>[providerId(c),c]));
 const competitionFa={'Premier League':'لیگ برتر انگلیس','La Liga':'لالیگا','Bundesliga':'بوندس‌لیگا','Serie A':'سری آ','Ligue 1':'لیگ ۱ فرانسه','UEFA Champions League':'لیگ قهرمانان اروپا','UEFA Europa League':'لیگ اروپا','UEFA Conference League':'لیگ کنفرانس اروپا'};
  const competitionLabel=(name,code)=>{const key=String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();const known={'premier league':'لیگ برتر انگلیس','la liga':'لالیگا','laliga':'لالیگا','primera division':'لالیگا','primera division de espana':'لالیگا','bundesliga':'بوندس‌لیگا','serie a':'سری آ','ligue 1':'لیگ ۱ فرانسه','uefa champions league':'لیگ قهرمانان اروپا','uefa europa league':'لیگ اروپا','uefa conference league':'لیگ کنفرانس اروپا'};return known[key]||competitionFa[name]||({'PD':'لالیگا','PL':'لیگ برتر انگلیس','BL1':'بوندس‌لیگا','SA':'سری آ','FL1':'لیگ ۱ فرانسه','CL':'لیگ قهرمانان اروپا'}[String(code||'').toUpperCase()])||name||code||'رقابت فوتبال'};
 const teamFa=t=>clubByProviderId().get(Number(t?.id))?.fa||t?.name||'تیم';
 const renderOptions=(query='',keep=true)=>{const previous=keep?input.value:'86',q=normalizeSearch(query),found=getOrdered().filter(c=>{const values=[c.fa,c.en,c.country,c.league,c.short,...(Array.isArray(c.searchAliases)?c.searchAliases:[])].map(normalizeSearch);const alias=normalizeSearch(clubAliases[query.trim()]||'');return !q||values.some(v=>v.includes(q))||!!alias&&values.some(v=>v.includes(alias));});input.innerHTML=found.map(c=>{const id=providerId(c);return '<option value="'+(id||'')+'" '+(!id?'disabled':'')+'>'+esc(c.fa)+' · '+esc(c.league)+(id?'':' · شناسهٔ منبع موجود نیست')+'</option>'}).join('')||'<option value="">تیمی پیدا نشد</option>';if(found.some(c=>String(providerId(c))===String(previous)))input.value=String(previous);else if(found.some(c=>providerId(c)===86))input.value='86';else if(found.length)input.selectedIndex=0};
 renderOptions('',false);
 const cache=new Map();let busy=false;const storageKey=id=>'lf-team-form-v2:'+id;const getStored=id=>{try{const v=JSON.parse(sessionStorage.getItem(storageKey(id))||'null');return v&&v.data&&Array.isArray(v.data.matches)&&Date.now()-v.at<240000?v:null}catch(_){return null}};
 const tehranDate=v=>{if(!v)return 'زمان نامشخص';const d=new Date(v);if(Number.isNaN(d.getTime()))return 'زمان نامشخص';return new Intl.DateTimeFormat('fa-IR',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d)};
 const outcome=(m,id)=>{const hs=(m.score?.fullTime||m.score?.regularTime)?.home,as=(m.score?.fullTime||m.score?.regularTime)?.away;if(hs==null||as==null)return '—';const ours=Number(m.homeTeam?.id)===id?hs:as,theirs=Number(m.homeTeam?.id)===id?as:hs;return ours>theirs?'برد':ours<theirs?'باخت':'مساوی'};
 function rows(list,id,upcoming){if(!Array.isArray(list)||!list.length)return '<div class="lf-standings-empty">'+(upcoming?'پنج مسابقهٔ آینده در دادهٔ فعلی منبع منتشر نشده است.':'پنج نتیجهٔ اخیر در دادهٔ فعلی منبع پیدا نشد.')+'</div>';return '<div class="lf-form-list">'+list.slice(0,5).map(m=>{const h=m.homeTeam||{},a=m.awayTeam||{},sc=m.score?.fullTime||m.score?.regularTime||{},has=sc.home!=null&&sc.away!=null,homeSelected=Number(h.id)===id,left=homeSelected?h:a,right=homeSelected?a:h,leftGoals=homeSelected?sc.home:sc.away,rightGoals=homeSelected?sc.away:sc.home,label=upcoming?'برنامه‌ریزی‌شده':outcome(m,id),badgeLabel=label==='باخت'?'ب':label,kind=upcoming?'':label==='برد'?'win':label==='باخت'?'loss':label==='مساوی'?'draw':'';return '<article class="lf-form-card"><div class="lf-form-team">'+(left.crest?'<img loading="lazy" src="'+esc(left.crest)+'" alt="">':'')+'<span>'+esc(teamFa(left))+'</span></div><div class="lf-form-center"><div class="lf-form-score" dir="ltr">'+(has?fa(leftGoals)+' – '+fa(rightGoals):'— : —')+'</div><div class="lf-form-meta">'+esc(tehranDate(m.utcDate))+'<br>'+esc(competitionLabel(m.competition?.name,m.competition?.code))+'</div><span class="lf-form-outcome '+kind+'">'+label+'</span></div><div class="lf-form-team" style="justify-content:flex-end;text-align:right"><span>'+esc(teamFa(right))+'</span>'+(right.crest?'<img loading="lazy" src="'+esc(right.crest)+'" alt="">':'')+'</div></article>'}).join('')+'</div>'}
 async function load(force=false){if(busy)return;const id=Number(input.value);if(!Number.isInteger(id)||id<1){status.textContent='برای این باشگاه شناسهٔ معتبر در منبع داده ثبت نشده است.';results.innerHTML='<div class="lf-standings-empty">این باشگاه فعلاً از مسیر provider فعلی قابل دریافت نیست؛ نتیجه‌ای حدس زده نمی‌شود.</div>';return}const old=cache.get(id)||getStored(id);if(!force&&old&&Date.now()-old.at<240000){paint(old.data,id);return}busy=true;button.disabled=true;status.textContent='در حال دریافت پنج نتیجهٔ اخیر و پنج مسابقهٔ آینده…';results.innerHTML='<div class="lf-standings-empty">در حال بارگذاری…</div>';try{const r=await window.LEGENDS_API_FETCH(endpoint+'?type=team-form&teamId='+encodeURIComponent(id)+'&limit=5',{headers:{Accept:'application/json',apikey:anon},cache:force?'no-store':'default',signal:AbortSignal.timeout(18000)});const data=await r.json();if(!r.ok)throw new Error(data.error||'خطای دریافت ('+r.status+')');if(!Array.isArray(data.matches))throw new Error('ساختار پاسخ معتبر نیست.');cache.set(id,{at:Date.now(),data});try{sessionStorage.setItem(storageKey(id),JSON.stringify({at:Date.now(),data}))}catch(_){}paint(data,id)}catch(e){results.innerHTML='<div class="lf-standings-empty">'+esc(e.message||'دریافت ناموفق بود.')+'</div>';status.textContent='دریافت ناموفق بود'}finally{busy=false;button.disabled=false}}
 function recentSummary(list,id){const outcomes=(Array.isArray(list)?list.slice(0,5):[]).map(m=>outcome(m,id)),wins=outcomes.filter(x=>x==='برد').length,draws=outcomes.filter(x=>x==='مساوی').length,losses=outcomes.filter(x=>x==='باخت').length,points=wins*3+draws;return '<div class="lf-form-summary"><div class="lf-form-summary-dots">'+outcomes.map(x=>'<i class="lf-form-dot '+(x==='برد'?'win':x==='باخت'?'loss':'draw')+'" title="'+x+'">'+(x==='برد'?'ب':x==='باخت'?'ب':'م')+'</i>').join('')+'</div><div class="lf-form-summary-stats"><span>برد <b>'+fa(wins)+'</b></span><span>مساوی <b>'+fa(draws)+'</b></span><span>باخت <b>'+fa(losses)+'</b></span><span>امتیاز <b>'+fa(points)+'</b></span></div></div>'}function paint(data,id){const recent=Array.isArray(data.matches)?data.matches:[],next=Array.isArray(data.upcomingMatches)?data.upcomingMatches:[];results.innerHTML='<section class="lf-form-section"><div class="lf-form-section-head"><div><h3>۵ بازی اخیر</h3><p>نتایج به ترتیب زمانی، از نگاه تیم انتخاب‌شده</p></div>'+recentSummary(recent,id)+'</div>'+rows(recent,id,false)+'</section><section class="lf-form-section lf-upcoming-section"><div class="lf-form-section-head"><div><h3>۵ بازی آینده</h3><p>برنامهٔ مسابقات پیش‌رو</p></div><span class="lf-upcoming-count">'+fa(next.length)+' مسابقه در برنامه</span></div>'+rows(next,id,true)+'</section>';status.textContent='دریافت انجام شد · '+fa(recent.length)+' نتیجه · '+fa(next.length)+' مسابقهٔ آینده';updated.textContent='آخرین بررسی: '+new Date().toLocaleString('fa-IR')+' · منبع: football-data.org'+(data.cacheNotice?' · '+data.cacheNotice:'')}
 window.addEventListener('legends:clubs-updated',()=>{if(stat)stat.textContent=String(clubs.length);renderOptions(search?.value||'',true)});button.addEventListener('click',()=>load(true));input.addEventListener('change',()=>load(true));if(search)search.addEventListener('input',()=>renderOptions(search.value,true));if(input.value)setTimeout(()=>load(false),900);
})();
/* Personalized matchday: live fixture from the shared matches feed, otherwise the latest finished fixture per selected club. */
(()=>{
 'use strict';
 const root=document.getElementById('lp-fav-grid');
 if(!root)return;
 const endpoint='https://mrkcarjkwmioljvdsbpl.supabase.co/functions/v1/live-football';
 const anon='sb_publishable_Zo5EYx1Yl5wMGc1GWcQBBA_I-lF9ZDR';
 const $=id=>document.getElementById(id);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fa=v=>String(v??'—').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
 const liveStates=new Set(['IN_PLAY','PAUSED','LIVE','HALFTIME']);
 const finishedStates=new Set(['FINISHED','AWARDED']);
 const formCache=new Map();
 let generation=0,debounce=null;
 const dateLabel=v=>{if(!v)return 'زمان نامشخص';const d=new Date(v);if(Number.isNaN(d.getTime()))return 'زمان نامشخص';return new Intl.DateTimeFormat('fa-IR',{timeZone:'Asia/Tehran',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d)+' · تهران'};
 const crestId=club=>{const m=String(club?.crest||'').match(/\/(\d+)\.png(?:\?.*)?$/);return m?Number(m[1]):0};
 const getClubs=()=>Array.isArray(window.LEGENDS_CLUBS)?window.LEGENDS_CLUBS:[];
 const getFavoriteIds=()=>typeof window.LEGENDS_GET_FAVORITES==='function'?window.LEGENDS_GET_FAVORITES().map(Number):[];
 const currentMatches=()=>Array.isArray(window.LEGENDS_LIVE_MATCHES)?window.LEGENDS_LIVE_MATCHES:[];
 const scoreOf=m=>{const s=m?.score||{};const candidates=[s.fullTime,s.regularTime,s.halfTime];return candidates.find(x=>x&&x.home!=null&&x.away!=null)||null};
 const isLive=m=>liveStates.has(m?.status);
 const outcome=(m,teamId)=>{const sc=scoreOf(m);if(!sc)return '?';const ours=Number(m.homeTeam?.id)===teamId?Number(sc.home):Number(sc.away),theirs=Number(m.homeTeam?.id)===teamId?Number(sc.away):Number(sc.home);return ours>theirs?'W':ours<theirs?'L':'D'};
 const matchFor=(club,feed)=>{const id=crestId(club);if(!id)return null;return feed.filter(m=>(Number(m.homeTeam?.id)===id||Number(m.awayTeam?.id)===id)&&isLive(m)).sort((a,b)=>new Date(b.utcDate||0)-new Date(a.utcDate||0))[0]||null};
 async function fetchTeamForm(id,force=false){
  const old=formCache.get(id);
  if(!force&&old&&Date.now()-old.at<4*60*1000)return old.matches;
  const url=endpoint+'?type=team-form&teamId='+encodeURIComponent(id)+'&limit=5';
  const r=await window.LEGENDS_API_FETCH(url,{headers:{'Accept':'application/json','apikey':anon},cache:'no-store'});
  const data=await r.json().catch(()=>({}));
  if(!r.ok){const detail=data.providerMessage||data.error||'دریافت اطلاعات تیم ناموفق بود';const e=new Error((data.providerStatus?'منبع '+data.providerStatus+' · ':'')+detail+' ('+r.status+')');e.data=data;e.status=r.status;throw e;}
  if(!Array.isArray(data.matches))throw new Error(data.providerMessage||'ساختار پاسخ فرم تیم معتبر نیست.');
  formCache.set(id,{at:Date.now(),matches:data.matches});
  return data.matches;
 }
 async function mapLimit(items,limit,worker){
  let cursor=0;
  const workers=Array.from({length:Math.min(limit,items.length)},async()=>{while(cursor<items.length){const index=cursor++;await worker(items[index],index)}});
  await Promise.all(workers);
 }
 function card(club,match,recent,error){
  const providerId=crestId(club),live=match&&isLive(match),home=match?.homeTeam||{},away=match?.awayTeam||{},score=match?scoreOf(match):null;
  const selectedIsHome=Number(home.id)===providerId,first=selectedIsHome?home:away,second=selectedIsHome?away:home;
  const form=(recent||[]).slice(0,5).map(m=>outcome(m,providerId)).filter(x=>x!=='?');
  const status=live?('زنده'+(match.minute!=null?' · دقیقه '+fa(match.minute):'')):match?'آخرین بازی · پایان‌یافته':'نتیجه در دسترس نیست';
  const badgeClass=live?'live':match?'finished':'waiting';
  const scoreText=score?(selectedIsHome?fa(score.home)+' – '+fa(score.away):fa(score.away)+' – '+fa(score.home)):'— – —';
  const matchMarkup=match?`<div class="lp-fav-match">
   <div class="lp-fav-side away">${first.crest?`<img src="${esc(first.crest)}" alt="" loading="lazy" decoding="async">`:''}<span>${esc(first.name||club.en)}</span></div>
   <div class="lp-fav-score">${scoreText}<small>${live?'نتیجه‌ی ثبت‌شده در منبع':esc(dateLabel(match.utcDate))}</small></div>
   <div class="lp-fav-side home"><span>${esc(second.name||'حریف')}</span>${second.crest?`<img src="${esc(second.crest)}" alt="" loading="lazy" decoding="async">`:''}</div>
  </div>`:`<div class="lp-fav-match"><div class="lp-fav-side away"><span>—</span></div><div class="lp-fav-score">— – —<small>${error?'دریافت اطلاعات ناموفق بود':'مسابقه‌ای در داده‌های موجود پیدا نشد'}</small></div><div class="lp-fav-side home"><span>—</span></div></div>`;
  const formMarkup=form.length?form.map(x=>`<span class="lp-form-dot ${x.toLowerCase()}" title="${x==='W'?'برد':x==='D'?'مساوی':'باخت'}">${x}</span>`).join(''):'<span style="font-size:9px;color:var(--muted)">فرم اخیر موجود نیست</span>';
  return `<article class="lp-fav-card" style="--fav-accent:${esc(club.c1||'#d9b15c')}">
   <div class="lp-fav-card-top"><div class="lp-fav-club"><img class="lp-fav-crest" src="${esc(club.crest||club.fallback||'')}" alt="${esc(club.en)}" loading="lazy" onerror="this.onerror=null;this.src='${esc(club.fallback||'')}'"><div><b>${esc(club.fa)}</b><small>${esc(club.en)} · ${esc(club.league||'')}</small></div></div><span class="lp-fav-state ${badgeClass}">${status}</span></div>
   ${matchMarkup}
   <div class="lp-fav-meta"><span>${match?esc(match.competition?.name||match.competition?.code||'رقابت ثبت‌شده'):'منبع مسابقه'}</span><strong>${match?esc(dateLabel(match.utcDate)):error?'خطای منبع':'بدون داده‌ی قابل نمایش'}</strong></div>
   <div class="lp-fav-actions"><div class="lp-fav-form"><span class="lp-fav-form-label">فرم ۵ بازی اخیر</span>${formMarkup}</div><button type="button" data-open-club="${club.id}">پرونده باشگاه ↗</button><button type="button" data-remove-favorite="${club.id}">حذف از علاقه‌مندی ×</button></div>
   ${error?`<div class="lp-fav-footnote">${esc(error)}</div>`:''}
  </article>`;
 }
 function drawEmpty(){
  root.innerHTML='<div class="lp-fav-empty"><span class="lp-fav-empty-icon">♡</span><strong>تیمی انتخاب نشده</strong><p>برای دیدن نتایج و فرم مسابقات تیم محبوبت، یک باشگاه به علاقه‌مندی‌ها اضافه کن. انتخاب‌ها پس از ورود یا ثبت‌نام به حساب کاربری‌ات متصل می‌شوند.</p><a class="btn primary small" href="#clubs">＋ افزودن تیم موردعلاقه</a></div>';
  $('lp-fav-count').textContent='۰';$('lp-fav-live-count').textContent='۰';$('lp-fav-updated').textContent='—';$('lp-fav-status').textContent='تیمی انتخاب نشده';
 }
 async function refresh(force=false){
  const ids=getFavoriteIds(),clubs=getClubs(),selected=ids.map(id=>clubs.find(c=>Number(c.id)===id)).filter(Boolean);
  $('lp-fav-count').textContent=fa(selected.length);
  if(!selected.length){generation++;drawEmpty();return}
  const token=++generation;
  $('lp-fav-status').textContent='در حال دریافت نتیجه‌ی تیم‌ها…';
  if(!root.children.length||root.querySelector('.lp-fav-empty'))root.innerHTML=selected.map(c=>`<div class="lp-fav-card"><div class="lp-fav-club"><b>${esc(c.fa)}</b></div><p style="color:var(--muted);font-size:11px">در حال دریافت داده‌ی واقعی…</p></div>`).join('');
  const feed=currentMatches();
  let liveCount=selected.filter(c=>matchFor(c,feed)).length;
  $('lp-fav-live-count').textContent=fa(liveCount);
  const results=new Map(),errors=new Map();
  await mapLimit(selected,3,async club=>{
   const id=crestId(club);
   if(!id){errors.set(club.id,'شناسه‌ی منبع برای این باشگاه در آرشیو تعریف نشده است.');return}
   try{const recent=await fetchTeamForm(id,force);results.set(club.id,recent)}catch(e){errors.set(club.id,e.message||'خطای دریافت داده')}
  });
  if(token!==generation)return;
  const latestFeed=currentMatches();
  liveCount=selected.filter(c=>matchFor(c,latestFeed)).length;
  $('lp-fav-live-count').textContent=fa(liveCount);
  root.innerHTML=selected.map(club=>{
   const live=matchFor(club,latestFeed),recent=results.get(club.id)||[];
   const match=live||recent.find(m=>{if(!finishedStates.has(m.status))return false;const t=Date.parse(m.lastUpdated||m.utcDate||'');return Number.isFinite(t)&&Date.now()-t<24*60*60*1000})||null;
   return card(club,match,recent,errors.get(club.id));
  }).join('');
  $('lp-fav-status').textContent=errors.size?'داده‌ی ناقص · '+fa(errors.size)+' تیم':'داده‌ها به‌روز شدند';
  $('lp-fav-updated').textContent=new Intl.DateTimeFormat('fa-IR',{hour:'2-digit',minute:'2-digit'}).format(new Date());
 }
 function schedule(force=false){clearTimeout(debounce);debounce=setTimeout(()=>refresh(force).catch(e=>{$('lp-fav-status').textContent='خطا در به‌روزرسانی';root.innerHTML='<div class="lp-fav-error">'+esc(e.message||'دریافت داده‌ها ناموفق بود.')+'</div>'}),force?0:180)}
 window.addEventListener('legends-favorites-change',()=>schedule(false));
 window.addEventListener('legends-auth-change',()=>setTimeout(()=>schedule(false),650));
 window.addEventListener('legends-live-matches-updated',()=>{const ids=getFavoriteIds();if(ids.length){const feed=currentMatches(),clubs=getClubs();const liveCount=ids.filter(id=>{const c=clubs.find(x=>Number(x.id)===Number(id));return c&&matchFor(c,feed)}).length;$('lp-fav-live-count').textContent=fa(liveCount);if(root.children.length)refresh(false)}});
 root.addEventListener('click',e=>{const remove=e.target.closest('[data-remove-favorite]');if(remove&&typeof window.LEGENDS_TOGGLE_FAVORITE==='function'){window.LEGENDS_TOGGLE_FAVORITE(Number(remove.dataset.removeFavorite));return}const b=e.target.closest('[data-open-club]');if(b&&typeof window.openClub==='function')window.openClub(Number(b.dataset.openClub))});
 $('lp-fav-refresh').addEventListener('click',()=>{formCache.clear();schedule(true)});
 setTimeout(()=>schedule(true),7500);
})();

/* Source block 16 */
(()=>{
 'use strict';
 const original=window.openClub;
 if(typeof original!=='function')return;
 const endpoint='https://mrkcarjkwmioljvdsbpl.supabase.co/functions/v1/live-football';
 const anon='sb_publishable_Zo5EYx1Yl5wMGc1GWcQBBA_I-lF9ZDR';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fa=v=>String(v??'—').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
 const cache=new Map();
 const crestId=c=>Number(c?.apiId||String(c?.crest||'').match(/\/(\d+)\.png(?:\?.*)?$/)?.[1]||0);
 const date=v=>{const d=new Date(v);return Number.isNaN(d.getTime())?'زمان نامشخص':new Intl.DateTimeFormat('fa-IR',{timeZone:'Asia/Tehran',month:'short',day:'numeric'}).format(d)};
 const score=m=>m?.score?.fullTime||m?.score?.regularTime||null;
 const outcome=(m,id)=>{const s=score(m);if(!s||s.home==null||s.away==null)return '?';const own=Number(m.homeTeam?.id)===id?Number(s.home):Number(s.away),opp=Number(m.homeTeam?.id)===id?Number(s.away):Number(s.home);return own>opp?'W':own<opp?'L':'D'};
 async function form(id,force=false){const old=cache.get(id);if(!force&&old&&Date.now()-old.at<240000)return old.matches;const r=await window.LEGENDS_API_FETCH(endpoint+'?type=team-form&teamId='+id+'&limit=5',{headers:{Accept:'application/json',apikey:anon},cache:'no-store'});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'سرویس آمار پاسخ معتبر نداد ('+r.status+')');if(!Array.isArray(d.matches))throw new Error('ساختار داده‌ی مسابقات معتبر نیست');const payload={matches:d.matches,upcomingMatches:Array.isArray(d.upcomingMatches)?d.upcomingMatches:[]};cache.set(id,{at:Date.now(),matches:payload});return payload;}
 function history(c,h){const rows=[['تولد باشگاه',`سال ${fa(c.year)} · ${fa(Math.max(0,new Date().getFullYear()-Number(c.year)))} سال از تأسیس`],['خانه‌ی باشگاه',c.stadium||'نام ورزشگاه در آرشیو ثبت نشده'],['رقابت اصلی',c.league||'رقابت ثبت نشده'],['هویت فوتبالی',h.identity||c.description||'روایت تاریخی تکمیلی ثبت نشده']];return rows.map((x,i)=>`<div class="hub-v2-history-item"><span>${['✦','⌂','♜','◈'][i]}</span><div><b>${esc(x[0])}</b><small>${esc(x[1])}</small></div></div>`).join('')}
 function metrics(c,h){const vals=[['سال تأسیس',fa(c.year),'سال آغاز باشگاه'],['سن باشگاه',fa(Math.max(0,new Date().getFullYear()-Number(c.year)))+' سال','محاسبه‌شده از سال تأسیس'],['لیگ / رقابت',c.league||'—','رقابت ثبت‌شده در آرشیو'],['افتخارات منتخب',fa(h.league+h.cup+h.leagueCup+h.ucl+h.europe),'مجموع دسته‌های منتخب آرشیو']];return vals.map(x=>`<div class="hub-v2-metric"><small>${esc(x[0])}</small><b>${esc(x[1])}</b><span>${esc(x[2])}</span></div>`).join('')}
   function matchCard(m,id){const h=m.homeTeam||{},a=m.awayTeam||{},s=score(m),result=outcome(m,id),state=({W:'برد',D:'مساوی',L:'باخت'}[result]||'نامشخص'),scoreClass=({W:'win',D:'draw',L:'loss'}[result]||'');const homeGoals=s&&s.home!=null?s.home:null,awayGoals=s&&s.away!=null?s.away:null;return `<div><div class="hub-v2-match"><div class="hub-v2-team"><img src="${esc(h.crest||'')}" alt="" loading="lazy" decoding="async"><span>${esc(h.name||'تیم میزبان')}</span></div><b class="hub-v2-score ${scoreClass}" dir="ltr" aria-label="نتیجه میزبان ${homeGoals??'نامشخص'} به مهمان ${awayGoals??'نامشخص'}">${homeGoals!=null&&awayGoals!=null?`<span dir="ltr">${fa(homeGoals)}</span><span class="score-sep">:</span><span dir="ltr">${fa(awayGoals)}</span>`:'— : —'}</b><div class="hub-v2-team"><span>${esc(a.name||'تیم مهمان')}</span><img src="${esc(a.crest||'')}" alt="" loading="lazy" decoding="async"></div></div><div class="hub-v2-match-meta"><span>${esc(m.competition?.name||'رقابت ثبت‌نشده')}</span><span>${esc(date(m.utcDate))} · ${state}</span></div></div>`}
 async function load(c,force=false){const root=document.getElementById('clubHubV2');if(!root)return;const id=crestId(c),formBox=root.querySelector('[data-hub-form]'),matchesBox=root.querySelector('[data-hub-matches]'),upcomingBox=root.querySelector('[data-hub-upcoming]'),status=root.querySelector('[data-hub-status]'),refresh=root.querySelector('[data-hub-refresh]');if(!id){status.textContent='شناسه‌ی این تیم در منبع آمار متصل ثبت نشده است؛ نتایج زنده برای این باشگاه قابل بازیابی نیست.';formBox.innerHTML='<span class="hub-v2-form-note">شناسه‌ی تأمین‌کننده برای این باشگاه در آرشیو وجود ندارد.</span>';matchesBox.innerHTML='';return}refresh.disabled=true;status.textContent='در حال دریافت پنج مسابقه‌ی اخیر از منبع متصل…';formBox.innerHTML='<span class="hub-v2-form-note">در حال تحلیل فرم تیم…</span>';matchesBox.innerHTML='';try{const payload=await form(id,force),ms=payload.matches,upcoming=payload.upcomingMatches,valid=ms.filter(m=>score(m)&&score(m).home!=null&&score(m).away!=null),counts={W:0,D:0,L:0};let gf=0,ga=0;valid.forEach(m=>{const s=score(m),home=Number(m.homeTeam?.id)===id,own=Number(home?s.home:s.away),opp=Number(home?s.away:s.home);gf+=own;ga+=opp;counts[outcome(m,id)]++});const pts=counts.W*3+counts.D;formBox.innerHTML=valid.length?valid.slice(0,5).map(m=>`<span class="hub-v2-form-dot ${outcome(m,id).toLowerCase()}" title="${{W:'برد',D:'مساوی',L:'باخت'}[outcome(m,id)]}">${outcome(m,id)}</span>`).join(''):'<span class="hub-v2-form-note">نتیجه‌ی نهایی قابل‌استفاده‌ای در پاسخ منبع نبود.</span>';const summary=valid.length?`در ${fa(valid.length)} مسابقه‌ی دریافت‌شده: ${fa(counts.W)} برد، ${fa(counts.D)} مساوی، ${fa(counts.L)} باخت · ${fa(pts)} امتیاز · ${fa(gf)} گل زده و ${fa(ga)} گل خورده.`:'آمار عملکرد از پاسخ فعلی منبع قابل محاسبه نیست.';root.querySelector('[data-hub-form-note]').textContent=summary;matchesBox.innerHTML=valid.length?valid.slice(0,5).map(m=>matchCard(m,id)).join(''):'<div class="hub-v2-form-note">مسابقه‌ی پایان‌یافته‌ای در محدوده‌ی داده‌ی برگشتی پیدا نشد.</div>';if(upcomingBox)upcomingBox.innerHTML=upcoming.length?upcoming.slice(0,5).map(m=>matchCard(m,id)).join(''):'<div class="hub-v2-form-note">برنامه‌ی پنج مسابقه‌ی آینده در پاسخ فعلی منبع موجود نیست؛ ممکن است تقویم رقابت هنوز منتشر نشده یا پوشش API محدود باشد.</div>';status.textContent='به‌روزرسانی موفق · منبع: football-data.org · '+new Intl.DateTimeFormat('fa-IR',{hour:'2-digit',minute:'2-digit'}).format(new Date());}catch(e){status.textContent='دریافت زنده ناموفق بود: '+(e.message||'خطای ناشناخته');formBox.innerHTML='<span class="hub-v2-form-note">آمار زنده در دسترس نیست؛ اطلاعات تاریخی پرونده همچنان نمایش داده می‌شود.</span>';matchesBox.innerHTML=''}finally{refresh.disabled=false}}
 window.openClub=function(id){original(id);const c=(window.LEGENDS_CLUBS||[]).find(x=>Number(x.id)===Number(id));if(!c)return;const h=(typeof CLUB_HONOURS!=='undefined'&&CLUB_HONOURS[c.id])?CLUB_HONOURS[c.id]:{league:0,cup:0,leagueCup:0,ucl:0,europe:0,legends:'',identity:''};const total=h.league+h.cup+h.leagueCup+h.ucl+h.europe;const content=document.getElementById('modalContent');if(!content)return;content.querySelector('#clubHubV2')?.remove();const hub=document.createElement('section');hub.id='clubHubV2';hub.className='club-hub-v2';hub.style.setProperty('--hub-accent',c.c1||'#e8c477');hub.innerHTML=`<div class="hub-v2-head"><div><div class="hub-v2-kicker">LEGENDS PERFORMANCE INTELLIGENCE</div><h3>مرکز تحلیل و شناخت باشگاه</h3><p>پرونده‌ی داده‌محور ${esc(c.fa)} · اطلاعات تاریخی + عملکرد مسابقاتی</p></div><span class="hub-v2-live"><i></i> اتصال داده‌ی مسابقات</span></div><div class="hub-v2-metrics">${metrics(c,h)}</div><div class="hub-v2-grid"><section class="hub-v2-panel"><div class="hub-v2-panel-head"><b>۵ بازی اخیر تیم</b><button class="hub-v2-main-form-link" type="button" data-hub-refresh>به‌روزرسانی ↻</button></div><div class="hub-v2-panel-body"><div class="hub-v2-form" data-hub-form aria-label="فرم پنج مسابقه اخیر"></div><p class="hub-v2-form-note" data-hub-form-note>آمار برد، مساوی، باخت و نتایج پنج مسابقه اخیر از منبع مسابقات دریافت می‌شود.</p><p class="hub-v2-form-note" data-hub-status aria-live="polite">در حال آماده‌سازی دریافت نتایج…</p><div class="hub-v2-matches" data-hub-matches></div><div class="hub-v2-panel-head" style="margin-top:14px"><b>۵ بازی آینده</b><small>NEXT FIXTURES</small></div><div class="hub-v2-matches" data-hub-upcoming></div></div></section><section class="hub-v2-panel"><div class="hub-v2-panel-head"><b>شناسنامه و هویت باشگاه</b><small>CLUB DNA</small></div><div class="hub-v2-panel-body"><div class="hub-v2-history">${history(c,h)}</div></div></section></div><section class="hub-v2-panel" style="margin-top:12px"><div class="hub-v2-panel-head"><b>چهره‌های شاخص تاریخ باشگاه</b><small>CLUB LEGENDS</small></div><div class="hub-v2-panel-body"><div class="hub-v2-legend-list">${String(h.legends||'').split('،').map(x=>x.trim()).filter(Boolean).map(x=>`<span class="hub-v2-legend" data-legend-name="${esc(x)}"><img alt="" hidden loading="lazy" decoding="async" style="width:38px;height:38px;object-fit:cover;border-radius:50%;vertical-align:middle;margin-left:8px"><span>${esc(x)}</span></span>`).join('')||'<span class="hub-v2-form-note">فهرست چهره‌ها در آرشیو ثبت نشده است.</span>'}</div></div></section><div class="hub-v2-note" data-hub-overall-status>داده‌های مسابقاتی در حال آماده‌سازی هستند. آمار فقط از پاسخ منبع متصل محاسبه می‌شود؛ موارد فاقد داده به‌صورت خالی نمایش داده خواهند شد.</div>`;content.appendChild(hub);if(typeof window.loadLegendPortraits==='function')window.loadLegendPortraits();hub.querySelector('[data-hub-refresh]').addEventListener('click',()=>load(c,true));load(c);};
})();

/* Source block 17 */
(()=>{const tune=()=>{document.querySelectorAll('img').forEach(img=>{if(!img.hasAttribute('decoding'))img.setAttribute('decoding','async');if(!img.closest('.hero,.nav,.brand'))img.setAttribute('loading','lazy')})};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tune,{once:true});else tune();})();
