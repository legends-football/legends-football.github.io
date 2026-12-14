/* LEGENDS PRO admin control room — RLS remains the authorization boundary. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const LEAGUES={PL:'لیگ برتر انگلیس',PD:'لالیگا',SA:'سری آ',BL1:'بوندس‌لیگا',FL1:'لیگ ۱ فرانسه'};
const FIELDS=['clubDescription','founded','stadium','era','legends','identity','countingPolicy'];
let rows=[],selectedKey=null,loading=false,dirty=false,adminActive=false;
const api=()=>window.LEGENDS_ACCOUNT||{};
const sb=()=>api().client;
const user=()=>api().user;
const text=(v)=>String(v??'');
const date=v=>{if(!v)return'—';const d=new Date(v);return Number.isNaN(d.getTime())?'—':d.toLocaleString('fa-IR',{dateStyle:'medium',timeStyle:'short'})};
function status(message,type=''){const n=$('adminEditorStatus');if(n){n.textContent=message;n.className='status'+(type?' '+type:'')}}
function info(message,type=''){const n=$('adminInfo');if(n){n.textContent=message;n.className='status'+(type?' '+type:'')}}
function markDirty(){dirty=true;$('adminDirty')?.classList.remove('hidden')}
function clearDirty(){dirty=false;$('adminDirty')?.classList.add('hidden')}
function setVisible(on){$('adminPanel')?.classList.toggle('hidden',!on);$('adminNav')?.classList.toggle('hidden',!on);$('adminTopNav')?.classList.toggle('hidden',!on)}
function safeJson(value,fallback){try{return JSON.parse(value)}catch{return fallback}}
function payloadFromForm(){
 let existing;try{existing=JSON.parse($('adminPayload').value||'{}')}catch(e){throw new Error('JSON محتوای تکمیلی معتبر نیست: '+e.message)}
 if(!existing||Array.isArray(existing)||typeof existing!=='object')throw new Error('محتوای تکمیلی باید یک شیء JSON باشد.');
 const payload={...existing};
 const description=$('adminDescription').value.trim();if(description)payload.clubDescription=description;else delete payload.clubDescription;
 const founded=$('adminFounded').value.trim();if(founded){const n=Number(founded);if(!Number.isInteger(n)||n<1800||n>2100)throw new Error('سال تأسیس معتبر نیست.');payload.founded=n}else delete payload.founded;
 for(const [id,key] of [['adminStadium','stadium'],['adminEra','era'],['adminLegends','legends'],['adminIdentity','identity'],['adminCountingPolicy','countingPolicy']]){const v=$(id).value.trim();if(v)payload[key]=v;else delete payload[key]}
 return payload;
}
function setEditor(row=null){
 selectedKey=row?.club_key||null;
 $('adminClubKey').value=row?.club_key||'';
 $('adminClubKey').readOnly=!!row;
 $('adminClubName').value=row?.club_name||'';
 $('adminLeagueCode').value=row?.league_code||'PL';
 $('adminStatus').value=row?.status||'draft';
 const p=row?.payload&&typeof row.payload==='object'?row.payload:{};
 $('adminDescription').value=text(p.clubDescription);
 $('adminFounded').value=p.founded??'';
 $('adminStadium').value=text(p.stadium);
 $('adminEra').value=text(p.era);
 $('adminLegends').value=text(p.legends);
 $('adminIdentity').value=text(p.identity);
 $('adminCountingPolicy').value=text(p.countingPolicy);
 const extra={...p};FIELDS.forEach(k=>delete extra[k]);
 $('adminPayload').value=JSON.stringify(extra,null,2);
 $('adminSources').value=JSON.stringify(Array.isArray(row?.sources)?row.sources:[],null,2);
 $('adminDelete').disabled=!row;
 $('adminEditorTitle').textContent=row?'ویرایش پرونده':'پرونده جدید';
 $('adminEditorHint').textContent=row?'شناسه پرونده ثابت است؛ اطلاعات را اصلاح و ذخیره کن.':'اطلاعات پایه را وارد کن؛ برای انتشار، منبع معتبر الزامی است.';
 $('adminSave').textContent=$('adminStatus').value==='published'?'ذخیره و انتشار':'ذخیره پیش‌نویس';
 $('adminPreviewBox').classList.add('hidden');clearDirty();
 status(row?'پرونده بارگذاری شد.':'فرم پرونده جدید آماده است.');
}
function updateStats(){
 const published=rows.filter(r=>r.status==='published').length;
 $('adminClubTotal').textContent=rows.length.toLocaleString('fa-IR');
 $('adminPublishedTotal').textContent=published.toLocaleString('fa-IR');
 $('adminDraftTotal').textContent=(rows.length-published).toLocaleString('fa-IR');
 $('adminUpdatedAt').textContent=rows[0]?.updated_at?date(rows[0].updated_at):'—';
 $('adminOverrideCount').textContent=rows.length.toLocaleString('fa-IR');
}
function filteredRows(){
 const q=$('adminSearch').value.trim().toLocaleLowerCase();
 const f=$('adminFilter').value;
 return rows.filter(r=>(f==='all'||r.status===f)&&(!q||[r.club_name,r.club_key,LEAGUES[r.league_code]].some(v=>text(v).toLocaleLowerCase().includes(q))));
}
function renderRows(){
 const list=$('adminOverrides');list.replaceChildren();
 const filtered=filteredRows();
 $('adminListMeta').textContent=filtered.length.toLocaleString('fa-IR')+' از '+rows.length.toLocaleString('fa-IR')+' پرونده';
 if(!filtered.length){const li=document.createElement('li');li.className='empty';li.textContent=rows.length?'نتیجه‌ای با این جست‌وجو پیدا نشد.':'هنوز پرونده‌ای ثبت نشده است.';list.append(li);return}
 for(const row of filtered){
  const li=document.createElement('li');const b=document.createElement('button');b.type='button';b.className='admin-row'+(row.club_key===selectedKey?' selected':'');b.dataset.key=row.club_key;
  const main=document.createElement('span');main.className='admin-row-main';
  const name=document.createElement('strong');name.textContent=row.club_name||row.club_key;
  const meta=document.createElement('small');meta.textContent=(LEAGUES[row.league_code]||row.league_code)+' · '+(row.status==='published'?'منتشرشده':'پیش‌نویس');
  main.append(name,meta);const side=document.createElement('span');side.className='admin-row-side';side.textContent=date(row.updated_at);
  b.append(main,side);li.append(b);list.append(li);
 }
}
async function loadOverrides(){
 if(!sb()||!adminActive)return;
 $('adminReload').disabled=true;
 const {data,error}=await sb().from('club_dossier_overrides').select('club_key,club_name,league_code,payload,sources,status,updated_by,created_at,updated_at').order('updated_at',{ascending:false}).limit(500);
 $('adminReload').disabled=false;
 if(error){status('بارگذاری پرونده‌ها ناموفق بود: '+error.message,'error');return}
 rows=Array.isArray(data)?data:[];
 renderRows();updateStats();
 if(selectedKey&&!rows.some(r=>r.club_key===selectedKey))setEditor();
}
function validSources(value){
 if(!Array.isArray(value))throw new Error('منابع باید آرایه JSON باشند.');
 return value.map((s,i)=>{
  if(!s||typeof s!=='object'||Array.isArray(s))throw new Error('ساختار منبع شماره '+(i+1)+' معتبر نیست.');
  const title=text(s.title).trim(),url=text(s.url).trim(),description=text(s.description).trim();
  if(!title||!url)throw new Error('عنوان و نشانی هر منبع الزامی است.');
  let parsed;try{parsed=new URL(url)}catch{throw new Error('نشانی منبع معتبر نیست: '+url)}
  if(!['https:','http:'].includes(parsed.protocol))throw new Error('فقط نشانی http یا https مجاز است.');
  return {title,url:parsed.href,description};
 });
}
async function save(){
 if(!adminActive||!sb()||!user())return;
 const key=$('adminClubKey').value.trim(),name=$('adminClubName').value.trim(),league=$('adminLeagueCode').value,publish=$('adminStatus').value;
 if(!selectedKey&&rows.some(r=>r.club_key===key)){status('این شناسه از قبل وجود دارد؛ برای ویرایش، پرونده را از فهرست انتخاب کن.','error');return}
 if(key.length<3||key.length>120||!name){status('شناسه یکتا (حداقل ۳ نویسه) و نام باشگاه الزامی است.','error');return}
 if(!/^[a-zA-Z0-9:_-]+$/.test(key)){status('شناسه فقط می‌تواند شامل حروف انگلیسی، عدد، دونقطه، خط تیره و زیرخط باشد.','error');return}
 let payload,sources;
 try{payload=payloadFromForm();sources=validSources(safeJson($('adminSources').value||'[]',null));}
 catch(e){status(e.message,'error');return}
 if(publish==='published'&&!sources.length){status('برای انتشار، حداقل یک منبع معتبر لازم است.','error');return}
 if(publish==='published'&&!window.confirm('پرونده «'+name+'» منتشر شود؟ محتوای منتشرشده برای بازدیدکنندگان قابل مشاهده است.'))return;
 const button=$('adminSave');button.disabled=true;button.textContent='در حال ذخیره…';
 const record={club_key:key,club_name:name,league_code:league,payload,sources,status:publish,updated_by:user().id,updated_at:new Date().toISOString()};
 const {error}=await sb().from('club_dossier_overrides').upsert(record,{onConflict:'club_key'});
 button.disabled=false;button.textContent=publish==='published'?'ذخیره و انتشار':'ذخیره پیش‌نویس';
 if(error){status('ذخیره انجام نشد: '+error.message,'error');return}
 selectedKey=key;clearDirty();status(publish==='published'?'پرونده ذخیره و منتشر شد.':'پیش‌نویس با موفقیت ذخیره شد.','ok');await loadOverrides();
 const saved=rows.find(r=>r.club_key===key);if(saved)setEditor(saved);
}
async function remove(){
 if(!adminActive||!sb()||!selectedKey)return;
 const row=rows.find(r=>r.club_key===selectedKey);if(!row)return;
 const confirmation=window.prompt('برای حذف دائمی پرونده «'+row.club_name+'»، شناسه آن را دقیقاً وارد کن:\n'+selectedKey);
 if(confirmation!==selectedKey){status('حذف لغو شد؛ شناسه دقیق وارد نشد.');return}
 const b=$('adminDelete');b.disabled=true;
 const {error}=await sb().from('club_dossier_overrides').delete().eq('club_key',selectedKey);
 b.disabled=false;
 if(error){status('حذف ناموفق بود: '+error.message,'error');return}
 selectedKey=null;setEditor();status('پرونده حذف شد.','ok');await loadOverrides();
}
function addText(parent,tag,value,className){const el=document.createElement(tag);el.textContent=value;if(className)el.className=className;parent.append(el);return el}
function preview(){
 let p,sources;try{p=payloadFromForm();sources=validSources(JSON.parse($('adminSources').value||'[]'))}catch(e){status('پیش‌نمایش ممکن نیست: '+e.message,'error');return}
 const root=$('adminPreviewContent');root.replaceChildren();
 const name=$('adminClubName').value.trim()||'نام باشگاه';
 addText(root,'h3',name,'preview-title');
 addText(root,'p',(LEAGUES[$('adminLeagueCode').value]||'')+' · '+($('adminFounded').value?'تأسیس '+$('adminFounded').value:'سال تأسیس نامشخص')+' · '+($('adminStadium').value||'ورزشگاه نامشخص'),'muted');
 if(p.clubDescription)addText(root,'p',p.clubDescription);
 const grid=document.createElement('div');grid.className='preview-grid';
 for(const [label,key] of [['ورزشگاه','stadium'],['دوره‌ها','era'],['اسطوره‌ها','legends'],['هویت فوتبالی','identity'],['مبنای شمارش','countingPolicy']])if(p[key]){const box=document.createElement('article');addText(box,'strong',label);addText(box,'p',text(p[key]));grid.append(box)}
 if(p.honours&&typeof p.honours==='object'){const box=document.createElement('article');addText(box,'strong','افتخارات (داده تکمیلی)');addText(box,'pre',JSON.stringify(p.honours,null,2));grid.append(box)}
 root.append(grid);
 if(sources.length){addText(root,'h4','منابع ثبت‌شده');sources.forEach(s=>{const line=document.createElement('p');line.className='preview-source';const a=document.createElement('a');a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=s.title;line.append(a);if(s.description)addText(line,'span',' — '+s.description);root.append(line)})}
 $('adminPreviewBox').classList.remove('hidden');
}
function init(){
 if(loading)return;loading=true;
 const ready=!!sb()&&!!user();
 if(!ready||!adminActive){setVisible(false);loading=false;return}
 setVisible(true);info('نقش مدیر تأیید شده است؛ داده‌ها از دیتابیس بارگذاری می‌شوند.','ok');
 loadOverrides().catch(e=>status('خطای دریافت اطلاعات: '+(e.message||e),'error')).finally(()=>{loading=false});
}
window.addEventListener('legends:admin-ready',()=>{adminActive=true;init()});
window.addEventListener('legends:admin-hidden',()=>{adminActive=false;setVisible(false)});
document.addEventListener('DOMContentLoaded',()=>{
 $('adminSave')?.addEventListener('click',save);$('adminDelete')?.addEventListener('click',remove);
 $('adminNew')?.addEventListener('click',()=>{if(dirty&&!confirm('تغییرات ذخیره‌نشده کنار گذاشته شوند؟'))return;setEditor()});
 $('adminReload')?.addEventListener('click',loadOverrides);$('adminSearch')?.addEventListener('input',renderRows);$('adminFilter')?.addEventListener('change',renderRows);
 $('adminOverrides')?.addEventListener('click',e=>{const b=e.target.closest('[data-key]');if(!b)return;if(dirty&&!confirm('تغییرات ذخیره‌نشده کنار گذاشته شوند؟'))return;const row=rows.find(r=>r.club_key===b.dataset.key);if(row){setEditor(row);renderRows()}});
 $('adminPreview')?.addEventListener('click',preview);$('adminClosePreview')?.addEventListener('click',()=>$('adminPreviewBox').classList.add('hidden'));
 $('adminTopNav')?.addEventListener('click',()=>$('adminPanel')?.scrollIntoView({behavior:'smooth'}));
 $('adminNav')?.addEventListener('click',()=>$('adminPanel')?.scrollIntoView({behavior:'smooth'}));
 ['adminClubKey','adminClubName','adminLeagueCode','adminStatus','adminDescription','adminFounded','adminStadium','adminEra','adminLegends','adminIdentity','adminCountingPolicy','adminPayload','adminSources'].forEach(id=>$(id)?.addEventListener('input',()=>{markDirty();$('adminSave').textContent=$('adminStatus').value==='published'?'ذخیره و انتشار':'ذخیره پیش‌نویس'}));
 $('adminStatus')?.addEventListener('change',()=>{$('adminSave').textContent=$('adminStatus').value==='published'?'ذخیره و انتشار':'ذخیره پیش‌نویس';markDirty()});
});
})();
