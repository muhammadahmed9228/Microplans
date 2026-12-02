import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import form2b from '../src/modules/exports/sheets/form2b/index.js';
import { mapForm2B } from '../src/modules/exports/sheets/form2b/form2b.mapper.js';
import { Form2B } from '../src/modules/form2b/form2b.model.js';

test('day export calculates totals and lays out the lower tables', async()=>{
  const id=new mongoose.Types.ObjectId();const doc={campaignDay:1,snapshot:{ucName:'Basti'},aicMobilePerformances:[{aic:id,aicName:'AIC',targetHouseholds:700,visitedHouseholds:8,targetUnder1:300,target1to5:200,vaccUnder1:37,vacc1to5:12,coveredMissed:{notAvailable:{under1:1,under5:2}}}],aicFixedPerformances:[{aic:id,aicName:'AIC',vaccinatedChildren:5}],aicTransitPerformances:[{aic:id,aicName:'AIC',vaccinatedChildren:70}],dailyInventorySummary:{byTeamType:{mobile:{markers:{used:4}},fixed:{markers:{used:2}},transit:{markers:{used:1}}}}};
  const d=mapForm2B(doc);assert.equal(d.aics.length,1);assert.equal(d.mobileTotals.tTotal,500);assert.equal(d.mobileTotals.vaccTotal,49);assert.equal(d.mobileTotals.covNA,3);assert.equal(d.inventory.total.markers.used,7);
  const buffer=await form2b.build(doc).xlsx.writeBuffer();const ws=(await new ExcelJS.Workbook().xlsx.load(buffer)).worksheets[0];assert.equal(ws.views[0].rightToLeft,false);assert.equal(ws.getCell('C14').value,700);assert.equal(ws.getCell('F14').value,49);assert.equal(ws.getCell('L15').fill.fgColor.argb,'FF000000');
  const xml=await (await JSZip.loadAsync(buffer)).file('xl/worksheets/sheet1.xml').async('string');assert.match(xml,/<rowBreaks/);
  const blank=form2b.build({}).worksheets[0];assert.equal(blank.getCell('A8').value,1);assert.equal(blank.getCell('A13').value,6);assert.equal(blank.getCell('C14').value,null);
});

test('loader restricts access to owning UCI',async t=>{
  const id=new mongoose.Types.ObjectId(),owner=new mongoose.Types.ObjectId();t.mock.method(Form2B,'findOne',()=>{const q={populate:()=>q,lean:async()=>({_id:id,uci:owner})};return q;});
  await form2b.load({form2bId:String(id),user:{role:'UCI',_id:owner}});
  await assert.rejects(form2b.load({form2bId:String(id),user:{role:'AIC',_id:owner}}),e=>e.statusCode===403);
  await assert.rejects(form2b.load({form2bId:String(id),user:{role:'UCI',_id:new mongoose.Types.ObjectId()}}),e=>e.statusCode===403);
  await assert.rejects(form2b.load({campaignId:String(id),user:{role:'UCI',_id:owner}}),e=>e.statusCode===400);
});
