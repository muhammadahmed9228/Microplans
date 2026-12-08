import { UCMP } from "./ucmp.model.js";
import { Campaign } from "../campaigns/campaign.model.js";
import { UCI } from "../users/uci.model.js";
import { ApiError } from "../../utils/ApiError.js";
import { calculateUcmpChildren, ucmpChildrenFields } from "./ucmp.total.js";

export const getUCMPData = async (campaignId, uciId) => {
    const ucmp = await UCMP.findOne({ campaign: campaignId, uci: uciId });
    if (ucmp) ucmp.totalChildren = calculateUcmpChildren(ucmp) ?? 0;
    return ucmp;
};

export const saveUCMPDraft = async (campaignId, uciId, payload) => {
    const campaign = await Campaign.findOne({ _id: campaignId, uci: uciId });
    if (!campaign) throw new ApiError(404, "Campaign not found or unauthorized");
    
    // Locked campaign records must be read-only[cite: 1]
    if (campaign.status !== "Planning") throw new ApiError(403, "UCMP can only be modified during the Planning phase");

    let ucmp = await UCMP.findOne({ campaign: campaignId });

    if (ucmp && ucmp.status === "Finalized") {
        throw new ApiError(403, "UCMP is already finalized and locked[cite: 1]");
    }

    // These optional counts must be non-negative whole numbers when supplied.
    const section7Counts = {};
    for (const field of ["teamsRequiringSpecialAttention", "vaccineCarrierRequired", "vaccineCarrierAvailable"]) {
        if (!Object.hasOwn(payload, field)) continue;
        const value = payload[field];
        if (value === "" || value === null || value === undefined) {
            section7Counts[field] = null;
        } else if ((typeof value !== "number" && (typeof value !== "string" || !/^\d+$/.test(value))) || !Number.isSafeInteger(Number(value)) || Number(value) < 0) {
            throw new ApiError(400, `${field} must be a non-negative whole number.`);
        } else {
            section7Counts[field] = Number(value);
        }
    }

    const uci = await UCI.findById(uciId);

    // Auto-population snapshot details
    const autoPopulatedFields = {
        sia: campaign.nameOfSIA,
        campaignName: campaign.campaignName,
        district: uci.district,
        tehsil: uci.townTehsil,
        ucName: uci.ucName,
        uciChargeName: uci.uciName,
        uciPhoneNo: uci.phoneNumber,
    };

    // Include existing values when a draft update supplies only some fields.
    const totalInputs = Object.fromEntries(ucmpChildrenFields.map(field => [field, Object.hasOwn(payload, field) ? payload[field] : ucmp?.[field]]));
    const totalChildren = calculateUcmpChildren(totalInputs) ?? 0;

    const dataToSave = {
        ...payload,
        ...section7Counts,
        ...autoPopulatedFields,
        totalChildren,
        campaign: campaignId,
        uci: uciId,
        status: "Draft" // Ensure it remains a draft via this method[cite: 1]
    };

    if (ucmp) {
        ucmp = await UCMP.findByIdAndUpdate(ucmp._id, dataToSave, { new: true });
    } else {
        ucmp = await UCMP.create(dataToSave);
    }

    return ucmp;
};

export const finalizeUCMP = async (campaignId, uciId) => {
    const ucmp = await UCMP.findOne({ campaign: campaignId, uci: uciId });
    if (!ucmp) throw new ApiError(404, "UCMP draft not found. Please save a draft first.");

    if (ucmp.status === "Finalized") {
        throw new ApiError(400, "UCMP is already finalized");
    }

    // Backend validation for finalization rules to ensure no empty critical fields[cite: 1]
    const requiredFields = [
        "ucSecretary", "vaccinatorName", "totalAICs", "currentCampaignTotalHH", "totalMobileTeams"
    ]; // Can be expanded based on strict business rules

    for (const field of requiredFields) {
        if (ucmp[field] === undefined || ucmp[field] === null || ucmp[field] === "") {
            throw new ApiError(400, `Cannot finalize: ${field} is missing`);
        }
    }

    ucmp.status = "Finalized";
    await ucmp.save();

    return ucmp;
};
