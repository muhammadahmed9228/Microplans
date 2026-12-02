import mongoose from 'mongoose';
import { Form2A } from '../../../form2a/form2a.model.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { mapForm2A } from './form2a.mapper.js';
import { drawForm2A } from './form2a.layout.js';

export async function loadForm2A({campaignId, campaignDay, form2aId, user}) {
  if (!['AIC', 'UCI'].includes(user?.role)) throw new ApiError(403, 'Not authorized to export Form 2A.');
  if (!form2aId && user.role === 'UCI') throw new ApiError(400, 'form2aId is required');
  if (form2aId && (typeof form2aId !== 'string' || !mongoose.isObjectIdOrHexString(form2aId))) throw new ApiError(400, 'Invalid form2aId.');
  if (!form2aId && (typeof campaignId !== 'string' || !mongoose.isObjectIdOrHexString(campaignId) || !Number.isInteger(Number(campaignDay)) || Number(campaignDay) < 1 || Number(campaignDay) > 7)) throw new ApiError(400, 'Valid campaignId and campaignDay are required.');
  const filter = form2aId ? {_id:form2aId} : {campaign:campaignId,campaignDay:Number(campaignDay),aic:user._id};
  const record = await Form2A.findOne(filter).populate('aic','phoneNumber').populate('reopenedBy','uciName').lean();
  if (!record) throw new ApiError(404, 'Form 2A not found.');
  const owner = user.role === 'AIC' ? record.aic?._id : record.uci;
  if (!owner || String(owner) !== String(user._id)) throw new ApiError(403, 'Not authorized to export this Form 2A.');
  return record;
}

export default {
  key:'form2a', load:loadForm2A,
  build(record) { return drawForm2A(mapForm2A(record)); },
  filename(record) { const d=mapForm2A(record); const safe=v=>String(v || 'unknown').replace(/[^a-z0-9_-]+/gi,'_').slice(0,60); return `Form2A_Day${safe(d.campaignDay)}_${safe(d.areaName)}_${safe(d.campaignName)}_${Date.now()}.xlsx`; }
};
