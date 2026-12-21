import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

const root = process.cwd();
const pages = ['index.html', 'account/index.html', 'account/admin/index.html'];
const allowed = new Set(['Premier League', 'La Liga', 'Serie A', 'Bundesliga', 'Ligue 1']);
for (const page of pages) {
  const html = readFileSync(resolve(root, page), 'utf8');
  const base = dirname(page);
  const localScripts = [...html.matchAll(/<script\b[^>]*src=["']([^"']+)["'][^>]*>/gi)].map(m => m[1].split('?')[0]).filter(p => !/^https?:/i.test(p));
  const localStyles = [...html.matchAll(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/gi)].map(m => m[1].split('?')[0]).filter(p => !/^https?:/i.test(p) && /\.css$/i.test(p));
  for (const path of [...localScripts, ...localStyles]) {
    if (!existsSync(resolve(root, base, path))) throw new Error(page + ' references missing asset: ' + path);
  }
  if (/<style\b/i.test(html)) throw new Error('Inline style blocks remain in ' + page);
  const executableInline = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m => !/application\/(?:ld\+json|json)/i.test(m[1]) && m[2].trim());
  if (executableInline.length) throw new Error('Executable inline scripts remain in ' + page);
}
function readAssignment(path, variable) {
  const source = readFileSync(resolve(root, path), 'utf8');
  const match = source.match(new RegExp('window\\.' + variable + '\\s*=\\s*(\\[[\\s\\S]*?\\]);'));
  if (!match) throw new Error('Cannot read data assignment: ' + path);
  return JSON.parse(match[1]);
}
const clubs = readAssignment('assets/js/club-data.js', 'LEGENDS_CLUBS_DATA');
const dossiers = readAssignment('assets/js/dossier-data.js', 'LEGENDS_DOSSIER_DATA');
const dossierKey = value => String(value || '').normalize('NFKC').toLowerCase().replace(/\b(fc|cf|afc|acf|ac|as|ssc|sc|rc|cfc|cde|cda|de|the|club|olympique)\b/g, '').replace(/\d+/g, '').replace(/[^a-z0-9]/g, '');
const resolvedDossiers = new Map();
for (const club of clubs) {
  const byId = dossiers.find(item => Number(item.id) === Number(club.id) && (!item.name || dossierKey(item.name) === dossierKey(club.en)));
  const keys = [dossierKey(club.en), dossierKey(club.fa), dossierKey(club.short)].filter(Boolean);
  const dossier = byId || dossiers.find(item => [item.name, item.nameFa, item.shortCode, ...(Array.isArray(item.searchAliases) ? item.searchAliases : [])].some(value => keys.includes(dossierKey(value))));
  if (!dossier) throw new Error('Missing dossier mapping for club: ' + club.en);
  if (resolvedDossiers.has(dossier.name)) throw new Error('Multiple active clubs resolve to the same dossier: ' + dossier.name);
  resolvedDossiers.set(dossier.name, club.en);
  for (const [label, registryValue, dossierValue] of [
    ['founding year', club.year, dossier.founded],
    ['country', club.country, dossier.country],
    ['league', club.league, dossier.league],
    ['stadium', club.stadium, dossier.stadium]
  ]) {
    if (String(registryValue || '').trim() !== String(dossierValue || '').trim()) {
      throw new Error('Club/dossier ' + label + ' mismatch for ' + club.en + ': ' + registryValue + ' != ' + dossierValue);
    }
  }
}

for (const item of [...clubs, ...dossiers]) {
  if (!allowed.has(item.league)) throw new Error('Unexpected league in static data: ' + item.league);
}
const ids = clubs.map(c => Number(c.id));
if (new Set(ids).size !== ids.length) throw new Error('Duplicate internal club IDs');
const providerIds = clubs.map(c => Number((c.crest || '').match(/\/(\d+)\.png/)?.[1] || 0)).filter(Boolean);
if (new Set(providerIds).size !== providerIds.length) throw new Error('Duplicate provider team IDs in static registry');
const registry = readFileSync(resolve(root, 'assets/js/league-registry.js'), 'utf8');
for (const code of ['PL', 'PD', 'SA', 'BL1', 'FL1']) {
  if (!registry.includes("code:'" + code + "'")) throw new Error('Missing live league feed: ' + code);
}
const liveRuntime = readFileSync(resolve(root, 'assets/js/live-runtime.js'), 'utf8');

