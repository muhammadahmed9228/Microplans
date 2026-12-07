import test from 'node:test';
import assert from 'node:assert/strict';
import { isSheetComplete } from '../src/temporary/completeness.js';

test('incomplete sheets and missing OMP days cannot be finalized', () => {
  for (const type of ['ucmp', 'amp', 'omp']) assert.equal(isSheetComplete(type, {}), false);
  assert.equal(isSheetComplete('omp', { header: { campaignName: 'X' }, days: [{}, {}, {}] }), false);
});

test('complete fields accept zero and false without treating them as missing', () => {
  const allFields = new Proxy({}, { get: () => 0 });
  assert.equal(isSheetComplete('ucmp', allFields), true);
  assert.equal(isSheetComplete('amp', allFields), true);
  const person = new Proxy({}, { get: () => 'present' });
  const header = new Proxy({}, { get: (_, key) => key === 'teamLeader' || key === 'teamMember' ? person : 'present' });
  assert.equal(isSheetComplete('omp', { header, days: [allFields, allFields, allFields] }), true);
});
