/* LEGENDS PRO — featured club dossiers and transparent archive completeness */
(()=>{'use strict';
 const FEATURED=[{id:1,tag:'THE BLUE SIDE OF MANCHESTER',en:'Manchester City',fallback:'منچسترسیتی'},{id:18,tag:'MORE THAN A CLUB',en:'FC Barcelona',fallback:'بارسلونا'},{id:17,tag:'ROYAL WHITE',en:'Real Madrid',fallback:'رئال مادرید'}];
 const fa=n=>String(n??'').replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const registry=()=>Array.isArray(window.LEGENDS_CLUBS)?window.LEGENDS_CLUBS:(Array.isArray(window.LEGENDS_CLUBS_DATA)?window.LEGENDS_CLUBS_DATA:[]);
 const dossiers=()=>Array.isArray(window.LEGENDS_DOSSIER_DATA)?window.LEGENDS_DOSSIER_DATA:[];
 const dossierFor=c=>dossiers().find(d=>Number(d.id)===Number(c.id))||{};
 function statusOf(d){
  const status=String(d.dataStatus||'');
  const sources=Array.isArray(d.honoursSources)?d.honoursSources.length:0;
  const verified=/(verified|audited|cross-checked)/i.test(status)&&sources>0;
  const pending=/(pending|require final cross-check|still require)/i.test(status);
  if(verified&&!pending)return {label:'پرونده مستند',kind:'verified'};
  if(verified)return {label:'مستند؛ جزئیات تکمیلی در دست بررسی',kind:'partial'};
  if(d.name||d.clubDescription||sources)return {label:'پرونده در حال تکمیل و راستی‌آزمایی',kind:'partial'};
  return {label:'اطلاعات پایه',kind:'basic'};
 }
 function renderFeatured(){
  const grid=document.querySelector('.feature-grid');if(!grid)return;
  const clubs=registry();
  if(!clubs.length)return;
  const items=FEATURED.map(f=>{const aliases=f.id===18?['FC Barcelona','Barcelona']:f.id===17?['Real Madrid CF','Real Madrid']:f.id===1?['Manchester City FC','Manchester City']:[f.en];let club=clubs.find(c=>Number(c.id)===f.id)||clubs.find(c=>aliases.includes(String(c.en||''))||String(c.fa||'')===f.fallback);if(!club&&f.id===18)club={id:18,en:'FC Barcelona',fa:'بارسلونا',league:'La Liga',year:1899,crest:'https://crests.football-data.org/81.png',c1:'#004d98',c2:'#a50044',description:'پرونده تاریخی بارسلونا؛ از ریشه‌های کاتالان تا نسل‌های لاماسیا و افتخارات اروپایی.'};return {meta:f,club,d:null};}).filter(x=>x.club);
  if(!items.length)return;
  grid.classList.add('lf-editorial-grid');
  grid.innerHTML=items.map(({meta,club})=>{
   const d=dossierFor(club),h=d.honours||{},s=statusOf(d);
   const crest=club.crest||club.fallback||'';
   const league=club.league==='La Liga'?'لالیگا':club.league==='Premier League'?'لیگ برتر انگلیس':club.league||'';
   const intro=d.clubDescription||club.description||'پرونده باشگاه در آرشیو تاریخی LEGENDS.';
   const identity=d.identity||d.era||'اطلاعات تاریخی و افتخارات ثبت‌شده باشگاه در پرونده اختصاصی.';
   const metrics=[{v:h.league??'—',l:'قهرمانی لیگ'},{v:h.ucl??'—',l:'جام اروپا'},{v:d.founded||club.year||'—',l:'سال تأسیس'}];
   const sources=Array.isArray(d.honoursSources)?d.honoursSources:[];
   return '<button type="button" class="lf-editorial-card" style="--club-accent:'+esc(club.c1||'#7ce6df')+';--club-secondary:'+esc(club.c2||'#e8c477')+'" onclick="openClub('+Number(club.id)+')" aria-label="باز کردن پرونده '+esc(club.fa||meta.fallback)+'">'+
    '<div class="lf-editorial-top"><span class="lf-editorial-mark">'+esc(meta.tag)+'</span><img class="lf-editorial-crest" src="'+esc(crest)+'" alt="نشان '+esc(club.fa||meta.fallback)+'" loading="lazy" onerror="this.style.opacity=.25"></div>'+
    '<div><div class="lf-editorial-tagline">LEGENDS FEATURED DOSSIER · '+esc(league)+'</div><div class="lf-editorial-name">'+esc(club.en||meta.en)+' <span style="font-size:15px;color:#b6c6d6">· '+esc(club.fa||meta.fallback)+'</span></div>'+
    '<p class="lf-editorial-description">'+esc(intro)+'</p><p class="lf-editorial-identity">'+esc(identity)+'</p>'+
    '<div class="lf-editorial-metrics">'+metrics.map(m=>'<div class="lf-editorial-metric"><b>'+fa(m.v)+'</b><span>'+esc(m.l)+'</span></div>').join('')+'</div></div>'+
    '<div class="lf-editorial-bottom"><span class="lf-editorial-status">'+esc(s.label)+'<br>'+fa(sources.length)+' منبع ثبت‌شده</span><span class="lf-editorial-action">ورود به پرونده کامل ↗</span></div></button>';
  }).join('');
  const heading=grid.closest('.container')?.querySelector('.section-head');
  if(heading){const p=heading.querySelector('.section-sub');if(p)p.textContent='سه پرونده شاخص آرشیو؛ هر کارت مستقیماً پرونده همان باشگاه را باز می‌کند و اطلاعات مستند از موارد در حال تکمیل جدا شده‌اند.';}
 }
 function badgeFor(d){
  const s=statusOf(d);const el=document.createElement('span');el.className='lf-dossier-status '+(s.kind==='verified'?'':s.kind);el.textContent=s.label;return el;
 }
 function annotateClubCards(){
  const grid=document.getElementById('clubGrid');if(!grid)return;
  const clubs=registry();
  grid.querySelectorAll('.club-card').forEach(card=>{
   if(card.querySelector('.lf-dossier-status'))return;
   const match=(card.getAttribute('onclick')||'').match(/openClub\((\d+)\)/);if(!match)return;
   const club=clubs.find(c=>Number(c.id)===Number(match[1]));if(!club)return;
   const name=card.querySelector('.club-name');if(name)name.insertAdjacentElement('afterend',badgeFor(dossierFor(club)));
  });
  const note=document.getElementById('leagueCoverageStatus');
  if(note){const counts={verified:0,partial:0,basic:0};clubs.forEach(c=>counts[statusOf(dossierFor(c)).kind]++);note.classList.add('lf-coverage-note');note.textContent='وضعیت پرونده‌ها: '+fa(counts.verified)+' مستند · '+fa(counts.partial)+' در حال تکمیل · '+fa(counts.basic)+' اطلاعات پایه. این وضعیت به معنی کامل‌بودن فهرست تیم‌های فصل جاری نیست.';}
 }
 function loadDossiers(){
  if(dossiers().length){renderFeatured();annotateClubCards();return Promise.resolve();}
  return new Promise(resolve=>{
   const script=document.createElement('script');script.src='assets/js/dossier-data.js?v=36';script.async=true;
   script.onload=()=>{renderFeatured();annotateClubCards();window.dispatchEvent(new CustomEvent('legends:dossier-data-ready'));resolve();};
   script.onerror=()=>{renderFeatured();annotateClubCards();resolve();};
   document.head.appendChild(script);
  });
 }
 function start(){
  renderFeatured();loadDossiers();
  const grid=document.getElementById('clubGrid');
  if(grid)new MutationObserver(()=>annotateClubCards()).observe(grid,{childList:true,subtree:true});
  window.addEventListener('legends:clubs-updated',()=>{renderFeatured();annotateClubCards();});
  document.getElementById('clubSearch')?.addEventListener('input',()=>setTimeout(annotateClubCards,0));
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();