const liveFunctionPath = resolve(root, 'supabase/functions/live-football/index.ts');
if (!existsSync(liveFunctionPath)) throw new Error('Live football Edge Function source is missing from the repository');
const liveFunction = readFileSync(liveFunctionPath, 'utf8');
if (!liveFunction.includes('"X-Unfold-Lineups": "true"')) throw new Error('Match detail requests must unfold official lineups from the provider');
if (!liveFunction.includes('match-v9:')) throw new Error('Match cache key must be versioned when lineup payload shape changes');
for (const token of ['function renderPitchTeam', 'function matchEvents', 'lf-competition-filter', 'lf-match-search', 'lf-kpi-live', 'lf-lineup-unavailable', 'substitutions', 'bookings']) {
  if (!liveRuntime.includes(token)) throw new Error('Matchday center is missing required feature: ' + token);
}
if (!readFileSync(resolve(root, 'index.html'), 'utf8').includes('assets/js/live-runtime.js?v=27')) {
  throw new Error('Matchday center script cache-bust version was not updated');
}

if (!liveRuntime.includes("const liveStates=['IN_PLAY','PAUSED','LIVE','HALFTIME','EXTRA_TIME','PENALTY_SHOOTOUT','SUSPENDED'];")) throw new Error('Live match status registry is incomplete');
if (!liveRuntime.includes("!liveStates.includes(m.status)&&!finishedStates.includes(m.status)")) throw new Error('Scheduled match filter must exclude every live and finished status');

const clubAppSource = readFileSync(resolve(root, 'assets/js/club-app.js'), 'utf8');
if (!clubAppSource.includes("explicitlyUnverified=/(?:not[- ]?audited|unverified)/i.test(status),hasVerified=/(?:verified|audited)/i.test(status),hasPending=/pending/i.test(status)")) {
  throw new Error('Dossier verification state must distinguish verified, partial, and unverified data');
}
const honoursVerified = status => !/(?:not[- ]?audited|pending|unverified)/i.test(status) && /verified|audited/i.test(status);
if (honoursVerified('not-audited') || honoursVerified('pending-source-audit') || honoursVerified('unverified') || !honoursVerified('major honours verified from official club source')) {
  throw new Error('Honours verification status regression');
}
const accountJs = readFileSync(resolve(root, 'assets/js/account.js'), 'utf8');
const clubApp = readFileSync(resolve(root, 'assets/js/club-app.js'), 'utf8');
for (const [label, source] of [['account favorites', accountJs], ['club favorites', clubApp]]) {
  if (!source.includes("onConflict:'user_id,entity_type,entity_key',ignoreDuplicates:true")) throw new Error(label + ' must use the canonical unique favorite key');
}
const wikipediaFunctionPath = resolve(root, 'supabase/functions/club-wikipedia/index.ts');
if (!existsSync(wikipediaFunctionPath)) throw new Error('Wikipedia club dossier Edge Function source is missing');
const wikipediaFunction = readFileSync(wikipediaFunctionPath, 'utf8');
for (const token of ['Api-User-Agent', 'honoursSection', 'football_cache', 'const CLUBS:', 'wiki:v2:']) {
  if (!wikipediaFunction.includes(token)) throw new Error('Wikipedia integration is missing required behavior: ' + token);
}
const wikiNameKeys = clubs.map(c => String(c.en || '').normalize('NFKC').toLowerCase().replace(/\b(fc|cf|afc|acf|ac|as|ssc|sc|rc|cfc|cde|cda|de|the|club|olympique)\b/g, '').replace(/\d+/g, '').replace(/[^a-z0-9]/g, ''));
if (new Set(wikiNameKeys).size !== wikiNameKeys.length) throw new Error('Wikipedia name-key collisions exist in the active club registry');
const activeClubIds = new Set(clubs.map(c => String(c.id)));
for (const id of activeClubIds) {
  if (!wikipediaFunction.includes('"' + id + '": { enTitle:')) throw new Error('Wikipedia source map is missing active club id: ' + id);
}
if (activeClubIds.size !== 72) throw new Error('Expected 72 active clubs in the archive; found ' + activeClubIds.size);
for (const token of ['WIKIPEDIA_CLUB_KEYS=Object.fromEntries(CLUBS.map', 'loadClubWikipedia(c)', 'clubWikipediaPanel', 'wikiHonoursPanel', 'license']) {
  if (!clubAppSource.includes(token) && !wikipediaFunction.includes(token)) throw new Error('Wikipedia dossier UI integration is missing: ' + token);
}
if (!readFileSync(resolve(root, 'index.html'), 'utf8').includes('assets/js/club-app.js?v=45')) {
  throw new Error('Club dossier script cache-bust version was not updated');
}
const accountHtml = readFileSync(resolve(root, 'account/index.html'), 'utf8');
const adminHtml = readFileSync(resolve(root, 'account/admin/index.html'), 'utf8');
if (!accountHtml.includes('href="/account/admin/"') || accountHtml.includes('../assets/js/admin-panel.js')) throw new Error('Account dashboard must link to the dedicated admin control room');
if (!adminHtml.includes('../../assets/js/admin-control-room.js?v=2') || !adminHtml.includes('../../assets/css/admin-control-room.css?v=2')) throw new Error('Dedicated admin control room assets are not linked');
const adminJs = readFileSync(resolve(root, 'assets/js/admin-control-room.js'), 'utf8');
for (const token of ['user_roles', 'club_dossier_overrides', 'validSources', 'function preview()', 'function exportJson()', 'function renderInsights()', "e.key.toLowerCase()==='k'", 'activityChart', "style.width=percent+'%'"]) {
  if (!adminJs.includes(token)) throw new Error('Admin control room is missing required workflow: ' + token);
}

