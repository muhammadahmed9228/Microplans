const common = 'campaignName district tehsil ucName vaccinatorName currentCampaignTotalHH totalBelow5Years totalHHChildren totalSchoolMadrasaChildren expectedFixedPointChildren expectedTransitPointChildren totalMobileTeams totalFixedTeams totalTransitTeams teamsRequiringSpecialAttention vaccineCarrierRequired vaccineCarrierAvailable vitaminARed vitaminABlue totalVaccineDoses totalTallysheets totalChalkBoxes markers plasticBags pens totalBadgeCards mobileGovtPerson mobileFemaleMember mobileLocalPerson bothAdults vaccineVial dropper totalRefusalChildren totalMadrasas totalMosques totalHighSchools totalSchoolsMadrasasBelow5 unvaccinatedLastCampaign unvaccinatedPastTwoCampaigns totalUnderDoseChildren protectedVaccinationsAfterLast'.split(' ');
const required = {
  ucmp: [...common, ...'uciChargeName uciPhoneNo ucSecretary ucSecretaryPhoneNo totalAICs totalFemaleAICs totalGovtAICs aicsPastTwoCampaigns highAttentionHRMPTotal'.split(' ')],
  amp: [...common, ...'areaName aicName aicPhoneNo aicGender isGovtEmployee migrantMobileChildren'.split(' ')],
};
const ompHeader = 'campaignName teamNo teamLeader.name teamLeader.position teamLeader.cnic teamMember.name teamMember.position teamMember.cnic'.split(' ');
const ompDay = 'villageName placeName communityVaccinationPlace workSequence headOfFirstHouse headOfLastHouse areaCategory totalHouseholds totalSchoolMadrasa totalVaccineDoses totalUnvaccinatedPast totalMigrantMobile vitaminARed vitaminABlue marker chalk dropper plasticBags'.split(' ');
const present = (obj, path) => { const value = path.split('.').reduce((item, key) => item?.[key], obj); return value !== undefined && value !== null && !(typeof value === 'string' && value.trim() === ''); };
export function isSheetComplete(type, data = {}) {
  if (type === 'omp') return ompHeader.every(key => present(data.header, key)) && [0, 1, 2].every(i => ompDay.every(key => present(data.days?.[i], key)) && (present(data.days?.[i], 'totalHouseholdChildren05') || (present(data.days?.[i], 'totalUnder1Year') && present(data.days?.[i], 'total1to5Years'))));
  return Boolean(required[type]?.every(key => present(data, key)));
}
