import assert from "node:assert/strict";
import { test } from "node:test";
import mongoose from "mongoose";
import { Area } from "../src/modules/areas/area.model.js";
import { Campaign } from "../src/modules/campaigns/campaign.model.js";
import { AMP } from "../src/modules/amp/amp.model.js";
import { UCI } from "../src/modules/users/uci.model.js";
import { AIC } from "../src/modules/users/aic.model.js";
import { finalizeAMP, getAMPData, reviewAMP, reviewAMPSection, saveAMPDraft } from "../src/modules/amp/amp.service.js";

test("section review requires a correction comment and forbids comments for correct sections", async () => {
    for (const [decision, comment] of [["needsCorrection", "  "], ["correct", "unexpected"]]) {
        await assert.rejects(reviewAMPSection(String(areaId), uciId, 1, decision, comment, 0), error => error.statusCode === 400);
    }
});

test("section review records the submitted version and rejects concurrent changes", async t => {
    setupArea(t);
    const submittedAt = new Date();
    t.mock.method(AMP, "findOne", async () => ({ _id: new mongoose.Types.ObjectId(), aic: aicId, status: "Finalized", finalizedAt: submittedAt }));
    const update = t.mock.method(AMP, "findOneAndUpdate", async () => null);
    await assert.rejects(reviewAMPSection(String(areaId), uciId, 4, "needsCorrection", "  Update total  ", 2), error => error.statusCode === 409);
    const [filter, change] = update.mock.calls[0].arguments;
    assert.equal(filter.__v, 2);
    assert.equal(change.$push.sectionReviews.comment, "Update total");
    assert.equal(change.$push.sectionReviews.submittedAt, submittedAt);
});

const uciId = new mongoose.Types.ObjectId();
const aicId = new mongoose.Types.ObjectId();
const areaId = new mongoose.Types.ObjectId();
const campaignId = new mongoose.Types.ObjectId();

const setupArea = t => {
    t.mock.method(Area, "findOne", async () => ({ _id: areaId, aic: aicId, uci: uciId, campaign: campaignId, areaNo: "01", areaName: "Test" }));
    t.mock.method(Campaign, "findOne", async () => ({ _id: campaignId, uci: uciId, aics: [aicId], status: "Planning", nameOfSIA: "SIA", campaignName: "Campaign" }));
};

test("migrant and mobile child count is saved, optional, and rejects invalid values", async t => {
    setupArea(t);
    t.mock.method(UCI, "findById", async () => ({ _id: uciId }));
    t.mock.method(AIC, "findById", async () => ({ _id: aicId }));
    t.mock.method(AMP, "findOne", async () => ({ _id: new mongoose.Types.ObjectId(), aic: aicId, status: "Draft", __v: 0, toObject: () => ({}) }));
    const update = t.mock.method(AMP, "findOneAndUpdate", async (_filter, change) => change.$set);
    assert.equal((await saveAMPDraft(areaId, aicId, { migrantMobileChildren: '5' })).migrantMobileChildren, '5');
    assert.equal((await saveAMPDraft(areaId, aicId, { migrantMobileChildren: '' })).migrantMobileChildren, null);
    assert.equal(Object.hasOwn(await saveAMPDraft(areaId, aicId, {}), 'migrantMobileChildren'), false);
    for (const value of [-1, 1.5, true, '1e2']) await assert.rejects(saveAMPDraft(areaId, aicId, { migrantMobileChildren: value }), e => e.statusCode === 400);
    assert.equal(update.mock.callCount(), 3);
    const doc = new AMP({ migrantMobileChildren: 0 });
    assert.equal(doc.migrantMobileChildren, 0);
    assert.equal(ampValidationError(-1), true);
    assert.equal(ampValidationError(1.5), true);
});

function ampValidationError(value) {
    return Boolean(new AMP({ migrantMobileChildren: value }).validateSync()?.errors.migrantMobileChildren);
}

test("UCI cannot review another UCI's area", async t => {
    t.mock.method(Area, "findOne", async () => null);
    await assert.rejects(reviewAMP(areaId, uciId, "Approved"), error => error.statusCode === 404);
});

test("reopening requires a meaningful reason before any update", async t => {
    setupArea(t);
    const update = t.mock.method(AMP, "findOneAndUpdate", async () => { throw new Error("should not update"); });
    await assert.rejects(reviewAMP(areaId, uciId, "Reopened", "  "), error => error.statusCode === 400);
    assert.equal(update.mock.callCount(), 0);
});

