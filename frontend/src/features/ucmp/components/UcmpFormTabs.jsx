import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";

// Tab 1: Sections 1-5 (Admin & Pre-campaign)
export const TabAdminPrep = ({ user, campaign, temporary = false }) => {
  const { t, i18n } = useTranslation();
  const ucmpLabels = i18n.getResourceBundle(i18n.resolvedLanguage, "translation")?.ucmpLabels || {};
  const label = (text) => {
    const temporaryLabels = {
      "Section 4: AIC Stats": "tempAicStats",
      "Total AICs": "tempAicTotal",
      "Female AICs": "tempAicFemale",
      "Govt AICs": "tempAicGovernment",
      "AICs (2+ Campaigns)": "tempAicExperience",
    };
    return temporary && temporaryLabels[text] ? t(temporaryLabels[text]) : ucmpLabels[text] || text;
  };
  const { register } = useFormContext();

  return (
    <div className="space-y-6">
      {!temporary && <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 [&_input]:min-h-11 [&_select]:min-h-11 [&_label]:text-xs [&_label]:font-medium [&_label]:text-slate-600 md:[&_label]:text-sm">
      <h3 className="text-lg font-semibold border-b pb-2">{label("Section 1 & 2: Auto-Populated Information")}<span className="ml-2 rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">{label("Read only")}</span>
      </h3>
      
      {/* Section 1 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 bg-gray-50 p-4 rounded-md border">
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase">SIA</label>
          <div className="mt-1 text-sm text-gray-900">{campaign?.nameOfSIA || "N/A"}</div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase">{label("UCMO Name")}</label>
          <div className="mt-1 text-sm text-gray-900">{user?.uciName || user?.username || "N/A"}</div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase">{label("UCMO Phone No.")}</label>
          <div className="mt-1 text-sm text-gray-900">{user?.phoneNumber || "N/A"}</div>
        </div>
      </div>

      {/* Section 2 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 bg-gray-50 p-4 rounded-md border mt-4">
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase">{label("Campaign Name")}</label>
          <div className="mt-1 text-sm text-gray-900">{campaign?.campaignName || "N/A"}</div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase">{label("District / Agency")}</label>
          <div className="mt-1 text-sm text-gray-900">{user?.district || "N/A"}</div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase">{label("Tehsil / Town")}</label>
          <div className="mt-1 text-sm text-gray-900">{user?.townTehsil || "N/A"}</div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase">{label("UC Name")}</label>
          <div className="mt-1 text-sm text-gray-900">{user?.ucName || "N/A"}</div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase">{label("UC Number")}</label>
          <div className="mt-1 text-sm text-gray-900">{user?.ucNumber || "N/A"}</div>
        </div>
      </div>

      </section>}
      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 [&_input]:min-h-11 [&_select]:min-h-11 [&_label]:text-xs [&_label]:font-medium [&_label]:text-slate-600 md:[&_label]:text-sm">
      <h3 className="text-lg font-semibold border-b pb-2">{label("Section 3: Administration")}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <div>
          <label className="block text-sm text-gray-700">{label("UC Secretary Name")}</label>
          <input
            type="text"
            {...register("ucSecretary")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("UC Secretary Phone")}</label>
          <input
            type="text"
            {...register("ucSecretaryPhoneNo")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Vaccinator Name")}</label>
          <input
            type="text"
            {...register("vaccinatorName")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
      </div>

      </section>
      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 [&_input]:min-h-11 [&_select]:min-h-11 [&_label]:text-xs [&_label]:font-medium [&_label]:text-slate-600 md:[&_label]:text-sm">
      <h3 className="text-lg font-semibold border-b pb-2">{label("Section 4: AIC Stats")}</h3>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
        <div>
          <label className="block text-sm text-gray-700">{label("Total AICs")}</label>
          <input
            type="number"
            {...register("totalAICs")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Female AICs")}</label>
          <input
            type="number"
            {...register("totalFemaleAICs")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Govt AICs")}</label>
          <input
            type="number"
            {...register("totalGovtAICs")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("AICs (2+ Campaigns)")}</label>
          <input
            type="number"
            {...register("aicsPastTwoCampaigns")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
      </div>

      {/* Add Section 5 fields here following the same grid pattern */}
      </section>
    </div>
  );
};

// Tab 2: Sections 6-7 (Populations & Teams)
export const TabPopulationsTeams = ({ temporary = false }) => {
  const { register, watch } = useFormContext();
  const { t, i18n } = useTranslation();
  const ucmpLabels = i18n.getResourceBundle(i18n.resolvedLanguage, "translation")?.ucmpLabels || {};
  const label = (text) => ucmpLabels[text] || text;

  // Dynamic client-side calculation preview (backend remains authoritative[span_1](start_span)[span_1](end_span))
  const d = Number(watch("totalHHChildren")) || 0;
  const e = Number(watch("totalSchoolMadrasaChildren")) || 0;
  const f = Number(watch("expectedFixedPointChildren")) || 0;
  const g = Number(watch("expectedTransitPointChildren")) || 0;
  const h = d + e + f + g;

  return (
    <div className="space-y-6">
      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 [&_input]:min-h-11 [&_select]:min-h-11 [&_label]:text-xs [&_label]:font-medium [&_label]:text-slate-600 md:[&_label]:text-sm">
      <h3 className="text-lg font-semibold border-b pb-2">{label("Section 6: Current Campaign Planning")}</h3>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
        <div>
          <label className="text-sm text-gray-700">{label("a) Total Households")}</label>
          <input
            type="number"
            {...register("currentCampaignTotalHH")}
            className="w-full px-3 py-2 border rounded-md"
          />
        </div>
        {!temporary && <div>
          <label className="text-sm text-gray-700">{label("b) Under 1 Year")}</label>
          <input
            type="number"
            {...register("totalUnder1Year")}
            className="w-full px-3 py-2 border rounded-md"
          />
        </div>}
        <div>
          <label className="text-sm text-gray-700">{label("c) Below 5 Years Children")}</label>
          <input
            type="number"
            {...register("totalBelow5Years")}
            className="w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="text-sm text-gray-700">{label("d) Household Children")}</label>
          <input
            type="number"
            {...register("totalHHChildren")}
            className="w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="text-sm text-gray-700">{label("e) School/Madrasa Children")}</label>
          <input
            type="number"
            {...register("totalSchoolMadrasaChildren")}
            className="w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="text-sm text-gray-700">{label("f) Fixed Point Children")}</label>
          <input
            type="number"
            {...register("expectedFixedPointChildren")}
            className="w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="text-sm text-gray-700">{label("g) Transit Point Children")}</label>
          <input
            type="number"
            {...register("expectedTransitPointChildren")}
            className="w-full px-3 py-2 border rounded-md"
          />
        </div>

        <div className="col-span-full bg-teal-50 p-4 rounded-lg flex flex-wrap justify-between items-center gap-2 border border-teal-200">
          <span className="font-medium text-gray-700">{label("h) Total (d+e+f+g):")}</span>
          <span className="text-lg font-bold text-blue-600">{h}</span>
        </div>
      </div>

      </section>
      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 [&_input]:min-h-11 [&_select]:min-h-11 [&_label]:text-xs [&_label]:font-medium [&_label]:text-slate-600 md:[&_label]:text-sm">
      <h3 className="text-lg font-semibold border-b pb-2">{label("Section 7: Teams & Vaccines Carriers")}</h3>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
        <div>
          <label className="text-sm text-gray-700">{label("Total Mobile Teams")}</label>
          <input
            type="number"
            {...register("totalMobileTeams")}
            className="w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="text-sm text-gray-700">{label("Total Fixed Teams")}</label>
          <input
            type="number"
            {...register("totalFixedTeams")}
            className="w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="text-sm text-gray-700">{label("Total Transit Teams")}</label>
          <input
            type="number"
            {...register("totalTransitTeams")}
            className="w-full px-3 py-2 border rounded-md"
          />
        </div>
        {[["teamsRequiringSpecialAttention", "ucmpSpecialAttentionTeams"], ["vaccineCarrierRequired", "ucmpVaccineCarrierRequired"], ["vaccineCarrierAvailable", "ucmpVaccineCarrierAvailable"]].map(([field, label]) => (
          <div key={field}>
            <label htmlFor={field} className="text-sm text-gray-700">{t(label)}</label>
            <input id={field} type="number" min="0" step="1" {...register(field)} className="w-full px-3 py-2 border rounded-md" />
          </div>
        ))}
      </div>
      </section>
    </div>
  );
};

