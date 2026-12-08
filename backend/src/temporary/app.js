import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { normalizeCnic } from './cnic.js';
import { TemporaryUser, TemporarySheet, TemporaryCounter, TemporaryVersion } from './models.js';
import ucmp from '../modules/exports/sheets/ucmp/index.js';
import amp from '../modules/exports/sheets/amp/index.js';
import omp from '../modules/exports/sheets/omp/index.js';
import { OMP_TOTAL_FIELDS } from '../modules/omp/omp.totals.js';
import { calculateUcmpChildren } from '../modules/ucmp/ucmp.total.js';
import { isSheetComplete } from './completeness.js';
import { renderSheetPdf } from './sheetPdf.js';

export const app = express();
app.disable('x-powered-by');
app.get('/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.status(200).json({ status: 'ok' });
});
app.use(cors({ origin: process.env.TEMP_FRONTEND_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/api/temp', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const fail = (status, message) => Object.assign(new Error(message), { status });
const roleAllows = (role, type) => role === 'UCMO' ? type === 'ucmp' : role === 'AIC' && ['amp', 'omp'].includes(type);
const currentStatus = status => ['Finalized', 'Verified'].includes(status) ? 'Finalized' : 'Draft';
const session = (res, user) => {
  const token = jwt.sign({ sub: String(user._id), role: user.role }, process.env.TEMP_JWT_SECRET, { expiresIn: '8h', audience: 'temporary-campaign', issuer: 'temporary-campaign' });
  res.cookie('tempSession', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 8 * 60 * 60 * 1000 });
  return { role: user.role, cnic: user.normalizedCnic };
};
const configuredAuthLimit = Number(process.env.TEMP_AUTH_RATE_LIMIT || 10000);
const authLimit = Number.isSafeInteger(configuredAuthLimit) && configuredAuthLimit > 0 ? configuredAuthLimit : 10000;
app.use(['/api/temp/auth/continue', '/api/temp/auth/create'], rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: authLimit,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many sign-in attempts. Please try again shortly.' },
}));
app.post('/api/temp/auth/continue', wrap(async (req, res) => {
  const cnic = normalizeCnic(req.body?.cnic);
  if (!cnic) throw fail(400, 'Enter a valid 13-digit CNIC.');
  const user = await TemporaryUser.findOne({ normalizedCnic: cnic });
  if (!user) return res.json({ exists: false });
  return res.json({ exists: true, user: session(res, user) });
}));
app.post('/api/temp/auth/create', wrap(async (req, res) => {
  const cnic = normalizeCnic(req.body?.cnic);
  if (!cnic) throw fail(400, 'Enter a valid 13-digit CNIC.');
  if (!['UCMO', 'AIC'].includes(req.body?.role) || req.body?.confirmed !== true) throw fail(400, 'Choose a role and confirm your details.');
  try {
    const user = await TemporaryUser.create({ normalizedCnic: cnic, role: req.body.role });
    return res.status(201).json({ user: session(res, user) });
  } catch (error) {
    if (error.code === 11000) throw fail(409, 'This CNIC already exists. Continue with your existing role.');
    throw error;
  }
}));
app.post('/api/temp/auth/logout', (req, res) => { res.clearCookie('tempSession'); res.sendStatus(204); });
app.use('/api/temp', wrap(async (req, res, next) => {
  let token;
  try { token = jwt.verify(req.cookies?.tempSession, process.env.TEMP_JWT_SECRET, { audience: 'temporary-campaign', issuer: 'temporary-campaign' }); } catch { throw fail(401, 'Your session has expired. Please enter your CNIC again.'); }
  const user = await TemporaryUser.findById(token.sub);
  if (!user || user.role !== token.role) throw fail(401, 'Your session has expired. Please enter your CNIC again.');
  req.user = user;
  next();
}));
app.get('/api/temp/session', (req, res) => res.json({ user: { role: req.user.role, cnic: req.user.normalizedCnic } }));
app.get('/api/temp/sheets', wrap(async (req, res) => {
  const types = req.user.role === 'UCMO' ? ['ucmp'] : ['amp', 'omp'];
  const sheets = await TemporarySheet.find({ ownerUserId: req.user._id, type: { $in: types }, deletedAt: null }).sort({ updatedAt: -1 }).lean();
  res.json(sheets.map(sheet => ({ ...sheet, status: currentStatus(sheet.status) })));
}));
app.post('/api/temp/sheets', wrap(async (req, res) => {
  const type = req.body?.type;
  if (!roleAllows(req.user.role, type)) throw fail(403, 'You cannot create this sheet type.');
  const counter = await TemporaryCounter.findByIdAndUpdate(type, { $inc: { value: 1 } }, { upsert: true, new: true });
  const sheet = await TemporarySheet.create({ type, number: counter.value, ownerUserId: req.user._id, ownerCnic: req.user.normalizedCnic, ownerRole: req.user.role, lastUpdatedBy: req.user._id });
  const result = sheet.toObject();
  delete result.ownerCnic;
  res.status(201).json(result);
}));
const ownedSheet = async req => {
  if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, 'Sheet not found.');
  const sheet = await TemporarySheet.findOne({ _id: req.params.id, ownerUserId: req.user._id, deletedAt: null });
  if (!sheet || !roleAllows(req.user.role, sheet.type) || sheet.ownerRole !== req.user.role) throw fail(404, 'Sheet not found.');
  sheet.status = currentStatus(sheet.status);
  return sheet;
};
app.get('/api/temp/sheets/:id', wrap(async (req, res) => res.json(await ownedSheet(req))));
app.delete('/api/temp/sheets/:id', wrap(async (req, res) => {
  const sheet = await ownedSheet(req);
  const result = await TemporarySheet.updateOne({ _id: sheet._id, ownerUserId: req.user._id, ownerRole: req.user.role, deletedAt: null }, { $set: { deletedAt: new Date(), lastUpdatedBy: req.user._id } });
  if (!result.modifiedCount) throw fail(404, 'Sheet not found.');
  res.sendStatus(204);
}));
app.put('/api/temp/sheets/:id', wrap(async (req, res) => {
  const sheet = await ownedSheet(req);
  if (!req.body?.data || typeof req.body.data !== 'object' || Array.isArray(req.body.data)) throw fail(400, 'Invalid sheet data.');
  if (req.body.version !== sheet.version) throw fail(409, 'This sheet has changed. Reload it before saving.');
  const data = req.body.data;
  if (req.body.status === 'Finalized' && !isSheetComplete(sheet.type, data)) throw fail(400, 'Complete all sheet fields before finalizing.');
  if (sheet.type === 'ucmp' || sheet.type === 'amp') {
    const fields = ['totalHHChildren', 'totalSchoolMadrasaChildren', 'expectedFixedPointChildren', 'expectedTransitPointChildren'];
    const values = fields.map(key => data[key]).filter(value => value !== '' && value != null);
    data.totalChildren = sheet.type === 'ucmp' ? calculateUcmpChildren(data) : (values.length ? values.reduce((sum, value) => sum + (Number(value) || 0), 0) : null);
  }
  sheet.data = data;
  sheet.version += 1;
  if (req.body.status !== undefined && !['Draft', 'Finalized'].includes(req.body.status)) throw fail(400, 'Invalid status.');
  sheet.status = req.body.status || 'Draft';
  sheet.lastUpdatedBy = req.user._id;
  await sheet.save();
  res.json(sheet);
}));
app.patch('/api/temp/sheets/:id/status', wrap(async (req, res) => {
  const sheet = await ownedSheet(req);
  if (!['Draft', 'Finalized'].includes(req.body?.status)) throw fail(400, 'Invalid status.');
  if (req.body.status === 'Finalized' && !isSheetComplete(sheet.type, sheet.data)) throw fail(400, 'Complete all sheet fields before finalizing.');
  sheet.status = req.body.status;
  sheet.lastUpdatedBy = req.user._id;
  await sheet.save();
  res.json(sheet);
}));
app.post('/api/temp/sheets/:id/export', wrap(async (req, res) => {
  const sheet = await ownedSheet(req);
  if (sheet.version <= 1) throw fail(409, 'Please save the draft before downloading.');
  const data = sheet.data || {};
  const input = sheet.type === 'omp' ? { records: (data.days || []).map((day, i) => ({ ...data.header, ...day, ...Object.fromEntries(OMP_TOTAL_FIELDS.map(key => [key, day[key] === '' || day[key] == null || !Number.isFinite(Number(day[key])) ? null : Number(day[key])])), campaignDay: i + 1 })) } : { ...data, uci: { uciNo: data.uciNo, username: data.cnic, ucNumber: data.ucNumber }, aic: { aicNo: data.aicNo, username: data.cnic } };
  const workbook = ({ ucmp, amp, omp })[sheet.type].build(input, { includeAdditional: false });
  const buffer = renderSheetPdf(workbook);
  await TemporaryVersion.updateOne({ sheetId: sheet._id, version: sheet.version }, { $setOnInsert: { ownerUserId: req.user._id, data: sheet.data, exportedAt: new Date() } }, { upsert: true });
  res.set('Content-Type', 'application/pdf');
  res.set('Content-Disposition', `attachment; filename="${sheet.type.toUpperCase()}-${String(sheet.number).padStart(4, '0')}.pdf"`);
  res.send(Buffer.from(buffer));
}));
app.use((err, req, res, next) => {
  const status = err.name === 'VersionError' || err.code === 11000 ? 409 : err.status || 500;
  res.status(status).json({ message: status === 500 ? 'An unexpected error occurred.' : (err.message || 'This sheet changed. Please reload.') });
});
