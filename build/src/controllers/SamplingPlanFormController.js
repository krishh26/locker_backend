"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SamplingPlanFormController = void 0;
const data_source_1 = require("../data-source");
const SamplingPlanForm_entity_1 = require("../entity/SamplingPlanForm.entity");
const SamplingPlanDetail_entity_1 = require("../entity/SamplingPlanDetail.entity");
const Form_entity_1 = require("../entity/Form.entity");
const UserCourse_entity_1 = require("../entity/UserCourse.entity");
const Learner_entity_1 = require("../entity/Learner.entity");
const organisationFilter_1 = require("../util/organisationFilter");
class SamplingPlanFormController {
    // ✅ Add (allocate) form to sampling detail
    async createSamplingPlanForm(req, res) {
        try {
            const { plan_detail_id, form_id, allocated_by_id, description } = req.body;
            if (!plan_detail_id || !form_id || !allocated_by_id) {
                return res.status(400).json({ message: "Missing required fields", status: false });
            }
            const detailRepo = data_source_1.AppDataSource.getRepository(SamplingPlanDetail_entity_1.SamplingPlanDetail);
            const planDetail = await detailRepo.findOne({ where: { id: plan_detail_id }, relations: ["learner"] });
            if (!planDetail)
                return res.status(404).json({ message: "Sampling plan detail not found", status: false });
            if (req.user && planDetail.learner?.learner_id) {
                const learnerRepo = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
                const qb = learnerRepo.createQueryBuilder("learner").where("learner.learner_id = :id", { id: planDetail.learner.learner_id });
                await (0, organisationFilter_1.applyLearnerScope)(qb, req.user, "learner", { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
                if ((await qb.getCount()) === 0) {
                    return res.status(403).json({ message: "You do not have access to this sampling plan detail", status: false });
                }
            }
            const formRepo = data_source_1.AppDataSource.getRepository(Form_entity_1.Form);
            const form = await formRepo.findOne({ where: { id: form_id } });
            if (!form)
                return res.status(404).json({ message: "Form not found", status: false });
            const repo = data_source_1.AppDataSource.getRepository(SamplingPlanForm_entity_1.SamplingPlanForm);
            const newLink = repo.create({
                plan_detail: planDetail,
                form,
                allocated_by: { user_id: allocated_by_id },
                description
            });
            const saved = await repo.save(newLink);
            return res.status(201).json({ message: "Form allocated successfully", status: true, data: saved });
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            return res.status(500).json({ message: "Internal Server Error", error: errorMessage, status: false });
        }
    }
    // ✅ Get all forms linked to a sampling detail (scoped)
    async getFormsByPlanDetail(req, res) {
        try {
            const { plan_detail_id } = req.params;
            const repo = data_source_1.AppDataSource.getRepository(SamplingPlanForm_entity_1.SamplingPlanForm);
            const qb = repo.createQueryBuilder("spf")
                .leftJoinAndSelect("spf.plan_detail", "plan_detail")
                .leftJoinAndSelect("spf.form", "form")
                .leftJoin("plan_detail.samplingPlan", "plan")
                .leftJoin("plan.course", "course")
                .innerJoin(UserCourse_entity_1.UserCourse, "uc", "CAST(uc.course ->> 'course_id' AS text) = CAST(course.course_id AS text)")
                .innerJoin(Learner_entity_1.Learner, "learner", "learner.learner_id = uc.learner_id")
                .where("plan_detail.id = :plan_detail_id", { plan_detail_id: parseInt(plan_detail_id) });
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(qb, req.user, "learner", { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const forms = await qb.select("spf").addSelect("plan_detail").addSelect("form").distinct(true).orderBy("spf.created_at", "DESC").getMany();
            return res.status(200).json({ message: "Forms fetched successfully", status: true, data: forms });
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            return res.status(500).json({ message: "Internal Server Error", error: errorMessage, status: false });
        }
    }
    // ✅ Delete (unlink) form
    async deleteSamplingPlanForm(req, res) {
        try {
            const { id } = req.params;
            const repo = data_source_1.AppDataSource.getRepository(SamplingPlanForm_entity_1.SamplingPlanForm);
            const form = await repo.findOne({ where: { id: parseInt(id) } });
            if (!form)
                return res.status(404).json({ message: "Form not found", status: false });
            await repo.remove(form);
            return res.status(200).json({ message: "Form unlinked successfully", status: true });
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            return res.status(500).json({ message: "Internal Server Error", error: errorMessage, status: false });
        }
    }
    // ✅ (Optional) Mark as completed
    async markFormAsCompleted(req, res) {
        try {
            const { id } = req.params;
            const repo = data_source_1.AppDataSource.getRepository(SamplingPlanForm_entity_1.SamplingPlanForm);
            const form = await repo.findOne({ where: { id: parseInt(id) } });
            if (!form)
                return res.status(404).json({ message: "Form not found", status: false });
            form.completed_date = new Date();
            const updated = await repo.save(form);
            return res.status(200).json({ message: "Form marked as completed", status: true, data: updated });
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            return res.status(500).json({ message: "Internal Server Error", error: errorMessage, status: false });
        }
    }
}
exports.SamplingPlanFormController = SamplingPlanFormController;
exports.default = new SamplingPlanFormController();
//# sourceMappingURL=SamplingPlanFormController.js.map