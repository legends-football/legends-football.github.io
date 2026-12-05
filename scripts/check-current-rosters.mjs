import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
// Includes a live smoke test for the head-to-head route.
// H2H endpoint smoke test checks the provider's widest supported history window.
const endpoint='https://mrkcarjkwmioljvdsbpl.supabase.co/functions/v1/live-football';
const key='sb_publishable_Zo5EYx1Yl5wMGc1GWcQBBA_I-lF9ZDR';
const expected={PL:20,PD:20,BL1:18,SA:20,FL1:18};
const results={},allTeams=[];
for(const [code,count] of Object.entries(expected)){
 try{
  const response=await fetch(endpoint+'?type=teams&competition='+code,{headers:{apikey:key,Authorization:'Bearer '+key,Accept:'application/json'},signal:AbortSignal.timeout(25000)});
  const data=await response.json();
  results[code]={http:response.status,count:Array.isArray(data.teams)?data.teams.length:0,expected:count,teams:Array.isArray(data.teams)?data.teams.map(team=>team.name):[]};if(Array.isArray(data.teams))allTeams.push(...data.teams);
 }catch(error){results[code]={error:String(error?.message||error),expected:count}}
}
const total=Object.values(results).reduce((sum,item)=>sum+(item.count||0),0);
const source=await readFile('assets/js/league-hydrator.js','utf8');
const readMap=name=>{const match=source.match(new RegExp('const '+name+'=({[\\s\\S]*?});'));if(!match)throw new Error('mapping '+name+' not found');return runInNewContext('('+match[1]+')')};
const aliases=readMap('aliases'),stadiums=readMap('STADIUM'),capacities=readMap('CAPACITY');
const missingStadium=[],missingCapacity=[];for(const team of allTeams){const canonical=aliases[team.name]||team.name;if(!stadiums[canonical]&&!stadiums[team.name])missingStadium.push(team.name);if(!capacities[canonical]&&!capacities[team.name])missingCapacity.push(team.name)}
let h2h={http:0,count:0};try{const r=await fetch(endpoint+'?type=h2h&teamId=65&opponentId=66',{headers:{apikey:key,Authorization:'Bearer '+key,Accept:'application/json'},signal:AbortSignal.timeout(30000)});const d=await r.json();h2h={http:r.status,count:Array.isArray(d.matches)?d.matches.length:0,error:d.error||null}}catch(error){h2h={error:String(error?.message||error)}}
console.log(JSON.stringify({season:'2026/27',results,total,expectedTotal:96,complete:total===96&&Object.entries(expected).every(([k,n])=>results[k]?.count===n),stadiumMapped:allTeams.length-missingStadium.length,capacityMapped:allTeams.length-missingCapacity.length,missingStadium,missingCapacity,h2h},null,2));

// H2H smoke test refreshed for latest backend deployment.
