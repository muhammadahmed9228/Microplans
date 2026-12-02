import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import mongoose from 'mongoose';
import { Form2A } from '../src/modules/form2a/form2a.model.js';
import form2a from '../src/modules/exports/sheets/form2a/index.js';
import { mapForm2A } from '../src/modules/exports/sheets/form2a/form2a.mapper.js';

test('maps team data and inventories and renders a left-to-right workbook', async () => {
  const record={campaignDay:1,snapshot:{province:'Punjab'},mobilePerformances:[{teamNo:'02',targetHouseholds:700,visitedHouseholds:4,ompChildrenUnder1:300,ompChildren1to5:200,vaccUnder1:28,vacc1to5:10},{teamNo:'01',targetHouseholds:1000,visitedHouseholds:4,vaccUnder1:9,vacc1to5:2,coveredMissed:{notAvailable:{under1:2,under5:3}}}],fixedPerformances:[{teamNo:'01',vaccinatedChildren:5}],transitPerformances:[{teamNo:'01',vaccinatedChildren:70}],collectiveInventory:{markers:{mobile:{used:4},fixed:{used:2},transit:{used:1},dailyTotal:{used:0}}}};
  const mapped=mapForm2A(record); assert.equal(mapped.mobile[0].teamNo,'01'); assert.equal(mapped.mobile[0].covNA,5); assert.equal(mapped.mobileTotals.target,1700); assert.equal(mapped.mobileTotals.vaccTotal,49); assert.equal(mapped.ftTotals.vaccinated,75); assert.equal(mapped.inventory.markers.dailyTotal.used,7);
  const buf=await form2a.build(record).xlsx.writeBuffer();const ws=(await new ExcelJS.Workbook().xlsx.load(buf)).worksheets[0];
  assert.equal(ws.views[0].rightToLeft,false); assert.equal(ws.getCell('A8').value,'01'); assert.equal(ws.getCell('C14').value,1700); assert.equal(ws.getCell('F14').value,49); assert.equal(ws.getCell('N15').fill.fgColor.argb,'FF000000');
  const blank=form2a.build({}).worksheets[0]; assert.equal(blank.getCell('A8').value,1);assert.equal(blank.getCell('A13').value,6);
});

test('loader enforces role and owner for the saved day', async t => {
  const id=new mongoose.Types.ObjectId(),owner=new mongoose.Types.ObjectId();
  t.mock.method(Form2A,'findOne',()=>{const q={populate:()=>q,lean:async()=>({_id:id,aic:{_id:owner},uci:owner})};return q;});
  await form2a.load({form2aId:String(id),user:{role:'AIC',_id:owner}});
  await assert.rejects(form2a.load({form2aId:String(id),user:{role:'UCI',_id:new mongoose.Types.ObjectId()}}),e=>e.statusCode===403);
  await assert.rejects(form2a.load({user:{role:'UCI',_id:owner}}),e=>e.statusCode===400);
});
