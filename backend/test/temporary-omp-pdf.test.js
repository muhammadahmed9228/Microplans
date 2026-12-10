import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { app } from '../src/temporary/app.js';
import { TemporaryUser, TemporarySheet, TemporaryVersion } from '../src/temporary/models.js';
import omp from '../src/modules/exports/sheets/omp/index.js';

test('OMP PDF download includes all saved household counts and their total', async t => {
  const oldSecret = process.env.TEMP_JWT_SECRET;
  process.env.TEMP_JWT_SECRET = 'local-test-only';
  t.after(() => { if (oldSecret === undefined) delete process.env.TEMP_JWT_SECRET; else process.env.TEMP_JWT_SECRET = oldSecret; });
  const id = new mongoose.Types.ObjectId();
  const user = { _id: id, role: 'AIC' };
  const sheet = { _id: new mongoose.Types.ObjectId(), type: 'omp', ownerRole: 'AIC', version: 2, number: 1, status: 'Draft', data: { header: {}, days: [
    { totalHouseholdChildren05: '78', totalSchoolMadrasa: '200' },
    { totalHouseholdChildren05: '500', totalSchoolMadrasa: '700' },
    { totalHouseholdChildren05: '900', totalSchoolMadrasa: '400' },
  ] } };
  t.mock.method(TemporaryUser, 'findById', async () => user);
  t.mock.method(TemporarySheet, 'findOne', async () => sheet);
  t.mock.method(TemporaryVersion, 'updateOne', async () => ({}));
  const build = omp.build.bind(omp);
  let workbook;
  t.mock.method(omp, 'build', (...args) => (workbook = build(...args)));
  const server = await new Promise(resolve => { const listener = app.listen(0, '127.0.0.1', () => resolve(listener)); });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const token = jwt.sign({ sub: String(id), role: 'AIC' }, process.env.TEMP_JWT_SECRET, { audience: 'temporary-campaign', issuer: 'temporary-campaign' });
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/temp/sheets/${sheet._id}/export`, { method: 'POST', headers: { cookie: `tempSession=${token}` } });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /application\/pdf/);
  assert.equal(Buffer.from(await response.arrayBuffer()).subarray(0, 5).toString(), '%PDF-');
  const ws = workbook.worksheets[0];
  for (const [cell, expected] of Object.entries({ N5: 78, N9: 500, N13: 900, N18: 1478, O5: 278, O9: 1200, O13: 1300, O18: 2778 })) {
    assert.equal(ws.getCell(cell).value, expected, cell);
  }
});
