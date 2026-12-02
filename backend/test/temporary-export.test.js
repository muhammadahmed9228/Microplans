import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import ucmp from '../src/modules/exports/sheets/ucmp/index.js';
import amp from '../src/modules/exports/sheets/amp/index.js';
import omp from '../src/modules/exports/sheets/omp/index.js';

for (const [name, sheet, input, lastRow, printArea] of [
  ['UCMP', ucmp, { campaignName: 'Campaign test', currentCampaignTotalHH: 123 }, 20, 'A1:V20'],
  ['AMP', amp, { campaignName: 'Campaign test', currentCampaignTotalHH: 123 }, 18, 'A1:V18'],
  ['OMP', omp, { records: [{ campaignDay: 1, campaignName: 'Campaign test', villageName: 'Test village', totalHouseholds: 123 }] }, 20, 'A1:T20'],
]) {
  test(`${name} temporary workbook contains only the printed layout`, async () => {
    const workbook = sheet.build(input, { includeAdditional: false });
    const result = await new ExcelJS.Workbook().xlsx.load(await workbook.xlsx.writeBuffer());
    const ws = result.worksheets[0];
    assert.equal(ws.pageSetup.printArea, printArea);
    for (let row = lastRow + 1; row <= ws.rowCount; row++) assert.equal(ws.getRow(row).hasValues, false);
    let allText = '';
    ws.eachRow(row => row.eachCell(cell => { if (typeof cell.value === 'string') allText += cell.value; }));
    assert.doesNotMatch(allText, /Additional Digital Fields|Day-wise Details/);
    assert.match(allText, /Campaign test/);
    if (name === 'OMP') assert.equal(ws.getCell('E5').value, 'Test village');
  });
}
