import { useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import ManualSnapshot from "./ManualSnapshot";
import Icon from "./Icon";
import ConfirmDialog from "./ConfirmDialog";
import { withHouseholdChildren05 } from "../features/omp/ompChildren";
import {
  TabAdminPrep,
  TabPopulationsTeams,
  TabLogistics,
  TabSocial,
} from "../features/ucmp/components/UcmpFormTabs";
import {
  TabAmpPopulations,
  TabAmpLogistics,
  TabAmpSocial,
} from "../features/amp/components/AmpFormTabs";
import {
  TabSetupLocation,
  TabPopulation,
  TabMaterials,
} from "../features/omp/components/OmpFormTabs";

const dayFields =
  "villageName placeName communityVaccinationPlace workSequence headOfFirstHouse headOfLastHouse areaCategory totalHouseholds totalHouseholdChildren05 totalSchoolMadrasa totalVaccineDoses totalUnvaccinatedPast totalMigrantMobile vitaminARed vitaminABlue marker chalk dropper plasticBags".split(
    " ",
  );

const onlyDay = (values) =>
  Object.fromEntries(dayFields.map((key) => [key, values[key] ?? ""]));

const STATUS_BADGES = {
  Draft: "border-slate-200 bg-slate-100 text-slate-700",
  Finalized: "border-emerald-200 bg-emerald-50 text-emerald-800",
};

const THEME = {
  ucmp: {
    pillActive: "border-teal-700 bg-teal-700 text-white shadow-xs",
    progress: "bg-teal-700",
    headerBg: "border-teal-200 bg-teal-50/70",
    primaryBtn: "bg-teal-700 hover:bg-teal-800 text-white",
    badge: "bg-teal-100 text-teal-900",
  },
  amp: {
    pillActive: "border-emerald-700 bg-emerald-700 text-white shadow-xs",
    progress: "bg-emerald-700",
    headerBg: "border-emerald-200 bg-emerald-50/70",
    primaryBtn: "bg-emerald-700 hover:bg-emerald-800 text-white",
    badge: "bg-emerald-100 text-emerald-900",
  },
  omp: {
    pillActive: "border-blue-700 bg-blue-700 text-white shadow-xs",
    progress: "bg-blue-700",
    headerBg: "border-blue-200 bg-blue-50/70",
    primaryBtn: "bg-blue-700 hover:bg-blue-800 text-white",
    badge: "bg-blue-100 text-blue-900",
  },
};

export default function TempSheetEditor({
  sheet,
  onBack,
  onUpdate,
  report,
  send,
  request,
  label,
  ref,
}) {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState(0);
  const stepsRef = useRef(null);
  const [day, setDay] = useState(0);
  const [days, setDays] = useState((sheet.data?.days || [{}, {}, {}]).map(withHouseholdChildren05));
  const [busy, setBusy] = useState(false);
  const [unsavedDays, setUnsavedDays] = useState(false);
  const [confirmPartialDownload, setConfirmPartialDownload] = useState(false);
  const [pendingExit, setPendingExit] = useState(null);
  const [confirmFinalize, setConfirmFinalize] = useState(false);

  const methods = useForm({
    defaultValues:
      sheet.type === "omp"
        ? { ...sheet.data?.header, ...withHouseholdChildren05(sheet.data?.days?.[0]) }
        : sheet.data || {},
  });
  const { isDirty } = methods.formState;
  const currentValues = useWatch({ control: methods.control });
  const allDays = [0, 1, 2].map(index => index === day ? onlyDay(currentValues) : days[index] || {});
  const dayComplete = values => dayFields.every(key => String(values[key] ?? "").trim() !== "");
  const remainingDays = allDays.map((values, index) => dayComplete(values) ? null : index + 1).filter(Boolean);
  const daySummary = t("tempOmpDaysRemaining", { count: remainingDays.length, days: remainingDays.join(i18n.resolvedLanguage === "ur" ? "، " : ", ") });

  const hasUnsavedChanges = sheet.version <= 1 || isDirty || unsavedDays;
  const requestExit = (action = onBack) => {
    if (isDirty || unsavedDays) setPendingExit(() => action);
    else action();
  };
  useImperativeHandle(ref, () => ({ requestExit }));
  const goToStep = next => { setActiveTab(next); window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); };

  useLayoutEffect(() => {
    const revealCurrentStep = () => {
      const container = stepsRef.current;
      const current = container?.querySelector('[aria-current="step"]');
      if (!current) return;
      const bounds = container.getBoundingClientRect();
      const button = current.getBoundingClientRect();
      const offset = button.left < bounds.left ? button.left - bounds.left : button.right > bounds.right ? button.right - bounds.right : 0;
      if (offset) container.scrollBy({ left: offset, behavior: "instant" });
    };
    revealCurrentStep();
    window.addEventListener("resize", revealCurrentStep);
    return () => window.removeEventListener("resize", revealCurrentStep);
  }, [activeTab, i18n.resolvedLanguage]);

  const switchDay = (next, justSaved = false) => {
    if (next === day) return;
    if (isDirty && !justSaved) setUnsavedDays(true);
    const copy = [...days];
    copy[day] = onlyDay(methods.getValues());
    setDays(copy);
    methods.reset({ ...methods.getValues(), ...onlyDay(copy[next] || {}) });
    setDay(next);
    goToStep(1);
  };

  const save = async (values, status = "Draft") => {
    setBusy(true);
    try {
      let data = values;
      if ((sheet.type === "ucmp" || sheet.type === "amp") && (values.bothAdults === "true" || values.bothAdults === "false")) {
        data = { ...values, bothAdults: values.bothAdults === "true" };
      }
      if (sheet.type === "omp") {
        const copy = [...days];
        copy[day] = onlyDay(values);
        setDays(copy);
        data = {
          header: Object.fromEntries(
            Object.entries(values).filter(([key]) => !dayFields.includes(key)),
          ),
          days: copy,
        };
      }
      const updated = await send(`/sheets/${sheet._id}`, "PUT", {
        data,
        version: sheet.version,
        status,
      });
      onUpdate(updated);
      methods.reset(values);
      setUnsavedDays(false);
      report(t(status === "Finalized" ? "tempFinalizedNotice" : "tempDraftSaved"));
      return true;
    } catch (error) {
      report(error.message, true);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const exportSheet = async (confirmed = false) => {
    if (sheet.version <= 1 || isDirty || unsavedDays) {
      report(t("tempSaveBeforeDownload"), true);
      return;
    }
    if (sheet.type === "omp" && remainingDays.length && !confirmed) {
      setConfirmPartialDownload(true);
      return;
    }
    setConfirmPartialDownload(false);
    setBusy(true);
    try {
      const blob = await request(`/sheets/${sheet._id}/export`, {
        method: "POST",
        binary: true,
      });
      const signature = new TextDecoder().decode(await blob.slice(0, 5).arrayBuffer());
      if (blob.type.split(";")[0].trim().toLowerCase() !== "application/pdf" || signature !== "%PDF-") {
        throw new Error(t("tempInvalidDownload"));
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${sheet.type.toUpperCase()}-${String(sheet.number).padStart(4, "0")}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      report(t("tempPdfDownloaded"));
    } catch (error) {
      report(error.message, true);
    } finally {
      setBusy(false);
    }
  };

  const manual = <ManualSnapshot type={sheet.type} register={methods.register} />;

  const tabs =
    sheet.type === "ucmp"
      ? [
          {
            label: t("tempUcmpStep1"),
            description: t("tempUcmpStep1Desc"),
            content: (
              <div className="space-y-6">
                {manual}
                <TabAdminPrep temporary />
              </div>
            ),
          },
          { label: t("tempUcmpStep2"), description: t("tempUcmpStep2Desc"), content: <TabPopulationsTeams temporary /> },
          { label: t("tempUcmpStep3"), description: t("tempUcmpStep3Desc"), content: <TabLogistics /> },
          { label: t("tempUcmpStep4"), description: t("tempUcmpStep4Desc"), content: <TabSocial /> },
        ]
      : sheet.type === "amp"
        ? [
            { label: t("tempAmpStep1"), description: t("tempAmpStep1Desc"), content: manual },
            { label: t("tempAmpStep2"), description: t("tempAmpStep2Desc"), content: <TabAmpPopulations /> },
            { label: t("tempAmpStep3"), description: t("tempAmpStep3Desc"), content: <TabAmpLogistics /> },
            { label: t("tempAmpStep4"), description: t("tempAmpStep4Desc"), content: <TabAmpSocial /> },
          ]
        : [
            { label: t("tempOmpStep1"), description: t("tempOmpStep1Desc"), content: manual },
            { label: t("tempOmpStep2"), description: t("tempOmpStep2Desc"), content: <TabSetupLocation /> },
            { label: t("tempOmpStep3"), description: t("tempOmpStep3Desc"), content: <TabPopulation /> },
            { label: t("tempOmpStep4"), description: t("tempOmpStep4Desc"), content: <TabMaterials /> },
          ];

  const theme = THEME[sheet.type] || THEME.ucmp;
  const title =
    sheet.type === "ucmp"
      ? t("unionCouncilMicroPlan")
      : sheet.type === "amp"
        ? t("areaMicroPlanTitle")
        : t("operationalMicroPlanTitle");

  const pct = Math.round(((activeTab + 1) / tabs.length) * 100);
  const statusText = sheet.status === "Finalized" ? t("tempStatusFinalized") : t("tempStatusDraft");

  return (
    <div className="temp-enter min-w-0 space-y-4 sm:space-y-5">
      {/* Top breadcrumb & sheet summary */}
      <div className="sticky top-[60px] z-20 -mx-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-4 py-2 shadow-sm backdrop-blur-sm sm:top-[72px] sm:-mx-6 sm:px-6" aria-label={t("tempSheetToolbar")}>
        <button
          type="button"
          onClick={() => requestExit()}
          className="hidden min-h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex sm:px-3 sm:text-sm"
        >
          <Icon name="back" className="h-4 w-4 rtl:rotate-180" />
          <span>{t("tempBackToDashboard")}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
              STATUS_BADGES[sheet.status] || STATUS_BADGES.Draft
            }`}
          >
            {t("status")}: {statusText}
          </span>
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
              hasUnsavedChanges
                ? "bg-amber-100 text-amber-900"
                : "bg-slate-200 text-slate-700"
            }`}
          >
            {hasUnsavedChanges
              ? t("tempUnsavedChanges")
              : t("tempSaved")}
          </span>
          <button type="button" disabled={busy} onClick={() => exportSheet()} className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 sm:text-sm"><Icon name="download" />{t("tempDownload")}</button>
        </div>
      </div>

      {/* Sheet title card */}
      <div
        className={`rounded-2xl border p-4 shadow-xs sm:px-6 sm:py-5 ${theme.headerBg}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {title}
            </h2>
            <p className="mt-0.5 text-sm font-medium text-slate-600">
              {label(sheet)}
            </p>
          </div>
          <span
            className={`rounded-xl px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${theme.badge}`}
          >
            {t(`tempSheetName_${sheet.type}`)}
          </span>
        </div>
      </div>

      {/* OMP 3-Day Switcher */}
      {sheet.type === "omp" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{t("day")}</h3>
              <p className="text-xs text-slate-600">
                {t("tempDaySelectorHint")}
              </p>
              <p className="mt-2 text-sm font-semibold text-blue-900" role="status">{remainingDays.length ? daySummary : t("tempOmpAllDaysComplete")}</p>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:flex">
              {[0, 1, 2].map((i) => {
                const active = i === day;
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={active}
                    disabled={busy}
                    onClick={async () => {
                      if (i === day) return;
                      if (isDirty || unsavedDays) {
                        if (await save(methods.getValues())) switchDay(i, true);
                      } else switchDay(i);
                    }}
                    className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-bold transition ${
                      active
                        ? "border-blue-700 bg-blue-700 text-white shadow-xs"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {t("tempDayLabel", { day: i + 1 })}
                    <span className="mt-0.5 block text-[10px] font-normal">{t(dayComplete(allDays[i]) ? "tempDayComplete" : Object.values(allDays[i]).some(value => String(value ?? "").trim()) ? "tempDayStarted" : "tempDayEmpty")}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Main Editor Card */}
      <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <FormProvider {...methods}>
          <form
            onSubmit={methods.handleSubmit((values) => save(values))}
            className="flex flex-1 flex-col"
          >
            {/* Progress & Step Pills (mobile-first + desktop 4-column) */}
            <nav
              className="border-b border-slate-200 bg-slate-50/90 p-4 sm:px-6"
              aria-label={t("tempSheetSteps")}
            >
              <div className="mb-2 flex items-center justify-between gap-2 text-sm font-bold text-slate-800">
                <span>
                  {activeTab + 1} / {tabs.length}: {tabs[activeTab].label}
                </span>
                <span className="tabular-nums text-slate-600">{pct}%</span>
              </div>

              <div
                className="h-2 overflow-hidden rounded-full bg-slate-200"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${theme.progress}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div ref={stepsRef} className="-mx-1 mt-3.5 flex gap-2 overflow-x-auto px-1 pb-1 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0 md:pb-0">
                {tabs.map((tab, i) => {
                  const isCurrent = activeTab === i;
                  return (
                    <button
                      key={tab.label}
                      type="button"
                      onClick={() => goToStep(i)}
                      aria-current={isCurrent ? "step" : undefined}
                      className={`min-h-11 shrink-0 rounded-xl border px-3.5 py-2 text-start text-xs font-semibold transition sm:text-sm ${
                        isCurrent
                          ? theme.pillActive
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span className="font-bold">{i + 1}.</span> {tab.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-sm text-slate-600">{tabs[activeTab].description}</p>
            </nav>

            {/* Active Step Form Content */}
            <div key={activeTab} className="temp-enter temp-sheet-content min-w-0 bg-slate-50/40 p-3 sm:p-6">
              {tabs[activeTab].content}
            </div>

            {/* Step Pagination (Previous / Next) */}
            <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
              <button
                type="button"
                disabled={activeTab === 0}
                onClick={() => goToStep(activeTab - 1)}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="back" className="h-4 w-4 rtl:rotate-180" />{t("ampPreviousStep")}
              </button>
              <button
                type="button"
                disabled={activeTab === tabs.length - 1}
                onClick={() => goToStep(activeTab + 1)}
                className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${theme.primaryBtn}`}
              >
                {t("ampNextStep")}<Icon name="next" className="h-4 w-4 rtl:rotate-180" />
              </button>
            </div>

            {/* Sticky Mobile / Inline Desktop Action Bar */}
            <div className="sticky bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 shadow-[0_-4px_16px_rgba(15,23,42,0.08)] backdrop-blur-xs md:static md:px-6 md:py-4 md:shadow-none">
              <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
                <p className="hidden text-xs text-slate-500 md:block">
                  {t("tempSaveBeforeExport")}
                </p>

                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                  <button
                    type="submit"
                    disabled={busy}
                    className={`col-span-2 inline-flex min-h-11 items-center justify-center rounded-xl px-5 py-2.5 text-sm font-bold shadow-xs transition disabled:opacity-50 sm:col-span-1 ${theme.primaryBtn}`}
                  >
                    {busy ? <><span className="temp-spinner me-2" aria-hidden="true" />{t("saving")}</> : t("saveDraft")}
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmFinalize(true)}
                    className="col-span-2 inline-flex min-h-11 items-center justify-center rounded-xl border border-emerald-600 bg-emerald-50 px-5 py-2.5 text-sm font-bold text-emerald-900 shadow-xs transition hover:bg-emerald-100 disabled:opacity-50 sm:col-span-1"
                  >
                    {t("tempFinalizeSheet")}
                  </button>

                </div>
              </div>
            </div>
          </form>
        </FormProvider>
      </div>
      {confirmPartialDownload && <ConfirmDialog title={t("tempOmpPartialTitle")} description={`${daySummary} ${t("tempOmpPartialDescription")}`} onCancel={() => setConfirmPartialDownload(false)} actions={[
        { label: t("tempContinueEditing"), onClick: () => setConfirmPartialDownload(false) },
        { label: t("tempDownloadPartial"), primary: true, onClick: () => exportSheet(true) },
      ]} />}
      {confirmFinalize && <ConfirmDialog title={t("tempFinalizeSheet")} description={t("tempConfirmFinalize")} onCancel={() => { if (!busy) setConfirmFinalize(false); }} actions={[
        { label: t("tempCancel"), disabled: busy, onClick: () => setConfirmFinalize(false) },
        { label: busy ? t("saving") : t("tempFinalizeSheet"), primary: true, disabled: busy, onClick: methods.handleSubmit(async values => { if (await save(values, "Finalized")) setConfirmFinalize(false); }) },
      ]} />}
      {pendingExit && <ConfirmDialog title={t("tempLeaveTitle")} description={t("tempLeaveDescription")} onCancel={() => { if (!busy) setPendingExit(null); }} actions={[
        { label: t("tempCancel"), disabled: busy, onClick: () => setPendingExit(null) },
        { label: t("tempLeaveWithoutSaving"), disabled: busy, onClick: () => { const action = pendingExit; setPendingExit(null); action(); report(t("tempLeftUnsaved"), true); } },
        { label: busy ? t("saving") : t("tempSaveAndLeave"), primary: true, disabled: busy, onClick: methods.handleSubmit(async values => { if (await save(values)) { const action = pendingExit; setPendingExit(null); action(); } }) },
      ]} />}
    </div>
  );
}