const rollingMatchRuntime = readFileSync(resolve(root, 'assets/js/live-runtime.js'), 'utf8');
if (!rollingMatchRuntime.includes('const isResultStillVisible=m=>') || !rollingMatchRuntime.includes('return day>=shiftDay(-2)') || !rollingMatchRuntime.includes('data-day') || !rollingMatchRuntime.includes("selectedDay==='upcoming'")) {
  throw new Error('Matchday must retain today and the previous two Tehran calendar days, keep future fixtures, and support date navigation');
}
if (!rollingMatchRuntime.includes('saturdayOffset=(weekday+1)%7')) throw new Error('Matchday day strip must start on Saturday');
const sevenDayFunction = readFileSync(resolve(root, 'supabase/functions/live-football/index.ts'), 'utf8');
if (!sevenDayFunction.includes('now.getTime() - 7 * 24 * 60 * 60 * 1000') || !sevenDayFunction.includes('const pastUrl = new URL(apiUrl.toString())') || !sevenDayFunction.includes('const futureUrl = new URL(apiUrl.toString())') || !sevenDayFunction.includes('Promise.all([')) {
  throw new Error('Live football provider must fetch the seven-day history and future schedule in separate API-safe windows');
}
const wikiFunctionSource = readFileSync(resolve(root, 'supabase/functions/club-wikipedia/index.ts'), 'utf8');
if (!wikiFunctionSource.includes('honoursSections') || !wikiFunctionSource.includes('stale-while-revalidate=43200')) throw new Error('Wikipedia honours extraction or cache policy is missing');
if (!clubAppSource.includes('wikiHonours.map') || !clubAppSource.includes("cache:'force-cache'")) throw new Error('Club trophy museum must render Wikipedia honours and use HTTP cache');
const siteFeatures = readFileSync(resolve(root, 'assets/js/site-features.js'), 'utf8');
for (const token of ['fetchWikiArchiveArticle', 'loadWikipediaForModal', "loadWikipediaForModal('player'", "loadWikipediaForModal('event'", 'CC BY-SA 4.0']) {
  if (!siteFeatures.includes(token)) throw new Error('Wikipedia enrichment missing from legends/timeline: ' + token);
if (!siteFeatures.includes("querySelectorAll('h2,h3,h4,p')") || !sevenDayRuntime.includes('renderDayStrip();load(true)')) throw new Error('Wikipedia section extraction or initial matchday date strip is missing');
}
const siteIndex = readFileSync(resolve(root, 'index.html'), 'utf8');
const featureLoader = readFileSync(resolve(root, 'assets/js/feature-loader.js'), 'utf8');
if (!siteIndex.includes('assets/js/feature-loader.js?v=1') || !featureLoader.includes('assets/js/site-features.js?v=9')) {
  throw new Error('Deferred site feature loader or cache-bust version was not updated');
}


const liveRuntimeSource = readFileSync(resolve(root, 'assets/js/live-runtime.js'), 'utf8');
if (!liveRuntimeSource.includes('lf-form-summary-stats') || !liveRuntimeSource.includes('lf-table-form') || !liveRuntimeSource.includes('lf-standings-v3:') || !liveRuntimeSource.includes('lf-team-form-v2:') || !liveRuntimeSource.includes('function zoneFor') || !liveRuntimeSource.includes('m.score?.fullTime||m.score?.regularTime')) throw new Error('Enhanced recent form, score fallback, standings zones or session cache missing');
const competitionMarkup = readFileSync(resolve(root, 'index.html'), 'utf8');
if (!competitionMarkup.includes('upload.wikimedia.org/wikipedia/commons/b/bf/Pl-logo-light.svg') || !competitionMarkup.includes('lf-comp-logo-wrap') || (competitionMarkup.split('upload.wikimedia.org/wikipedia/commons').length - 1) < 6) throw new Error('High-resolution competition marks missing');


