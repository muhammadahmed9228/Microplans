import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useForm, FormProvider } from "react-hook-form";
import { fetchFixedSheet, saveFixedSheetDraft, finalizeFixedSheet, reopenFixedSheet, clearFixedSheet } from "../store/fixedSheetSlice";
import { fetchTeams } from "../../teams/store/teamSlice";
import { fetchGeography } from "../../geography/store/geographySlice";
import { TabVaccinated, TabMedical } from "../components/FixedSheetTabs";
import FixedSheetSummary from "../components/FixedSheetSummary";
import FixedSheetSnapshot from "../components/FixedSheetSnapshot";
import SectionLogistics from "../../tallySheet/components/SectionLogistics";
import { useTranslation } from "react-i18next";
import "../../../i18n/i18n";
import ExportExcelButton from "../../../components/shared/ExportExcelButton";
import { useFieldDayAssignment } from "../../fieldDay/useFieldDayAssignment";
import FieldDayNotice from "../../fieldDay/FieldDayNotice";
import AssignedGeographyImage from "../../geography/components/AssignedGeographyImage";

const FixedSheetPage = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { data: sheetData, loading } = useSelector((state) => state.fixedSheet);
  const { teams } = useSelector((state) => state.teams);
  const { points } = useSelector((state) => state.geography);
  const context = useSelector((state) => state.context);

  const { user } = useSelector(state => state.auth);
  const isFieldTeam = user?.role === "FieldTeam";
  const isAic = user?.role === "AIC";
  const dayControl = useFieldDayAssignment("Fixed");
  const selectedAssignment = dayControl.selectedAssignment;

  const [selectedTeamId, setSelectedTeamId] = useState(isFieldTeam ? user._id : "");
  const [selectedDay, setSelectedDay] = useState("");
  const [selectedPointId, setSelectedPointId] = useState("");
  const [activeTab, setActiveTab] = useState(0);

  const activeAreaId = context?.areaId;
  const operationalDay = isFieldTeam ? selectedAssignment?.campaignDay?.toString() || "" : selectedDay;
  const operationalPointId = isFieldTeam ? selectedAssignment?.assignmentId : selectedPointId;
  const operationalCampaignId = isFieldTeam ? selectedAssignment?.campaignId : context?.campaign?._id;

  useEffect(() => {
    if (!isFieldTeam) dispatch(fetchTeams());
    if (activeAreaId) dispatch(fetchGeography(activeAreaId));
  }, [dispatch, isFieldTeam, activeAreaId]);

  const methods = useForm({
    defaultValues: sheetData || { vaccinatedChildren: [], unvaccinatedChildren: [] }
  });

  const fixedTeams = teams.filter(t => t.teamType === "Fixed");
  const fixedPoints = points.filter(p => p.pointType === "Fixed");

  // When team and day change, auto-detect assigned Fixed Point if available
  useEffect(() => {
    if (selectedTeamId && selectedDay && fixedPoints.length > 0) {
      const matchingPoint = fixedPoints.find(
        (p) =>
          (p.team?._id === selectedTeamId || p.team === selectedTeamId) &&
          Number(p.campaignDay) === Number(selectedDay)
      );
      if (matchingPoint) {
        // The selected point is synchronized from the assigned team/day context.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSelectedPointId(matchingPoint._id);
      }
    }
  }, [selectedTeamId, selectedDay, fixedPoints]);

  useEffect(() => {
    if (selectedTeamId && operationalDay) {
      dispatch(fetchFixedSheet({ teamId: selectedTeamId, day: operationalDay, pointId: operationalPointId, campaignId: operationalCampaignId }));
    } else {
      dispatch(clearFixedSheet());
      methods.reset();
    }
  }, [selectedTeamId, operationalDay, operationalPointId, operationalCampaignId, dispatch, methods]);

  useEffect(() => {
    if (sheetData) {
      methods.reset(sheetData);
      // The server-selected point must be reflected in the controlled selector.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (sheetData.point) setSelectedPointId(sheetData.point);
    }
  }, [sheetData, methods]);

  const isFinalized = sheetData?.status === "Finalized";
    const sheetReady = !isFieldTeam || (sheetData && String(sheetData.point) === String(operationalPointId) && Number(sheetData.campaignDay) === Number(operationalDay) && String(sheetData.campaign) === String(operationalCampaignId));

  // Filter points for this team & day if available, otherwise show all fixed points
  const teamPoints = fixedPoints.filter(
    (p) =>
      (!selectedTeamId || p.team?._id === selectedTeamId || p.team === selectedTeamId) &&
      (!selectedDay || Number(p.campaignDay) === Number(selectedDay))
  );
  const displayedPoints = teamPoints.length > 0 ? teamPoints : fixedPoints;

  const handleSaveDraft = async (data) => {
    if (dayControl.readOnly || !sheetReady || loading) return;
    if (!selectedTeamId || !operationalDay || !operationalPointId) {
      alert(t("selectFixedPointBeforeSaving"));
      return;
    }
    const payload = { ...data, pointId: operationalPointId, campaignId: operationalCampaignId };
    await dispatch(saveFixedSheetDraft({ teamId: selectedTeamId, day: operationalDay, data: payload }));
  };

  const handleFinalize = async () => {
    if (dayControl.readOnly || !sheetReady || loading) return;
    if (window.confirm(t("finalizeFixedSheetConfirm"))) {
      await dispatch(finalizeFixedSheet({ teamId: selectedTeamId, day: operationalDay, campaignId: operationalCampaignId, pointId: operationalPointId }));
    }
  };

  const handleReopen = async () => {
    const reason = window.prompt("Enter the reason for reopening this Fixed Sheet:");
    if (reason?.trim()) {
      await dispatch(reopenFixedSheet({ teamId: selectedTeamId, day: selectedDay, reason }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-bold text-gray-800">{t("fixedTeamSheet")}</h2>
          <ExportExcelButton collectionName="fixedsheet" data={sheetData} disabled={!sheetData} />
        </div>
        {context?.areaName && (
          <span className="text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded">
            {t("area")}: <strong className="text-gray-800">{context.areaName} ({context.areaNo})</strong>
          </span>
        )}
      </div>

      {/* Target Selection Header */}
      <div className="bg-white p-4 rounded-lg shadow border grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {!isFieldTeam && (
          <div>
            <label className="block text-sm font-medium">{t("selectFixedTeam")}</label>
            <select value={selectedTeamId} onChange={e => setSelectedTeamId(e.target.value)} className="mt-1 w-full px-3 py-2 border rounded">
              <option value="">{t("choose")}</option>
              {fixedTeams.map(t => <option key={t._id} value={t._id}>Team {t.teamNo} ({t.leader?.name})</option>)}
            </select>
          </div>
        )}
        {!isFieldTeam && <div>
          <label className="block text-sm font-medium">{t("campaignDay")}</label>
          <select value={selectedDay} onChange={e => setSelectedDay(e.target.value)} className="mt-1 w-full px-3 py-2 border rounded">
            <option value="">{t("dayPlaceholder")}</option>
            {[1, 2, 3, 4, 5, 6, 7].map(d => (
              <option key={d} value={d}>Day {d}</option>
            ))}
          </select>
        </div>}
        {isFieldTeam ? <div className="md:col-span-2"><FieldDayNotice control={dayControl} dirty={methods.formState.isDirty} /></div> : <div>
          <label className="block text-sm font-medium">{t("fixedPointLocation")}</label>
          <select value={selectedPointId} onChange={e => setSelectedPointId(e.target.value)} disabled={isFinalized || dayControl.readOnly || !sheetReady || loading} className="mt-1 w-full px-3 py-2 border rounded disabled:bg-gray-100">
            <option value="">{t("selectPoint")}</option>
            {displayedPoints.map(p => <option key={p._id} value={p._id}>{p.pointNo} - {p.pointName} (Day {p.campaignDay})</option>)}
          </select>
        </div>}
      </div>

      {!selectedTeamId || !operationalDay ? (
        <div className="bg-white p-8 text-center rounded border shadow text-gray-500">
          {t(isFieldTeam ? "fieldDayWaitingHint" : "selectFixedTeamDayHint")}
        </div>
      ) : (
        <div className="min-w-0 overflow-hidden bg-white shadow rounded-lg flex flex-col">
          <div className={`px-6 py-3 border-b flex justify-between items-center ${isFinalized ? "bg-red-50" : "bg-blue-50"}`}>
            <span className="font-semibold text-gray-800">{t("status")}: {sheetData?.status || t("noDraft")}</span>
            {isFinalized && <span className="text-red-700 font-bold">{t("locked")}</span>}
          </div>

          <FormProvider {...methods}>
            <form onSubmit={methods.handleSubmit(handleSaveDraft)} className="flex flex-col">
              <div className="min-w-0 p-3 pb-0 sm:p-6 sm:pb-0">
                <FixedSheetSummary />
              </div>

              <div className="flex min-w-0 border-b bg-gray-50 mt-4 overflow-x-auto">
                <button type="button" onClick={() => setActiveTab(0)} className={`whitespace-nowrap px-6 py-3 text-sm font-bold ${activeTab === 0 ? 'border-b-2 border-blue-600 text-blue-700 bg-white' : 'text-gray-500'}`}>{t("snapshotTab")}</button>
                <button type="button" onClick={() => setActiveTab(1)} className={`whitespace-nowrap px-6 py-3 text-sm font-bold ${activeTab === 1 ? 'border-b-2 border-blue-600 text-blue-700 bg-white' : 'text-gray-500'}`}>{t("vaccinationsTab")}</button>
                <button type="button" onClick={() => setActiveTab(2)} className={`whitespace-nowrap px-6 py-3 text-sm font-bold ${activeTab === 2 ? 'border-b-2 border-blue-600 text-blue-700 bg-white' : 'text-gray-500'}`}>{t("medicalCasesTab")}</button>
                <button type="button" onClick={() => setActiveTab(3)} className={`whitespace-nowrap px-6 py-3 text-sm font-bold ${activeTab === 3 ? 'border-b-2 border-blue-600 text-blue-700 bg-white' : 'text-gray-500'}`}>{t("logisticsTab")}</button>
              </div>

              <div className="min-w-0 p-3 sm:p-6">
                <fieldset className="min-w-0" disabled={isFinalized || dayControl.readOnly || !sheetReady || loading}>
                  {activeTab === 0 && <><FixedSheetSnapshot snapshot={sheetData?.snapshot} day={operationalDay} /><AssignedGeographyImage kind="point" day={operationalDay} assignmentId={isFieldTeam ? operationalPointId : undefined} assignmentImage={isFieldTeam ? selectedAssignment?.image : undefined} /></>}
                  {activeTab === 1 && <TabVaccinated />}
                  {activeTab === 2 && <TabMedical />}
                  {activeTab === 3 && <SectionLogistics />}
                </fieldset>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t bg-gray-50 p-3 sm:flex-row sm:justify-end sm:p-6">
                {isAic && isFinalized && <button type="button" onClick={handleReopen} disabled={loading} className="px-6 py-2 bg-orange-600 text-white rounded hover:bg-orange-700 disabled:opacity-50">Reopen for correction</button>}
                <button type="submit" disabled={isFinalized || dayControl.readOnly || !sheetReady || loading || !operationalPointId} className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50">
                  {loading ? t("saving") : t("saveDraft")}
                </button>
                <button type="button" onClick={handleFinalize} disabled={isFinalized || dayControl.readOnly || !sheetReady || loading || !sheetData?._id} className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50">
                  {t("validateFinalize")}
                </button>
              </div>

            </form>
          </FormProvider>
        </div>
      )}
    </div>
  );
};

export default FixedSheetPage;
