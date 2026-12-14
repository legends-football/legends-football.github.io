
(function(){'use strict';const $=id=>document.getElementById(id);window.addEventListener('error',function(e){const s=$('status');if(s){s.textContent='خطای اجرای پنل: '+(e.message||'خطای جاوااسکریپت')+' — صفحه را تازه‌سازی کن و مطمئن شو اینترنت به CDN دسترسی دارد.';s.className='status error'}});window.addEventListener('unhandledrejection',function(e){const s=$('status');if(s){const r=e.reason;s.textContent='خطای پیش‌بینی‌نشده: '+(r&&r.message?r.message:String(r||'خطای نامشخص'));s.className='status error'}});const cfg=window.LEGENDS_PRO_CONFIG||{},url=cfg.url||cfg.supabaseUrl,key=cfg.anonKey||cfg.supabaseAnonKey;let sb=null,user=null,authMode='login';
function say(m,t=''){const e=$('status');e.textContent=m;e.className='status'+(t?' '+t:'')}function err(e){return e&&e.message?e.message:'خطای نامشخص'}function empty(el,m){el.replaceChildren();const li=document.createElement('li');li.className='empty';li.textContent=m;el.append(li)}function date(v){if(!v)return '';const d=new Date(v);return isNaN(d)?'':d.toLocaleString('fa-IR')}function busy(b,on){if(on){b.dataset.old=b.textContent;b.textContent='در حال انجام...';b.disabled=true}else{b.textContent=b.dataset.old||b.textContent;b.disabled=false;delete b.dataset.old}}function need(){if(!sb){say('اتصال آماده نیست. فایل config.js و URL و کلید عمومی را بررسی کن.','error');return false}return true}function themeApply(v){const light=v==='light'||(v==='system'&&window.matchMedia('(prefers-color-scheme: light)').matches);document.documentElement.dataset.theme=light?'light':'dark'}window.matchMedia('(prefers-color-scheme: light)').addEventListener?.('change',()=>{if($('theme').value==='system')themeApply('system')});function themeNow(){return $('theme').value||'dark'}function activityAdd(description){if(!user)return Promise.resolve();return sb.from('user_activity').insert({user_id:user.id,description}).then(({error})=>{if(error)console.warn('activity:',error.message)}).catch(e=>console.warn(e))}function smallButton(label,fn,danger=false){const b=document.createElement('button');b.type='button';b.className='btn smallbtn '+(danger?'danger':'secondary');b.textContent=label;b.onclick=fn;return b}
if(!window.supabase){say('کتابخانه اتصال بارگذاری نشد. اینترنت را بررسی کن و صفحه را دوباره باز کن.','error')}else if(!url||!key||url.includes('YOUR-PROJECT')||key.includes('YOUR_')){say('اتصال آماده نیست. فایل account/config.js و URL و کلید عمومی را بررسی کن.','error')}else{try{sb=window.supabase.createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}})}catch(e){say('ساخت اتصال ناموفق: '+err(e),'error')}}
function authModeSet(mode){authMode=mode;$('tabLogin').classList.toggle('active',mode==='login');$('tabSignup').classList.toggle('active',mode==='signup');$('signupNameWrap').classList.toggle('hidden',mode!=='signup');$('login').classList.toggle('hidden',mode!=='login');$('signup').classList.toggle('hidden',mode!=='signup');$('password').autocomplete=mode==='signup'?'new-password':'current-password'}
function normalizeTeamName(value){return String(value||'').normalize('NFKC').toLocaleLowerCase().replace(/[\u064a\u0649]/g,'ی').replace(/[\u0643]/g,'ک').replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
const clubRegistry=()=>Array.isArray(window.LEGENDS_CLUBS_DATA)?window.LEGENDS_CLUBS_DATA:[];
let selectedFavoriteClub=null,selectedProfileClub=null;
function clubSearchText(value){return String(value||'').normalize('NFKC').toLocaleLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[أإآ]/g,'ا').replace(/[ۀة]/g,'ه').replace(/\u200c/g,' ').replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function clubMatchesQuery(club,query){
 const q=clubSearchText(query);if(!q)return true;
 const fields=[club.fa,club.en,club.short,club.league].map(clubSearchText).filter(Boolean);
 return fields.some(v=>v.includes(q)||q.split(' ').every(token=>v.includes(token)));
}
function renderClubOptions(boxId,query,onSelect){
 const box=$(boxId);if(!box)return;
 box.replaceChildren();
 const registry=clubRegistry();
 if(!registry.length){const emptyRow=document.createElement('div');emptyRow.className='club-picker-empty';emptyRow.textContent='فهرست باشگاه‌ها بارگذاری نشده است؛ صفحه را تازه‌سازی کن.';box.append(emptyRow);box.hidden=false;return}
 const clubs=registry.filter(c=>clubMatchesQuery(c,query)).slice(0,30);
 if(!clubs.length){const emptyRow=document.createElement('div');emptyRow.className='club-picker-empty';emptyRow.textContent='باشگاهی با این نام در آرشیو سایت پیدا نشد. نام فارسی یا انگلیسی را امتحان کن.';box.append(emptyRow);box.hidden=false;return}
 clubs.forEach(c=>{
  const item=document.createElement('button');item.type='button';item.className='club-picker-option';item.setAttribute('role','option');
  const img=document.createElement('img');img.src=c.crest||c.fallback||'';img.alt='';img.loading='lazy';img.onerror=()=>{if(c.fallback&&img.src!==c.fallback)img.src=c.fallback;else img.hidden=true};
  const info=document.createElement('span');info.className='club-picker-copy';const name=document.createElement('strong');name.textContent=c.fa||c.en||'باشگاه';const meta=document.createElement('small');meta.textContent=[c.en,c.league].filter(Boolean).join(' · ');info.append(name,meta);item.append(img,info);
  item.addEventListener('click',()=>{onSelect(c);box.replaceChildren();box.hidden=true});box.append(item);
 });
 box.hidden=false;
}
function renderClubPicker(query=''){renderClubOptions('clubPickerResults',query,c=>{selectedFavoriteClub=c;$('favName').value=c.fa||c.en;$('addFavorite').disabled=false;const preview=$('selectedClubPreview');preview.replaceChildren();const badge=document.createElement('img');badge.className='selected-club-logo';badge.src=c.crest||c.fallback||'';badge.alt='';const label=document.createElement('strong');label.textContent='انتخاب‌شده: '+(c.fa||c.en);preview.append(badge,label)})}
function renderProfileClubPicker(query=''){renderClubOptions('profileClubResults',query,c=>{selectedProfileClub=c;$('team').value=c.fa||c.en;const preview=$('profileClubSelected');preview.replaceChildren();const badge=document.createElement('img');badge.className='selected-club-logo';badge.src=c.crest||c.fallback||'';badge.alt='';const label=document.createElement('strong');label.textContent='اولویت اصلی: '+(c.fa||c.en);preview.append(badge,label)})}
function resolveProfileClub(value){const raw=String(value||'');return clubRegistry().find(c=>raw===('team:'+c.id)||raw===String(c.id)||clubSearchText(raw)===clubSearchText(c.fa)||clubSearchText(raw)===clubSearchText(c.en))||null}
function populateClubSuggestions(){renderClubPicker('');}
const registryClubForFavorite=team=>clubRegistry().find(c=>String(c.id)===String(team?.entity_key)||normalizeTeamName(c.fa)===normalizeTeamName(team?.entity_name));
function teamLabel(team){const found=clubRegistry().find(c=>Number(c.apiId)===Number(team?.id));return found?.fa||team?.name||'تیم'}
const competitionLabel=name=>({'Premier League':'لیگ برتر انگلیس','La Liga':'لالیگا','Bundesliga':'بوندس‌لیگا','Serie A':'سری آ','Ligue 1':'لیگ ۱ فرانسه','UEFA Champions League':'لیگ قهرمانان اروپا','UEFA Europa League':'لیگ اروپا','UEFA Conference League':'لیگ کنفرانس اروپا'}[name]||name||'مسابقات');
function matchBelongsToTeam(match,team){const club=registryClubForFavorite(team);if(club?.apiId){const id=Number(club.apiId);if(Number(match?.homeTeam?.id)===id||Number(match?.awayTeam?.id)===id)return true}const wanted=normalizeTeamName(team?.entity_name||team);if(!wanted)return false;const home=normalizeTeamName(match?.homeTeam?.name),away=normalizeTeamName(match?.awayTeam?.name);return [home,away].some(name=>name&&(name===wanted||(Math.min(name.length,wanted.length)>=6&&(name.includes(wanted)||wanted.includes(name)))))}
function matchStatusLabel(match){const status=match?.status;const labels={IN_PLAY:'در حال برگزاری',PAUSED:'بین دو نیمه',FINISHED:'پایان‌یافته',TIMED:'برنامه‌ریزی‌شده',SCHEDULED:'برنامه‌ریزی‌شده',POSTPONED:'به‌تعویق‌افتاده',CANCELLED:'لغوشده',SUSPENDED:'متوقف‌شده'};return labels[status]||status||'وضعیت نامشخص'}
function renderMatchRadar(matches,teams,source){const root=$('matchRadar');root.className='radar-wrap';root.replaceChildren();const toolbar=document.createElement('div');toolbar.className='radar-toolbar';const label=document.createElement('span');label.className='radar-tag';label.textContent=source||'football-data.org';const refresh=smallButton('↻ تازه‌سازی',()=>loadMatchRadar(teams),false);refresh.classList.add('radar-refresh');toolbar.append(label,refresh);root.append(toolbar);if(!teams.length){const note=document.createElement('div');note.className='radar-note';note.textContent='ابتدا یک یا چند باشگاه را در کلکسیون ذخیره کن تا مسابقات مرتبط نمایش داده شوند.';root.append(note);return}if(!matches.length){const note=document.createElement('div');note.className='radar-note';note.textContent='در بازه زمانی سرویس، مسابقه‌ای برای باشگاه‌های ذخیره‌شده پیدا نشد. این پیام به معنی نتیجه صفر یا بازی ساختگی نیست.';root.append(note);return}const list=document.createElement('div');list.className='radar-list';matches.forEach(match=>{const card=document.createElement('article');card.className='radar-match';const head=document.createElement('div');head.className='radar-match-head';const competition=document.createElement('span');competition.textContent=competitionLabel(match?.competition?.name);const status=document.createElement('span');status.className='radar-state';status.textContent=matchStatusLabel(match);head.append(competition,status);const home=document.createElement('div');home.className='radar-teamline';const homeName=document.createElement('span');homeName.textContent=teamLabel(match?.homeTeam)||'تیم میزبان';const score=document.createElement('strong');score.className='radar-score';const h=match?.score?.fullTime?.home,a=match?.score?.fullTime?.away;score.textContent=(Number.isInteger(h)&&Number.isInteger(a))?`${h} - ${a}`:(match?.status==='IN_PLAY'||match?.status==='PAUSED'?'در جریان':'—');home.append(homeName,score);const away=document.createElement('div');away.className='radar-teamline';const awayName=document.createElement('span');awayName.textContent=teamLabel(match?.awayTeam)||'تیم میهمان';const dateText=document.createElement('span');dateText.className='meta';dateText.textContent=match?.utcDate?new Date(match.utcDate).toLocaleString('fa-IR'):'زمان نامشخص';away.append(awayName,dateText);card.append(head,home,away);list.append(card)});root.append(list)}
async function loadMatchRadar(teams){const root=$('matchRadar');if(!root)return;const selected=(teams||[]).filter(t=>t.entity_name||t.entity_key);if(!selected.length){renderMatchRadar([],[], 'LIVE DATA');await loadPredictionCenter([]);return}const refresh=root.querySelector('button');if(refresh){refresh.disabled=true;refresh.textContent='در حال دریافت...'}try{const {data,error}=await sb.auth.getSession();if(error)throw error;const accessToken=data?.session?.access_token;if(!accessToken)throw new Error('نشست کاربر در دسترس نیست؛ دوباره وارد حساب شو.');const endpoint=String(url).replace(/\/+$/,'')+'/functions/v1/live-football?type=matches';const response=await fetch(endpoint,{method:'GET',headers:{apikey:key,Authorization:'Bearer '+accessToken,Accept:'application/json'},cache:'no-store'});const payload=await response.json().catch(()=>({}));if(!response.ok)throw new Error(payload?.error||payload?.message||`خطای سرویس (${response.status})`);if(!Array.isArray(payload?.matches))throw new Error('ساختار پاسخ سرویس مسابقات معتبر نیست.');const relevant=payload.matches.filter(m=>selected.some(team=>matchBelongsToTeam(m,team))).sort((a,b)=>new Date(a.utcDate||0)-new Date(b.utcDate||0));renderMatchRadar(relevant,teams,payload.source||'football-data.org');await loadPredictionCenter(relevant);}catch(e){root.className='radar-wrap';root.replaceChildren();const note=document.createElement('div');note.className='radar-note';note.textContent='دریافت اطلاعات واقعی مسابقات ناموفق بود: '+err(e);const refreshBtn=smallButton('تلاش دوباره',()=>loadMatchRadar(teams));refreshBtn.classList.add('radar-refresh');root.append(note,refreshBtn)}}

async function loadPredictionCenter(matches){
 const root=$('predictionList');if(!root||!user)return;
 const {data:mine,error}=await sb.from('fan_predictions').select('match_id,match_data,home_goals,away_goals,points,settled_at,created_at').eq('user_id',user.id).order('created_at',{ascending:false});
 if(error){root.textContent='بارگذاری پیش‌بینی‌ها ناموفق بود: '+err(error);return}
 const records=mine||[],saved=new Map(records.map(x=>[String(x.match_id),x]));
 const settled=records.filter(x=>x.settled_at);
 $('predictionCount').textContent=records.length.toLocaleString('fa-IR');
 $('predictionPoints').textContent=settled.reduce((n,x)=>n+Number(x.points||0),0).toLocaleString('fa-IR');
 root.replaceChildren();
 const heading=(title,sub)=>{const h=document.createElement('div');h.className='fan-section-head';const copy=document.createElement('div');const t=document.createElement('h3');t.textContent=title;const p=document.createElement('p');p.className='muted small';p.textContent=sub;copy.append(t,p);h.append(copy);root.append(h)};
 const empty=(message)=>{const e=document.createElement('div');e.className='fan-empty';e.textContent=message;root.append(e)};
 const upcoming=(matches||[]).filter(m=>m&&m.id!==undefined&&m.utcDate&&new Date(m.utcDate)>new Date()&&['SCHEDULED','TIMED'].includes(m.status)).slice(0,8);
 heading('مسابقات پیش‌رو','پیش‌بینی بازی‌های آینده تیم‌های کلکسیونت');
 if(!upcoming.length)empty('در حال حاضر مسابقه‌ی آینده‌ای از تیم‌های کلکسیونت در داده‌های سرویس پیدا نشد.');
 upcoming.forEach(match=>{
  const id=String(match.id),old=saved.get(id),card=document.createElement('article');card.className='prediction-card';
  const top=document.createElement('div');top.className='prediction-top';
  const comp=document.createElement('span');comp.textContent=competitionLabel(match?.competition?.name);
  const kickoff=document.createElement('span');kickoff.textContent=new Date(match.utcDate).toLocaleString('fa-IR',{dateStyle:'short',timeStyle:'short'});top.append(comp,kickoff);
  const teams=document.createElement('div');teams.className='prediction-teams';
  const home=document.createElement('div');home.className='prediction-team';home.textContent=teamLabel(match.homeTeam);
  const vs=document.createElement('span');vs.className='prediction-vs';vs.textContent='VS';
  const away=document.createElement('div');away.className='prediction-team';away.textContent=teamLabel(match.awayTeam);teams.append(home,vs,away);card.append(top,teams);
  if(old){const result=document.createElement('div');result.className='prediction-saved';result.textContent=old.settled_at?'پاداش نهایی: '+Number(old.points||0).toLocaleString('fa-IR')+' اعتبار و XP':'پیش‌بینی ثبت‌شده · در انتظار شروع';const score=document.createElement('strong');score.textContent=old.home_goals+' - '+old.away_goals;result.append(score);card.append(result)}
  else{
   const inputs=document.createElement('div');inputs.className='prediction-inputs';
   const h=document.createElement('input');h.type='number';h.min='0';h.max='20';h.step='1';h.inputMode='numeric';h.placeholder='۰';h.setAttribute('aria-label','گل میزبان');
   const dash=document.createElement('span');dash.textContent=':';
   const awayInput=document.createElement('input');awayInput.type='number';awayInput.min='0';awayInput.max='20';awayInput.step='1';awayInput.inputMode='numeric';awayInput.placeholder='۰';awayInput.setAttribute('aria-label','گل میهمان');inputs.append(h,dash,awayInput);
   const save=smallButton('ثبت پیش‌بینی',async()=>{
    const hg=Number(h.value),ag=Number(awayInput.value);
    if(h.value===''||awayInput.value===''||!Number.isInteger(hg)||!Number.isInteger(ag)||hg<0||ag<0||hg>20||ag>20){say('برای هر دو تیم تعداد گل معتبر بین صفر تا ۲۰ وارد کن.','error');return}
    busy(save,true);const {error}=await sb.rpc('submit_fan_prediction',{p_match_id:id,p_match:match,p_home_goals:hg,p_away_goals:ag});busy(save,false);
    if(error){say('ثبت پیش‌بینی ناموفق: '+err(error),'error');return}
    await activityAdd('ثبت پیش‌بینی مسابقه '+teamLabel(match.homeTeam)+' و '+teamLabel(match.awayTeam));
    await Promise.all([loadPredictionCenter(matches),loadActivity(),loadAchievements()]);say('پیش‌بینی ثبت شد؛ تا شروع مسابقه قابل تغییر نیست.','ok');
   });card.append(inputs,save);
  }
  root.append(card);
 });
 const now=Date.now();
 const history=records.filter(row=>{
  const match=row.match_data||{},kickoff=Date.parse(match.utcDate||'');
  return !!row.settled_at||(Number.isFinite(kickoff)&&kickoff<=now);
 }).slice(0,20);
 heading('تاریخچه پیش‌بینی‌ها','آخرین پیش‌بینی‌ها، وضعیت تسویه و پاداش واقعی هر مسابقه');
 if(!history.length)empty('هنوز پیش‌بینی پایان‌یافته‌ای در تاریخچه‌ات ثبت نشده است.');
 history.forEach(row=>{
  const match=row.match_data||{},home=match.homeTeam?.name||'میزبان',away=match.awayTeam?.name||'میهمان';
  const card=document.createElement('article');card.className='prediction-card prediction-history-card';
  const top=document.createElement('div');top.className='prediction-top';
  const comp=document.createElement('span');comp.textContent=competitionLabel(match.competition?.name);
  const date=document.createElement('span');date.textContent=match.utcDate?new Date(match.utcDate).toLocaleDateString('fa-IR'):'تاریخ نامشخص';top.append(comp,date);
  const teams=document.createElement('div');teams.className='prediction-teams';
  const homeName=document.createElement('div');homeName.className='prediction-team';homeName.textContent=home;
  const vs=document.createElement('span');vs.className='prediction-vs';vs.textContent='VS';
  const awayName=document.createElement('div');awayName.className='prediction-team';awayName.textContent=away;teams.append(homeName,vs,awayName);
  const result=document.createElement('div');result.className='prediction-saved';
  result.textContent=row.settled_at?'تسویه شد · '+Number(row.points||0).toLocaleString('fa-IR')+' اعتبار و XP':'در انتظار تأیید نتیجه رسمی';
  const score=document.createElement('strong');score.textContent=Number(row.home_goals)+' - '+Number(row.away_goals);result.append(score);
  card.append(top,teams,result);root.append(card);
 });
}
async function loadFanLeagues(){
 const root=$('leagueList');if(!root||!user)return;
 const {data:leagues,error}=await sb.from('fan_leagues').select('id,name,invite_code,created_by,created_at').order('created_at',{ascending:false});root.replaceChildren();
 if(error){const e=document.createElement('div');e.className='fan-empty';e.textContent='بارگذاری لیگ‌ها ناموفق بود: '+err(error);root.append(e);return}
 if(!leagues?.length){const e=document.createElement('div');e.className='fan-empty';e.textContent='هنوز عضو لیگی نیستی؛ می‌توانی یک لیگ خصوصی بسازی یا با کد دعوت وارد شوی.';root.append(e);return}
 for(const league of leagues){
  const card=document.createElement('article');card.className='league-card';const head=document.createElement('div');head.className='league-card-head';
  const title=document.createElement('h3');title.textContent=league.name;const tag=document.createElement('span');tag.className='pill';tag.textContent=league.created_by===user.id?'سازنده لیگ':'عضو لیگ';head.append(title,tag);card.append(head);
  const invite=document.createElement('div');invite.className='league-invite';const caption=document.createElement('span');caption.textContent='کد دعوت خصوصی';const code=document.createElement('code');code.textContent=league.invite_code;
  const copy=smallButton('کپی کد',async()=>{try{await navigator.clipboard.writeText(league.invite_code);say('کد دعوت کپی شد.','ok')}catch(e){say('کپی خودکار در این مرورگر در دسترس نیست؛ کد را دستی کپی کن.','error')}});invite.append(caption,code,copy);card.append(invite);
  const note=document.createElement('p');note.className='fan-footnote';note.textContent='این فضای خصوصی برای هماهنگی با دوستان و اشتراک علاقه‌مندی‌های فوتبالی است.';card.append(note);
  if(league.created_by!==user.id){const leave=smallButton('خروج از لیگ',async()=>{if(!confirm('از این لیگ خارج می‌شوی؟'))return;leave.disabled=true;const {error}=await sb.rpc('leave_fan_league',{p_league_id:league.id});if(error){leave.disabled=false;say('خروج ناموفق: '+err(error),'error');return}await loadFanLeagues();await loadFanProgress();say('از لیگ خارج شدی.','ok')},true);card.append(leave)}
  root.append(card)
 }
}
const FAN_LEVELS=[{xp:0,name:'تازه‌وارد'},{xp:100,name:'هوادار'},{xp:250,name:'پیشاهنگ'},{xp:500,name:'کاپیتان'},{xp:900,name:'اسطوره'},{xp:1500,name:'نماد فوتبال'},{xp:2500,name:'تالار افتخار'}];
const FAN_TASKS=[
 {key:'complete_profile',title:'هویت هواداری کامل',desc:'نام نمایشی، معرفی حداقل ۲۰ نویسه و باشگاه اصلی را ثبت کن.',xp:50,credits:25,ready:s=>s.profile},
 {key:'first_favorite',title:'اولین انتخاب',desc:'اولین تیم یا بازیکن را به کلکسیونت اضافه کن.',xp:20,credits:10,ready:s=>s.favorites>=1},
 {key:'five_favorites',title:'کلکسیون‌ساز',desc:'پنج مورد را در کلکسیونت ذخیره کن.',xp:60,credits:30,ready:s=>s.favorites>=5},
 {key:'ten_favorites',title:'آرشیودار فوتبال',desc:'کلکسیونت را به ده انتخاب برسان.',xp:100,credits:50,ready:s=>s.favorites>=10},
 {key:'mixed_collection',title:'نگاه جامع',desc:'حداقل یک باشگاه و یک بازیکن ذخیره کن.',xp:40,credits:20,ready:s=>s.hasTeam&&s.hasPlayer},
 {key:'first_league',title:'عضو جامعه هواداری',desc:'به یک لیگ خصوصی دوستان بپیوند.',xp:30,credits:15,ready:s=>s.leagues>=1}
];
const FAN_SHOP=[
 {key:'default',title:'پوسته اصلی LEGENDS',desc:'بازگشت به هویت طلایی و سرمه‌ای اصلی',cost:0,swatch:'#e8c477'},
 {key:'skin_cyan',title:'آبی الکتریکی',desc:'درخشش فیروزه‌ای برای مرکز فوتبال',cost:120,swatch:'#63e8ff'},
 {key:'skin_violet',title:'بنفش نئونی',desc:'هویت بنفش سینمایی در صفحه اصلی',cost:160,swatch:'#bd91ff'},
 {key:'skin_crimson',title:'قرمز مسابقه‌ای',desc:'اکسنت قرمز پرانرژی',cost:200,swatch:'#ff7888'},
 {key:'skin_stadium',title:'شب استادیوم',desc:'تم سبز چمنی با نورافشانی استادیوم',cost:260,swatch:'#8de0a0'}
];
let fanProgressCache=null;
function currentFanLevel(xp){let i=0;for(let n=0;n<FAN_LEVELS.length;n++)if(xp>=FAN_LEVELS[n].xp)i=n;return {index:i+1,...FAN_LEVELS[i],next:FAN_LEVELS[i+1]||null}}
async function loadFanProgress(){
 if(!user)return;
 const [p,f,l,profile]=await Promise.all([
  sb.rpc('get_my_fan_progress'),
  sb.from('user_favorites').select('entity_type').eq('user_id',user.id),
  sb.from('fan_league_members').select('league_id',{count:'exact',head:true}).eq('user_id',user.id),
  sb.from('profiles').select('display_name,bio,favorite_team').eq('id',user.id).maybeSingle()
 ]);
 if(p.error){say('بارگذاری سطح و اعتبار ناموفق بود: '+err(p.error),'error');return}
 const data=p.data||{},favorites=f.data||[],state={favorites:favorites.length,hasTeam:favorites.some(x=>x.entity_type==='team'),hasPlayer:favorites.some(x=>x.entity_type==='player'),leagues:l.count||0,profile:!!(profile.data&&String(profile.data.display_name||'').trim().length>=2&&String(profile.data.bio||'').trim().length>=20&&String(profile.data.favorite_team||'').trim())};
 const xp=Number(data.xp_total||0),credits=Number(data.credits||0),level=currentFanLevel(xp),claimed=Array.isArray(data.claimed_tasks)?data.claimed_tasks:[];
 fanProgressCache={...data,xp,credits,level,claimed,state};
 $('levelName').textContent=level.name;$('levelNumber').textContent=level.index.toLocaleString('fa-IR');$('xpTotal').textContent=xp.toLocaleString('fa-IR');$('creditBalance').textContent=credits.toLocaleString('fa-IR');
 $('fanLevel').textContent=level.index.toLocaleString('fa-IR');
 const base=level.xp,next=level.next?.xp||base,percent=level.next?Math.max(0,Math.min(100,(xp-base)/(next-base)*100)):100;
 $('xpBar').style.width=percent+'%';$('xpProgressText').textContent=level.next?(next-xp).toLocaleString('fa-IR')+' تجربه تا سطح «'+level.next.name+'»':'بالاترین سطح فعلی را فتح کرده‌ای.';
 $('achievementRank').textContent=level.name;$('fanIdName').textContent=$('displayName').value.trim()||'هوادار LEGENDS';$('fanIdClub').textContent=$('team').value.trim()||'باشگاه محبوب هنوز انتخاب نشده';loadCardCrest();$('fanIdLevel').textContent=level.name;$('fanIdCode').textContent='LEGENDS · '+String(user.id||'').slice(0,8).toUpperCase();$('achievementSummary').textContent='سطح '+level.index+' · '+xp.toLocaleString('fa-IR')+' تجربه ثبت‌شده';
 const checkin=$('dailyCheckin');checkin.disabled=!!data.checked_in_today;checkin.textContent=data.checked_in_today?'پاداش امروز دریافت شد ✓':'دریافت ۱۰ تجربه + ۵ اعتبار';
 const tasks=$('fanTaskList');tasks.replaceChildren();
 FAN_TASKS.forEach(task=>{const done=claimed.includes(task.key),ready=task.ready(state),card=document.createElement('article');card.className='fan-task'+(done?' task-done':'');
  const top=document.createElement('div');top.className='fan-task-top';const title=document.createElement('strong');title.textContent=task.title;const reward=document.createElement('span');reward.textContent='+'+task.xp+' XP · +'+task.credits+' اعتبار';top.append(title,reward);
  const desc=document.createElement('p');desc.textContent=task.desc;const action=smallButton(done?'دریافت‌شده':ready?'دریافت پاداش':'هنوز تکمیل نشده',async()=>{if(done||!ready)return;action.disabled=true;const {error}=await sb.rpc('claim_fan_task',{p_task_key:task.key});action.disabled=false;if(error){say('دریافت پاداش ناموفق: '+err(error),'error');return}await loadFanProgress();say('پاداش مأموریت دریافت شد.','ok')});action.disabled=done||!ready;card.append(top,desc,action);tasks.append(card)
 });
 const owned=Array.isArray(data.owned_rewards)?data.owned_rewards:[],shop=$('fanRewardShop');shop.replaceChildren();
 FAN_SHOP.forEach(item=>{const has=item.key==='default'||owned.includes(item.key),active=data.active_home_skin===item.key||(!data.active_home_skin&&item.key==='default'),card=document.createElement('article');card.className='fan-reward-card';
  const swatch=document.createElement('div');swatch.className='reward-swatch';swatch.style.setProperty('--swatch',item.swatch);
  const title=document.createElement('strong');title.textContent=item.title;const desc=document.createElement('small');desc.textContent=item.desc;const price=document.createElement('span');price.className='reward-price';price.textContent=has?'دریافت‌شده':item.cost.toLocaleString('fa-IR')+' اعتبار';
  const action=smallButton(active?'فعال است':has?'فعال‌سازی':'دریافت جایزه',async()=>{action.disabled=true;let result;if(item.key==='default'||has)result=await sb.rpc('set_my_fan_skin',{p_skin:item.key});else{result=await sb.rpc('redeem_fan_reward',{p_reward_key:item.key});if(!result.error)result=await sb.rpc('set_my_fan_skin',{p_skin:item.key})}action.disabled=false;if(result.error){say('عملیات فروشگاه ناموفق: '+err(result.error),'error');return}await loadFanProgress();say(has?'پوسته صفحه اصلی فعال شد.':'پوسته خریداری و فعال شد.','ok')});action.disabled=active||(!has&&credits<item.cost);
  card.append(swatch,title,desc,price,action);shop.append(card)
 });
 const badges=$('achievementGrid');if(badges){badges.replaceChildren();FAN_LEVELS.forEach((item,i)=>{const unlocked=xp>=item.xp,el=document.createElement('article');el.className='achievement'+(unlocked?'':' locked');const icon=document.createElement('span');icon.className='badge-icon';icon.textContent=['⚽','⚑','⌕','♜','🏆','✦','👑'][i];const name=document.createElement('strong');name.textContent=item.name;const desc=document.createElement('small');desc.textContent=unlocked?'سطح باز شده':'نیازمند '+item.xp.toLocaleString('fa-IR')+' تجربه';el.append(icon,name,desc);badges.append(el)})}
}
async function loadAchievements(){return loadFanProgress()}
async function loadFavorites(){
 const list=$('favorites'),deck=$('clubDeck');
 const {data,error}=await sb.from('user_favorites').select('id,entity_type,item_type,item_name,entity_name,entity_key,created_at').eq('user_id',user.id).order('created_at',{ascending:false});
 list.replaceChildren();deck.replaceChildren();
 if(error){empty(list,'خطا در بارگذاری: '+err(error));deck.innerHTML='<div class="hub-empty">بارگذاری باشگاه‌ها ناموفق بود.</div>';$('favoriteCount').textContent='—';return}
 const rows=(data||[]).map(f=>({...f,entity_name:f.entity_name||f.item_name||'بدون نام',entity_type:f.entity_type||f.item_type})),teams=rows.filter(f=>f.entity_type==='team'&&registryClubForFavorite(f));
 $('favoriteCount').textContent=teams.length;$('favoritePill').textContent=teams.length.toLocaleString('fa-IR')+' باشگاه';
 const priority=$('team').value.trim();
 loadMatchRadar(teams).catch(e=>console.warn('match radar:',e));
 if(!teams.length){deck.innerHTML='<div class="hub-empty">هنوز باشگاهی انتخاب نکرده‌ای. از بخش کلکسیون منتخب من چند تیم اضافه کن.</div>'}
 else{
  const ordered=[...teams].sort((a,b)=>((b.entity_key===priority||b.entity_name===priority)?1:0)-((a.entity_key===priority||a.entity_name===priority)?1:0));
  ordered.slice(0,8).forEach(f=>{
   const isPrimary=f.entity_key===priority||f.entity_name===priority;
   const tile=document.createElement('article');tile.className='club-tile'+(isPrimary?' primary-club':'');
   const club=registryClubForFavorite(f);const mono=club?.crest?document.createElement('img'):document.createElement('div');mono.className=club?.crest?'club-crest':'club-monogram';if(club?.crest){mono.src=club.crest;mono.alt='نشان '+f.entity_name;mono.loading='lazy';mono.decoding='async'}else mono.textContent=(f.entity_name||'⚽').trim().slice(0,1).toUpperCase();
   const copy=document.createElement('div');copy.className='club-copy';
   const name=document.createElement('strong');name.textContent=f.entity_name;
   const meta=document.createElement('small');meta.textContent=(club?.league||'باشگاه منتخب')+' · '+(club?.short||f.entity_key||'');
   copy.append(name,meta);
   if(isPrimary){const tag=document.createElement('span');tag.className='club-primary';tag.textContent='★ اولویت اصلی';copy.append(tag)}
   const actions=document.createElement('div');actions.className='club-actions';
   if(!isPrimary){const primary=smallButton('اولویت اصلی',async()=>{
    const b=primary;busy(b,true);
    const {error}=await sb.from('profiles').upsert({id:user.id,favorite_team:f.entity_key||f.entity_name,updated_at:new Date().toISOString()},{onConflict:'id'});
    busy(b,false);if(error){say('ثبت اولویت ناموفق: '+err(error),'error');return}
    selectedProfileClub=registryClubForFavorite(f);$('team').value=selectedProfileClub?(selectedProfileClub.fa||selectedProfileClub.en):'';if($('fanIdClub'))$('fanIdClub').textContent=f.entity_name;await activityAdd('تغییر باشگاه اولویت‌دار: '+f.entity_name);await Promise.all([loadFavorites(),loadActivity()]);say('باشگاه اولویت‌دار تغییر کرد.','ok')
   });primary.classList.add('club-action');actions.append(primary)}
   tile.append(mono,copy);tile.append(actions);deck.append(tile)
  });
  if(teams.length>8){const more=document.createElement('div');more.className='hub-empty';more.textContent=(teams.length-8).toLocaleString('fa-IR')+' باشگاه دیگر در کلکسیون تو ذخیره شده است.';deck.append(more)}
 }
 if(!teams.length){empty(list,'هنوز باشگاهی به کلکسیونت اضافه نکرده‌ای.');return}
 teams.forEach(f=>{
  const li=document.createElement('li');li.className='item';li.dataset.search=((f.entity_name||'')+' '+(f.entity_key||'')).toLocaleLowerCase();
  const main=document.createElement('div');main.className='itemmain';const title=document.createElement('div');title.className='itemtitle';
  title.textContent='⚽ باشگاه · '+f.entity_name;
  const meta=document.createElement('div');meta.className='meta';const club=registryClubForFavorite(f);meta.textContent=[club?.league,f.created_at?date(f.created_at):''].filter(Boolean).join(' · ');const logo=document.createElement('img');logo.className='favorite-club-logo';logo.src=club?.crest||club?.fallback||'';logo.alt='نشان '+f.entity_name;logo.loading='lazy';logo.onerror=()=>{if(club?.fallback&&logo.src!==club.fallback)logo.src=club.fallback;else logo.hidden=true};const details=document.createElement('div');details.className='favorite-club-details';details.append(title,meta);main.prepend(logo);main.append(details);
  const del=smallButton('حذف',async()=>{if(!confirm('این علاقه‌مندی حذف شود؟'))return;del.disabled=true;const {error}=await sb.from('user_favorites').delete().eq('id',f.id).eq('user_id',user.id);if(error){say('حذف ناموفق: '+err(error),'error');del.disabled=false;return}await activityAdd('حذف علاقه‌مندی: '+f.entity_name);await Promise.all([loadFavorites(),loadActivity(),loadFanProgress()]);say('علاقه‌مندی حذف شد.','ok')},true);
  li.append(main,del);list.append(li)
 });
 }
async function loadActivity(){const list=$('activity');if(!list||!user)return;const {data,error}=await sb.from('user_activity').select('description,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(20);list.replaceChildren();if(error){empty(list,'خطا در بارگذاری تاریخچه: '+err(error));$('activityCount').textContent='—';return}const rows=data||[];$('activityCount').textContent=rows.length;if(!rows.length){empty(list,'هنوز فعالیتی ثبت نشده است.');return}rows.forEach(a=>{const li=document.createElement('li');li.className='item';const main=document.createElement('div');main.className='itemmain';const title=document.createElement('div');title.className='itemtitle';title.textContent=a.description||'فعالیت حساب';const meta=document.createElement('div');meta.className='meta';meta.textContent=date(a.created_at);main.append(title,meta);li.append(main);list.append(li)})}
async function loadNotifications(){const list=$('notifications'),{data,error}=await sb.from('notifications').select('id,title,message,is_read,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(30);list.replaceChildren();if(error){empty(list,'خطا در بارگذاری اعلان‌ها: '+err(error));$('unreadCount').textContent='—';return}const rows=data||[];$('unreadCount').textContent=rows.filter(n=>!n.is_read).length;$('notificationPill').textContent=rows.length.toLocaleString('fa-IR')+' مورد';if(!rows.length){empty(list,'اعلانی وجود ندارد.');return}rows.forEach(n=>{const li=document.createElement('li');li.className='item';const main=document.createElement('div');main.className='itemmain';const title=document.createElement('div');title.className='itemtitle';title.textContent=(n.is_read?'✓ ':'● ')+(n.title||'اعلان');const msg=document.createElement('div');msg.textContent=n.message||'';const meta=document.createElement('div');meta.className='meta';meta.textContent=date(n.created_at);main.append(title,msg,meta);li.append(main);if(!n.is_read){const read=smallButton('خواندم',async()=>{read.disabled=true;const {error}=await sb.from('notifications').update({is_read:true}).eq('id',n.id).eq('user_id',user.id);if(error){say('به‌روزرسانی ناموفق: '+err(error),'error');read.disabled=false;return}await loadNotifications();say('اعلان خوانده‌شده ثبت شد.','ok')});li.append(read)}list.append(li)})}
async function checkRole(){const setAdminLinks=on=>{['adminTopNav','adminNav'].forEach(id=>$(id)?.classList.toggle('hidden',!on))};if(!sb||!user){setAdminLinks(false);$('adminPanel').classList.add('hidden');window.dispatchEvent(new CustomEvent('legends:admin-hidden'));return false}const {data,error}=await sb.from('user_roles').select('role').eq('user_id',user.id).eq('role','admin').limit(1);if(error){$('role').textContent='● کاربر';setAdminLinks(false);$('adminPanel').classList.add('hidden');window.dispatchEvent(new CustomEvent('legends:admin-hidden'));return false}const admin=(data||[]).some(r=>r.role==='admin');$('role').textContent=admin?'★ مدیر':'● کاربر';setAdminLinks(admin);$('adminPanel').classList.toggle('hidden',!admin);window.dispatchEvent(new CustomEvent(admin?'legends:admin-ready':'legends:admin-hidden'));return admin}
window.LEGENDS_ACCOUNT={get client(){return sb},get user(){return user},checkRole};
async function load(){if(!need())return;const {data,error}=await sb.auth.getSession();if(error){say('خطا در بررسی نشست: '+err(error),'error');return}user=data.session?.user||null;if(!user){$('auth').classList.remove('hidden');$('dashboard').classList.add('hidden');$('emailView').textContent='';$('role').textContent='● مهمان';$('adminTopNav')?.classList.add('hidden');$('adminNav')?.classList.add('hidden');$('adminPanel').classList.add('hidden');say('از حساب خارج شدی. برای استفاده از پنل دوباره وارد شو.');return}$('auth').classList.add('hidden');$('dashboard').classList.remove('hidden');$('emailView').textContent=user.email||'';const {data:p,error:pe}=await sb.from('profiles').select('id,display_name,favorite_team,bio,theme').eq('id',user.id).maybeSingle();if(pe)say('خطا در خواندن پروفایل: '+err(pe),'error');if(p){$('displayName').value=p.display_name||'';$('hello').textContent=p.display_name||'هوادار';$('bio').value=p.bio||'';selectedProfileClub=resolveProfileClub(p.favorite_team);$('team').value=selectedProfileClub?(selectedProfileClub.fa||selectedProfileClub.en):'';$('theme').value=p.theme||'dark'}else{$('displayName').value=user.user_metadata?.display_name||'';$('hello').textContent=$('displayName').value||'هوادار';$('bio').value='';$('team').value='';selectedProfileClub=null;$('theme').value='dark'}$('bioCount').textContent=$('bio').value.length;const avatarName=($('displayName').value||user.email||'L').trim();$('memberAvatar').textContent=avatarName.slice(0,1).toLocaleUpperCase('fa-IR');populateClubSuggestions();if(selectedProfileClub){$('team').value=selectedProfileClub.fa||selectedProfileClub.en;$('profileClubSelected').textContent='اولویت اصلی: '+(selectedProfileClub.fa||selectedProfileClub.en)}else{$('team').value='';$('profileClubSelected').textContent='باشگاه اولویت‌دار را از فهرست سایت انتخاب کن.'}themeApply(themeNow());await checkRole();await Promise.all([loadFavorites(),loadActivity(),loadNotifications(),loadFanLeagues(),loadFanProgress()]);say('ورود موفق بود؛ اطلاعات پنل بارگذاری شد.','ok')}
$('tabLogin').onclick=()=>authModeSet('login');$('tabSignup').onclick=()=>authModeSet('signup');$('signup').onclick=async()=>{if(!need())return;const b=$('signup'),email=$('email').value.trim(),password=$('password').value,name=$('name').value.trim();if(!email||password.length<8){say('ایمیل معتبر و رمز حداقل ۸ نویسه‌ای وارد کن.','error');return}busy(b,true);const {data,error}=await sb.auth.signUp({email,password,options:{data:{display_name:name||'هوادار LEGENDS PRO'}}});busy(b,false);if(error){say('ثبت‌نام ناموفق: '+err(error),'error');return}if(data.session)await load();else say('ثبت‌نام درخواست شد. اگر تأیید ایمیل فعال است، صندوق ورودی را بررسی کن.','ok')};$('login').onclick=async()=>{if(!need())return;const b=$('login'),email=$('email').value.trim(),password=$('password').value;if(!email||!password){say('ایمیل و رمز عبور را وارد کن.','error');return}busy(b,true);const {error}=await sb.auth.signInWithPassword({email,password});busy(b,false);if(error){say('ورود ناموفق: '+err(error),'error');return}await load()};$('reset').onclick=async()=>{if(!need())return;const email=$('email').value.trim();if(!email){say('ابتدا ایمیلت را وارد کن.','error');return}const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});if(error){say('ارسال لینک ناموفق: '+err(error),'error');return}say('اگر حسابی با این ایمیل وجود داشته باشد، لینک بازیابی ارسال می‌شود.','ok')};$('logout').onclick=async()=>{const b=$('logout');busy(b,true);try{const {error}=await sb.auth.signOut({scope:'local'});if(error){busy(b,false);say('خروج ناموفق: '+err(error),'error');return}user=null;$('auth').classList.remove('hidden');$('dashboard').classList.add('hidden');$('emailView').textContent='';$('role').textContent='● مهمان';$('adminTopNav')?.classList.add('hidden');$('adminNav')?.classList.add('hidden');$('adminPanel').classList.add('hidden');busy(b,false);say('با موفقیت از حساب خارج شدی.','ok')}catch(e){busy(b,false);say('خروج ناموفق: '+err(e),'error')}};$('saveProfile').onclick=async()=>{if(!user)return;const b=$('saveProfile'),row={id:user.id,display_name:$('displayName').value.trim()||'هوادار LEGENDS PRO',bio:$('bio').value.trim(),favorite_team:(selectedProfileClub?'team:'+selectedProfileClub.id:''),theme:$('theme').value,updated_at:new Date().toISOString()};busy(b,true);const {error}=await sb.from('profiles').upsert(row,{onConflict:'id'});busy(b,false);if(error){say('ذخیره ناموفق: '+err(error),'error');return}$('hello').textContent=row.display_name;themeApply(row.theme);await activityAdd('به‌روزرسانی پروفایل');await Promise.all([loadActivity(),loadFanProgress()]);say('پروفایل ذخیره شد.','ok')};$('team').addEventListener('input',()=>{selectedProfileClub=null;$('profileClubSelected').textContent='از فهرست باشگاه‌های سایت یک گزینه انتخاب کن.';renderProfileClubPicker($('team').value)});$('team').addEventListener('focus',()=>renderProfileClubPicker($('team').value));$('favName').addEventListener('input',()=>{selectedFavoriteClub=null;$('addFavorite').disabled=true;$('selectedClubPreview').textContent='از فهرست باشگاه‌های موجود در سایت یکی را انتخاب کن.';renderClubPicker($('favName').value)});
$('favName').addEventListener('focus',()=>renderClubPicker($('favName').value));
$('addFavorite').onclick=async()=>{if(!user)return;const b=$('addFavorite'),club=selectedFavoriteClub;if(!club||!clubRegistry().some(c=>String(c.id)===String(club.id))){say('ابتدا یک باشگاه معتبر را از فهرست سایت انتخاب کن.','error');return}const name=club.fa||club.en,type='team',key='team:'+club.id;busy(b,true);const {data:existing,error:lookupError}=await sb.from('user_favorites').select('id').eq('user_id',user.id).eq('entity_type','team').eq('entity_key',key).limit(1);if(lookupError){busy(b,false);say('بررسی موارد تکراری ناموفق بود: '+err(lookupError),'error');return}if(existing&&existing.length){busy(b,false);say('این باشگاه از قبل در کلکسیونت وجود دارد.','error');return}const {error}=await sb.from('user_favorites').upsert({user_id:user.id,item_type:type,item_name:name,entity_type:type,entity_name:name,entity_key:key},{onConflict:'user_id,entity_type,entity_key',ignoreDuplicates:true});busy(b,false);if(error){say('افزودن ناموفق: '+err(error),'error');return}$('favName').value='';selectedFavoriteClub=null;$('addFavorite').disabled=true;$('selectedClubPreview').textContent='هنوز باشگاهی انتخاب نشده است.';$('clubPickerResults').replaceChildren();await activityAdd('افزودن باشگاه به کلکسیون: '+name);await Promise.all([loadFavorites(),loadActivity(),loadFanProgress()]);say('باشگاه به کلکسیون اضافه شد.','ok')};/* Admin reload is wired by admin-panel.js using adminReload. */

async function copyTextReliable(value){
 if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(value);return true}
 const field=document.createElement('textarea');field.value=value;field.setAttribute('readonly','');field.style.position='fixed';field.style.opacity='0';field.style.inset='0 auto auto -9999px';document.body.append(field);field.select();field.setSelectionRange(0,field.value.length);let ok=false;try{ok=document.execCommand('copy')}finally{field.remove()}if(!ok)throw new Error('Clipboard unavailable');return true;
}
function fanCardText(){
 return ['LEGENDS · OFFICIAL FAN ID',$('displayName').value.trim()||'هوادار LEGENDS','باشگاه محبوب: '+($('team').value.trim()||'انتخاب نشده'),'عضو جامعه هواداری LEGENDS',location.origin+'/account/'].join('\n');
}
function loadCardCrest(){
 const club=selectedProfileClub||null;const crest=$('fanIdCrest');if(!crest)return;
 crest.replaceChildren();
 if(club){const img=document.createElement('img');img.src=club.crest||club.fallback||'';img.alt='نشان '+(club.fa||club.en||'باشگاه');img.onerror=()=>{img.remove();crest.textContent='L'};crest.append(img)}
 else crest.textContent='L';
}
async function drawFanCardCanvas(){
 if(document.fonts?.ready)await document.fonts.ready;
 const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1000;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas unavailable');
 const bg=ctx.createLinearGradient(0,0,1600,1000);bg.addColorStop(0,'#172a40');bg.addColorStop(.48,'#071321');bg.addColorStop(1,'#14283b');ctx.fillStyle=bg;ctx.fillRect(0,0,1600,1000);
 const glow=ctx.createRadialGradient(1320,130,20,1320,130,680);glow.addColorStop(0,'rgba(215,187,120,.24)');glow.addColorStop(1,'rgba(215,187,120,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,1600,1000);
 ctx.strokeStyle='rgba(232,207,151,.17)';ctx.lineWidth=2;for(let r=120;r<620;r+=44){ctx.beginPath();ctx.arc(1420,110,r,0,Math.PI*2);ctx.stroke()}
 ctx.strokeStyle='rgba(232,207,151,.48)';ctx.lineWidth=3;roundRect(ctx,48,48,1504,904,34);ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.10)';ctx.lineWidth=1;roundRect(ctx,68,68,1464,864,24);ctx.stroke();
 ctx.fillStyle='#e4c985';ctx.font='800 28px "Barlow Condensed",Arial';ctx.textAlign='left';ctx.fillText('LEGENDS',110,145);ctx.fillStyle='#8fa2b8';ctx.font='600 17px Arial';ctx.fillText('FOOTBALL INTELLIGENCE  /  OFFICIAL MEMBER',110,180);
 ctx.textAlign='right';ctx.fillStyle='#e6d09b';ctx.font='700 23px Arial';ctx.fillText('YOUR FOOTBALL IDENTITY',1490,155);
 ctx.strokeStyle='rgba(231,207,151,.28)';ctx.beginPath();ctx.moveTo(110,220);ctx.lineTo(1490,220);ctx.stroke();
 const crestX=1320,crestY=485;ctx.save();ctx.shadowColor='rgba(0,0,0,.4)';ctx.shadowBlur=35;ctx.fillStyle='#d9bd79';ctx.beginPath();ctx.moveTo(crestX,crestY-150);ctx.lineTo(crestX+112,crestY-105);ctx.lineTo(crestX+95,crestY+70);ctx.lineTo(crestX,crestY+145);ctx.lineTo(crestX-95,crestY+70);ctx.lineTo(crestX-112,crestY-105);ctx.closePath();ctx.fill();ctx.restore();
 let crestDrawn=false;const club=selectedProfileClub;
 if(club&&(club.crest||club.fallback)){try{const img=new Image();img.crossOrigin='anonymous';await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('crest timeout')),2500);img.onload=()=>{clearTimeout(timer);resolve()};img.onerror=()=>{clearTimeout(timer);reject(new Error('crest failed'))};img.src=club.crest||club.fallback});ctx.save();ctx.beginPath();ctx.moveTo(crestX,crestY-128);ctx.lineTo(crestX+94,crestY-90);ctx.lineTo(crestX+78,crestY+60);ctx.lineTo(crestX,crestY+120);ctx.lineTo(crestX-78,crestY+60);ctx.lineTo(crestX-94,crestY-90);ctx.closePath();ctx.clip();ctx.fillStyle='#fff';ctx.fillRect(crestX-90,crestY-130,180,260);ctx.drawImage(img,crestX-76,crestY-100,152,200);ctx.restore();crestDrawn=true}catch(e){}}
 if(!crestDrawn){ctx.fillStyle='#142235';ctx.font='900 130px Arial';ctx.textAlign='center';ctx.fillText('L',crestX,crestY+45)}
 ctx.textAlign='right';ctx.fillStyle='#a9c2d5';ctx.font='700 23px Arial';ctx.fillText('THIS IS MY FOOTBALL IDENTITY',1180,365);
 ctx.fillStyle='#fff';ctx.font='800 82px Vazirmatn,Arial';ctx.fillText(($('displayName').value.trim()||'هوادار LEGENDS').slice(0,25),1180,490);
 ctx.fillStyle='#e4c985';ctx.font='700 44px Vazirmatn,Arial';ctx.fillText(($('team').value.trim()||'باشگاه محبوب انتخاب نشده').slice(0,32),1180,575);
 ctx.fillStyle='#c2d0df';ctx.font='600 30px Vazirmatn,Arial';ctx.fillText('عضو جامعه هواداری LEGENDS',1180,660);
 ctx.fillStyle='#e4c985';ctx.font='700 26px Vazirmatn,Arial';ctx.fillText($('levelName')?.textContent||'هوادار',1180,735);
 ctx.textAlign='left';ctx.fillStyle='#e4c985';ctx.font='800 25px Arial';ctx.fillText('YOUR GAME. YOUR LEGACY.',110,820);ctx.fillStyle='#8fa2b8';ctx.font='22px Arial';ctx.fillText(location.host,110,865);
 ctx.strokeStyle='rgba(231,207,151,.45)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(110,900);ctx.lineTo(1490,900);ctx.stroke();
 return canvas;
}
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
$('shareFanCard').onclick=async()=>{if(!user)return;const b=$('shareFanCard');busy(b,true);try{await copyTextReliable(fanCardText());say('مشخصات کارت با موفقیت کپی شد.','ok')}catch(e){say('کپی خودکار در این مرورگر ممکن نشد؛ مجوز Clipboard را بررسی کن.','error')}finally{busy(b,false)}};
$('downloadFanCard').onclick=async()=>{if(!user)return;const b=$('downloadFanCard');busy(b,true);try{const canvas=await drawFanCardCanvas();const blob=await new Promise((resolve,reject)=>canvas.toBlob(v=>v?resolve(v):reject(new Error('PNG conversion failed')),'image/png'));const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='LEGENDS-FAN-ID.png';a.style.display='none';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);say('درخواست دریافت کارت تصویری ثبت شد. اگر دانلود خودکار باز نشد، از منوی مرورگر گزینه باز کردن یا ذخیره تصویر را انتخاب کن.','ok')}catch(e){say('ساخت کارت تصویری ناموفق بود: '+err(e),'error')}finally{busy(b,false)}};
$('dailyCheckin').onclick=async()=>{if(!user)return;const b=$('dailyCheckin');busy(b,true);const {error}=await sb.rpc('claim_daily_fan_bonus');busy(b,false);if(error){say('پاداش روزانه دریافت نشد: '+err(error),'error');return}await loadFanProgress();say('پاداش حضور روزانه دریافت شد.','ok')};
$('createLeague').onclick=async()=>{if(!user)return;const b=$('createLeague'),name=$('createLeagueName').value.trim();if(name.length<3||name.length>32){say('نام لیگ باید بین ۳ تا ۳۲ نویسه باشد.','error');return}busy(b,true);const {data,error}=await sb.rpc('create_fan_league',{p_name:name});busy(b,false);if(error){say('ساخت لیگ ناموفق: '+err(error),'error');return}$('createLeagueName').value='';await activityAdd('ساخت لیگ دوستان: '+name);await Promise.all([loadFanLeagues(),loadAchievements(),loadActivity()]);say('لیگ خصوصی ساخته شد؛ کد دعوت را با دوستانت به اشتراک بگذار.','ok')};
$('joinLeague').onclick=async()=>{if(!user)return;const b=$('joinLeague'),code=$('joinLeagueCode').value.trim().toUpperCase();if(!/^[A-F0-9]{8}$/.test(code)){say('کد دعوت باید ۸ نویسه‌ی معتبر داشته باشد.','error');return}busy(b,true);const {data,error}=await sb.rpc('join_fan_league',{p_code:code});busy(b,false);if(error){say('پیوستن ناموفق: '+err(error),'error');return}$('joinLeagueCode').value='';await activityAdd('پیوستن به لیگ دوستان: '+(data?.name||''));await Promise.all([loadFanLeagues(),loadFanProgress(),loadActivity()]);say('به لیگ دوستان پیوستی.','ok')};
$('favoriteSearch')?.addEventListener('input',applyFavoriteSearch);document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{const t=$(b.dataset.jump);if(t)t.scrollIntoView({behavior:'smooth',block:'start'})});$('bio').oninput=()=>$('bioCount').textContent=$('bio').value.length;$('theme').onchange=()=>themeApply(themeNow());$('displayName').addEventListener('input',()=>{$('hello').textContent=$('displayName').value.trim()||'هوادار';if($('fanIdName'))$('fanIdName').textContent=$('displayName').value.trim()||'هوادار LEGENDS';$('memberAvatar').textContent=($('displayName').value.trim()||user?.email||'L').slice(0,1).toLocaleUpperCase('fa-IR')});$('themeQuick').onclick=()=>{$('theme').value=(document.documentElement.dataset.theme==='dark'?'light':'dark');themeApply(themeNow())};document.querySelectorAll('[data-target]').forEach(b=>b.onclick=()=>{const t=$(b.dataset.target);if(t)t.scrollIntoView({behavior:'smooth',block:'start'});document.querySelectorAll('[data-target]').forEach(x=>x.classList.toggle('active',x===b))});populateClubSuggestions();if(new URLSearchParams(location.search).get('mode')==='signup')authModeSet('signup');if(sb){try{sb.auth.onAuthStateChange((event,session)=>setTimeout(()=>{if(event==='SIGNED_OUT'||!session){user=null;load().catch(e=>say('خطا در بارگذاری پنل: '+err(e),'error'))}else if(['SIGNED_IN','TOKEN_REFRESHED','USER_UPDATED'].includes(event))load().catch(e=>say('خطا در بارگذاری پنل: '+err(e),'error'))},0));load().catch(e=>say('خطا در شروع پنل: '+err(e),'error'))}catch(e){say('خطا در راه‌اندازی ورود: '+err(e),'error')}}
})();
