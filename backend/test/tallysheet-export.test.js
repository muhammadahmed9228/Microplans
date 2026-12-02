import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import sheet from '../src/modules/exports/sheets/tallysheet/index.js';
import { TallySheet } from '../src/modules/tallySheet/tallySheet.model.js';
import { mapTallySheet } from '../src/modules/exports/sheets/tallysheet/tallysheet.mapper.js';

test('tally workbook maps house references and printed subtotals',async()=>{
  const doc={snapshot:{sia:'NID NOV',teamNo:'01'},campaignDay:1,households:[{houseNo:'H-3B',classification:'0/0',childrenUnder5:0,totalVacc:0,guestVacc:0},{houseNo:'H-76A',childrenUnder5:5,totalVacc:4,guestVacc:4},{houseNo:'H-21Z',classification:'MMP',childrenUnder5:8,totalVacc:7,guestVacc:2},{houseNo:'H-43E',classification:'L',childrenUnder5:0,totalVacc:0,guestVacc:0}],unvaccinatedChildren:[{houseNo:'H-76A',reason:'Refusal'}]};
  const mapped=mapTallySheet(doc);assert.equal(mapped.unvaccinatedChildren[0].houseRef,2);assert.equal(mapped.summary.houseChildrenUnder5,13);assert.equal(mapped.summary.houseVaccTotal,11);
  const buf=await sheet.build(doc).xlsx.writeBuffer();const ws=(await new ExcelJS.Workbook().xlsx.load(buf)).worksheets[0];
  assert.equal(ws.pageSetup.orientation,'portrait');assert.equal(ws.views[0].rightToLeft,true);assert.equal(ws.getCell('A9').value,'1 (0/0)');assert.equal(ws.getCell('A11').value,'(3)');assert.equal(ws.getCell('A12').value,'4 (L)');assert.equal(ws.getCell('B39').value,13);assert.equal(ws.getCell('C39').value,11);assert.equal(ws.getCell('D39').value,6);assert.equal(ws.getCell('A38').value,30);
  const xml=await (await JSZip.loadAsync(buf)).file('xl/worksheets/sheet1.xml').async('string');assert.match(xml,/<rowBreaks count="2"/);
});

test('loader restricts export to the owning role',async t=>{
  const id=new mongoose.Types.ObjectId(),owner=new mongoose.Types.ObjectId();t.mock.method(TallySheet,'findOne',()=>{const q={populate:()=>q,lean:async()=>({_id:id,team:owner,aic:owner,uci:owner})};return q;});
  for(const role of ['FieldTeam','AIC','UCI'])await sheet.load({tallySheetId:String(id),user:{role,_id:owner}});
  await assert.rejects(sheet.load({tallySheetId:String(id),user:{role:'FieldTeam',_id:new mongoose.Types.ObjectId()}}),e=>e.statusCode===403);
  await assert.rejects(sheet.load({tallySheetId:String(id),user:{role:'other',_id:owner}}),e=>e.statusCode===403);
});
