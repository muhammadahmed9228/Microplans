import test from 'node:test';
import assert from 'node:assert/strict';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { randomInt } from 'node:crypto';
import ExcelJS from 'exceljs';
import { app } from '../src/temporary/app.js';
import { TemporaryUser, TemporarySheet, TemporaryVersion } from '../src/temporary/models.js';

dotenv.config({ quiet: true });
test('temporary API authentication, ownership, drafts, role and Excel', { skip: process.env.TEMP_INTEGRATION !== '1' }, async () => {
  assert.ok(process.env.TEMP_MONGODB_URI && process.env.TEMP_JWT_SECRET);
  await mongoose.connect(process.env.TEMP_MONGODB_URI);
  await Promise.all([TemporaryUser.init(), TemporarySheet.init(), TemporaryVersion.init()]);
  const users = [];
  const server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}/api/temp`;
  const call = async (path, method = 'GET', body, cookie) => {
    const response = await fetch(base + path, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const json = response.headers.get('content-type')?.includes('json') ? await response.json() : null;
    return { response, json, cookie: response.headers.get('set-cookie')?.split(';')[0] };
  };
  const newCnic = async () => { let cnic; do { cnic = String(randomInt(1_000_000, 9_999_999)) + String(randomInt(100_000, 999_999)); } while (await TemporaryUser.exists({ normalizedCnic: cnic })); return cnic; };
  try {
    assert.equal((await call('/auth/continue', 'POST', { cnic: 'bad' })).response.status, 400);
    assert.equal((await call('/sheets')).response.status, 401);
    const ucnic = await newCnic();
    assert.equal((await call('/auth/continue', 'POST', { cnic: ucnic })).json.exists, false);
    const u = await call('/auth/create', 'POST', { cnic: ucnic, role: 'UCMO', confirmed: true });
    assert.equal(u.response.status, 201);
    assert.equal(u.json.user.cnic, ucnic);
    assert.equal((await call('/session', 'GET', null, u.cookie)).json.user.cnic, ucnic);
    users.push((await TemporaryUser.findOne({ normalizedCnic: ucnic }))._id);
    const formatted = `${ucnic.slice(0,5)}-${ucnic.slice(5,12)} ${ucnic.slice(12)}`;
    assert.equal((await call('/auth/continue', 'POST', { cnic: formatted })).json.user.role, 'UCMO');
    assert.equal((await call('/auth/create', 'POST', { cnic: ucnic, role: 'AIC', confirmed: true })).response.status, 409);
    const ucmp = await call('/sheets', 'POST', { type: 'ucmp' }, u.cookie);
    assert.equal(ucmp.response.status, 201);
    assert.equal((await call(`/sheets/${ucmp.json._id}/export`, 'POST', null, u.cookie)).response.status, 409);
    assert.equal((await call(`/sheets/${ucmp.json._id}`, 'PUT', { version: ucmp.json.version, data: { campaignName: 'UC test', totalUnder1Year: '2', totalBelow5Years: '3' } }, u.cookie)).json.data.totalChildren, 3);
    assert.equal((await call(`/sheets/${ucmp.json._id}/export`, 'POST', null, u.cookie)).response.status, 200);
    const acnic = await newCnic();
    const [a, duplicate] = await Promise.all([call('/auth/create', 'POST', { cnic: acnic, role: 'AIC', confirmed: true }), call('/auth/create', 'POST', { cnic: acnic, role: 'UCMO', confirmed: true })]);
    assert.deepEqual([a.response.status, duplicate.response.status].sort(), [201,409]);
    const winner = a.response.status === 201 ? a : duplicate;
    users.push((await TemporaryUser.findOne({ normalizedCnic: acnic }))._id);
    assert.equal((await call('/auth/continue', 'POST', { cnic: acnic })).json.user.role, winner.json.user.role);
    const role = winner.json.user.role;
    const allowed = role === 'AIC' ? 'amp' : 'ucmp';
    const forbidden = role === 'AIC' ? 'ucmp' : 'omp';
    assert.equal((await call('/sheets', 'POST', { type: forbidden }, winner.cookie)).response.status, 403);
    const first = await call('/sheets', 'POST', { type: allowed }, winner.cookie);
    const second = await call('/sheets', 'POST', { type: allowed }, winner.cookie);
    assert.equal(first.response.status, 201);
    assert.notEqual(first.json.number, second.json.number);
    assert.equal((await call(`/sheets/${first.json._id}`, 'GET', null, u.cookie)).response.status, 404);
    assert.equal((await call(`/sheets/${first.json._id}/export`, 'POST', null, u.cookie)).response.status, 404);
    const saved = await call(`/sheets/${first.json._id}`, 'PUT', { version: first.json.version, data: { campaignName: 'Test campaign' } }, winner.cookie);
    assert.equal(saved.response.status, 200);
    assert.equal((await call(`/sheets/${first.json._id}`, 'GET', null, winner.cookie)).json.data.campaignName, 'Test campaign');
    const finalized = await call(`/sheets/${first.json._id}`, 'PUT', { version: saved.json.version, status: 'Finalized', data: { campaignName: 'Finalized content' } }, winner.cookie);
    assert.equal(finalized.json.status, 'Finalized');
    assert.equal(finalized.json.data.campaignName, 'Finalized content');
    const changed = await call(`/sheets/${first.json._id}`, 'PUT', { version: finalized.json.version, data: { campaignName: 'Updated' } }, winner.cookie);
    assert.equal(changed.json.status, 'Draft');
    assert.equal((await call(`/sheets/${first.json._id}/export`, 'POST', null, winner.cookie)).response.status, 200);
    assert.equal(await TemporaryVersion.countDocuments({ sheetId: first.json._id }), 1);

    const actualAicCnic = await newCnic();
    const actualAic = await call('/auth/create', 'POST', { cnic: actualAicCnic, role: 'AIC', confirmed: true });
    assert.equal(actualAic.response.status, 201);
    users.push((await TemporaryUser.findOne({ normalizedCnic: actualAicCnic }))._id);
    assert.equal((await call('/auth/continue', 'POST', { cnic: actualAicCnic })).json.user.role, 'AIC');
    assert.equal((await call('/sheets', 'POST', { type: 'ucmp' }, actualAic.cookie)).response.status, 403);
    const actualAmp = await call('/sheets', 'POST', { type: 'amp' }, actualAic.cookie);
    assert.equal(actualAmp.response.status, 201);
    assert.equal((await call(`/sheets/${actualAmp.json._id}`, 'PUT', { version: actualAmp.json.version, data: { totalHHChildren: '4', totalSchoolMadrasaChildren: '5' } }, actualAic.cookie)).json.data.totalChildren, 9);
    assert.equal((await call(`/sheets/${actualAmp.json._id}/export`, 'POST', null, actualAic.cookie)).response.status, 200);
    assert.equal((await call('/sheets', 'POST', { type: 'omp' }, u.cookie)).response.status, 403);
    const omp = await call('/sheets', 'POST', { type: 'omp' }, actualAic.cookie);
    const ompData = { header: { campaignName: 'Manual test', teamNo: '42' }, days: [
      { villageName: 'Village A', totalHouseholds: '10', totalUnder1Year: '2', total1to5Years: '3' },
      { villageName: 'Village B', totalHouseholds: '20', totalUnder1Year: '4', total1to5Years: '5' },
      { villageName: 'Village C', totalHouseholds: '30', totalUnder1Year: '6', total1to5Years: '7' }
    ] };
    const savedOmp = await call(`/sheets/${omp.json._id}`, 'PUT', { version: omp.json.version, data: ompData }, actualAic.cookie);
    assert.equal(savedOmp.response.status, 200);
    assert.equal((await call(`/sheets/${omp.json._id}`, 'GET', null, actualAic.cookie)).json.data.days[1].villageName, 'Village B');
    assert.equal((await call(`/sheets/${omp.json._id}`, 'PUT', { version: savedOmp.json.version, data: {} }, u.cookie)).response.status, 404);
    const exported = await call(`/sheets/${omp.json._id}/export`, 'POST', null, actualAic.cookie);
    assert.equal(exported.response.status, 200);
    const workbook = await new ExcelJS.Workbook().xlsx.load(Buffer.from(await exported.response.arrayBuffer()));
    const worksheet = workbook.worksheets[0];
    assert.equal(worksheet.getCell('A5').value, '42');
    assert.equal(worksheet.getCell('E5').value, 'Village A');
    assert.equal(worksheet.getCell('E9').value, 'Village B');
    assert.equal(worksheet.getCell('E13').value, 'Village C');
    assert.equal(worksheet.getCell('L18').value, 60);
    assert.equal((await call(`/sheets/${omp.json._id}/status`, 'PATCH', { status: 'Finalized' }, actualAic.cookie)).json.status, 'Finalized');
    ompData.days[0].totalHouseholds = '15';
    const editedOmp = await call(`/sheets/${omp.json._id}`, 'PUT', { version: savedOmp.json.version, data: ompData }, actualAic.cookie);
    assert.equal(editedOmp.json.status, 'Draft');
    assert.equal((await call(`/sheets/${omp.json._id}/export`, 'POST', null, actualAic.cookie)).response.status, 200);
    assert.equal(await TemporaryVersion.countDocuments({ sheetId: omp.json._id }), 2);
    assert.equal((await call(`/sheets/${omp.json._id}`, 'DELETE', null, u.cookie)).response.status, 404);
    assert.equal((await call(`/sheets/${omp.json._id}`, 'DELETE', null, actualAic.cookie)).response.status, 204);
    assert.equal((await call(`/sheets/${omp.json._id}`, 'GET', null, actualAic.cookie)).response.status, 404);
    assert.equal((await call(`/sheets/${omp.json._id}/export`, 'POST', null, actualAic.cookie)).response.status, 404);
    assert.equal((await call('/sheets', 'GET', null, actualAic.cookie)).json.some(sheet => sheet._id === omp.json._id), false);
  } finally {
    const sheets = await TemporarySheet.find({ ownerUserId: { $in: users } }).select('_id').lean();
    await TemporaryVersion.deleteMany({ sheetId: { $in: sheets.map(s => s._id) }, ownerUserId: { $in: users } });
    await TemporarySheet.deleteMany({ ownerUserId: { $in: users } });
    await TemporaryUser.deleteMany({ _id: { $in: users } });
    await new Promise(resolve => server.close(resolve));
    await mongoose.disconnect();
  }
});
