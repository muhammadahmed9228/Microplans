import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  normalizedCnic: { type: String, required: true, unique: true, match: /^\d{13}$/ },
  role: { type: String, enum: ['UCMO', 'AIC'], required: true, immutable: true }
}, { timestamps: true });

const sheetSchema = new mongoose.Schema({
  type: { type: String, enum: ['ucmp', 'amp', 'omp'], required: true },
  number: { type: Number, required: true },
  ownerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'TemporaryUser', required: true, index: true },
  ownerCnic: { type: String, required: true, index: true, select: false },
  ownerRole: { type: String, enum: ['UCMO', 'AIC'], required: true },
  status: { type: String, enum: ['Draft', 'Finalized'], default: 'Draft', index: true },
  deletedAt: { type: Date, default: null, index: true },
  version: { type: Number, default: 1 },
  lastUpdatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'TemporaryUser', required: true },
  data: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true, optimisticConcurrency: true });
sheetSchema.index({ type: 1, number: 1 }, { unique: true });
const counterSchema = new mongoose.Schema({ _id: String, value: { type: Number, default: 0 } });
const versionSchema = new mongoose.Schema({ sheetId: { type: mongoose.Schema.Types.ObjectId, required: true }, ownerUserId: { type: mongoose.Schema.Types.ObjectId, required: true }, version: { type: Number, required: true }, data: mongoose.Schema.Types.Mixed, exportedAt: { type: Date, default: Date.now } });
versionSchema.index({ sheetId: 1, version: 1 }, { unique: true });

export const TemporaryUser = mongoose.model('TemporaryUser', userSchema);
export const TemporarySheet = mongoose.model('TemporarySheet', sheetSchema);
export const TemporaryCounter = mongoose.model('TemporaryCounter', counterSchema);
export const TemporaryVersion = mongoose.model('TemporaryVersion', versionSchema);
