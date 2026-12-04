/* LEGENDS PRO secure admin editor — access is enforced by Supabase RLS. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const leagueNames={PL:'Premier League',PD:'La Liga',SA:'Serie A',BL1:'Bundesliga',FL1:'Ligue 1'};
let rows=[],loading=false;
function editorStatus(message,type=''){const node=$('adminEditorStatus');if(node){node.textContent=message;node.className='status'+(type?' '+type:'')}}
function account(){return window.LEGENDS_ACCOUNT||{}}
function setVisible(on){$('adminPanel')?.classList.toggle('hidden',!on);$('adminNav')?.classList.toggle('hidden',!on);$('adminTopNav')?.classList.toggle('hidden',!on)}
function updateStats(){
 const published=rows.filter(r=>r.status==='published').length;
 const coverage=window.LEGENDS_LEAGUE_COVERAGE;
 $('adminClubTotal').textContent=rows.length;
 $('adminPublishedTotal').textContent=published;
 $('adminDraftTotal').textContent=rows.length-published;
 $('adminUpdatedAt').textContent=rows[0]?.updated_at?new Date(rows[0].updated_at).toLocaleDateString('fa-IR'):'—';
 $('adminOverrideCount').textContent=String(rows.length);
}
function clearEditor(){
 $('adminClubKey').value='';$('adminClubName').value='';$('adminLeagueCode').value='PL';
 $('adminPayload').value='{}';$('adminSources').value='[]';$('adminStatus').value='draft';
 $('adminDelete').disabled=true;editorStatus('برای شروع یک شناسه یکتا وارد کن.');
}
function fillEditor(row){
 $('adminClubKey').value=row.club_key||'';
 $('adminClubName').value=row.club_name||'';
 $('adminLeagueCode').value=row.league_code||'PL';
 $('adminPayload').value=JSON.stringify(row.payload||{},null,2);
 $('adminSources').value=JSON.stringify(row.sources||[],null,2);
 $('adminStatus').value=row.status||'draft';
 $('adminDelete').disabled=false;
 editorStatus('پرونده انتخاب شد؛ تغییرات را بررسی و ذخیره کن.');
}
function renderRows(){
 const list=$('adminOverrides');list.replaceChildren();
 if(!rows.length){const li=document.createElement('li');li.className='empty';li.textContent='هنوز پرونده‌ای ثبت نشده است.';list.append(li);return}
 for(const row of rows){
  const li=document.createElement('li');
  const button=document.createElement('button');button.type='button';button.className='admin-row';button.dataset.key=row.club_key;
  const name=document.createElement('span');const strong=document.createElement('strong');strong.textContent=row.club_name;
  const small=document.createElement('small');small.textContent=(leagueNames[row.league_code]||row.league_code)+' · '+(row.status==='published'?'منتشرشده':'پیش‌نویس');
  name.append(strong,small);const time=document.createElement('small');time.textContent=row.updated_at?new Date(row.updated_at).toLocaleDateString('fa-IR'):'';
  button.append(name,time);li.append(button);list.append(li);
 }
}
async function loadOverrides(){
 const sb=account().client;if(!sb)return;
 $('adminReload').disabled=true;
 const {data,error}=await sb.from('club_dossier_overrides').select('club_key,club_name,league_code,payload,sources,status,updated_by,created_at,updated_at').order('updated_at',{ascending:false}).limit(100);
 $('adminReload').disabled=false;
 if(error){editorStatus('خواندن پرونده‌ها ناموفق بود: '+error.message,'error');return}
 rows=data||[];renderRows();updateStats();
}
async function saveOverride(){
 const sb=account().client,user=account().user;if(!sb||!user)return;
 const club_key=$('adminClubKey').value.trim(),club_name=$('adminClubName').value.trim(),league_code=$('adminLeagueCode').value,status=$('adminStatus').value;
 if(club_key.length<3||!club_name){editorStatus('شناسه یکتا و نام باشگاه الزامی است.','error');return}
 let payload,sources;
 try{payload=JSON.parse($('adminPayload').value);if(!payload||Array.isArray(payload)||typeof payload!=='object')throw new Error('محتوا باید یک JSON object باشد.')}
 catch(e){editorStatus('JSON محتوا معتبر نیست: '+e.message,'error');return}
 try{sources=JSON.parse($('adminSources').value);if(!Array.isArray(sources))throw new Error('منابع باید یک آرایه JSON باشند.')}
 catch(e){editorStatus('JSON منابع معتبر نیست: '+e.message,'error');return}
 if(status==='published'&&!sources.some(source=>/^https?:\/\//i.test(String(source?.url||'')))){editorStatus('برای انتشار، حداقل یک منبع معتبر با URL http یا https ثبت کن.','error');return}
 const row={club_key,club_name,league_code,payload,sources,status,updated_by:user.id,updated_at:new Date().toISOString()};
 const button=$('adminSave');button.disabled=true;
 const {error}=await sb.from('club_dossier_overrides').upsert(row,{onConflict:'club_key'});
 button.disabled=false;
 if(error){editorStatus('ذخیره رد شد: '+error.message,'error');return}
 editorStatus('پرونده با موفقیت ذخیره شد.','ok');await loadOverrides();
}
async function deleteOverride(){
 const sb=account().client,key=$('adminClubKey').value.trim();if(!sb||!key)return;
 if(!window.confirm('این override حذف شود؟'))return;
 const button=$('adminDelete');button.disabled=true;
 const {error}=await sb.from('club_dossier_overrides').delete().eq('club_key',key);
 button.disabled=false;
 if(error){editorStatus('حذف ناموفق بود: '+error.message,'error');return}
 clearEditor();editorStatus('پرونده حذف شد.','ok');await loadOverrides();
}
async function init(){
 if(loading)return;loading=true;
 const api=account();const sb=api.client;const user=api.user;
 if(!sb||!user){setVisible(false);loading=false;return}
 setVisible(true);
 $('adminInfo').textContent='دسترسی مدیر تأیید شد؛ در حال بارگذاری داده‌ها…';
 $('adminDelete').disabled=true;
 await loadOverrides();
 $('adminInfo').textContent='دسترسی مدیر فعال است. تمام عملیات نوشتن در دیتابیس نیز با RLS کنترل می‌شود.';
 loading=false;
}
window.addEventListener('legends:admin-ready',()=>{init().catch(e=>{loading=false;editorStatus('خطای پنل مدیریت: '+(e.message||e),'error')})});
window.addEventListener('legends:admin-hidden',()=>setVisible(false));
document.addEventListener('DOMContentLoaded',()=>{
 $('adminSave')?.addEventListener('click',saveOverride);
 $('adminDelete')?.addEventListener('click',deleteOverride);
 $('adminNew')?.addEventListener('click',clearEditor);
 $('adminReload')?.addEventListener('click',loadOverrides);
 $('adminOverrides')?.addEventListener('click',event=>{const button=event.target.closest('[data-key]');if(!button)return;const row=rows.find(item=>item.club_key===button.dataset.key);if(row)fillEditor(row)});
 $('refreshAdmin')?.addEventListener('click',async()=>{const ok=await account().checkRole();if(ok)await init();else $('adminInfo').textContent='برای این حساب نقش مدیر ثبت نشده است.'});
 $('adminTopNav')?.addEventListener('click',()=>$('adminPanel')?.scrollIntoView({behavior:'smooth'}));
});
})();
