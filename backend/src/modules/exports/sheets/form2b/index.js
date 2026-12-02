import mongoose from 'mongoose';
import { Form2B } from '../../../form2b/form2b.model.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { mapForm2B } from './form2b.mapper.js';
import { drawForm2B } from './form2b.layout.js';

export default {key:'form2b',async load({campaignId,campaignDay,form2bId,user}) {
  if(user?.role !== 'UCI') throw new ApiError(403,'Only the owning UCMO may export Form 2B.');
  if(form2bId && (typeof form2bId !== 'string' || !mongoose.isObjectIdOrHexString(form2bId))) throw new ApiError(400,'Invalid form2bId.');
  if(!form2bId && (typeof campaignId !== 'string' || !mongoose.isObjectIdOrHexString(campaignId) || !Number.isInteger(Number(campaignDay)) || Number(campaignDay)<1 || Number(campaignDay)>7)) throw new ApiError(400,'Valid campaignId and campaignDay are required.');
  const doc=await Form2B.findOne(form2bId ? {_id:form2bId} : {campaign:campaignId,campaignDay:Number(campaignDay),uci:user._id}).populate('reopenedBy','uciName').lean();
  if(!doc) throw new ApiError(404,'Form 2B not found.');
  if(String(doc.uci)!==String(user._id)) throw new ApiError(403,'Not authorized to export this Form 2B.');
  return doc;
},build:record=>drawForm2B(mapForm2B(record)),filename(record){const d=mapForm2B(record);const safe=v=>String(v || 'unknown').replace(/[^a-z0-9_-]+/gi,'_').slice(0,60);return `Form2B_Day${safe(d.campaignDay)}_${safe(d.ucName)}_${safe(d.campaignName)}_${Date.now()}.xlsx`;}};
