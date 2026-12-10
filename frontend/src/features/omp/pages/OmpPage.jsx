import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useForm, FormProvider } from "react-hook-form";
import { fetchOmp, saveOmpDraft, finalizeOmp, clearOmp } from "../store/ompSlice";
import { fetchTeams } from "../../teams/store/teamSlice";
import { fetchGeography } from "../../geography/store/geographySlice";
import { TabSetupLocation, TabPopulation, TabMaterials } from "../components/OmpFormTabs";
import OmpSnapshot from "../components/OmpSnapshot";
import { useTranslation } from "react-i18next";
import "../../../i18n/i18n";
import ExportExcelButton from "../../../components/shared/ExportExcelButton";
import OmpTeamTotals from "../components/OmpTeamTotals";
import { withHouseholdChildren05 } from "../ompChildren";

const OmpPage = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { data: ompData, loading } = useSelector((state) => state.omp);
  const { teams } = useSelector((state) => state.teams);
  const { routes } = useSelector((state) => state.geography);
  const context = useSelector((state) => state.context);
  
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [selectedDay, setSelectedDay] = useState("");
  const [selectedRouteId, setSelectedRouteId] = useState("");
  const [activeTab, setActiveTab] = useState(0);
  const [totalsRevision, setTotalsRevision] = useState(0);

  const activeAreaId = context?.areaId;

  const methods = useForm({
    defaultValues: ompData || {}
  });

  // Load prerequisites
  useEffect(() => {
    dispatch(fetchTeams());
    if (activeAreaId && activeAreaId.length === 24) {
      dispatch(fetchGeography(activeAreaId));
    }
  }, [dispatch, activeAreaId]);

  // When team and day change, auto-select route assigned to that team & day if available
  useEffect(() => {
    if (selectedTeamId && selectedDay && routes.length > 0) {
      const matchingRoute = routes.find(
        (r) =>
          (r.team?._id === selectedTeamId || r.team === selectedTeamId) &&
          Number(r.campaignDay) === Number(selectedDay)
      );
      if (matchingRoute) {
        setSelectedRouteId(matchingRoute._id);
      }
    }
  }, [selectedTeamId, selectedDay, routes]);

  // Load OMP when Team and Day are selected
  useEffect(() => {
    if (selectedTeamId && selectedDay) {
      dispatch(fetchOmp({ teamId: selectedTeamId, day: selectedDay, routeId: selectedRouteId }));
    } else {
      dispatch(clearOmp());
      methods.reset({});
    }
  }, [selectedTeamId, selectedDay, selectedRouteId, dispatch, methods]);

  // Sync loaded data to form
  useEffect(() => {
    if (ompData) {
      methods.reset(withHouseholdChildren05(ompData));
      if (ompData.route) setSelectedRouteId(ompData.route);
    }
  }, [ompData, methods]);

  // Filter for Mobile Teams only
  const mobileTeams = teams.filter(t => t.teamType === "Mobile");
  const isFinalized = ompData?.status === "Finalized";

  // Filter routes for this team & day if available, otherwise show all routes for area
  const teamRoutes = routes.filter(
    (r) =>
      (!selectedTeamId || r.team?._id === selectedTeamId || r.team === selectedTeamId) &&
      (!selectedDay || Number(r.campaignDay) === Number(selectedDay))
  );
  const displayedRoutes = teamRoutes.length > 0 ? teamRoutes : routes;

  const handleSaveDraft = async (data) => {
    if (!selectedTeamId || !selectedDay || !selectedRouteId) {
      alert(t("selectTeamDayRouteBeforeSaving"));
      return;
    }
    
    const payload = { ...data, routeId: selectedRouteId };
    const result = await dispatch(saveOmpDraft({ teamId: selectedTeamId, day: selectedDay, data: payload }));
    if (saveOmpDraft.fulfilled.match(result)) setTotalsRevision(value => value + 1);
  };

  const handleFinalize = async () => {
    if (window.confirm(t("finalizeOmpConfirm"))) {
      const result = await dispatch(finalizeOmp({ teamId: selectedTeamId, day: selectedDay }));
      if (finalizeOmp.fulfilled.match(result)) setTotalsRevision(value => value + 1);
    }
  };

  const tabs = [
    { label: t("ompSnapshotTab"), component: <OmpSnapshot data={ompData} /> },
    { label: t("ompLocationTab"), component: <TabSetupLocation /> },
    { label: t("ompPopulationTab"), component: <TabPopulation /> },
    { label: t("ompMaterialsTab"), component: <TabMaterials /> }
  ];

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <h2 className="text-2xl font-bold text-gray-800">{t("operationalMicroPlanTitle")}</h2>
        <div className="flex w-full flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap lg:w-auto lg:items-center">
          {context?.areaName && (
            <span className="text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded">
              {t("area")}: <strong className="text-gray-800">{context.areaName} ({context.areaNo})</strong>
            </span>
          )}
          <ExportExcelButton collectionName="omp" campaignId={context?.campaign?._id} teamId={selectedTeamId} disabled={!selectedTeamId || !context?.campaign?._id} />
        </div>
      </div>
      
      {/* Selection Header */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
        <div>
          <label className="block text-sm font-medium text-gray-700">{t("selectMobileTeam")}</label>
          <select 
            value={selectedTeamId}
            onChange={(e) => setSelectedTeamId(e.target.value)}
            className="mt-1 block min-h-[44px] w-full px-3 py-2 border border-gray-300 rounded-md"
          >
            <option value="">{t("selectTeam")}</option>
            {mobileTeams.map(team => (
              <option key={team._id} value={team._id}>{t("team")} {team.teamNo} ({team.leader?.name})</option>
            ))}
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700">{t("campaignDay")}</label>
          <select 
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value)}
            className="mt-1 block min-h-[44px] w-full px-3 py-2 border border-gray-300 rounded-md"
          >
            <option value="">{t("selectDay")}</option>
            <option value="1">{t("geoDay", { day: 1 })}</option>
            <option value="2">{t("geoDay", { day: 2 })}</option>
            <option value="3">{t("geoDay", { day: 3 })}</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">{t("assignedRoute")}</label>
          <select 
            value={selectedRouteId}
            onChange={(e) => setSelectedRouteId(e.target.value)}
            disabled={isFinalized}
            className="mt-1 block min-h-[44px] w-full px-3 py-2 border border-gray-300 rounded-md disabled:bg-gray-100"
          >
            <option value="">{t("selectRoute")}</option>
            {displayedRoutes.map(r => (
              <option key={r._id} value={r._id}>
                {t("route")} {r.routeNo}: {r.routeName} ({t("geoDay", { day: r.campaignDay })})
              </option>
            ))}
          </select>
        </div>
      </div>

      {!selectedTeamId || !selectedDay ? (
        <div className="bg-white p-8 text-center rounded-lg shadow border">
          <p className="text-gray-500">{t("selectMobileTeamDayHint")}</p>
        </div>
      ) : (
        <div className="flex min-w-0 flex-col rounded-lg bg-white shadow">
          <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6 ${isFinalized ? "bg-red-50 text-red-800" : "bg-blue-50 text-blue-800"}`}>
            <span className="font-semibold">{t("status")}: {ompData?.status ? t(`ampStatus${ompData.status}`, { defaultValue: ompData.status }) : t("noDraftYet")}</span>
            {isFinalized && <span className="text-sm font-medium">{t("lockedReadOnly")}</span>}
          </div>

          <FormProvider {...methods}>
            <form onSubmit={methods.handleSubmit(handleSaveDraft)} className="flex flex-col flex-1">
              <nav className="border-b bg-slate-50 p-4" aria-label={t("ompStepsLabel")}>
                <div className="mb-2 flex justify-between gap-2 text-sm font-semibold text-slate-800"><span>{t("ompStepProgress", { current: activeTab + 1, total: tabs.length, name: tabs[activeTab].label })}</span><span>{(activeTab + 1) * 25}%</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-blue-100" role="progressbar" aria-label={t("ompStepsLabel")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={(activeTab + 1) * 25}><div className="h-full bg-blue-700 transition-all" style={{ width: `${(activeTab + 1) * 25}%` }} /></div>
                <div className="mt-4 hidden grid-cols-4 gap-2 md:grid">{tabs.map((tab, idx) => <button key={tab.label} type="button" onClick={() => setActiveTab(idx)} aria-current={activeTab === idx ? "step" : undefined} className={`min-h-[44px] rounded-lg px-3 py-2 text-sm font-semibold ${activeTab === idx ? "bg-blue-700 text-white shadow" : "border bg-white text-slate-700 hover:bg-blue-50"}`}>{idx + 1}. {tab.label}</button>)}</div>
              </nav>

              <div className="min-w-0 p-3 sm:p-6">
                <fieldset disabled={isFinalized}>
                  {tabs[activeTab].component}
                </fieldset>
              </div>

              <div className="flex items-center justify-between gap-3 border-t bg-white p-3 sm:px-6">
                <button type="button" disabled={activeTab === 0} onClick={() => setActiveTab(tab => tab - 1)} className="min-h-[44px] rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-50">{t("ompPreviousStep")}</button>
                <button type="button" disabled={activeTab === tabs.length - 1} onClick={() => setActiveTab(tab => tab + 1)} className="min-h-[44px] rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{t("ompNextStep")}</button>
              </div>
              <div className="sticky bottom-0 z-40 flex gap-2 border-t bg-white p-3 shadow-lg md:static md:justify-end md:gap-4 md:p-6 md:shadow-none">
                <button
                  type="submit"
                  disabled={isFinalized || loading || !selectedRouteId}
                  className="min-h-[44px] flex-1 rounded bg-blue-600 px-3 py-2 text-white hover:bg-blue-700 disabled:opacity-50 md:flex-none md:px-6"
                  title={!selectedRouteId ? t("selectAssignedRoute") : ""}
                >
                  {loading ? t("saving") : t("saveDraft")}
                </button>
                <button
                  type="button"
                  onClick={methods.handleSubmit(handleFinalize)}
                  disabled={isFinalized || !ompData?._id}
                  className="min-h-[44px] flex-1 rounded bg-green-600 px-3 py-2 text-white hover:bg-green-700 disabled:opacity-50 md:flex-none md:px-6"
                >
                  {t("ucmpSubmitFinalize")}
                </button>
              </div>
            </form>
          </FormProvider>
        </div>
      )}
      <OmpTeamTotals key={`${selectedTeamId}-${context?.campaign?._id || ''}`} teamId={selectedTeamId} campaignId={context?.campaign?._id} refreshKey={totalsRevision} />
    </div>
  );
};

export default OmpPage;
