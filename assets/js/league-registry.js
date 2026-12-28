/* LEGENDS PRO — live five-league club registry.
   The provider supplies team identity, crest, founded year and venue.
   Historical honours are never fabricated for provider-only clubs. */
(() => {
  'use strict';
  const endpoint = 'https://mrkcarjkwmioljvdsbpl.supabase.co/functions/v1/live-football';
  const anon = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1ya2Nhcmprd21pb2xqdmRzYnBsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjExMTYwMDAsImV4cCI6MjA3NjY5MjAwMH0.eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1ya2Nhcmprd21pb2xqdmRzYnBsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI2NTExNTIsImV4cCI6MjEwODIyNzE1Mn0.GCm3HeuqtdLvjVjRmc1zf6PFSMdS_ahhjPi8Exrx-VU';
  const leagues = [
    {code:'PL', name:'Premier League', country:'England', accent:'#8b5cf6'},
    {code:'PD', name:'La Liga', country:'Spain', accent:'#f97316'},
    {code:'SA', name:'Serie A', country:'Italy', accent:'#38bdf8'},
    {code:'BL1', name:'Bundesliga', country:'Germany', accent:'#ef4444'},
    {code:'FL1', name:'Ligue 1', country:'France', accent:'#22c55e'}
  ];
  const faNames = {
    'afc bournemouth':'بورنموث','bournemouth':'بورنموث','brentford fc':'برنتفورد','brentford':'برنتفورد',
    'brighton & hove albion':'برایتون','brighton':'برایتون','burnley fc':'برنلی','burnley':'برنلی',
    'crystal palace fc':'کریستال پالاس','crystal palace':'کریستال پالاس','everton fc':'اورتون','everton':'اورتون',
    'fulham fc':'فولام','fulham':'فولام','leeds united fc':'لیدز یونایتد','leeds united':'لیدز یونایتد',
    'nottingham forest fc':'ناتینگهام فارست','nottingham forest':'ناتینگهام فارست','sunderland afc':'ساندرلند','sunderland':'ساندرلند',
    'wolverhampton wanderers fc':'ولورهمپتون','wolverhampton':'ولورهمپتون','west ham united fc':'وستهم','west ham':'وستهم',
    'deportivo alavés':'آلاوس','alavés':'آلاوس','athletic club':'اتلتیک بیلبائو','elche cf':'الچه','elche':'الچه',
    'rcd espanyol de barcelona':'اسپانیول','espanyol':'اسپانیول','getafe cf':'ختافه','getafe':'ختافه',
    'girona fc':'ژیرونا','girona':'ژیرونا','levante ud':'لوانته','levante':'لوانته','rcd mallorca':'مایورکا','mallorca':'مایورکا',
    'ca osasuna':'اوساسونا','osasuna':'اوساسونا','real oviedo':'رئال اوویدو','oviedo':'اوویدو',
    'rayo vallecano de madrid':'رایو وایکانو','rayo vallecano':'رایو وایکانو','rc celta de vigo':'سلتاویگو','celta':'سلتاویگو',
    'atalanta bc':'آتالانتا','atalanta':'آتالانتا','bologna fc 1909':'بولونیا','bologna':'بولونیا',
    'cagliari calcio':'کالیاری','cagliari':'کالیاری','como 1907':'کومو','como':'کومو','us cremonese':'کرمونزه','cremonese':'کرمونزه',
    'acf fiorentina':'فیورنتینا','fiorentina':'فیورنتینا','genoa cfc':'جنوا','genoa':'جنوا',
    'fc internazionale milano':'اینتر','inter':'اینتر','juventus fc':'یوونتوس','juventus':'یوونتوس',
    'ss lazio':'لاتزیو','lazio':'لاتزیو','us lecce':'لچه','lecce':'لچه','ssc napoli':'ناپولی','napoli':'ناپولی',
    'parma calcio 1913':'پارما','parma':'پارما','pisa sc':'پیزا','pisa':'پیزا','as roma':'رم','roma':'رم',
    'us sassuolo calcio':'ساسولو','sassuolo':'ساسولو','torino fc':'تورینو','torino':'تورینو',
    'udinese calcio':'اودینزه','udinese':'اودینزه','hellas verona fc':'هلاس ورونا','verona':'هلاس ورونا',
    'fc augsburg':'آگزبورگ','augsburg':'آگزبورگ','fc bayern münchen':'بایرن مونیخ','bayern munich':'بایرن مونیخ',
    'borussia dortmund':'بوروسیا دورتموند','dortmund':'دورتموند','eintracht frankfurt':'آینتراخت فرانکفورت',
    'sc freiburg':'فرایبورگ','freiburg':'فرایبورگ','hamburger sv':'هامبورگ','hamburg':'هامبورگ',
    '1. fc heidenheim 1846':'هایدنهایم','heidenheim':'هایدنهایم','tsg 1899 hoffenheim':'هوفنهایم','hoffenheim':'هوفنهایم',
    '1. fc köln':'کلن','fc köln':'کلن','köln':'کلن','rb leipzig':'لایپزیگ','leipzig':'لایپزیگ',
    'bayer 04 leverkusen':'بایر لورکوزن','bayer leverkusen':'بایر لورکوزن','mainz 05':'ماینتس',
    'borussia mönchengladbach':'بوروسیا مونشن‌گلادباخ','mönchengladbach':'مونشن‌گلادباخ',
    'fc st. pauli':'سن پائولی','st. pauli':'سن پائولی','vfb stuttgart':'اشتوتگارت','stuttgart':'اشتوتگارت',
    '1. fc union berlin':'یونیون برلین','union berlin':'یونیون برلین','sv werder bremen':'وردربرمن','werder bremen':'وردربرمن',
    'vfl wolfsburg':'ولفسبورگ','wolfsburg':'ولفسبورگ',
    'angers sco':'آنژه','angers':'آنژه','aj auxerre':'اوسر','auxerre':'اوسر','stade brestois 29':'برست','brest':'برست',
    'le havre ac':'لوآور','le havre':'لوآور','rc lens':'لانس','lens':'لانس','losc lille':'لیل','lille':'لیل',
    'fc lorient':'لورین','lorient':'لورین','olympique lyonnais':'لیون','lyon':'لیون',
    'olympique de marseille':'مارسی','marseille':'مارسی','fc metz':'متز','metz':'متز',
    'as monaco fc':'موناکو','monaco':'موناکو','fc nantes':'نانت','nantes':'نانت',
    'ogc nice':'نیس','nice':'نیس','paris fc':'پاریس اف‌سی','paris saint-germain':'پاری سن ژرمن','paris sg':'پاری سن ژرمن',
    'stade rennais fc':'رن','rennes':'رن','rc strasbourg alsace':'استراسبورگ','strasbourg':'استراسبورگ',
    'toulouse fc':'تولوز','toulouse':'تولوز'
  };
  const crestId = club => {
    const m = String(club?.crest || '').match(/\/(\d+)\.(?:png|svg)(?:\?.*)?$/i);
    return m ? Number(m[1]) : 0;
  };
  const fallbackBadge = (short, accent) => {
    const label = String(short || 'FC').slice(0,3).replace(/[<>&]/g,'');
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="280" viewBox="0 0 240 280"><path d="M120 10 218 42 210 160Q198 225 120 266 42 225 30 160L22 42Z" fill="#101c2c" stroke="'+accent+'" stroke-width="7"/><text x="120" y="154" text-anchor="middle" fill="#fff" font-family="Arial" font-size="46" font-weight="800">'+label+'</text><path d="M76 185H164" stroke="'+accent+'" stroke-width="4"/></svg>';
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  };
  const headers = {Accept:'application/json', apikey:anon, Authorization:'Bearer '+anon};
  async function getLeague(league) {
    const url = endpoint + '?type=teams&competition=' + encodeURIComponent(league.code);
    const response = await window.LEGENDS_API_FETCH(url, {
      headers, cache:'no-store', signal:AbortSignal.timeout(30000)
    });
    const body = await response.json().catch(()=>({}));
    if (!response.ok) throw new Error(body.error || ('HTTP '+response.status));
    return Array.isArray(body.teams) ? body.teams : [];
  }
  function ensureHonours(id) {
    if (typeof CLUB_HONOURS === 'undefined' || CLUB_HONOURS[id]) return;
    CLUB_HONOURS[id] = {
      league:0, cup:0, leagueCup:0, ucl:0, europe:0, auditStatus:'not-audited',
      era:'پرونده پایه؛ تاریخچه در انتظار بررسی منبع‌به‌منبع',
      legends:'اطلاعات در حال تکمیل',
      identity:'اطلاعات هویتی و ورزشی پایه از منبع داده فوتبال دریافت شده است. افتخارات و اسطوره‌ها تا زمان بررسی منابع معتبر نمایش داده نمی‌شوند.'
    };
  }
  async function applyPublishedOverrides() {
    const sb=window.LEGENDS_SUPABASE_CLIENT;
    if(!sb || typeof CLUB_HONOURS==='undefined') return 0;
    const {data,error}=await sb.from('club_dossier_overrides')
      .select('club_key,payload,sources')
      .eq('status','published')
      .limit(200);
    if(error){console.warn('[LEGENDS] published dossier overrides unavailable',error.message);return 0;}
    let applied=0;
    for(const row of (data||[])){
      const match=String(row.club_key||'').match(/^football-data:(\\d+)$/);
      if(!match) continue;
      const providerId=Number(match[1]);
      const club=CLUBS.find(item=>crestId(item)===providerId);
      if(!club) continue;
      const payload=row.payload||{};
      // Accept both the public dossier schema and the admin-control-room form schema.
      const textFields={fa:['fa','nameFa'],en:['en','nameEn'],description:['description','clubDescription'],stadium:['stadium']};
      for(const [target,keys] of Object.entries(textFields)){
        const value=keys.map(key=>payload[key]).find(v=>typeof v==='string'&&v.trim());
        if(value) club[target]=value.trim().slice(0,1200);
      }
      const founded=payload.year??payload.founded;
      if(Number.isInteger(Number(founded)) && Number(founded)>1800 && Number(founded)<=new Date().getFullYear()) club.year=Number(founded);
      const honours=CLUB_HONOURS[club.id]||{league:0,cup:0,leagueCup:0,ucl:0,europe:0,auditStatus:'not-audited',era:'دوران‌های ماندگار در انتظار ممیزی',legends:'اطلاعات در انتظار ممیزی',identity:'اطلاعات هویتی در انتظار بررسی منبع‌به‌منبع'};
      if(typeof payload.identity==='string') honours.identity=payload.identity.slice(0,1800);\n      if(typeof payload.countingPolicy==='string') honours.countingPolicy=payload.countingPolicy.slice(0,1200);
      if(typeof payload.era==='string') honours.era=payload.era.slice(0,300);
      if(Array.isArray(payload.legends)) honours.legends=payload.legends.filter(x=>typeof x==='string').slice(0,30).join('، ');
      else if(typeof payload.legends==='string') honours.legends=payload.legends.slice(0,1200);
      if(payload.honours && typeof payload.honours==='object' && !Array.isArray(payload.honours)){
        for(const field of ['league','cup','leagueCup','ucl','europe']){
          if(payload.honours[field]!==undefined && Number.isFinite(Number(payload.honours[field])) && Number(payload.honours[field])>=0)
            honours[field]=Math.min(500,Math.floor(Number(payload.honours[field])));
        }
      }
      club.adminSources=Array.isArray(row.sources)?row.sources:[];
      const hasSource=club.adminSources.some(source=>/^https?:\/\//i.test(String(source?.url||'')));
      honours.auditStatus=payload.verificationStatus==='verified' && hasSource ? 'verified' : 'not-audited';
      CLUB_HONOURS[club.id]=honours;
      const dossier=Array.isArray(window.LEGENDS_DOSSIER_DATA)?window.LEGENDS_DOSSIER_DATA.find(item=>Number(item.id)===Number(club.id)):null;
      if(dossier){
        dossier.name=club.en;dossier.nameFa=club.fa;dossier.clubDescription=club.description;
        dossier.founded=club.year;dossier.stadium=club.stadium;
        dossier.identity=honours.identity;dossier.era=honours.era;dossier.legends=honours.legends;
        dossier.honours={league:honours.league,cup:honours.cup,leagueCup:honours.leagueCup,ucl:honours.ucl,europe:honours.europe};
        dossier.adminSources=club.adminSources;
      }
      applied++;
    }
    return applied;
  }
  async function hydrate() {
    if (!window.LEGENDS_API_FETCH || !Array.isArray(window.LEGENDS_CLUBS)) return;
    const results = await Promise.allSettled(leagues.map(getLeague));
    let added=0, updated=0, failed=0, received=0;
    const currentByLeague = new Map();
    for (let i=0;i<leagues.length;i++) {
      if (results[i].status==='fulfilled') {
        const ids = new Set(results[i].value.map(team=>Number(team.id)).filter(Boolean));
        currentByLeague.set(leagues[i].name, ids);
        received += ids.size;
      } else failed++;
    }
    // When a league feed is available, remove stale clubs and duplicate provider IDs from that league.
    const seenProviderIds = new Set();
    const currentClubs = CLUBS.filter(club => {
      const league = leagues.find(item=>item.name===club.league);
      if (!league || !currentByLeague.has(league.name)) return true;
      const providerId = crestId(club);
      if (!providerId || !currentByLeague.get(league.name).has(providerId) || seenProviderIds.has(providerId)) return false;
      seenProviderIds.add(providerId);
      return true;
    });
    CLUBS.splice(0, CLUBS.length, ...currentClubs);
    const survivingIds = new Set(CLUBS.map(club=>Number(club.id)));
    if (Array.isArray(window.LEGENDS_DOSSIER_DATA)) {
      const seenDossiers = new Set();
      const dossierRows = window.LEGENDS_DOSSIER_DATA.filter(item => {
        const id=Number(item.id);
        if (!survivingIds.has(id) || seenDossiers.has(id)) return false;
        seenDossiers.add(id); return true;
      });
      window.LEGENDS_DOSSIER_DATA.splice(0, window.LEGENDS_DOSSIER_DATA.length, ...dossierRows);
    }
    const nextId = () => Math.max(0,...CLUBS.map(c=>Number(c.id)||0),...(typeof CLUB_HONOURS!=='undefined'?Object.keys(CLUB_HONOURS).map(Number):[]))+1;
    for (let i=0;i<leagues.length;i++) {
      const result=results[i], league=leagues[i];
      if (result.status!=='fulfilled') continue;
      const teams=result.value;
      for (const team of teams) {
        const providerId=Number(team.id);
        if (!providerId) continue;
        const crest='https://crests.football-data.org/'+providerId+'.png';
        let club=CLUBS.find(c=>crestId(c)===providerId);
        if (club) {
          club.apiId=providerId;
          club.crest=crest;
          club.short=team.tla||club.short;
          club.en=team.shortName||team.name||club.en;
          club.year=club.year||team.founded||'—';
          club.stadium=club.stadium||team.venue||'ثبت نشده';
          club.dataStatus='dossier';
          updated++;
        } else {
          const id=nextId();
          const name=team.shortName||team.name||'Unknown club';
          const fa=faNames[String(team.shortName||'').toLowerCase()]||faNames[String(team.name||'').toLowerCase()]||name;
          club={
            id, apiId:providerId, en:team.name||name, fa, country:team.area?.name||league.country,
            league:league.name, short:team.tla||'FC', crest, fallback:fallbackBadge(team.tla||name.slice(0,3),league.accent),
            c1:league.accent, c2:'#ffffff', year:team.founded||'—', stadium:team.venue||'ثبت نشده',
            description:'اطلاعات پایه این باشگاه از فهرست رسمی تیم‌های رقابت دریافت شده است. تاریخچه، افتخارات و رکوردها هنوز به‌صورت مستقل راستی‌آزمایی نشده‌اند.',
            dataStatus:'provider-only'
          };
          CLUBS.push(club);
          added++;
          ensureHonours(id);
          if (Array.isArray(window.LEGENDS_DOSSIER_DATA)) {
            window.LEGENDS_DOSSIER_DATA.push({
              id, name:team.name||name, nameFa:fa, country:club.country, league:league.name,
              founded:team.founded||null, stadium:team.venue||null, shortCode:team.tla||null,
              clubDescription:club.description, honours:{league:0,cup:0,leagueCup:0,ucl:0,europe:0}, era:'در انتظار ممیزی تاریخی',
              legends:'اطلاعات در انتظار بررسی', identity:'اطلاعات پایه از منبع داده فوتبال دریافت شده است؛ تاریخچه و افتخارات هنوز ممیزی نشده‌اند.',
              countingPolicy:'اطلاعات افتخارات تا زمان بررسی منابع اولیه منتشر نمی‌شود.',
              auditFields:['منبع: football-data.org','سال تأسیس و ورزشگاه در انتظار بررسی مستقل'],
              updatedAt:new Date().toISOString(), dataStatus:'provider-only',
              searchAliases:[team.name,name,team.tla,club.country,league.name].filter(Boolean)
            });
          }
        }
      }
    }
    for (const selectId of ['dossierSelect','compareA','compareB']) {
      const select=document.getElementById(selectId);
      if (!select) continue;
      const previous=select.value;
      const sorted=CLUBS.slice().sort((a,b)=>String(a.fa||a.en).localeCompare(String(b.fa||b.en),'fa'));
      select.innerHTML=sorted.map(club=>'<option value="'+club.id+'">'+String(club.fa||club.en)+' — '+String(club.en)+'</option>').join('');
      if (CLUBS.some(club=>String(club.id)===previous)) select.value=previous;
      else if (selectId==='compareB' && sorted[1]) select.value=String(sorted[1].id);
      select.dispatchEvent(new Event('change',{bubbles:true}));
    }
    const overridesApplied=await applyPublishedOverrides();
    window.LEGENDS_LEAGUE_COVERAGE={
      competitions:leagues.length, successful:leagues.length-failed, failed,
      providerTeams:received, uniqueClubs:CLUBS.length, added, updated, overridesApplied,
      checkedAt:new Date().toISOString()
    };
    const countText=String(CLUBS.length);
    const heroCount=document.getElementById('clubCount');
    if(heroCount) heroCount.textContent=countText;
    const statCount=document.getElementById('statClubs');
    if(statCount) statCount.textContent=countText;
    const artCount=document.querySelector('.art-label.one strong');
    if(artCount) artCount.textContent=countText;
    const status=document.getElementById('leagueCoverageStatus');
    if(status) status.textContent=failed
      ? 'همگام‌سازی ناقص: '+(leagues.length-failed)+'/5 لیگ؛ '+CLUBS.length+' باشگاه در دسترس'
      : 'فهرست منبع داده: '+CLUBS.length+' باشگاه از ۵ لیگ';
    if(typeof window.renderClubs==='function') window.renderClubs();
    if(typeof window.renderTrophyVault==='function') window.renderTrophyVault();
    if(typeof window.renderCompare==='function') window.renderCompare();
    document.getElementById('dossierSelect')?.dispatchEvent(new Event('change',{bubbles:true}));
    window.dispatchEvent(new CustomEvent('legends:clubs-updated',{detail:window.LEGENDS_LEAGUE_COVERAGE}));
  }
  document.addEventListener('DOMContentLoaded',()=>{hydrate().catch(error=>console.warn('[LEGENDS] league registry sync failed',error));},{once:true});
})();
