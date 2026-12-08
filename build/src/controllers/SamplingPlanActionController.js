"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SamplingPlanActionController = exports.assertPlanDetailLearnerInScope = void 0;
const data_source_1 = require("../data-source");
const SamplingPlanAction_entity_1 = require("../entity/SamplingPlanAction.entity");
const SamplingPlanDetail_entity_1 = require("../entity/SamplingPlanDetail.entity");
const Learner_entity_1 = require("../entity/Learner.entity");
const organisationFilter_1 = require("../util/organisationFilter");
async function assertPlanDetailLearnerInScope(planDetail, req, res) {
    if (!req.user || !planDetail.learner?.learner_id)
        return true;
    const learnerRepo = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
    const qb = learnerRepo.createQueryBuilder("learner").where("learner.learner_id = :id", { id: planDetail.learner.learner_id });
    await (0, organisationFilter_1.applyLearnerScope)(qb, req.user, "learner", { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
    if ((await qb.getCount()) === 0) {
        res.status(403).json({ message: "You do not have access to this sampling plan detail", status: false });
        return false;
    }
    return true;
}
exports.assertPlanDetailLearnerInScope = assertPlanDetailLearnerInScope;
class SamplingPlanActionController {
    // ✅ Create Action
    async createSamplingPlanAction(req, res) {
        try {
            const { plan_detail_id, action_with_id, action_required, target_date, status, assessor_feedback, created_by_id } = req.body;
            if (!plan_detail_id || !action_with_id || !action_required) {
                return res.status(400).json({ message: "Missing required fields", status: false });
            }
            const detailRepo = data_source_1.AppDataSource.getRepository(SamplingPlanDetail_entity_1.SamplingPlanDetail);
            const planDetail = await detailRepo.findOne({ where: { id: plan_detail_id }, relations: ["learner"] });
            if (!planDetail)
                return res.status(404).json({ message: "Sampling plan detail not found", status: false });
            if (!(await assertPlanDetailLearnerInScope(planDetail, req, res)))
                return;
            const repo = data_source_1.AppDataSource.getRepository(SamplingPlanAction_entity_1.SamplingPlanAction);
            const newAction = repo.create({
                plan_detail: planDetail,
                action_with: { user_id: action_with_id },
                action_required,
                target_date,
                status,
                assessor_feedback,
                created_by: { user_id: created_by_id }
            });
            const savedAction = await repo.save(newAction);
            return res.status(201).json({ message: "Action created successfully", status: true, data: savedAction });
        }
        catch (error) {
            return res.status(500).json({ message: "Internal Server Error", error: error.message, status: false });
        }
    }
    // ✅ Update Action
    async updateSamplingPlanAction(req, res) {
        try {
            const { id } = req.params;
            const data = req.body;
            const repo = data_source_1.AppDataSource.getRepository(SamplingPlanAction_entity_1.SamplingPlanAction);
            const existing = await repo.findOne({ where: { id: parseInt(id) } });
            if (!existing)
                return res.status(404).json({ message: "Action not found", status: false });
            repo.merge(existing, data);
            const updated = await repo.save(existing);
            return res.status(200).json({ message: "Action updated successfully", status: true, data: updated });
        }
        catch (error) {
            return res.status(500).json({ message: "Internal Server Error", error: error.message, status: false });
        }
    }
    // ✅ Delete Action
    async deleteSamplingPlanAction(req, res) {
        try {
            const { id } = req.params;
            const repo = data_source_1.AppDataSource.getRepository(SamplingPlanAction_entity_1.SamplingPlanAction);
            const existing = await repo.findOne({ where: { id: parseInt(id) } });
            if (!existing)
                return res.status(404).json({ message: "Action not found", status: false });
            await repo.remove(existing);
            return res.status(200).json({ message: "Action deleted successfully", status: true });
        }
        catch (error) {
            return res.status(500).json({ message: "Internal Server Error", error: error.message, status: false });
        }
    }
    // ✅ Get Actions by Plan Detail ID
    async getActionsByPlanDetailId(req, res) {
        try {
            const { plan_detail_id } = req.params;
            const repo = data_source_1.AppDataSource.getRepository(SamplingPlanAction_entity_1.SamplingPlanAction);
            const qb = repo.createQueryBuilder("action")
                .leftJoinAndSelect("action.plan_detail", "plan_detail")
                .where("plan_detail.id = :plan_detail_id", { plan_detail_id: parseInt(plan_detail_id) });
            if (req.user) {
                qb.leftJoin("plan_detail.learner", "learner");
                await (0, organisationFilter_1.applyLearnerScope)(qb, req.user, "learner", { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const actions = await qb.orderBy("action.created_at", "DESC").getMany();
            return res.status(200).json({ message: "Actions fetched successfully", status: true, data: actions });
        }
        catch (error) {
            return res.status(500).json({ message: "Internal Server Error", error: error.message, status: false });
        }
    }
}
exports.SamplingPlanActionController = SamplingPlanActionController;
exports.default = new SamplingPlanActionController();
//# sourceMappingURL=SamplingPlanActionController.js.map