const deferredDossierHtml = readFileSync(resolve(root, 'index.html'), 'utf8');
const deferredDossierClubApp = readFileSync(resolve(root, 'assets/js/club-app.js'), 'utf8');
const deferredDossierFeatures = readFileSync(resolve(root, 'assets/js/site-features.js'), 'utf8');
if (/<script[^>]+src=[\"']assets\/js\/dossier-data\.js/i.test(deferredDossierHtml)) throw new Error('Large dossier data must not be a parser-blocking/deferred initial script');
if (!deferredDossierClubApp.includes('ensureDossierData()') || !deferredDossierClubApp.includes('legends:dossier-data-ready') || !deferredDossierFeatures.includes("addEventListener('legends:dossier-data-ready'")) throw new Error('Deferred dossier loader or refresh hook missing');

console.log(JSON.stringify({ pages, staticClubs: clubs.length, staticDossiers: dossiers.length, leagues: [...allowed], externalizedStylesAndScripts: true }, null, 2));

const predictionSettlementSource = readFileSync(resolve(root, 'supabase/functions/settle-predictions/index.ts'), 'utf8');
const predictionSettlementMigration = readFileSync(resolve(root, 'supabase/migrations/20261214175500_settle_fan_prediction_rewards.sql'), 'utf8');
for (const token of ['api.football-data.org/v4/matches/', 'match?.status !== "FINISHED"', 'settle_fan_prediction', 'SERVICE_ROLE_KEY']) {
  if (!predictionSettlementSource.includes(token)) throw new Error('Secure prediction settlement is missing: ' + token);
}
for (const token of ["auth.role()", "settled_at is null", "credits", "xp_total", "service_role"]) {
  if (!predictionSettlementMigration.includes(token)) throw new Error('Prediction wallet reward migration is missing: ' + token);
}
if (!liveRuntime.includes('const settled=Boolean(saved.settled_at),reward=Number(saved.points||0)')) throw new Error('Prediction cards must display settlement and earned rewards');
if (!liveRuntime.includes("x==='برد'?'ب':x==='باخت'?'ب':'م'")) throw new Error('Recent form loss marker must use the requested Persian label');

const accountPredictionSource = readFileSync(resolve(root, 'assets/js/account.js'), 'utf8');
if (accountPredictionSource.includes("rpc('submit_fan_prediction'")) throw new Error('Account dashboard must be read-only for predictions');
if (!accountPredictionSource.includes('actual_home_goals,actual_away_goals') || !accountPredictionSource.includes('predictionOverview')) throw new Error('Account prediction results/history preview is missing');
const predictionScoreMigration = readFileSync(resolve(root, 'supabase/migrations/20261214182000_prediction_official_scores.sql'), 'utf8');
for (const token of ['actual_home_goals', 'actual_away_goals', 'settled_at = now()']) { if (!predictionScoreMigration.includes(token)) throw new Error('Official prediction score storage is missing: ' + token); }


const rollingMatchRuntime = readFileSync(resolve(root, 'assets/js/live-runtime.js'), 'utf8');
for (const token of ['const isResultStillVisible=m=>', 'day>=shiftDay(-2)', 'Array.from({length:7},(_,i)=>{const date=new Date(todayUtc.getTime()+(i-2)*86400000)', 'if(!userSelectedDay)selectedDay=todayKey()']) {
  if (!rollingMatchRuntime.includes(token)) throw new Error('Rolling two-day match window or centered date strip missing: ' + token);
}
const fullSkinCss = readFileSync(resolve(root, 'assets/css/refresh.css'), 'utf8');
for (const token of ['html[data-fan-skin="skin_violet"]', '--panel:#1b1530', 'html[data-fan-skin] body', 'html[data-fan-skin] .lf-standings-table th', 'html[data-fan-skin] .club-card']) {
  if (!fullSkinCss.includes(token)) throw new Error('Full-site fan skin palette missing: ' + token);
}
if (!readFileSync(resolve(root, 'index.html'), 'utf8').includes('live-runtime.js?v=27') || !readFileSync(resolve(root, 'index.html'), 'utf8').includes('refresh.css?v=2')) throw new Error('Final release cache versions are stale');
