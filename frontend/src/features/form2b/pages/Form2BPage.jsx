import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { fetchForm2B, finalizeForm2B, reopenForm2B, clearForm2B } from "../store/form2bSlice";
import { reopenForm2A } from "../../form2a/store/form2aSlice";
import { fetchCampaigns } from "../../campaigns/store/campaignSlice";
import Form2BSnapshot from "../components/Form2BSnapshot";
import Form2BMobile from "../components/Form2BMobile";
import Form2BFixedTransit from "../components/Form2BFixedTransit";
import Form2BInventory from "../components/Form2BInventory";
import { useTranslation } from "react-i18next";
import ExportExcelButton from "../../../components/shared/ExportExcelButton";
import "../../../i18n/i18n";

const Form2BPage = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const { data, loading } = useSelector((state) => state.form2b);
  const { campaigns = [] } = useSelector((state) => state.campaigns || {});

  const [selectedCampaignId, setSelectedCampaignId] = useState(() => searchParams.get("campaign") || "");
  const [selectedDay, setSelectedDay] = useState(() => (searchParams.get("campaign") ? "1" : ""));
  const [activeTab, setActiveTab] = useState(1);

  useEffect(() => {
    dispatch(fetchCampaigns());
  }, [dispatch]);

  useEffect(() => {
    if (selectedCampaignId && selectedDay) {
      dispatch(fetchForm2B({ campaignId: selectedCampaignId, day: selectedDay }));
    } else {
      dispatch(clearForm2B());
    }
  }, [selectedCampaignId, selectedDay, dispatch]);

  const steps = [t("f2bStepOverview"), t("f2bStepMobile"), t("f2bStepFixedTransit"), t("f2bStepInventory")];
  const isFinalized = data?.status === "Finalized";
  const visibleCampaigns = campaigns.filter((c) => c.status === "Active" || c.status === "Completed");
  const selectedCampaign = campaigns.find((campaign) => campaign._id === selectedCampaignId);
  const isHistorical = selectedCampaign?.status === "Completed";
  const canEdit = selectedCampaign?.status === "Active";

  const handleRefresh = () => {
    if (selectedCampaignId && selectedDay) {
      dispatch(fetchForm2B({ campaignId: selectedCampaignId, day: selectedDay }));
    }
  };

  const handleFinalize = async () => {
    if (window.confirm(t("finalizeForm2bConfirm"))) {
      await dispatch(finalizeForm2B({ campaignId: selectedCampaignId, day: selectedDay }));
    }
  };

  const handleReopen = async () => {
    const reason = window.prompt(t("reopenForm2bReason"));
    if (reason?.trim()) {
      await dispatch(reopenForm2B({ campaignId: selectedCampaignId, day: selectedDay, reason }));
    }
  };

  const handleReopenForm2A = async (areaId) => {
    const reason = window.prompt(t("reopenForm2aReason"));
    if (!areaId || !reason?.trim()) return;

    const result = await dispatch(reopenForm2A({ areaId, day: selectedDay, reason }));
    if (reopenForm2A.fulfilled.match(result)) {
      await dispatch(fetchForm2B({ campaignId: selectedCampaignId, day: selectedDay }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:justify-between md:items-center">
        <h2 className="text-2xl font-bold text-gray-800">
          {t("form2bTitle")}
        </h2>
        <div className="flex flex-wrap items-center justify-end gap-2">
        <ExportExcelButton collectionName="form2b" campaignId={selectedCampaignId} campaignDay={selectedDay} disabled={!selectedCampaignId || !selectedDay} notFoundMessage={t('f2bExportNotFound', { day: selectedDay })} />
        {selectedCampaignId && selectedDay && !isFinalized && canEdit && (
          <button
            onClick={handleRefresh}
            className="min-h-[44px] px-4 py-2 text-sm bg-gray-100 border rounded hover:bg-gray-200 font-medium"
          >
            {t("resyncAicReports")}
          </button>
        )}
        </div>
      </div>

      {/* Campaign & Day Selection Bar */}
      <div className="bg-white p-4 rounded-lg shadow border grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700">{t("campaign")}</label>
          <select
            value={selectedCampaignId}
            onChange={(e) => setSelectedCampaignId(e.target.value)}
            className="mt-1 min-h-[44px] w-full px-3 py-2 border rounded"
          >
            <option value="">{t("selectCampaign")}</option>
            {visibleCampaigns.map((c) => (
              <option key={c._id} value={c._id}>
                {c.campaignName} ({c.status === "Completed" ? "Historical" : c.nameOfSIA})
              </option>
            ))}
          </select>
        </div>

        <div className="w-full">
          <label className="block text-sm font-medium text-gray-700">{t("campaignDay")}</label>
          <select
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value)}
            className="mt-1 min-h-[44px] w-full px-3 py-2 border rounded"
          >
            <option value="">{t("selectDay")}</option>
            {[1, 2, 3, 4, 5, 6, 7].map((day) => <option key={day} value={day}>Day {day}</option>)}
          </select>
        </div>
      </div>

      {loading && (
        <div className="p-8 text-center bg-white rounded shadow border text-blue-600 font-medium">
          {t("aggregatingForm2a")}
        </div>
      )}

      {!loading && data && (
        <div className="bg-white shadow rounded-lg flex flex-col">
          {/* Status Banner */}
          <div
            className={`px-6 py-3 border-b flex justify-between items-center ${
              isFinalized ? "bg-red-50" : "bg-yellow-50"
            }`}
          >
            <div>
              <span className="font-semibold text-gray-800">{t("status")}: {data.status}</span>
              {data.reopenReason && (
                <span className="ml-4 text-xs text-gray-600 italic">
                ({t("lastReopenReason")}: {data.reopenReason})
                </span>
              )}
            </div>
            {isFinalized ? (
              <span className="text-red-700 font-bold">{t("lockedAtUcLevel")}</span>
            ) : (
              <span className="text-yellow-700 text-sm font-medium">
                {t("draftCompilesForm2a")}
              </span>
            )}
          </div>

          <nav className="border-b bg-slate-50 p-4 sm:p-6" aria-label={t("f2bStepNavigation")}>
            <div className="mb-3 flex items-center justify-between gap-2 text-sm font-semibold text-teal-900">
              <span>{t("f2bStepProgress", { current: activeTab, total: steps.length, name: steps[activeTab - 1] })}</span><span>{activeTab * 25}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-teal-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={activeTab * 25} aria-label={t("f2bStepNavigation")}>
              <div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${activeTab * 25}%` }} />
            </div>
            <div className="mt-4 hidden grid-cols-4 gap-2 md:grid">
              {steps.map((step, index) => (
                <button key={step} type="button" onClick={() => setActiveTab(index + 1)} aria-current={activeTab === index + 1 ? "step" : undefined}
                  className={`min-h-[44px] rounded-lg px-3 py-2 text-sm font-semibold ${activeTab === index + 1 ? "bg-teal-600 text-white shadow" : "bg-white text-slate-700 border border-slate-200 hover:bg-teal-50"}`}>
                  <span className="me-2">{index + 1}.</span>{step}
                </button>
              ))}
            </div>
          </nav>

          {/* Tab Panels */}
          <div className="min-w-0 p-3 sm:p-6">
            {activeTab === 1 && <Form2BSnapshot data={data} />}
            {activeTab === 2 && <Form2BMobile data={data} onReopenForm2A={data.status === "Draft" ? handleReopenForm2A : undefined} />}
            {activeTab === 3 && <Form2BFixedTransit data={data} onReopenForm2A={data.status === "Draft" ? handleReopenForm2A : undefined} />}
            {activeTab === 4 && <Form2BInventory data={data} />}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-gray-50 p-4 sm:p-6">
            <button type="button" onClick={() => setActiveTab((step) => step - 1)} disabled={activeTab === 1}
              className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700 disabled:opacity-50">{t("f2bPreviousStep")}</button>
            {activeTab < steps.length ? (
              <button type="button" onClick={() => setActiveTab((step) => step + 1)} className="min-h-[44px] rounded-lg bg-teal-700 px-5 py-2 font-semibold text-white hover:bg-teal-800">{t("f2bNextStep")}</button>
            ) : !canEdit ? (
              <span className="text-sm font-medium text-slate-600">{isHistorical ? "Historical record — read-only" : "Select an active campaign to manage this report"}</span>
            ) : isFinalized ? (
              <button type="button" onClick={handleReopen} className="min-h-[44px] rounded-lg bg-orange-600 px-6 py-2 font-medium text-white hover:bg-orange-700">{t("reopenForm2b")}</button>
            ) : (
              <button type="button" onClick={handleFinalize} disabled={data.reportingSummary?.totalAicsReported === 0}
                className="min-h-[44px] w-full rounded-lg bg-green-600 px-6 py-3 text-lg font-semibold text-white shadow-md hover:bg-green-700 disabled:opacity-50 md:w-auto">{t("verifyFinalizeForm2b")}</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Form2BPage;