test("reopen atomically records the actor, reason, count and expected version", async t => {
    setupArea(t);
    t.mock.method(AMP, "findOne", async () => ({ _id: new mongoose.Types.ObjectId(), aic: aicId, status: "Finalized", __v: 3 }));
    const update = t.mock.method(AMP, "findOneAndUpdate", async () => ({ status: "Reopened", reopenCount: 2 }));
    const result = await reviewAMP(areaId, uciId, "Reopened", "  Wrong total  ");
    assert.equal(result.status, "Reopened");
    const [filter, change] = update.mock.calls[0].arguments;
    assert.equal(filter.status, "Finalized");
    assert.equal(filter.__v, 3);
    assert.equal(String(filter.uci), String(uciId));
    assert.equal(change.$set.status, "Reopened");
    assert.equal(change.$inc.reopenCount, 1);
    assert.equal(change.$push.reviewHistory.reason, "Wrong total");
    assert.equal(String(change.$push.reviewHistory.reviewer), String(uciId));
});

test("approval cannot be repeated or applied to an unsubmitted draft", async t => {
    setupArea(t);
    t.mock.method(AMP, "findOne", async () => ({ aic: aicId, status: "Draft" }));
    await assert.rejects(reviewAMP(areaId, uciId, "Approved"), error => error.statusCode === 409);
});

test("approval records the reviewer and rejects a competing review", async t => {
    setupArea(t);
    t.mock.method(AMP, "findOne", async () => ({ _id: new mongoose.Types.ObjectId(), aic: aicId, status: "Finalized", __v: 2 }));
    const update = t.mock.method(AMP, "findOneAndUpdate", async () => null);
    await assert.rejects(reviewAMP(areaId, uciId, "Approved"), error => error.statusCode === 409);
    const [filter, change] = update.mock.calls[0].arguments;
    assert.equal(filter.status, "Finalized");
    assert.equal(filter.__v, 2);
    assert.equal(change.$set.status, "Approved");
    assert.equal(String(change.$set.approvedBy), String(uciId));
    assert.equal(change.$push.reviewHistory.action, "Approved");
});

test("reopened AMP can be resubmitted without removing its audit history", async t => {
    setupArea(t);
    t.mock.method(AMP, "findOne", async () => ({
        _id: new mongoose.Types.ObjectId(), aic: aicId, status: "Reopened", __v: 5,
        vaccinatorName: "Vaccinator", currentCampaignTotalHH: 10, totalMobileTeams: 2
    }));
    const update = t.mock.method(AMP, "findOneAndUpdate", async () => ({ status: "Finalized" }));
    await finalizeAMP(areaId, aicId);
    const [filter, change] = update.mock.calls[0].arguments;
    assert.equal(filter.status, "Reopened");
    assert.equal(filter.__v, 5);
    assert.equal(change.$set.status, "Finalized");
    assert.ok(!Object.hasOwn(change, "$unset"));
    assert.ok(!Object.hasOwn(change.$set, "reviewHistory"));
});

test("AIC cannot read an unassigned area's AMP", async t => {
    t.mock.method(Area, "findOne", async () => null);
    await assert.rejects(getAMPData(areaId, aicId), error => error.statusCode === 404);
});

test("AIC save preserves Reopened and cannot overwrite review metadata", async t => {
    setupArea(t);
    t.mock.method(UCI, "findById", async () => ({ _id: uciId, uciName: "UCI" }));
    t.mock.method(AIC, "findById", async () => ({ _id: aicId, aicName: "AIC" }));
    t.mock.method(AMP, "findOne", async () => ({
        _id: new mongoose.Types.ObjectId(), aic: aicId, status: "Reopened", __v: 4,
        totalHHChildren: 2, toObject: () => ({ totalHHChildren: 2 })
    }));
    const update = t.mock.method(AMP, "findOneAndUpdate", async () => ({ status: "Reopened" }));
    await saveAMPDraft(areaId, aicId, { totalHHChildren: 3, status: "Approved", reopenCount: 0, reviewHistory: [] });
    const [filter, change] = update.mock.calls[0].arguments;
    assert.equal(filter.status, "Reopened");
    assert.equal(filter.__v, 4);
    assert.equal(change.$set.totalChildren, 3);
    assert.ok(!Object.hasOwn(change.$set, "status"));
    assert.ok(!Object.hasOwn(change.$set, "reopenCount"));
    assert.ok(!Object.hasOwn(change.$set, "reviewHistory"));
});
