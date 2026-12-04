const endpoint='https://mrkcarjkwmioljvdsbpl.supabase.co/functions/v1/live-football';
const key='sb_publishable_Zo5EYx1Yl5wMGc1GWcQBBA_I-lF9ZDR';
const expected={PL:20,PD:20,BL1:18,SA:20,FL1:18};
const results={};
for(const [code,count] of Object.entries(expected)){
 try{
  const response=await fetch(endpoint+'?type=teams&competition='+code,{headers:{apikey:key,Authorization:'Bearer '+key,Accept:'application/json'},signal:AbortSignal.timeout(25000)});
  const data=await response.json();
  results[code]={http:response.status,count:Array.isArray(data.teams)?data.teams.length:0,expected:count,teams:Array.isArray(data.teams)?data.teams.map(team=>team.name):[]};
 }catch(error){results[code]={error:String(error?.message||error),expected:count}}
}
const total=Object.values(results).reduce((sum,item)=>sum+(item.count||0),0);
console.log(JSON.stringify({season:'2026/27',results,total,expectedTotal:96,complete:total===96&&Object.entries(expected).every(([k,n])=>results[k]?.count===n)},null,2));
