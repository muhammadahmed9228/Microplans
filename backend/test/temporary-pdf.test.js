import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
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

for (const [name, sheet, address] of [['UCMP', ucmp, 'D15'], ['AMP', amp, 'D14']]) {
  for (const [input, expected] of [[true, 'ہاں'], [false, 'نہیں'], ['true', 'ہاں'], ['false', 'نہیں'], ['', null]]) {
    test(`${name} exports both-adults value ${String(input)}`, () => {
      const workbook = sheet.build({ bothAdults: input }, { includeAdditional: false });
      assert.equal(workbook.worksheets[0].getCell(address).value, expected);
      assert.equal(renderSheetPdf(workbook).subarray(0, 5).toString(), '%PDF-');
    });
  }
}

for (const [name, sheet] of [['UCMP', ucmp], ['AMP', amp]]) {
  test(`${name} PDF draws the selected both-adults answer`, () => {
    const textObjects = bothAdults => {
      const pdf = renderSheetPdf(sheet.build({ bothAdults }, { includeAdditional: false }));
      const raw = pdf.toString('latin1');
      return [...raw.matchAll(/stream\r?\n/g)].flatMap(match => {
        try {
          const stream = inflateSync(pdf.subarray(match.index + match[0].length, raw.indexOf('endstream', match.index))).toString('latin1');
          return stream.includes(' re\nW* n') ? [stream] : [];
        } catch { return []; }
      }).join('').match(/\bBT\b/g)?.length || 0;
    };
    const blank = textObjects('');
    assert.ok(textObjects('true') > blank);
    assert.ok(textObjects('false') > blank);
    assert.ok(textObjects(true) > blank);
    assert.ok(textObjects(false) > blank);
  });
}

for (const [name, sheet, input] of cases) {
  test(`${name} renders a landscape PDF from mixed Urdu and English data`, () => {
    const buffer = renderSheetPdf(sheet.build(input, { includeAdditional: false }));
    assert.equal(buffer.subarray(0, 5).toString(), '%PDF-');
    const pdf = buffer.toString('latin1');
    assert.ok(/\/MediaBox\s*\[0 0 842 595\]/.test(pdf));
    assert.ok(/\/FontFile2/.test(pdf));
  });
}

for (const [name, sheet, spacerRow, signatureRow] of [['UCMP', ucmp, 10, 19], ['AMP', amp, 9, 17]]) {
  test(`${name} PDF has only outer vertical borders in the spacer and signature rows`, () => {
    const workbook = sheet.build(header, { includeAdditional: false });
    const ws = workbook.worksheets[0];
    const pdf = renderSheetPdf(workbook);
    const raw = pdf.toString('latin1');
    const streams = [...raw.matchAll(/stream\r?\n/g)].flatMap(match => {
      try { return [inflateSync(pdf.subarray(match.index + match[0].length, raw.indexOf('endstream', match.index))).toString('latin1')]; }
      catch { return []; }
    });
    const paths = streams.flatMap(stream => [...stream.matchAll(/(-?[\d.]+) (-?[\d.]+) m\s+(-?[\d.]+) (-?[\d.]+) l\s+S/g)].map(match => match.slice(1).map(Number)));
    const totalWidth = Array.from({ length: 22 }, (_, i) => (ws.getColumn(i + 1).width || 8.6) * 7).reduce((a, b) => a + b, 0);
    for (const row of [spacerRow, signatureRow, signatureRow + 1]) {
      const top = Array.from({ length: row - 1 }, (_, i) => ws.getRow(i + 1).height || 15).reduce((a, b) => a + b, 0);
      const bottom = top + (ws.getRow(row).height || 15);
      const vertical = paths.filter(([x1, y1, x2, y2]) => Math.abs(x1 - x2) < 0.01 && Math.min(y1, y2) < bottom - 0.01 && Math.max(y1, y2) > top + 0.01);
      assert.ok(vertical.some(([x]) => Math.abs(x) < 0.01), `row ${row} has a left outline`);
      assert.ok(vertical.some(([x]) => Math.abs(x - totalWidth) < 0.01), `row ${row} has a right outline`);
      assert.ok(vertical.every(([x]) => Math.abs(x) < 0.01 || Math.abs(x - totalWidth) < 0.01), `row ${row} has no inner vertical dividers`);
    }
  });
}
