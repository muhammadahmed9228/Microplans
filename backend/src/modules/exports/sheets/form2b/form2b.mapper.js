import { toNum, sum } from '../../core/fieldUtils.js';
const paths={target:'targetHouseholds',visited:'visitedHouseholds',targetUnder1:'targetUnder1',target1to5:'target1to5',vaccUnder1:'vaccUnder1',vacc1to5:'vacc1to5',recNAUnder1:'recordedMissed.notAvailable.under1',recNA1to5:'recordedMissed.notAvailable.oneToFive',recRUnder1:'recordedMissed.refusal.under1',recR1to5:'recordedMissed.refusal.oneToFive',covNAUnder1:'coveredMissed.notAvailable.under1',covNAUnder5:'coveredMissed.notAvailable.under5',covRUnder1:'coveredMissed.refusal.under1',covR1to5:'coveredMissed.refusal.oneToFive',school:'schoolVaccinated',guest:'guestVaccinated',street:'streetVaccinated',mmpReg:'mmpTotal',mmpVacc:'mmpVaccinated',zeroHouses:'zeroHouses',lockHouses:'lockHouses',vaccinated:'vaccinatedChildren',vRecv:'vaccines.received',vUsed:'vaccines.used',vRet:'vaccines.returned',mkRecv:'markers.received',mkUsed:'markers.used',mkRet:'markers.returned',afp:'afpCases',zeroDose:'zeroDoseRI',vitRedRecv:'vitaminA.received.red',vitBlueRecv:'vitaminA.received.blue',vitRedUsed:'vitaminA.used.red',vitBlueUsed:'vitaminA.used.blue',vitRedRet:'vitaminA.returned.red',vitBlueRet:'vitaminA.returned.blue'};
const get=(obj,path)=>path.split('.').reduce((v,k)=>v?.[k],obj);
const row = source => {
  const r=Object.fromEntries(Object.entries(paths).map(([key,path])=>[key,toNum(get(source,path))]));
  Object.assign(r,{aicId:source.aic ? String(source.aic) : '',aicNo:source.aicNo ?? '',aicName:source.aicName ?? '',areaName:source.areaName ?? ''});
  r.tTotal=Number(source.targetTotalUnder5)>0 ? toNum(source.targetTotalUnder5) : sum(r.targetUnder1,r.target1to5);
  for(const [k,a,b] of [['vaccTotal','vaccUnder1','vacc1to5'],['recNA','recNAUnder1','recNA1to5'],['recR','recRUnder1','recR1to5'],['covNA','covNAUnder1','covNAUnder5'],['covR','covRUnder1','covR1to5']]) r[k]=sum(r[a],r[b]);
  return r;
};
const totals=rows=>Object.fromEntries([...Object.keys(paths),'tTotal','vaccTotal','recNA','recR','covNA','covR'].map(k=>[k,sum(...rows.map(r=>r[k]))]));
const fmt=v=>{if(!v)return '';const d=new Date(v);if(Number.isNaN(d.getTime()))return '';const p=n=>String(n).padStart(2,'0');return `${p(d.getUTCDate())}/${p(d.getUTCMonth()+1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;};
export function mapForm2B(doc={}) {
  const s=doc.snapshot || {}, header=Object.fromEntries('campaignName sia uciName uciNo province district tehsil ucName ucNo'.split(' ').map(k=>[k,s[k] ?? '']));
  const counts=Object.fromEntries('totalAicsReported totalMobileTeams totalFixedTeams totalTransitTeams totalFieldTeamsReported'.split(' ').map(k=>[k,toNum(doc.reportingSummary?.[k])]));
  const mobile=(doc.aicMobilePerformances||[]).map(row), fixed=(doc.aicFixedPerformances||[]).map(row), transit=(doc.aicTransitPerformances||[]).map(row);
  const list=[], byId=new Map(); for(const r of [...mobile,...fixed,...transit]) {const id=r.aicId || `${r.aicNo}|${r.aicName}|${r.areaName}`;if(!byId.has(id)){const entry={...r,fixedRow:null,transitRow:null};byId.set(id,entry);list.push(entry);}}
  for(const [items,key] of [[fixed,'fixedRow'],[transit,'transitRow']]) for(const r of items) byId.get(r.aicId || `${r.aicNo}|${r.aicName}|${r.areaName}`)[key]=r;
  const inv=doc.dailyInventorySummary || {}, inventory={};
  for(const type of ['mobile','fixed','transit']) inventory[type]=Object.fromEntries(['vaccines','markers'].map(kind=>[kind,Object.fromEntries(['received','used','returned'].map(k=>[k,toNum(inv.byTeamType?.[type]?.[kind]?.[k])]))]));
  inventory.total={}; for(const [kind,key] of [['vaccines','grandTotalVaccines'],['markers','grandTotalMarkers']]) inventory.total[kind]=Object.fromEntries(['received','used','returned'].map(k=>[k,inv[key]?.[k] == null ? sum(...['mobile','fixed','transit'].map(t=>inventory[t][kind][k])) : toNum(inv[key][k])]));
  return {...header,...counts,campaignDay:doc.campaignDay ?? '',status:doc.status ?? '',finalizedAt:fmt(doc.finalizedAt),reopenedAt:fmt(doc.reopenedAt),reopenReason:doc.reopenReason ?? '',reopenedByName:doc.reopenedBy?.uciName ?? '',mobile,fixed,transit,aics:list,mobileTotals:totals(mobile),fixedTotals:totals(fixed),transitTotals:totals(transit),inventory};
}
