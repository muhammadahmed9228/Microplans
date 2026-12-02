import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useForm, FormProvider } from "react-hook-form";
import { fetchCampaigns } from "../../campaigns/store/campaignSlice";
import { fetchUcmp, saveUcmpDraft, finalizeUcmp, clearUcmp } from "../store/ucmpSlice";
import { TabAdminPrep, TabPopulationsTeams, TabLogistics, TabSocial } from "../components/UcmpFormTabs";
import ExportExcelButton from "../../../components/shared/ExportExcelButton";
import "../../../i18n/i18n";
import { useTranslation } from "react-i18next";

const UcmpPage = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { campaigns } = useSelector((state) => state.campaigns);
  const { data: ucmpData, loading } = useSelector((state) => state.ucmp);
  
  const [selectedCampaignId, setSelectedCampaignId] = useState("");
  const [activeTab, setActiveTab] = useState(0);

  const methods = useForm({
    defaultValues: ucmpData || {}
  });

  useEffect(() => {
    dispatch(fetchCampaigns());
  }, [dispatch]);

  // Load UCMP data when campaign changes
  useEffect(() => {
    if (selectedCampaignId) {
      dispatch(fetchUcmp(selectedCampaignId));
    } else {
      dispatch(clearUcmp());
      methods.reset({});
    }
  }, [selectedCampaignId, dispatch, methods]);

  // Reset form when UCMP data is fetched from server
  useEffect(() => {
    if (ucmpData) {
      methods.reset(ucmpData);
    }
  }, [ucmpData, methods]);

  const { user } = useSelector((state) => state.auth);

  const selectedCampaign = campaigns.find(c => c._id === selectedCampaignId);
  const isFinalized = ucmpData?.status === "Finalized";
  const isPlanningPhase = selectedCampaign?.status === "Planning";

  const handleSaveDraft = async (data) => {
    if (!selectedCampaignId) return;
    await dispatch(saveUcmpDraft({ campaignId: selectedCampaignId, data }));
  };

  const handleFinalize = async () => {
    if (window.confirm(t("finalizeUcmpConfirm"))) {
      await dispatch(finalizeUcmp(selectedCampaignId));
    }
  };

  const tabs = [
    { label: t("ucmpAdminTab"), component: <TabAdminPrep user={user} campaign={selectedCampaign} /> },
    { label: t("ucmpPopulationTab"), component: <TabPopulationsTeams /> },
    { label: t("ucmpLogisticsTab"), component: <TabLogistics /> },
    { label: t("ucmpSocialTab"), component: <TabSocial /> }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-800">{t("unionCouncilMicroPlan")}</h2>
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center md:w-auto">
          <select
            value={selectedCampaignId}
            onChange={(e) => setSelectedCampaignId(e.target.value)}
            className="block min-h-11 w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm sm:w-64"
          >
          <option value="">{t("selectCampaign")}</option>
            {campaigns.map((camp) => (
              <option key={camp._id} value={camp._id}>{camp.campaignName}</option>
            ))}
          </select>
          <ExportExcelButton collectionName="ucmp" campaignId={selectedCampaignId} disabled={!ucmpData || loading} />
        </div>
      </div>

      {!selectedCampaignId ? (
        <div className="bg-white p-8 text-center rounded-lg shadow border"><p className="text-gray-500">{t("selectCampaignUcmpHint")}</p></div>
      ) : (
        <div className="flex min-w-0 flex-col rounded-xl bg-white shadow">
          
          {/* Status Banner */}
          <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6 ${isFinalized ? "bg-green-50 text-green-800" : "bg-blue-50 text-blue-800"}`}>
            <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold shadow-sm">
              {t("status")}: {ucmpData?.status || t("noDraftYet")}
            </span>
            {isFinalized && <span className="text-sm font-medium">{t("lockedReadOnly")}</span>}
          </div>

          {/* Form Provider Wraps the entire multi-tab structure[span_3](start_span)[span_3](end_span) */}
          <FormProvider {...methods}>
            <form onSubmit={methods.handleSubmit(handleSaveDraft)} className="flex flex-col flex-1">
              
              {/* Tab Navigation */}
              <div className="border-b bg-slate-50 p-4 sm:p-6">
                <div className="flex flex-wrap justify-between gap-2 text-sm font-semibold text-slate-700"><span>{t("ucmpStepProgress", { step: activeTab + 1, total: tabs.length })}<span className="md:hidden">: {tabs[activeTab].label}</span></span><span>{Math.round((activeTab + 1) / tabs.length * 100)}%</span></div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-label={t("ucmpProgress")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((activeTab + 1) / tabs.length * 100)}><div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${(activeTab + 1) / tabs.length * 100}%` }} /></div>
                <div className="mt-4 hidden grid-cols-4 gap-2 md:grid">{tabs.map((tab, idx) => <button key={idx} type="button" onClick={() => setActiveTab(idx)} aria-current={activeTab === idx ? "step" : undefined} className={`flex min-h-11 min-w-0 items-center gap-2 rounded-lg border px-2 py-2 text-start text-xs sm:text-sm ${activeTab === idx ? "border-teal-600 bg-teal-50 font-semibold text-teal-900" : "border-slate-200 bg-white text-slate-600"}`}><span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${idx <= activeTab ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-600"}`}>{idx + 1}</span><span className="break-words">{tab.label}</span></button>)}</div>
              </div>

              {/* Active Tab Content */}
              <div className="min-w-0 bg-slate-50/50 p-3 sm:p-6">
                {/* Wrap content in a disabled fieldset if finalized or campaign not in planning[span_4](start_span)[span_4](end_span) */}
                <fieldset className="min-w-0" disabled={isFinalized || !isPlanningPhase}>
                  {tabs[activeTab].component}
                </fieldset>
              </div>

              {/* Action Buttons */}
              <div className="sticky bottom-0 z-40 flex flex-col gap-2 border-t bg-white p-3 shadow-lg md:static md:gap-4 md:bg-gray-50 md:p-6 md:shadow-none">
                {!isPlanningPhase && !isFinalized && <span className="text-sm text-gray-500">{t("planningPhaseRequired")}</span>}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2"><button type="button" onClick={() => setActiveTab(current => current - 1)} disabled={activeTab === 0} className="min-h-11 rounded border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-40">{t("ucmpBack")}</button><button type="button" onClick={() => setActiveTab(current => current + 1)} disabled={activeTab === tabs.length - 1} className="hidden min-h-11 rounded bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40 md:inline-flex">{t("ucmpNextStep")}</button></div>
                  <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
                  <button
                    type="submit"
                    disabled={isFinalized || loading || !isPlanningPhase}
                    className="min-h-11 rounded border border-blue-500 px-3 py-2 text-xs font-semibold text-white-700 hover:bg-blue-550 disabled:opacity-50 md:bg-blue-600 md:px-6 md:text-sm md:text-white md:hover:bg-blue-700"
                  >
                    {loading ? t("saving") : t("saveDraft")}
                  </button>
                  {activeTab < tabs.length - 1 && <button type="button" onClick={() => setActiveTab(current => current + 1)} className="min-h-11 rounded bg-teal-700 px-4 py-2 text-sm font-semibold text-white md:hidden">{t("ucmpNextStep")}</button>}
                  <button
                    type="button"
                    onClick={methods.handleSubmit(handleFinalize)}
                    disabled={isFinalized || !ucmpData?._id || !isPlanningPhase}
                    className={`${activeTab === tabs.length - 1 ? "inline-flex" : "hidden md:inline-flex"} min-h-11 items-center rounded bg-green-600 px-3 py-2 text-sm text-white hover:bg-green-700 disabled:opacity-50 md:px-6`}
                  >
                    {t("ucmpSubmitFinalize")}
                  </button>
                  </div>
                </div>
              </div>

            </form>
          </FormProvider>
        </div>
      )}
    </div>
  );
};

export default UcmpPage;
