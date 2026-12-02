import { toNum, sum } from '../../core/fieldUtils.js';

const paths = {
  target:'targetHouseholds',visited:'visitedHouseholds',ompUnder1:'ompChildrenUnder1',omp1to5:'ompChildren1to5',vaccUnder1:'vaccUnder1',vacc1to5:'vacc1to5',
  recNAUnder1:'recordedMissed.notAvailable.under1',recNA1to5:'recordedMissed.notAvailable.oneToFive',recRUnder1:'recordedMissed.refusal.under1',recR1to5:'recordedMissed.refusal.oneToFive',
  covNAUnder1:'coveredMissed.notAvailable.under1',covNAUnder5:'coveredMissed.notAvailable.under5',covRUnder1:'coveredMissed.refusal.under1',covR1to5:'coveredMissed.refusal.oneToFive',
  school:'schoolVaccinated',guest:'guestVaccinated',street:'streetVaccinated',mmpReg:'mmpTotal',mmpVacc:'mmpVaccinated',zeroHouses:'zeroHouses',lockHouses:'lockHouses',vaccinated:'vaccinatedChildren',
  vRecv:'vaccines.received',vUsed:'vaccines.used',vRet:'vaccines.returned',mkRecv:'markers.received',mkUsed:'markers.used',mkRet:'markers.returned',afp:'afpCases',zeroDose:'zeroDoseRI',
  vitRedRecv:'vitaminA.received.red',vitBlueRecv:'vitaminA.received.blue',vitRedUsed:'vitaminA.used.red',vitBlueUsed:'vitaminA.used.blue',vitRedRet:'vitaminA.returned.red',vitBlueRet:'vitaminA.returned.blue'
};
const get = (obj,path) => path.split('.').reduce((o,k)=>o?.[k],obj);
const fields = Object.keys(paths);
const sort = rows => [...(rows || [])].sort((a,b)=>String(a.teamNo ?? '').localeCompare(String(b.teamNo ?? ''),undefined,{numeric:true}));
const mapRow = (row,type) => {
  const out = Object.fromEntries(Object.entries(paths).map(([key,path])=>[key,toNum(get(row,path))]));
  Object.assign(out,{teamNo:row.teamNo ?? '',members:row.leaderName || row.memberName ? `${row.leaderName || ''} / ${row.memberName || ''}` : '',typeLabel:type ? `${type} ${row.teamNo ?? ''}` : ''});
  for(const [key,a,b] of [['ompTotal','ompUnder1','omp1to5'],['vaccTotal','vaccUnder1','vacc1to5'],['recNA','recNAUnder1','recNA1to5'],['recR','recRUnder1','recR1to5'],['covNA','covNAUnder1','covNAUnder5'],['covR','covRUnder1','covR1to5']]) out[key]=sum(out[a],out[b]);
  return out;
};
const totals = rows => Object.fromEntries([...fields,'ompTotal','vaccTotal','recNA','recR','covNA','covR'].map(key=>[key,sum(...rows.map(row=>row[key]))]));
const date = value => { if(!value) return ''; const d=new Date(value); if(Number.isNaN(d.getTime())) return ''; const p=n=>String(n).padStart(2,'0'); return `${p(d.getUTCDate())}/${p(d.getUTCMonth()+1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`; };

export function mapForm2A(doc = {}) {
  const snapshot=doc.snapshot || {};
  const header=Object.fromEntries('province district tehsil ucName ucNo areaName areaNo aicName aicNo sia campaignName uciName uciNo'.split(' ').map(key=>[key,snapshot[key] ?? '']));
  const mobile=sort(doc.mobilePerformances).map(row=>mapRow(row));
  const fixed=sort(doc.fixedPerformances).map(row=>mapRow(row,'Fixed'));
  const transit=sort(doc.transitPerformances).map(row=>mapRow(row,'Transit'));
  const inventory={};
  for(const kind of ['vaccines','markers']) {
    inventory[kind]={}; const source=doc.collectiveInventory?.[kind] || {};
    for(const team of ['mobile','fixed','transit']) inventory[kind][team]=Object.fromEntries(['received','used','returned'].map(key=>[key,toNum(source[team]?.[key])]));
    const daily=source.dailyTotal;
    const computed=Object.fromEntries(['received','used','returned'].map(key=>[key,sum(...['mobile','fixed','transit'].map(team=>inventory[kind][team][key]))]));
    const zeroDefault=!daily || (['received','used','returned'].every(key=>!Number(daily[key])) && Object.values(computed).some(value=>value !== '' && value !== 0));
    inventory[kind].dailyTotal=zeroDefault ? computed : Object.fromEntries(['received','used','returned'].map(key=>[key,toNum(daily[key])]));
  }
  const count=doc.teamCounts || {};
  const totalMobile=toNum(count.totalMobile),totalFixed=toNum(count.totalFixed),totalTransit=toNum(count.totalTransit);
  return {...header,campaignDay:doc.campaignDay ?? '',aicPhone:doc.aic?.phoneNumber ?? '',status:doc.status ?? '',finalizedAt:date(doc.finalizedAt),reopenedAt:date(doc.reopenedAt),reopenReason:doc.reopenReason ?? '',reopenedByName:doc.reopenedBy?.uciName ?? '',totalMobile,totalFixed,totalTransit,teamsReported:sum(totalMobile,totalFixed,totalTransit),mobile,fixed,transit,mobileTotals:totals(mobile),ftTotals:totals([...fixed,...transit]),inventory};
}