// Tab 3: TabLogistics (Sec 8-11)
export const TabLogistics = () => {
  const { i18n } = useTranslation();
  const ucmpLabels = i18n.getResourceBundle(i18n.resolvedLanguage, "translation")?.ucmpLabels || {};
  const label = (text) => ucmpLabels[text] || text;
  const { register } = useFormContext();

  return (
    <div className="space-y-6">
      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 [&_input]:min-h-11 [&_select]:min-h-11 [&_label]:text-xs [&_label]:font-medium [&_label]:text-slate-600 md:[&_label]:text-sm">
      <h3 className="text-lg font-semibold border-b pb-2">{label("Section 8: Capsules")}</h3>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
        <div>
          <label className="block text-sm text-gray-700">{label("Vitamin A Red Capsules")}</label>
          <input
            type="number"
            {...register("vitaminARed")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Vitamin A Blue Capsules")}</label>
          <input
            type="number"
            {...register("vitaminABlue")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
      </div>

      </section>
      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 [&_input]:min-h-11 [&_select]:min-h-11 [&_label]:text-xs [&_label]:font-medium [&_label]:text-slate-600 md:[&_label]:text-sm">
      <h3 className="text-lg font-semibold border-b pb-2">{label("Section 9: Vaccines & Logistics")}</h3>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
        <div>
          <label className="block text-sm text-gray-700">{label("Total Vaccine Doses")}</label>
          <input
            type="number"
            {...register("totalVaccineDoses")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Total Tallysheets")}</label>
          <input
            type="number"
            {...register("totalTallysheets")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Total Chalk Boxes")}</label>
          <input
            type="number"
            {...register("totalChalkBoxes")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Markers")}</label>
          <input
            type="number"
            {...register("markers")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Plastic Bags")}</label>
          <input
            type="number"
            {...register("plasticBags")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Pens")}</label>
          <input
            type="number"
            {...register("pens")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Total Badge Cards (DDM)")}</label>
          <input
            type="number"
            {...register("totalBadgeCards")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
      </div>

      </section>
      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 [&_input]:min-h-11 [&_select]:min-h-11 [&_label]:text-xs [&_label]:font-medium [&_label]:text-slate-600 md:[&_label]:text-sm">
      <h3 className="text-lg font-semibold border-b pb-2">{label("Section 10: Mobile Teams Attributes")}</h3>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
        <div>
          <label className="block text-sm text-gray-700">{label("How many Teams with a Govt Person")}</label>
          <input
            type="number"
            {...register("mobileGovtPerson")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("How many Teams with a Female Member")}</label>
          <input
            type="number"
            {...register("mobileFemaleMember")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("How many Teams with a Local Person")}</label>
          <input
            type="number"
            {...register("mobileLocalPerson")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("How many High Attention (HRMP) Total")}</label>
          <input
            type="number"
            {...register("highAttentionHRMPTotal")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Both Members Adult?")}</label>
          <select
            {...register("bothAdults")}
            className="mt-1 w-full px-3 py-2 border rounded-md bg-white"
          >
            <option value="">{label("Select")}</option>
            <option value="true">{label("Yes")}</option>
            <option value="false">{label("No")}</option>
          </select>
        </div>
      </div>

      </section>
      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 [&_input]:min-h-11 [&_select]:min-h-11 [&_label]:text-xs [&_label]:font-medium [&_label]:text-slate-600 md:[&_label]:text-sm">
      <h3 className="text-lg font-semibold border-b pb-2">{label("Section 11: Vials")}</h3>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
        <div>
          <label className="block text-sm text-gray-700">{label("Vaccine Vial")}</label>
          <input
            type="number"
            {...register("vaccineVial")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Dropper")}</label>
          <input
            type="number"
            {...register("dropper")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
      </div>
      </section>
    </div>
  );
};

// Tab 4: TabSocial (Sec 12-14)
export const TabSocial = () => {
  const { i18n } = useTranslation();
  const ucmpLabels = i18n.getResourceBundle(i18n.resolvedLanguage, "translation")?.ucmpLabels || {};
  const label = (text) => ucmpLabels[text] || text;
  const { register } = useFormContext();

  return (
    <div className="space-y-6">
      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 [&_input]:min-h-11 [&_select]:min-h-11 [&_label]:text-xs [&_label]:font-medium [&_label]:text-slate-600 md:[&_label]:text-sm">
      <h3 className="text-lg font-semibold border-b pb-2">{label("Section 12: Social Mobilization")}</h3>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
        <div>
          <label className="block text-sm text-gray-700">{label("Total Refusal Houses Children")}</label>
          <input
            type="number"
            {...register("totalRefusalChildren")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Total Madrasas")}</label>
          <input
            type="number"
            {...register("totalMadrasas")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Total Mosques")}</label>
          <input
            type="number"
            {...register("totalMosques")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Total High/Higher Secondary Schools")}</label>
          <input
            type="number"
            {...register("totalHighSchools")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Total how many Schools/Madrasas in which under 5 years children studying.")}</label>
          <input
            type="number"
            {...register("totalSchoolsMadrasasBelow5")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
      </div>

      </section>
      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 [&_input]:min-h-11 [&_select]:min-h-11 [&_label]:text-xs [&_label]:font-medium [&_label]:text-slate-600 md:[&_label]:text-sm">
      <h3 className="text-lg font-semibold border-b pb-2">{label("Section 13: Left in Past Campaign")}</h3>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
        <div>
          <label className="block text-sm text-gray-700">{label("Total how many Unvaccinated Children left in Last Campaign")}</label>
          <input
            type="number"
            {...register("unvaccinatedLastCampaign")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("Total how many Unvaccinated Children left from past 2+ Campaign")}</label>
          <input
            type="number"
            {...register("unvaccinatedPastTwoCampaigns")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
      </div>

      </section>
      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 [&_input]:min-h-11 [&_select]:min-h-11 [&_label]:text-xs [&_label]:font-medium [&_label]:text-slate-600 md:[&_label]:text-sm">
      <h3 className="text-lg font-semibold border-b pb-2">{label("Section 14: Under-dose Records")}</h3>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
        <div>
          <label className="block text-sm text-gray-700">{label("Total Under-dose Children")}</label>
          <input
            type="number"
            {...register("totalUnderDoseChildren")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-700">{label("How many zero-dose children were vaccinated after the last campaign?")}</label>
          <input
            type="number"
            {...register("protectedVaccinationsAfterLast")}
            className="mt-1 w-full px-3 py-2 border rounded-md"
          />
        </div>
      </div>
      </section>
    </div>
  );
};
