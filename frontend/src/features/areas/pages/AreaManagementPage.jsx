import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createNewArea, editArea, removeArea } from "../store/areaSlice";
import { areaService } from "../services/area.service";
import { useServerList } from "../../../components/shared/useServerList";
import ServerListControls, { ServerListPagination } from "../../../components/shared/ServerListControls";
import { fetchCampaigns } from "../../campaigns/store/campaignSlice";
import { fetchAICs } from "../../aics/store/aicSlice";
import { createAreaSchema } from "../validations/area.schema";
import Modal from "../../../components/shared/Modal";
import { useTranslation } from "react-i18next";
import "../../../i18n/i18n";
import ActionIcon from "../../../components/shared/ActionIcon";
import ProfileAvatar from "../../../components/shared/ProfileAvatar";

const AreaManagementPage = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const pageLabels = t("ucmoPageLabels", { returnObjects: true });
  const ucmoLabel = (text) => pageLabels[text] || text;
  const { campaigns } = useSelector((state) => state.campaigns);
  const { aics } = useSelector((state) => state.aics);
  const { loading: savingArea } = useSelector((state) => state.areas);

  const [selectedCampaignId, setSelectedCampaignId] = useState("");
  const [query, setQuery] = useState({ page: 1, limit: 10, search: "", aicId: "", sort: "areaNo", order: "asc" });
  const loadAreas = useCallback((params, signal) => areaService.listAreasForCampaign(selectedCampaignId, params, signal), [selectedCampaignId]);
  const { items: areas, total, occupiedAicIds = [], loading: areasLoading, error, refresh } = useServerList(loadAreas, query, Boolean(selectedCampaignId), selectedCampaignId);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingArea, setEditingArea] = useState(null);
  const [viewingArea, setViewingArea] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createAreaSchema),
  });

  const {
    register: registerEdit,
    handleSubmit: handleSubmitEdit,
    reset: resetEdit,
    setValue: setEditValue,
    formState: { errors: editErrors },
  } = useForm({
    resolver: zodResolver(createAreaSchema),
  });

  // Initial data load for Campaigns and all registered AICs
  useEffect(() => {
    dispatch(fetchCampaigns());
    dispatch(fetchAICs());
  }, [dispatch]);

  const selectedCampaign = campaigns.find((c) => c._id === selectedCampaignId);

  // Only campaign AICs can be selected; each can hold one area in that campaign.
  const assignedAicsToCampaign = aics.filter((aic) =>
    selectedCampaign?.aics?.some((assigned) => String(assigned?._id || assigned) === String(aic._id))
  );
  const occupiedIds = new Set(occupiedAicIds.map(String));
  const availableAicsForCreate = assignedAicsToCampaign.filter((aic) => !occupiedIds.has(String(aic._id)));
  const availableAicsForEdit = assignedAicsToCampaign.filter((aic) =>
    !occupiedIds.has(String(aic._id)) || String(editingArea?.aic?._id || editingArea?.aic) === String(aic._id)
  );

  const onSubmit = async (data) => {
    if (!selectedCampaignId) return;

    const payload = {
      ...data,
      campaignId: selectedCampaignId,
    };

    const resultAction = await dispatch(createNewArea(payload));
    if (createNewArea.fulfilled.match(resultAction)) {
      setIsModalOpen(false);
      reset();
      refresh();
    }
  };

  const handleOpenEdit = (area) => {
    setEditingArea(area);
    setEditValue("areaNo", area.areaNo);
    setEditValue("areaName", area.areaName);
    setEditValue("areaDescription", area.areaDescription || "");
    const aicIdValue = typeof area.aic === "object" ? area.aic?._id : area.aic;
    setEditValue("aicId", aicIdValue || "");
  };

  const onEditSubmit = async (data) => {
    if (!editingArea) return;

    const resultAction = await dispatch(
      editArea({
        id: editingArea._id,
        areaData: data,
      })
    );

    if (editArea.fulfilled.match(resultAction)) {
      setEditingArea(null);
      resetEdit();
      refresh();
    }
  };

  const handleDeleteArea = async (area) => {
    if (
      window.confirm(
        `Are you sure you want to delete Area ${area.areaNo} ("${area.areaName}")? This action cannot be undone.`
      )
    ) {
      const resultAction = await dispatch(removeArea(area._id));
      if (removeArea.fulfilled.match(resultAction)) refresh();
    }
  };

  const isPlanningPhase = selectedCampaign?.status === "Planning";
  const isCompleted = selectedCampaign?.status === "Completed";

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
        <h2 className="text-2xl font-bold text-gray-800">{t("manageAreasTitle")}</h2>
          <p className="text-sm text-gray-500 mt-1">{ucmoLabel("Create, update, and manage designated areas and their assigned Area Incharges (AICs).")}</p>
        </div>

        <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row md:items-center md:gap-4">
          <select
            value={selectedCampaignId}
            onChange={(e) => { setSelectedCampaignId(e.target.value); setQuery(current => ({ ...current, page: 1, aicId: "" })); }}
            className="block w-full md:w-64 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          >
          <option value="">{t("selectCampaign")}</option>
            {campaigns.map((camp) => (
              <option key={camp._id} value={camp._id}>
                {camp.campaignName} ({camp.status})
              </option>
            ))}
          </select>

          <button
            onClick={() => setIsModalOpen(true)}
            disabled={!selectedCampaignId || !isPlanningPhase}
            className="w-full md:w-auto bg-blue-600 text-white px-4 py-2 rounded shadow hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
            title={!isPlanningPhase ? "Areas can only be created during the Planning phase" : ""}
          >
            + {t("createAssignArea")}
          </button>
        </div>
      </div>

      {selectedCampaignId && <ServerListControls mobileSearch separatePagination query={query} setQuery={setQuery} total={total} loading={areasLoading} label="areas"
        filters={[{ key: "aicId", label: "Assigned AIC", options: [
          { value: "", label: "All AICs" },
          ...assignedAicsToCampaign.map(aic => ({ value: aic._id, label: `${aic.aicName} (${aic.aicNo})` }))
        ] }]}
        sorts={[{ value: "areaNo", label: "Area number" }, { value: "areaName", label: "Area name" }, { value: "createdAt", label: "Created" }]} />}
      {error && <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {!selectedCampaignId ? (
        <div className="bg-white p-8 text-center rounded-lg shadow border border-gray-200">
            <p className="text-gray-500">{t("selectCampaignAreasHint")}</p>
        </div>
      ) : areasLoading ? (
            <p className="text-gray-500">{t("loadingAreas")}</p>
      ) : (
        <><div className="space-y-3 md:hidden">{areas.map(area => <article key={area._id} className="rounded-lg border bg-white p-4 shadow-sm">
          <button type="button" onClick={() => setViewingArea(area)} className="w-full text-start"><strong className="block">{area.areaName}</strong><span className="text-sm text-gray-500">{t("areaNo")}: {area.areaNo}</span>{area.areaDescription && <span className="mt-1 block text-sm text-gray-500">{area.areaDescription}</span>}</button>
          <div className="mt-4 text-sm"><span className="text-gray-500">{t("assignedAic")}</span><div className="mt-2 flex items-center gap-3"><ProfileAvatar image={area.aic?.profileImage} name={area.aic?.aicName} className="h-11 w-11 shrink-0 text-xs text-slate-700" /><div><strong className="block">{area.aic?.aicName || "Unknown AIC"}</strong><span className="block text-gray-500">AIC No: {area.aic?.aicNo || "—"}</span><span className="block text-gray-500">{area.aic?.phoneNumber || "N/A"}</span></div></div></div>
          <div className="mt-4 flex flex-wrap gap-2 border-t pt-3"><button type="button" onClick={() => handleOpenEdit(area)} disabled={isCompleted} className="min-h-[44px] rounded px-3 py-2 text-blue-700 disabled:opacity-40">{t("edit")}</button><button type="button" onClick={() => handleDeleteArea(area)} disabled={!isPlanningPhase} className="min-h-[44px] rounded px-3 py-2 text-red-700 disabled:opacity-40">{t("delete")}</button></div>
        </article>)}{!areas.length && <p className="rounded border bg-white p-6 text-center text-sm text-gray-500">{ucmoLabel("No areas have been created and assigned for this campaign yet.")}</p>}</div><div className="hidden bg-white shadow rounded-lg overflow-x-auto border border-gray-200 md:block">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{t("areaNo")}</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{t("areaName")}</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{t("assignedAic")}</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{t("aicPhone")}</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">{t("actions")}</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {areas.map((area) => (
                <tr key={area._id} onClick={() => setViewingArea(area)} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                    <span className="px-2.5 py-1 rounded bg-blue-50 text-blue-700 font-mono text-xs">
                      {area.areaNo}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div className="font-medium">{area.areaName}</div>
                    {area.areaDescription && (
                      <div className="text-xs text-gray-400 mt-0.5">{area.areaDescription}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    <div className="flex items-center gap-3">
                    <ProfileAvatar image={area.aic?.profileImage} name={area.aic?.aicName} className="h-9 w-9 text-xs text-slate-700" />
                    <div>
                    <span className="font-medium text-gray-900">{area.aic?.aicName || "Unknown AIC"}</span>
                    {area.aic?.aicNo && (
                      <span className="text-xs text-gray-500 block">AIC No: {area.aic?.aicNo}</span>
                    )}
                    </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {area.aic?.phoneNumber || "N/A"}
                  </td>
                  <td className="px-6 py-4 bg-gray-100 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={(event) => { event.stopPropagation(); handleOpenEdit(area); }}
                      disabled={isCompleted}
                      className="text-blue-600 hover:text-blue-900 mr-4 disabled:opacity-40 disabled:cursor-not-allowed"
                      title={isCompleted ? "Completed campaigns cannot be modified" : "Edit Area"}
                    >
                      <span className="inline-flex items-center gap-1"><ActionIcon name="edit" />{ucmoLabel("Edit")}</span>
                    </button>
                    <button
                      onClick={(event) => { event.stopPropagation(); handleDeleteArea(area); }}
                      disabled={!isPlanningPhase}
                      className="text-red-600 hover:text-red-900 disabled:opacity-40 disabled:cursor-not-allowed"
                      title={!isPlanningPhase ? "Areas can only be deleted during the Planning phase" : "Delete Area"}
                    >
                      <span className="inline-flex items-center gap-1"><ActionIcon name="delete" />{ucmoLabel("Delete")}</span>
                    </button>
                  </td>
                </tr>
              ))}
              {areas.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-sm text-gray-500">{ucmoLabel("No areas have been created and assigned for this campaign yet.")}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div></>
      )}

      {selectedCampaignId && <ServerListPagination mobileCentered query={query} setQuery={setQuery} total={total} loading={areasLoading} label="areas" />}

      {/* Read-only Area Details Modal */}
      <Modal isOpen={!!viewingArea} onClose={() => setViewingArea(null)} title={`View Area: ${viewingArea?.areaName || ""}`}>
        {viewingArea && (
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><dt className="text-xs font-semibold uppercase text-gray-500">{ucmoLabel("Area Number")}</dt><dd className="mt-1 text-gray-900">{viewingArea.areaNo || "—"}</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-gray-500">{ucmoLabel("Area Name")}</dt><dd className="mt-1 text-gray-900">{viewingArea.areaName || "—"}</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-gray-500">{ucmoLabel("Assigned AIC")}</dt><dd className="mt-1 text-gray-900">{viewingArea.aic?.aicName || "Unknown AIC"}</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-gray-500">{ucmoLabel("AIC Number")}</dt><dd className="mt-1 text-gray-900">{viewingArea.aic?.aicNo || "—"}</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-gray-500">{ucmoLabel("AIC Phone")}</dt><dd className="mt-1 text-gray-900">{viewingArea.aic?.phoneNumber || "N/A"}</dd></div>
            </dl>
            <div>
              <div className="text-xs font-semibold uppercase text-gray-500">{ucmoLabel("Description")}</div>
              <div className="mt-1 rounded-md border border-gray-200 bg-white p-3 text-gray-700 whitespace-pre-wrap">{viewingArea.areaDescription || "No description provided."}</div>
            </div>
            <div className="flex justify-end border-t pt-4">
              <button type="button" onClick={() => setViewingArea(null)} className="px-4 py-2 border rounded text-gray-600 hover:bg-gray-50 text-sm">{ucmoLabel("Close")}</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Create Area Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={ucmoLabel("Create Area & Assign AIC")}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">{ucmoLabel("Area Number")}</label>
              <input
                type="text"
                placeholder={ucmoLabel("e.g. 01")}
                {...register("areaNo")}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
              {errors.areaNo && <p className="text-sm text-red-600 mt-1">{errors.areaNo.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">{ucmoLabel("Area Name")}</label>
              <input
                type="text"
                placeholder={ucmoLabel("e.g. Sector 4 East")}
                {...register("areaName")}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
              {errors.areaName && <p className="text-sm text-red-600 mt-1">{errors.areaName.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">{ucmoLabel("Area Description (Optional)")}</label>
            <textarea
              {...register("areaDescription")}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm"
              rows="2"
              placeholder={ucmoLabel("e.g. Covers blocks 1-12 and main market")}
            ></textarea>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">{ucmoLabel("Assign to AIC")}</label>
            <select
              {...register("aicId")}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm"
            >
              <option value="">{ucmoLabel("-- Select an Assigned AIC --")}</option>
              {availableAicsForCreate.map((aic) => (
                <option key={aic._id} value={aic._id}>
                  {aic.aicName} (AIC No: {aic.aicNo})
                </option>
              ))}
            </select>
            {errors.aicId && <p className="text-sm text-red-600 mt-1">{errors.aicId.message}</p>}
            {assignedAicsToCampaign.length === 0 && (
              <p className="text-sm text-orange-600 mt-2">{ucmoLabel("No AICs are assigned to this campaign yet. Please assign AICs first in the AIC Management tab.")}</p>
            )}
            {assignedAicsToCampaign.length > 0 && availableAicsForCreate.length === 0 && (
              <p className="text-sm text-orange-600 mt-2">{t("areaAllAicsAssigned")}</p>
            )}
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 border border-gray-300 rounded text-sm text-gray-700 hover:bg-gray-50"
            >{ucmoLabel("Cancel")}</button>
            <button
              type="submit"
              disabled={savingArea || areasLoading || availableAicsForCreate.length === 0}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 text-sm font-medium"
            >
              {savingArea ? t("saving") : t("createAssign")}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Area Modal */}
      <Modal isOpen={!!editingArea} onClose={() => setEditingArea(null)} title={`Edit Area: ${editingArea?.areaName || ""}`}>
        <form onSubmit={handleSubmitEdit(onEditSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">{ucmoLabel("Area Number")}</label>
              <input
                type="text"
                {...registerEdit("areaNo")}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
              {editErrors.areaNo && <p className="text-sm text-red-600 mt-1">{editErrors.areaNo.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">{ucmoLabel("Area Name")}</label>
              <input
                type="text"
                {...registerEdit("areaName")}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
              {editErrors.areaName && <p className="text-sm text-red-600 mt-1">{editErrors.areaName.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">{ucmoLabel("Area Description (Optional)")}</label>
            <textarea
              {...registerEdit("areaDescription")}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm"
              rows="2"
            ></textarea>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">{ucmoLabel("Assigned AIC")}</label>
            <select
              {...registerEdit("aicId")}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm"
            >
              <option value="">{ucmoLabel("-- Select an Assigned AIC --")}</option>
              {availableAicsForEdit.map((aic) => (
                <option key={aic._id} value={aic._id}>
                  {aic.aicName} (AIC No: {aic.aicNo})
                </option>
              ))}
            </select>
            {editErrors.aicId && <p className="text-sm text-red-600 mt-1">{editErrors.aicId.message}</p>}
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setEditingArea(null)}
              className="px-4 py-2 border border-gray-300 rounded text-sm text-gray-700 hover:bg-gray-50"
            >{ucmoLabel("Cancel")}</button>
            <button
              type="submit"
              disabled={savingArea}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 text-sm font-medium"
            >
              {savingArea ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AreaManagementPage;
