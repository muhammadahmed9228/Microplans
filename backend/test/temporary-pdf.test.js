import test from 'node:test';
import assert from 'node:assert/strict';
import ucmp from '../src/modules/exports/sheets/ucmp/index.js';
import amp from '../src/modules/exports/sheets/amp/index.js';
import omp from '../src/modules/exports/sheets/omp/index.js';
import { renderSheetPdf } from '../src/temporary/sheetPdf.js';

const header = { campaignName: 'Polio Campaign', district: 'راولپنڈی', ucName: 'Wah Cantt', currentCampaignTotalHH: 123, aicName: 'محمد احمد' };
const cases = [
  ['UCMP', ucmp, header],
  ['AMP', amp, header],
  ['OMP', omp, { records: [1, 2, 3].map(day => ({ ...header, campaignDay: day, teamNo: '42', villageName: `گاؤں ${day}`, totalHouseholds: day * 10 })) }],
];

for (const [name, sheet, input] of cases) {
  test(`${name} renders a landscape PDF from mixed Urdu and English data`, () => {
    const buffer = renderSheetPdf(sheet.build(input, { includeAdditional: false }));
    assert.equal(buffer.subarray(0, 5).toString(), '%PDF-');
    const pdf = buffer.toString('latin1');
    assert.ok(/\/MediaBox\s*\[0 0 842 595\]/.test(pdf));
    assert.ok(/\/FontFile2/.test(pdf));
  });
}
