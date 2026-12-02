import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { fetchCampaigns } from "../../campaigns/store/campaignSlice";
import { ampService } from "../services/amp.service";
import AmpSnapshot from "../components/AmpSnapshot";
import { TabAmpPopulations, TabAmpLogistics, TabAmpSocial } from "../components/AmpFormTabs";
import Modal from "../../../components/shared/Modal";
import "../../../i18n/i18n";

const formatDate = date => date ? new Date(date).toLocaleString() : "—";
const statusColor = status => status === "Approved" ? "bg-green-100 text-green-800" : status === "Reopened" ? "bg-amber-100 text-amber-900" : status === "Finalized" ? "bg-blue-100 text-blue-800" : "bg-slate-100 text-slate-700";

const SectionReview = ({ section, title, previous, disabled, save }) => {
  const { t } = useTranslation();
  const [decision, setDecision] = useState(previous?.decision || "");
  const [comment, setComment] = useState(previous?.comment || "");
  return <div className="mb-3 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
    <h3 className="min-w-0 font-semibold text-slate-900">{title}</h3>
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("ampSectionReviewLabel", { section })}>
      <label className={`flex min-h-11 cursor-pointer items-center gap-1 rounded-full border px-3 text-xs ${decision === "correct" ? "border-green-600 bg-green-100 text-green-800" : "border-slate-300 bg-white"}`}><input type="radio" name={`section-review-${section}`} checked={decision === "correct"} disabled={disabled} onChange={() => { setDecision("correct"); setComment(""); }} /> ✓ {t("ampSectionCorrect")}</label>
      <label className={`flex min-h-11 cursor-pointer items-center gap-1 rounded-full border px-3 text-xs ${decision === "needsCorrection" ? "border-amber-600 bg-amber-100 text-amber-900" : "border-slate-300 bg-white"}`}><input type="radio" name={`section-review-${section}`} checked={decision === "needsCorrection"} disabled={disabled} onChange={() => setDecision("needsCorrection")} /> ✕ {t("ampSectionCorrection")}</label>
      <button type="button" disabled={disabled || !decision || (decision === "needsCorrection" && !comment.trim())} onClick={() => save(section, decision, comment)} className="min-h-11 rounded bg-teal-700 px-3 py-2 text-white disabled:opacity-50">{t("save", { defaultValue: "Save" })}</button>
    </div>
    </div>
    {decision === "needsCorrection" && <label className="mt-2 block">{t("ampSectionComment")}
      <textarea value={comment} onChange={event => setComment(event.target.value)} disabled={disabled || decision !== "needsCorrection"} maxLength={500} rows={2} className="mt-1 block w-full rounded border p-2 disabled:bg-gray-100" />
    </label>}
  </div>;
};

