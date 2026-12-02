import mongoose from 'mongoose';
import { TallySheet } from '../../../tallySheet/tallySheet.model.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { mapTallySheet } from './tallysheet.mapper.js';
import { drawTallySheet } from './tallysheet.layout.js';

export async function loadTallySheet({campaignId,campaignDay,teamId,tallySheetId,user}) {
  if (!['FieldTeam','AIC','UCI'].includes(user?.role)) throw new ApiError(403,'Not authorized to export this tally sheet.');
  const valid = id => typeof id === 'string' && mongoose.isObjectIdOrHexString(id);
  if (tallySheetId && !valid(tallySheetId)) throw new ApiError(400,'Invalid tally sheet ID.');
  if (!tallySheetId && (!valid(campaignId) || !Number.isInteger(Number(campaignDay)) || Number(campaignDay)<1 || Number(campaignDay)>3 || (user.role !== 'FieldTeam' && !valid(teamId)))) throw new ApiError(400,'Valid campaign, day and team are required.');
  const query=tallySheetId ? {_id:tallySheetId} : {campaign:campaignId,campaignDay:Number(campaignDay),team:user.role==='FieldTeam' ? user._id : teamId};
  const doc=await TallySheet.findOne(query).populate('reopenedBy','aicName').lean();
  if(!doc) throw new ApiError(404,'Tally sheet not found.');
  const owner=user.role==='FieldTeam' ? doc.team : user.role==='AIC' ? doc.aic : doc.uci;
  if(!owner || String(owner)!==String(user._id)) throw new ApiError(403,'Not authorized to export this tally sheet.');
  return doc;
}

export default { key:'tallysheet', load:loadTallySheet, build:record=>drawTallySheet(mapTallySheet(record)), filename(record){const d=mapTallySheet(record);const safe=v=>String(v || 'unknown').replace(/[^a-z0-9_-]+/gi,'_').slice(0,60);return `Tally_Team${safe(d.teamNo)}_Day${safe(d.campaignDay)}_${safe(d.campaignName)}_${Date.now()}.xlsx`;}};
