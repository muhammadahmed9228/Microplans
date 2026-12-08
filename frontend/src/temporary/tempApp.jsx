import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import TempSheetEditor from "./TempSheetEditor";
import ConfirmDialog from "./ConfirmDialog";
import Icon from "./Icon";

const base =
  import.meta.env.VITE_TEMP_API_BASE_URL || "http://localhost:8001/api/temp";
const sessionMarker = "campaign-session-active";
const hasPreviousSession = () => { try { return localStorage.getItem(sessionMarker) === "1"; } catch { return false; } };
const setSessionMarker = active => { try { if (active) localStorage.setItem(sessionMarker, "1"); else localStorage.removeItem(sessionMarker); } catch { /* Storage may be unavailable. */ } };

const primaryBtn =
  "inline-flex min-h-11 items-center justify-center rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryBtn =
  "inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500 disabled:cursor-not-allowed disabled:opacity-50";

const STATUS_STYLES = {
  Draft: "border-slate-200 bg-slate-100 text-slate-700",
  Finalized: "border-emerald-200 bg-emerald-50 text-emerald-800",
};

const label = (sheet) =>
  `${sheet.type.toUpperCase()}-${String(sheet.number).padStart(4, "0")}`;

function ToastCloseButton({ closeToast }) {
  const { t } = useTranslation();
  return <button type="button" onClick={closeToast} aria-label={t("tempDismissNotification")} className="temp-toast-close"><span aria-hidden="true">×</span></button>;
}

