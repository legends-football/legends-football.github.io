/* LEGENDS PRO — all-or-nothing current-season league registry. */
(()=>{
 'use strict';
 const EXPECTED={PL:20,PD:20,BL1:18,SA:20,FL1:18};
 const LEAGUES={PL:'Premier League',PD:'La Liga',BL1:'Bundesliga',SA:'Serie A',FL1:'Ligue 1'};
 const COUNTRIES={PL:'England',PD:'Spain',BL1:'Germany',SA:'Italy',FL1:'France'};
 const ANON='sb_publishable_Zo5EYx1Yl5wMGc1GWcQBBA_I-lF9ZDR';
 const ENDPOINT='https://mrkcarjkwmioljvdsbpl.supabase.co/functions/v1/live-football';
 const CACHE='legends-five-leagues-2026-27-v1';
 const faNames={'AFC Bournemouth':'بورنموث','Brentford FC':'برنتفورد','Coventry City FC':'کاونتری سیتی','Hull City AFC':'هال سیتی','Ipswich Town FC':'ایپسویچ تاون','RC Celta de Vigo':'سلتاویگو','Deportivo Alavés':'آلاوس','Elche CF':'الچه','Getafe CF':'ختافه','Levante UD':'لوانته','Málaga CF':'مالاگا','Racing de Santander':'ریسینگ سانتاندر','Rayo Vallecano de Madrid':'رایو وایکانو','RC Deportivo de La Coruña':'دپورتیوو لاکرونیا','TSG 1899 Hoffenheim':'هوفنهایم','SC Freiburg':'فرایبورگ','FC Augsburg':'آگزبورگ','1. FSV Mainz 05':'ماینتس','1. FC Union Berlin':'یونیون برلین','1. FC Köln':'کلن','SV 07 Elversberg':'الورسبرگ','SC Paderborn 07':'پادربورن','Bologna FC 1909':'بولونیا','Cagliari Calcio':'کالیاری','Como 1907':'کومو','US Cremonese':'کرمونزه','Genoa CFC':'جنوا','US Sassuolo Calcio':'ساسولو','Torino FC':'تورینو','Udinese Calcio':'اودینزه','Hellas Verona FC':'هلاس ورونا','Frosinone Calcio':'فروزینونه','AC Monza':'مونتزا','Venezia FC':'ونتزیا','US Lecce':'لچه','Angers SCO':'آنژه','AJ Auxerre':'اوسر','Stade Brestois 29':'برست','Le Havre AC':'لو آور','Le Mans FC':'لو مان','RC Lens':'لانس','FC Lorient':'لوریان','OGC Nice':'نیس','Paris FC':'پاریس اف‌سی','Stade de Reims':'رنس','Stade Rennais FC':'رن','RC Strasbourg Alsace':'استراسبورگ','Toulouse FC':'تولوز','ESTAC Troyes':'تروا'};
 const aliases={'Manchester City FC':'Manchester City','Manchester United FC':'Manchester United','Liverpool FC':'Liverpool','Arsenal FC':'Arsenal','Chelsea FC':'Chelsea','Tottenham Hotspur FC':'Tottenham Hotspur','Newcastle United FC':'Newcastle United','Aston Villa FC':'Aston Villa','Everton FC':'Everton','West Ham United FC':'West Ham United','Wolverhampton Wanderers FC':'Wolverhampton','Brighton & Hove Albion FC':'Brighton','Nottingham Forest FC':'Nottingham Forest','Crystal Palace FC':'Crystal Palace','Fulham FC':'Fulham','Leeds United FC':'Leeds United','Sunderland AFC':'Sunderland','Burnley FC':'Burnley','Real Madrid CF':'Real Madrid','FC Barcelona':'Barcelona','Club Atlético de Madrid':'Atlético Madrid','Atlético de Madrid':'Atlético Madrid','Sevilla FC':'Sevilla','Valencia CF':'Valencia','Real Sociedad de Fútbol':'Real Sociedad','Villarreal CF':'Villarreal','Real Betis Balompié':'Real Betis','Girona FC':'Girona','CA Osasuna':'Osasuna','RCD Espanyol de Barcelona':'Espanyol','FC Bayern München':'Bayern München','Bayer 04 Leverkusen':'Bayer Leverkusen','FC Schalke 04':'Schalke 04','SV Werder Bremen':'Werder Bremen','Juventus FC':'Juventus','FC Internazionale Milano':'Inter','SSC Napoli':'Napoli','AS Roma':'Roma','SS Lazio':'Lazio','Atalanta BC':'Atalanta','ACF Fiorentina':'Fiorentina','Parma Calcio 1913':'Parma','Paris Saint-Germain FC':'Paris Saint-Germain','Olympique de Marseille':'Marseille','Olympique Lyonnais':'Lyon','AS Monaco FC':'Monaco','LOSC Lille':'Lille'};
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]/g,'').replace(/(footballclub|fc|cf|afc|club)$/,'');
 const svg=t=>'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><rect width="160" height="160" rx="28" fill="#12263b"/><circle cx="80" cy="68" r="44" fill="#1e3a54" stroke="#77d7e8" stroke-width="3"/><text x="80" y="78" text-anchor="middle" fill="#fff" font-family="Arial" font-size="24" font-weight="700">'+String(t||'FC').slice(0,3)+'</text><text x="80" y="137" text-anchor="middle" fill="#9eb4c9" font-family="Arial" font-size="10">LEGENDS PRO</text></svg>');
 const base=window.LEGENDS_CLUBS_DATA||[],existing=new Map(base.map(c=>[norm(c.en),c]));
 Object.entries(aliases).forEach(([provider,old])=>{const c=existing.get(norm(old));if(c)existing.set(norm(provider),c)});
 function apply(raw){
  const used=new Set(),next=[];
  for(const [code,list] of Object.entries(raw))for(const t of list){
   const old=existing.get(norm(aliases[t.name]||t.name))||existing.get(norm(t.shortName));
   const id=old?old.id:100000+Number(t.id);if(used.has(id))throw new Error('duplicate local club id '+id);used.add(id);
   const name=t.name||t.shortName||'Unknown club',venue=t.venue||old?.stadium||'',founded=Number(t.founded)||old?.year||0,fa=old?.fa||faNames[name]||faNames[t.shortName]||name,crest=t.crest||t.crestUrl||old?.crest||'';
   const description=old?.description||fa+' باشگاهی از '+COUNTRIES[code]+' است که در فصل ۲۰۲۶–۲۷ در '+LEAGUES[code]+' حضور دارد. ورزشگاه خانگی: '+(venue||'در انتظار تأیید')+'.';
   next.push({...old,id,en:name,fa,country:COUNTRIES[code],league:LEAGUES[code],short:t.tla||old?.short||'FC',crest,fallback:old?.fallback||svg(t.tla||'FC'),c1:old?.c1||'#76cfe0',c2:old?.c2||'#f1f5f9',year:founded,stadium:venue,apiId:Number(t.id),providerId:Number(t.id),dataStatus:old?'dossier-available':'provider-only',description});
  }
  const total=Object.values(raw).reduce((n,x)=>n+x.length,0);
  if(total!==96||Object.entries(EXPECTED).some(([k,n])=>(raw[k]||[]).length!==n))throw new Error('incomplete roster; not publishing partial league data');
  next.sort((a,b)=>a.league.localeCompare(b.league)||a.en.localeCompare(b.en));
  base.splice(0,base.length,...next);window.LEGENDS_CLUBS_DATA=base;
  window.LEGENDS_LEAGUE_HYDRATION_STATUS={complete:true,total:next.length,season:'2026/27',updatedAt:new Date().toISOString()};
 }
 let cached=null;try{cached=JSON.parse(localStorage.getItem(CACHE)||'null')}catch{}
 if(cached?.savedAt&&Date.now()-cached.savedAt<12*60*60*1000){try{apply(cached.data);return}catch(e){localStorage.removeItem(CACHE)}}
 window.LEGENDS_LEAGUE_HYDRATION_STATUS={complete:false,total:base.length,season:'2026/27',message:'فهرست کامل لیگ‌ها در حال بررسی است'};
 Promise.all(Object.keys(EXPECTED).map(async code=>{
  const r=await fetch(ENDPOINT+'?type=teams&competition='+code,{headers:{Accept:'application/json',apikey:ANON,Authorization:'Bearer '+ANON},cache:'no-store',signal:AbortSignal.timeout(25000)});
  const d=await r.json();if(!r.ok||!Array.isArray(d.teams))throw new Error('league '+code+' unavailable');return [code,d.teams];
 })).then(entries=>{const data=Object.fromEntries(entries);apply(data);localStorage.setItem(CACHE,JSON.stringify({savedAt:Date.now(),data}));location.reload()})
 .catch(error=>{window.LEGENDS_LEAGUE_HYDRATION_STATUS={complete:false,total:base.length,season:'2026/27',message:String(error?.message||error)};console.warn('LEGENDS: kept previous archive because the full 96-club roster was not verified',error)});
})();
