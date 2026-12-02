import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useForm, FormProvider } from "react-hook-form";
import { fetchAmp, saveAmpDraft, finalizeAmp, clearAmp } from "../store/ampSlice";
import { TabAmpPopulations, TabAmpLogistics, TabAmpSocial } from "../components/AmpFormTabs";
import AmpSnapshot from "../components/AmpSnapshot";
import { useTranslation } from "react-i18next";
import "../../../i18n/i18n";
import ExportExcelButton from "../../../components/shared/ExportExcelButton";

const AmpPage = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { data: ampData, loading } = useSelector((state) => state.amp);
  const context = useSelector((state) => state.context);
  
  const activeAreaId = context.areaId || "";
  const [activeTab, setActiveTab] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [jumpSection, setJumpSection] = useState(null);

  useEffect(() => {
    if (jumpSection == null) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(`amp-section-${jumpSection}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      setJumpSection(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [activeTab, jumpSection]);

  const methods = useForm({
    defaultValues: ampData || {}
  });

  useEffect(() => {
    if (activeAreaId && activeAreaId.length === 24) {
      dispatch(fetchAmp(activeAreaId));
    } else {
      dispatch(clearAmp());
      methods.reset({});
    }
  }, [activeAreaId, dispatch, methods]);

  useEffect(() => {
    if (ampData) {
      methods.reset(ampData);
    }
  }, [ampData, methods]);

  const isFinalized = ampData?.status === "Finalized" || ampData?.status === "Approved";

  const handleSaveDraft = async (data) => {
    if (activeAreaId.length !== 24 || submitting) return;
    setSubmitting(true);
    try {
      await dispatch(saveAmpDraft({ areaId: activeAreaId, data }));
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinalize = async (data) => {
    if (submitting || activeAreaId.length !== 24) return;
    if (window.confirm(t("finalizeAmpConfirm"))) {
      setSubmitting(true);
      // Submit the values currently on screen, including edits since the last Save Draft.
      try {
        const saved = await dispatch(saveAmpDraft({ areaId: activeAreaId, data }));
        if (saveAmpDraft.fulfilled.match(saved)) await dispatch(finalizeAmp(activeAreaId));
      } finally {
        setSubmitting(false);
      }
    }
  };

  const tabs = [
    { label: t("ampSnapshotTab"), component: <AmpSnapshot data={ampData} /> },
    { label: t("ampPopulationsTab"), component: <TabAmpPopulations /> },
    { label: t("ampLogisticsTab"), component: <TabAmpLogistics /> },
    { label: t("ampSocialTab"), component: <TabAmpSocial /> }
  ];
  const reviews = ampData?.sectionReviews || [];
  const lastSubmission = reviews.at(-1)?.submittedAt;
  const latestReviews = Array.from({ length: 13 }, (_, index) => index + 1)
    .map(section => [...reviews].reverse().find(item => item.section === section && item.submittedAt === lastSubmission))
    .filter(Boolean);
  const corrections = latestReviews.filter(review => review.decision === "needsCorrection");
  const correctCount = latestReviews.filter(review => review.decision === "correct").length;
  const goToSection = (section) => {
    setActiveTab(section <= 2 ? 0 : section <= 5 ? 1 : section <= 10 ? 2 : 3);
    setJumpSection(section);
  };

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">{t("areaMicroPlanTitle")}</h2>
          {context.areaName && (
            <p className="text-sm text-gray-500">
              {t("assignedArea")}: <span className="font-semibold text-gray-700">{context.areaName} ({context.areaNo})</span>
            </p>
          )}
        </div>
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap lg:w-auto lg:items-center">
          <ExportExcelButton collectionName="amp" campaignId={typeof ampData?.campaign === 'object' ? ampData.campaign?._id : ampData?.campaign} ampId={ampData?._id} disabled={!ampData?._id || loading || String(ampData?.area?._id || ampData?.area || '') !== activeAreaId} />
          <button type="button" disabled={activeAreaId.length !== 24 || submitting} onClick={() => dispatch(fetchAmp(activeAreaId))} className="rounded border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50">{t("ampRefresh")}</button>
        </div>
      </div>

      {!activeAreaId || activeAreaId.length !== 24 ? (
        <div className="bg-white p-8 text-center rounded-lg shadow border">
          <p className="text-gray-500">{t("validAreaIdHint")}</p>
        </div>
      ) : (
        <div className="bg-white shadow rounded-lg flex flex-col">
          
          <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6 ${ampData?.status === "Approved" ? "bg-green-50 text-green-800" : isFinalized ? "bg-blue-50 text-blue-800" : ampData?.status === "Reopened" ? "bg-amber-50 text-amber-900" : "bg-green-50 text-green-800"}`}>
            <span className="font-semibold">
              {t("status")}: {ampData?.status ? t(`ampStatus${ampData.status}`) : t("noDraftYet")}
            </span>
            {isFinalized && <span className="text-sm font-medium">{t("lockedReadOnly")}</span>}
          </div>

          {ampData?.status === "Reopened" && (
            <div className="border-b border-amber-200 bg-amber-50 px-6 py-4 text-sm text-amber-950" role="status">
              <p className="font-semibold">{t("ampReopenedNotice")}</p>
              <p className="mt-1 whitespace-pre-wrap break-words">{t("ampReopenReason")}: {ampData.reviewHistory?.filter(event => event.action === "Reopened").at(-1)?.reason || "—"}</p>
              <p className="mt-1">{t("ampReopenCount")}: {ampData.reopenCount || 0}</p>
            </div>
          )}
          {ampData?.status === "Reopened" && latestReviews.length > 0 && <details className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm sm:px-6">
            <summary className="cursor-pointer font-semibold text-amber-950">{t("ampFeedbackSummary", { corrections: corrections.length, correct: correctCount })}</summary>
            <div className="mt-3 space-y-2">{latestReviews.map(review => <div key={review.section} className="rounded-lg bg-white p-3">
              <button type="button" onClick={() => goToSection(review.section)} className={`min-h-[44px] rounded-full px-3 py-2 font-semibold ${review.decision === "correct" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                {t("ampSectionReviewLabel", { section: review.section })}: {t(review.decision === "correct" ? "ampSectionCorrect" : "ampSectionCorrection")}
              </button>
              {review.comment && <p className="mt-2 whitespace-pre-wrap break-words">{review.comment}</p>}
            </div>)}</div>
          </details>}

          {ampData?.status === "Approved" && (
            <p className="border-b border-green-200 bg-green-50 px-6 py-3 text-sm font-semibold text-green-900" role="status">{t("ampApprovedNotice")}</p>
          )}

          <FormProvider {...methods}>
            <form onSubmit={methods.handleSubmit(handleSaveDraft)} className="flex flex-col flex-1">
              
              <nav className="border-b bg-slate-50 p-4" aria-label={t("ampStepsLabel")}>
                <div className="mb-2 flex justify-between gap-2 text-sm font-semibold text-slate-800"><span>{t("ampStepProgress", { current: activeTab + 1, total: tabs.length, name: tabs[activeTab].label })}</span><span>{(activeTab + 1) * 25}%</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-emerald-100" role="progressbar" aria-label={t("ampStepsLabel")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={(activeTab + 1) * 25}><div className="h-full bg-emerald-600 transition-all" style={{ width: `${(activeTab + 1) * 25}%` }} /></div>
                <div className="mt-4 hidden grid-cols-4 gap-2 md:grid">{tabs.map((tab, idx) => <button key={tab.label} type="button" onClick={() => setActiveTab(idx)} aria-current={activeTab === idx ? "step" : undefined} className={`min-h-[44px] rounded-lg px-3 py-2 text-sm font-semibold ${activeTab === idx ? "bg-emerald-700 text-white shadow" : "border bg-white text-slate-700 hover:bg-emerald-50"}`}>{idx + 1}. {tab.label}</button>)}</div>
              </nav>

              <div className="min-w-0 p-3 sm:p-6">
                <fieldset disabled={isFinalized}>
                  {tabs[activeTab].component}
                </fieldset>
              </div>

              <div className="flex items-center justify-between gap-3 border-t bg-white p-3 sm:px-6">
                <button type="button" disabled={activeTab === 0} onClick={() => setActiveTab(tab => tab - 1)} className="min-h-[44px] rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-50">{t("ampPreviousStep")}</button>
                <button type="button" disabled={activeTab === tabs.length - 1} onClick={() => setActiveTab(tab => tab + 1)} className="min-h-[44px] rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{t("ampNextStep")}</button>
              </div>
              <div className="sticky bottom-0 z-40 flex gap-2 border-t bg-white p-3 shadow-lg md:static md:justify-end md:gap-4 md:p-6 md:shadow-none">
                <button
                  type="submit"
                  disabled={isFinalized || loading || submitting}
                    className="min-h-[44px] flex-1 rounded bg-green-600 px-3 py-2 text-white hover:bg-green-700 disabled:opacity-50 md:flex-none md:px-6"
                >
                  {loading ? t("saving") : t("saveDraft")}
                </button>
                <button
                  type="button"
                  onClick={methods.handleSubmit(handleFinalize)}
                  disabled={isFinalized || submitting || !ampData?._id}
                    className="min-h-[44px] flex-1 rounded bg-blue-600 px-3 py-2 text-white hover:bg-blue-700 disabled:opacity-50 md:flex-none md:px-6"
                >
                  {t("finalizeLock")}
                </button>
              </div>
            </form>
          </FormProvider>
          {!!ampData?.reviewHistory?.length && (
            <details className="border-t px-6 py-3 text-sm text-gray-700">
              <summary className="cursor-pointer font-semibold">{t("ampReviewHistory")} ({ampData.reviewHistory.length})</summary>
              <ol className="mt-3 space-y-2">
                {ampData.reviewHistory.map((event, index) => <li key={event._id || index} className="rounded border bg-gray-50 p-3">
                  <span className="font-medium">{t(`ampStatus${event.action}`)}</span> · {event.at ? new Date(event.at).toLocaleString() : "—"} · {t("ampReviewedBy")}: {ampData.uciName || String(event.reviewer)}
                  {event.reason && <p className="mt-1 whitespace-pre-wrap break-words">{t("ampReopenReason")}: {event.reason}</p>}
                </li>)}
              </ol>
            </details>
          )}
        </div>
      )}
    </div>
  );
};

export default AmpPage;