const AmpReviewPage = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { campaigns } = useSelector(state => state.campaigns);
  const [campaignId, setCampaignId] = useState("");
  const [rows, setRows] = useState([]);
  const [areaId, setAreaId] = useState("");
  const [amp, setAmp] = useState(null);
  const [loadingRows, setLoadingRows] = useState(false);
  const [loadingAmp, setLoadingAmp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState("");
  const [reopenOpen, setReopenOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const methods = useForm();

  useEffect(() => { dispatch(fetchCampaigns()); }, [dispatch]);

  useEffect(() => {
    let current = true;
    if (!campaignId) return undefined;
    const load = async () => {
      setLoadingRows(true);
      try {
        const response = await ampService.getReviewList(campaignId);
        if (current) setRows(response.data);
      } catch (error) {
        if (current) toast.error(error.response?.data?.message || t("ampReviewLoadError"));
      } finally {
        if (current) setLoadingRows(false);
      }
    };
    load();
    return () => { current = false; };
  }, [campaignId, refreshKey, t]);

  useEffect(() => {
    let current = true;
    if (!areaId) return undefined;
    const load = async () => {
      setLoadingAmp(true);
      try {
        const response = await ampService.getReview(areaId);
        if (current) setAmp(response.data);
      } catch (error) {
        if (current) {
          setAreaId("");
          setAmp(null);
          setReopenOpen(false);
          setReason("");
          toast.error(error.response?.data?.message || t("ampReviewLoadError"));
        }
      } finally {
        if (current) setLoadingAmp(false);
      }
    };
    load();
    return () => { current = false; };
  }, [areaId, refreshKey, t]);

  useEffect(() => { methods.reset(amp || {}); }, [amp, methods]);

  const changeCampaign = event => {
    setCampaignId(event.target.value);
    setRows([]);
    setAreaId("");
    setAmp(null);
    setLoadingAmp(false);
    setTab(0);
  };

  const toggleArea = selectedAreaId => {
    if (busy) return;
    if (areaId === selectedAreaId) {
      setAreaId("");
      setAmp(null);
      setLoadingAmp(false);
      setReopenOpen(false);
      setReason("");
      setTab(0);
    } else {
      setAreaId(selectedAreaId);
      setAmp(null);
      setLoadingAmp(true);
      setTab(0);
    }
  };

  const review = async action => {
    if (!amp || busy) return;
    const trimmed = reason.trim();
    if (action === "reopen" && !trimmed) {
      toast.error(t("ampReasonRequired"));
      return;
    }
    setBusy(true);
    try {
      const response = action === "approve"
        ? await ampService.approveAMP(areaId)
        : await ampService.reopenAMP(areaId, trimmed);
      setAmp(response.data);
      setRows(current => current.map(row => row.area._id === areaId
        ? { ...row, amp: { ...row.amp, status: response.data.status, reopenCount: response.data.reopenCount, approvedAt: response.data.approvedAt } }
        : row));
      setReopenOpen(false);
      setReason("");
      toast.success(action === "approve" ? t("ampApprovedNotice") : t("ampReopenedNotice"));
    } catch (error) {
      toast.error(error.response?.data?.message || t("ampReviewError"));
      // A competing review may have changed the state; refresh before another action.
      setRefreshKey(key => key + 1);
    } finally {
      setBusy(false);
    }
  };

  const saveSection = async (section, decision, comment) => {
    if (!amp || busy) return;
    setBusy(true);
    try {
      const response = await ampService.reviewSection(areaId, { section, decision, comment: decision === "correct" ? "" : comment, version: amp.__v });
      setAmp(response.data);
      toast.success(t("ampSectionSaved"));
    } catch (error) {
      toast.error(error.response?.data?.message || t("ampReviewError"));
      setRefreshKey(key => key + 1);
    } finally { setBusy(false); }
  };

  const selectedCampaign = campaigns.find(campaign => campaign._id === campaignId);
  const selectedRow = rows.find(row => row.area._id === areaId);
  const assignmentMatches = selectedRow?.aic?._id && String(selectedRow.aic._id) === String(amp?.aic);
  const canReview = amp?.status === "Finalized" && selectedCampaign?.status === "Planning" && assignmentMatches;
  const renderReview = (section, title) => {
    const previous = [...(amp?.sectionReviews || [])].reverse().find(item => item.section === section && item.submittedAt === amp.finalizedAt);
    return <SectionReview key={`${section}-${amp?.__v}`} section={section} title={title} previous={previous} disabled={!canReview || busy} save={saveSection} />;
  };
  const tabs = [
    { name: t("ampSnapshotTab"), content: <AmpSnapshot data={amp} renderReview={renderReview} /> },
    { name: t("ampPopulationsTab"), content: <TabAmpPopulations readOnly renderReview={renderReview} /> },
    { name: t("ampLogisticsTab"), content: <TabAmpLogistics readOnly renderReview={renderReview} /> },
    { name: t("ampSocialTab"), content: <TabAmpSocial readOnly renderReview={renderReview} /> }
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-lg border bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-bold text-gray-800">{t("ampReviewTitle")}</h2>
        <p className="mt-1 text-sm text-gray-600">{t("ampReviewIntro")}</p>
        <label htmlFor="amp-review-campaign" className="mt-4 block text-sm font-medium text-gray-700">{t("selectCampaign")}</label>
        <div className="flex flex-wrap items-center gap-3">
          <select id="amp-review-campaign" value={campaignId} onChange={changeCampaign} disabled={busy} className="mt-1 w-full max-w-sm rounded-md border border-gray-300 bg-white px-3 py-2 text-sm disabled:opacity-50">
            <option value="">{t("chooseCampaign")}</option>
            {campaigns.map(campaign => <option key={campaign._id} value={campaign._id}>{campaign.campaignName} ({campaign.status})</option>)}
          </select>
          <button type="button" disabled={!campaignId || busy} onClick={() => setRefreshKey(key => key + 1)} className="rounded border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50">{t("ampRefresh")}</button>
        </div>
      </div>

      {campaignId && (
        <><div className="space-y-3 md:hidden">{rows.map(row => <article key={row.area._id} className="rounded-lg border bg-white p-4 shadow-sm">
          <h3 className="font-semibold text-slate-900">{row.area.areaName} ({row.area.areaNo})</h3>
          <p className="mt-2 text-sm text-slate-600">{t("assignedAic")}: {row.aic?.aicName || "—"}</p>
          <p className="mt-2"><span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusColor(row.amp?.status)}`}>{row.amp ? t(`ampStatus${row.amp.status}`) : t("noDraftYet")}</span></p>
          <p className="mt-2 text-sm text-slate-600">{t("ampReopenCount")}: {row.amp?.reopenCount || 0}</p>
          <button type="button" disabled={!row.amp || busy} onClick={() => toggleArea(row.area._id)} aria-expanded={areaId === row.area._id} aria-controls={areaId === row.area._id ? "amp-review-detail" : undefined} className="mt-3 min-h-11 rounded border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-800 disabled:opacity-40">{areaId === row.area._id ? t("hide") : `${t("view")} AMP`}</button>
        </article>)}{!loadingRows && rows.length === 0 && <p className="rounded border bg-white p-4 text-sm text-gray-500">{t("ampNoAreas")}</p>}{loadingRows && <p className="p-4 text-sm text-gray-500">{t("loadingAreas")}</p>}</div>
        <div className="hidden overflow-x-auto rounded-lg border bg-white shadow-sm md:block">
          <table className="min-w-[720px] w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-600"><tr>
              <th className="px-4 py-3">{t("areaNo")}</th><th className="px-4 py-3">{t("areaName")}</th>
              <th className="px-4 py-3">{t("assignedAic")}</th><th className="px-4 py-3">{t("status")}</th>
              <th className="px-4 py-3">{t("ampReopenCount")}</th><th className="px-4 py-3">{t("actions")}</th>
            </tr></thead>
            <tbody className="divide-y">
              {rows.map(row => <tr key={row.area._id}>
                <td className="px-4 py-3">{row.area.areaNo}</td><td className="px-4 py-3">{row.area.areaName}</td>
                <td className="px-4 py-3">{row.aic?.aicName || "—"}</td>
                <td className="px-4 py-3"><span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusColor(row.amp?.status)}`}>{row.amp ? t(`ampStatus${row.amp.status}`) : t("noDraftYet")}</span></td>
                <td className="px-4 py-3">{row.amp?.reopenCount || 0}</td>
                <td className="px-4 py-3"><button type="button" disabled={!row.amp || busy} onClick={() => toggleArea(row.area._id)} aria-expanded={areaId === row.area._id} aria-controls={areaId === row.area._id ? "amp-review-detail" : undefined} className="font-medium text-blue-700 hover:underline disabled:text-gray-400 disabled:no-underline">{areaId === row.area._id ? t("hide") : t("view")}</button></td>
              </tr>)}
              {!loadingRows && rows.length === 0 && <tr><td colSpan="6" className="px-4 py-8 text-center text-gray-500">{t("ampNoAreas")}</td></tr>}
            </tbody>
          </table>
          {loadingRows && <p className="p-4 text-sm text-gray-500">{t("loadingAreas")}</p>}
        </div></>
      )}

      {areaId && <div id="amp-review-detail">
      {loadingAmp && <p className="text-gray-600" role="status">{t("ampReviewLoading")}</p>}
      {amp && !loadingAmp && (
        <section className="rounded-lg border bg-white shadow-sm" aria-label={t("ampReviewDetails")}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
            <div><h3 className="text-lg font-semibold text-gray-900">{selectedRow?.area.areaName || amp.areaName} ({amp.areaNo})</h3>
              <p className="text-sm text-gray-600">{amp.aicName} · {t(`ampStatus${amp.status}`)} · {t("ampReopenCount")}: {amp.reopenCount || 0}</p>
              {amp.finalizedAt && <p className="text-xs text-gray-500">{t("ampSubmittedAt")}: {formatDate(amp.finalizedAt)}</p>}
              {amp.approvedAt && <p className="text-xs text-gray-500">{t("ampApprovedAt")}: {formatDate(amp.approvedAt)}</p>}
            </div>
            {canReview && <div className="flex gap-2">
              <button type="button" disabled={busy} onClick={() => review("approve")} className="min-h-11 rounded bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50">{t("ampApprove")}</button>
              <button type="button" disabled={busy} onClick={() => setReopenOpen(true)} className="min-h-11 rounded border border-amber-600 px-4 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-50">{t("ampReopen")}</button>
            </div>}
          </div>
          {amp && !assignmentMatches && <p className="border-b border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900" role="alert">{t("ampAssignmentMismatch")}</p>}
          <div className="flex gap-2 overflow-x-auto whitespace-nowrap border-b px-3 py-2 sm:px-5">
            {tabs.map((item, index) => <button type="button" key={item.name} onClick={() => setTab(index)} className={`min-h-11 shrink-0 rounded-full px-4 py-2 text-sm ${tab === index ? "bg-teal-600 font-semibold text-white shadow-sm" : "bg-slate-100 text-gray-700"}`}>{item.name}</button>)}
          </div>
          <div className="min-w-0 p-3 sm:p-5 [&_fieldset_input]:min-w-0 [&_fieldset_select]:min-w-0 [&_fieldset>div]:rounded-lg [&_fieldset>div]:border [&_fieldset>div]:bg-slate-50 [&_fieldset>div]:p-3">
            <FormProvider {...methods}>{tabs[tab].content}</FormProvider>
          </div>
          <details className="border-t p-5">
            <summary className="cursor-pointer font-semibold text-gray-800">{t("ampReviewHistory")} ({amp.reviewHistory?.length || 0})</summary>
            {amp.reviewHistory?.length ? <ol className="mt-3 space-y-3">
              {amp.reviewHistory.map((event, index) => <li key={event._id || index} className="rounded border bg-gray-50 p-3 text-sm">
                <div className="font-medium">{t(`ampStatus${event.action}`)} · {formatDate(event.at)} · {t("ampReviewedBy")}: {amp.uciName || String(event.reviewer)}</div>
                {event.reason && <p className="mt-1 whitespace-pre-wrap break-words text-gray-700">{t("ampReopenReason")}: {event.reason}</p>}
              </li>)}
            </ol> : <p className="mt-2 text-sm text-gray-500">{t("ampNoReviewHistory")}</p>}
          </details>
        </section>
      )}
      </div>}

      <Modal isOpen={reopenOpen} onClose={() => { if (!busy) { setReopenOpen(false); setReason(""); } }} title={t("ampReopenTitle")}>
        <div className="space-y-4 text-sm">
          <label htmlFor="amp-reopen-reason" className="block font-medium text-gray-800">{t("ampReopenReason")}</label>
          <textarea id="amp-reopen-reason" value={reason} onChange={event => setReason(event.target.value)} maxLength={500} required rows={4} className="w-full rounded-md border border-gray-300 p-3" placeholder={t("ampReopenPlaceholder")} />
          <p className="text-xs text-gray-500">{reason.length}/500</p>
          <div className="flex justify-end gap-2">
            <button type="button" disabled={busy} onClick={() => { setReopenOpen(false); setReason(""); }} className="min-h-11 rounded border px-4 py-2">{t("cancel")}</button>
            <button type="button" disabled={busy || !reason.trim()} onClick={() => review("reopen")} className="min-h-11 rounded bg-amber-700 px-4 py-2 font-medium text-white disabled:opacity-50">{t("ampConfirmReopen")}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AmpReviewPage;