export default function TempApp() {
  const { t, i18n } = useTranslation();
  const isUrdu = i18n.resolvedLanguage === "ur";

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [cnic, setCnic] = useState("");
  const [stage, setStage] = useState("entry");
  const [role, setRole] = useState("UCMO");
  const [sheets, setSheets] = useState([]);
  const [sheet, setSheet] = useState(null);
  const [filter, setFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [languageHint, setLanguageHint] = useState(false);
  const editorRef = useRef(null);

  useEffect(() => {
    if (loading || !user || isUrdu) return;
    try {
      if (localStorage.getItem("campaign-language-used")) return;
      if (Date.now() - Number(localStorage.getItem("campaign-language-hint") || 0) < 86400000) return;
    } catch { return; }
    const timer = setTimeout(() => {
      if (document.visibilityState !== "visible") return;
      setLanguageHint(true);
      toast.info(t("tempUrduHint"), { autoClose: 10000 });
      try { localStorage.setItem("campaign-language-hint", String(Date.now())); } catch { /* Storage may be unavailable. */ }
    }, 30000 + Math.random() * 60000);
    return () => clearTimeout(timer);
  }, [loading, user, isUrdu, t]);

  useEffect(() => {
    if (!languageHint) return;
    const timer = setTimeout(() => setLanguageHint(false), 10000);
    return () => clearTimeout(timer);
  }, [languageHint]);

  useEffect(() => {
    if (loading || !user) return;
    try {
      if (Date.now() - Number(localStorage.getItem("campaign-keyboard-hint") || 0) < 86400000) return;
    } catch { return; }
    const timer = setTimeout(() => {
      if (document.visibilityState !== "visible") return;
      toast.info(t("tempUrduKeyboardHint"), { position: "bottom-center", autoClose: 10000 });
      try { localStorage.setItem("campaign-keyboard-hint", String(Date.now())); } catch { /* Storage may be unavailable. */ }
    }, 120000 + Math.random() * 180000);
    return () => clearTimeout(timer);
  }, [loading, user, t]);

  async function request(path, options = {}) {
    let response;
    try {
      response = await fetch(base + path, {
        credentials: "include",
        ...options,
        headers: {
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...options.headers,
        },
      });
    } catch {
      throw new Error(t("tempConnectionError"));
    }
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      if (response.status === 401 && hasPreviousSession() && !path.startsWith("/auth/")) {
        setSessionMarker(false);
        window.dispatchEvent(new Event("temp-session-expired"));
      }
      const messageKeys = {
        "Enter a valid 13-digit CNIC.": "tempErrorInvalidCnic",
        "This CNIC already exists. Continue with your existing role.": "tempErrorDuplicateCnic",
        "Sheet not found.": "tempErrorNotFound",
        "This sheet has changed. Reload it before saving.": "tempErrorConflict",
        "You cannot create this sheet type.": "tempErrorForbidden",
        "Please save the draft before downloading.": "tempSaveBeforeDownload",
        "Complete all sheet fields before finalizing.": "tempCompleteBeforeFinalize",
      };
      const key = messageKeys[result.message];
      throw new Error(key ? t(key) : isUrdu ? t("tempGenericError") : result.message || t("tempGenericError"));
    }
    if (response.status === 204) return null;
    return options.binary ? response.blob() : response.json();
  }

  const send = (path, method, data) =>
    request(path, { method, body: JSON.stringify(data) });

  const report = (text, isError = false) => (isError ? toast.error(text) : toast.success(text));

  const refresh = async () => setSheets(await request("/sheets"));

  useEffect(() => {
    request("/session")
      .then((r) => { setUser(r.user); setSessionMarker(true); })
      .catch((error) => { if (error.message === t("tempConnectionError")) report(error.message, true); })
      .finally(() => setLoading(false));

    const expire = () => {
      setUser(null);
      setSheet(null);
      toast.error(t("tempSessionExpired"));
    };
    window.addEventListener("temp-session-expired", expire);
    return () => window.removeEventListener("temp-session-expired", expire);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user) {
      request("/sheets")
        .then(setSheets)
        .catch((e) => report(e.message, true));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const attempt = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } catch (error) {
      report(error.message, true);
    } finally {
      setBusy(false);
    }
  };

  const signIn = () =>
    attempt(async () => {
      const result = await send("/auth/continue", "POST", { cnic });
      if (result.exists) {
        setUser(result.user);
        setSessionMarker(true);
        setCnic("");
        report(t("tempSignedInNotice"));
      } else {
        setStage("role");
      }
    });

  const createUser = () =>
    attempt(async () => {
      const result = await send("/auth/create", "POST", {
        cnic,
        role,
        confirmed: true,
      });
      setUser(result.user);
      setSessionMarker(true);
      setCnic("");
      setStage("entry");
      report(t("tempAccountCreated"));
    });

  const createSheet = (type) =>
    attempt(async () => {
      const result = await send("/sheets", "POST", { type });
      setSheet(result);
      report(t("tempSheetCreated"));
    });

  const deleteSheet = (item) => {
    attempt(async () => {
      await request(`/sheets/${item._id}`, { method: "DELETE" });
      setSheets((items) => items.filter((entry) => entry._id !== item._id));
      setPendingDelete(null);
      report(t("tempSheetDeleted"));
    });
  };

  const statusLabel = (status) => {
    if (status === "Draft") return t("tempStatusDraft");
    if (status === "Finalized") return t("tempStatusFinalized");
    return status;
  };

  const counts = useMemo(() => {
    const map = { all: sheets.length, Draft: 0, Finalized: 0 };
    for (const s of sheets) {
      if (s.status in map) map[s.status] += 1;
    }
    return map;
  }, [sheets]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sheets.filter((s) => {
      if (filter !== "all" && s.status !== filter) return false;
      if (typeFilter !== "all" && s.type !== typeFilter) return false;
      if (!q) return true;
      const code = label(s).toLowerCase();
      const campaign = (
        s.data?.campaignName ||
        s.data?.header?.campaignName ||
        ""
      ).toLowerCase();
      const uc = (s.data?.ucName || s.data?.header?.ucName || "").toLowerCase();
      return code.includes(q) || campaign.includes(q) || uc.includes(q);
    });
  }, [sheets, filter, typeFilter, search]);
  const pageCount = Math.max(1, Math.ceil(visible.length / 6));
  const activePage = Math.min(page, pageCount);
  const pagedSheets = visible.slice((activePage - 1) * 6, activePage * 6);

  const authStep = stage === "entry" ? 1 : stage === "role" ? 2 : 3;

  return (
    <div className="flex min-h-dvh flex-col bg-slate-100 text-slate-900">
      <ToastContainer position="top-right" autoClose={4500} pauseOnHover={false} closeButton={ToastCloseButton} draggable draggableDirection="x" draggablePercent={45} closeOnClick={false} newestOnTop rtl={isUrdu} />
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            {sheet && <button type="button" aria-label={t("tempBackToDashboard")} onClick={() => editorRef.current?.requestExit()} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-300 text-slate-700 sm:hidden"><Icon name="back" className="h-5 w-5 rtl:rotate-180" /></button>}
            <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              {t("tempAppTitle")}
            </h1>
            <p className="hidden text-xs text-slate-500 sm:block">
              {t("tempAppSubtitle")}
            </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                try { localStorage.setItem("campaign-language-used", "1"); } catch { /* Storage may be unavailable. */ }
                setLanguageHint(false);
                i18n.changeLanguage(isUrdu ? "en" : "ur");
              }}
              aria-label={isUrdu ? "Switch to English" : "اردو میں تبدیل کریں"}
              className={`${languageHint && !isUrdu ? "temp-language-glow " : ""}inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50`}
            >
              <span className={!isUrdu ? "text-teal-700" : "text-slate-500"}>
                EN
              </span>
              <span className="text-slate-300">|</span>
              <span className={isUrdu ? "text-teal-700" : "text-slate-500"}>
                اردو
              </span>
            </button>

            {user && (
              <button
                type="button"
                disabled={busy}
                className="ms-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800 transition hover:border-red-400 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-50 sm:ms-4"
                onClick={() => setConfirmSignOut(true)}
              >
                <Icon name="signout" />
                {t("tempSignOut")}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className={`mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 sm:py-8 ${!loading && !user ? "flex flex-1 items-center justify-center" : "space-y-5"}`}>
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs" role="status">
            <span className="temp-spinner mx-auto mb-3 block" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-600">
              {t("tempLoading")}
            </p>
          </div>
        ) : !user ? (
          <section key={stage} className="temp-enter temp-auth-card relative mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <div className="mb-5">
              <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-teal-700">
                <span>
                  {t("tempAuthStepLabel", { step: authStep, total: 3 })}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-teal-700 transition-all"
                  style={{ width: `${(authStep / 3) * 100}%` }}
                />
              </div>
            </div>

            {stage === "entry" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  signIn();
                }}
                className="space-y-5"
              >
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {t("tempEnterCnicTitle")}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {t("tempEnterCnicSubtitle")}
                  </p>
                </div>

                <label className="block">
                  <span className="text-sm font-semibold text-slate-800">
                    {t("tempCnicLabel")}
                  </span>
                  <input
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    value={cnic}
                    onChange={(e) => setCnic(e.target.value)}
                    placeholder={t("tempCnicPlaceholder")}
                    inputMode="numeric"
                    autoComplete="off"
                    required
                  />
                  <span className="mt-1.5 block text-xs text-slate-500">
                    {t("tempCnicHint")}
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className={`${primaryBtn} min-h-12 w-full text-base`}
                >
                  {busy && <span className="temp-spinner me-2" aria-hidden="true" />}{t("tempContinue")}
                </button>
              </form>
            )}

            {stage === "role" && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {t("tempChooseRoleTitle")}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {t("tempChooseRoleSubtitle")}
                  </p>
                </div>

                <div className="space-y-3" role="radiogroup" aria-label={t("tempChooseRoleTitle")}>
                  {[
                    {
                      value: "UCMO",
                      title: t("tempRoleUcmoTitle"),
                      desc: t("tempRoleUcmoDesc"),
                    },
                    {
                      value: "AIC",
                      title: t("tempRoleAicTitle"),
                      desc: t("tempRoleAicDesc"),
                    },
                  ].map((item) => {
                    const active = role === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setRole(item.value)}
                        className={`flex w-full items-start gap-3 rounded-xl border p-4 text-start transition ${
                          active
                            ? "border-teal-700 bg-teal-50/70 ring-2 ring-teal-700/20"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            active
                              ? "border-teal-700 bg-teal-700"
                              : "border-slate-400 bg-white"
                          }`}
                        >
                          {active && (
                            <span className="h-2 w-2 rounded-full bg-white" />
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-base font-bold text-slate-900">
                            {item.title}
                          </span>
                          <span className="mt-0.5 block text-sm text-slate-600">
                            {item.desc}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-between">
                  <button
                    type="button"
                    className={`${secondaryBtn} min-h-12 sm:w-auto`}
                    onClick={() => setStage("entry")}
                  >
                    {t("tempBack")}
                  </button>
                  <button
                    type="button"
                    className={`${primaryBtn} min-h-12 flex-1`}
                    onClick={() => setStage("confirm")}
                  >
                    {t("tempContinue")}
                  </button>
                </div>
              </div>
            )}

            {stage === "confirm" && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {t("tempConfirmTitle")}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {t("tempConfirmSubtitle")}
                  </p>
                </div>

                <dl className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="flex items-center justify-between gap-4 px-4 py-3">
                    <dt className="text-sm font-medium text-slate-600">
                      {t("tempCnicSummary")}
                    </dt>
                    <dd className="font-mono text-sm font-bold text-slate-900">
                      {cnic}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 px-4 py-3">
                    <dt className="text-sm font-medium text-slate-600">
                      {t("tempRoleSummary")}
                    </dt>
                    <dd className="rounded-full bg-teal-100 px-3 py-0.5 text-sm font-bold text-teal-900">
                      {t(role === "UCMO" ? "tempRoleUcmoTitle" : "tempRoleAicTitle")}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-between">
                  <button
                    type="button"
                    className={`${secondaryBtn} min-h-12`}
                    onClick={() => setStage("role")}
                  >
                    {t("tempBack")}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className={`${primaryBtn} min-h-12 flex-1`}
                    onClick={createUser}
                  >
                    {busy && <span className="temp-spinner me-2" aria-hidden="true" />}{t("tempConfirmContinue")}
                  </button>
                </div>
              </div>
            )}
          </section>
        ) : sheet ? (
          <TempSheetEditor
            key={sheet._id}
            ref={editorRef}
            request={request}
            send={send}
            label={label}
            sheet={sheet}
            onUpdate={setSheet}
            onBack={() => {
              setSheet(null);
              refresh().catch((e) => report(e.message, true));
            }}
            report={(msg, isErr) => report(msg, isErr)}
          />
        ) : (
          <div className="temp-enter space-y-6">
            {/* User summary banner */}
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:px-6">
              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex items-center rounded-xl px-3 py-1.5 text-xs font-bold tracking-wide ${
                    user.role === "UCMO"
                      ? "bg-teal-100 text-teal-900"
                      : "bg-blue-100 text-blue-900"
                  }`}
                >
                  {t(user.role === "UCMO" ? "tempRoleUcmoTitle" : "tempRoleAicTitle")}
                </span>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {t("tempCnicLabel")}
                  </p>
                  <p className="font-mono text-sm font-semibold text-slate-900">
                    {user.cnic}
                  </p>
                </div>
              </div>
            </section>

            {/* Create sheet cards */}
            <section className="space-y-3">
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                {t("tempCreateSheetHeading")}
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(user.role === "UCMO" ? ["ucmp"] : ["amp", "omp"]).map(
                  (type) => {
                    const isUcmp = type === "ucmp";
                    const isAmp = type === "amp";
                    const btnLabel = isUcmp
                      ? t("tempMakeUcmp")
                      : isAmp
                        ? t("tempMakeAmp")
                        : t("tempMakeOmp");
                    const accent = isUcmp
                      ? "border-teal-200 bg-teal-700 hover:bg-teal-800"
                      : isAmp
                        ? "border-emerald-200 bg-emerald-700 hover:bg-emerald-800"
                        : "border-blue-200 bg-blue-700 hover:bg-blue-800";

                    return (
                      <div
                        key={type}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
                      >
                        <div>
                          <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold uppercase text-slate-700">
                            {t(`tempSheetName_${type}`)}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => createSheet(type)}
                          className={`inline-flex min-h-12 w-full items-center justify-center rounded-xl px-5 py-3 text-base font-bold text-white shadow-xs transition disabled:opacity-50 ${accent}`}
                        >
                          {busy && <span className="temp-spinner me-2" aria-hidden="true" />}{btnLabel}
                        </button>
                      </div>
                    );
                  },
                )}
              </div>
            </section>

            {/* Sheet list & filters */}
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  {t("tempSheetsHeading")}
                </h2>
                <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto sm:max-w-md"><div className="relative min-w-0 flex-1 sm:w-64"><Icon name="search" className="pointer-events-none absolute start-3 top-3.5 h-4 w-4 text-slate-500" /><input
                  type="search"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  placeholder={t("tempSearchSheets")}
                  aria-label={t("tempSearchSheets")}
                  className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 py-2 ps-10 pe-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                /></div><button type="button" aria-expanded={filtersOpen} aria-controls="temp-sheet-filters" onClick={() => setFiltersOpen(open => !open)} className={`${secondaryBtn} shrink-0`}><Icon name="filter" /> <span className="ms-2">{t("tempFilters")}</span>{(filter !== "all" || typeFilter !== "all") && <span className="ms-2 rounded-full bg-teal-100 px-2 text-teal-900">{Number(filter !== "all") + Number(typeFilter !== "all")}</span>}</button></div>
              </div>

              {filtersOpen && <div id="temp-sheet-filters" className="space-y-3"><div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                {[
                  ["all", t("tempFilterAll")],
                  ["Draft", t("tempFilterDraft")],
                  ["Finalized", t("tempFilterFinalized")],
                ].map(([value, text]) => {
                  const active = filter === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => { setFilter(value); setPage(1); }}
                      className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                        active
                          ? "border-teal-700 bg-teal-700 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <Icon name={value === "all" ? "all" : value === "Draft" ? "draft" : "finalized"} /><span>{text}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {counts[value] ?? 0}
                      </span>
                    </button>
                  );
                })}
              </div><label className="block max-w-xs text-sm font-semibold text-slate-700">{t("tempFilterType")}<select value={typeFilter} onChange={event => { setTypeFilter(event.target.value); setPage(1); }} className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"><option value="all">{t("tempAllTypes")}</option>{(user.role === "UCMO" ? ["ucmp"] : ["amp", "omp"]).map(type => <option key={type} value={type}>{t(`tempSheetName_${type}`)}</option>)}</select></label></div>}

              {visible.length ? (
                <ul className="space-y-2.5">
                  {pagedSheets.map((item) => {
                    const campaign =
                      item.data?.campaignName ||
                      item.data?.header?.campaignName;
                    const uc = item.data?.ucName || item.data?.header?.ucName;
                    const subtitle = [campaign, uc].filter(Boolean).join(" · ");

                    return (
                      <li key={item._id} className="flex items-stretch gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            attempt(async () => {
                              setSheet(await request(`/sheets/${item._id}`));
                              report(t("tempSheetOpened"));
                            })
                          }
                          className="flex min-h-16 w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 text-start transition hover:border-teal-600 hover:bg-teal-50/30"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <strong className="text-sm font-bold text-slate-900 sm:text-base">
                                {label(item)}
                              </strong>
                              <span className="text-xs text-slate-600">{t(`tempSheetName_${item.type}`)}</span>
                              <span
                                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                  STATUS_STYLES[item.status] ||
                                  STATUS_STYLES.Draft
                                }`}
                              >
                                {statusLabel(item.status)}
                              </span>
                            </div>
                            {subtitle && (
                              <p className="mt-1 truncate text-xs text-slate-500 sm:text-sm">
                                {subtitle}
                              </p>
                            )}
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-teal-700"><Icon name="open" />
                            {t("tempOpenSheet")}
                          </span>
                        </button>
                        <button type="button" disabled={busy} onClick={() => setPendingDelete(item)} aria-label={t("tempDeleteSheetLabel", { sheet: label(item) })} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"><Icon name="delete" />{t("tempDelete")}</button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    {t("tempNoSheets")}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {t("tempNoSheetsHint")}
                  </p>
                </div>
              )}
              {visible.length > 0 && <nav aria-label={t("tempPagination")} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4"><span className="text-sm text-slate-600">{t("tempPageCount", { page: activePage, total: pageCount })}</span><div className="flex gap-2"><button type="button" disabled={activePage === 1} onClick={() => setPage(activePage - 1)} className={secondaryBtn}><Icon name="back" className="h-4 w-4 rtl:rotate-180" />{t("tempPreviousPage")}</button><button type="button" disabled={activePage === pageCount} onClick={() => setPage(activePage + 1)} className={secondaryBtn}>{t("tempNextPage")}<Icon name="next" className="h-4 w-4 rtl:rotate-180" /></button></div></nav>}
            </section>
          </div>
        )}
      </main>
      {confirmSignOut && <ConfirmDialog title={t("tempSignOut")} description={t("tempConfirmSignOut")} onCancel={() => setConfirmSignOut(false)} actions={[
        { label: t("tempCancel"), onClick: () => setConfirmSignOut(false) },
        { label: t("tempSignOut"), danger: true, onClick: () => {
          setConfirmSignOut(false);
          const signOut = () => attempt(async () => {
            await request("/auth/logout", { method: "POST" });
            setSessionMarker(false);
            setUser(null);
            setSheet(null);
            setSheets([]);
            report(t("tempSignedOutNotice"));
          });
          if (sheet) editorRef.current?.requestExit(signOut); else signOut();
        } },
      ]} />}
      {pendingDelete && <ConfirmDialog title={t("tempDelete")} description={t("tempConfirmDelete", { sheet: label(pendingDelete) })} onCancel={() => { if (!busy) setPendingDelete(null); }} actions={[{ label: t("tempCancel"), disabled: busy, onClick: () => setPendingDelete(null) }, { label: t("tempDelete"), danger: true, disabled: busy, onClick: () => deleteSheet(pendingDelete) }]} />}
    </div>
  );
}
