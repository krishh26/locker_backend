"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SamplingPlanQuestionController = void 0;
const data_source_1 = require("../data-source");
const SamplingPlanQuestion_entity_1 = require("../entity/SamplingPlanQuestion.entity");
const SamplingPlanDetail_entity_1 = require("../entity/SamplingPlanDetail.entity");
const UserCourse_entity_1 = require("../entity/UserCourse.entity");
const Learner_entity_1 = require("../entity/Learner.entity");
const organisationFilter_1 = require("../util/organisationFilter");
class SamplingPlanQuestionController {
    // ✅ Add (one or multiple) questions
    async createSamplingPlanQuestions(req, res) {
        try {
            const { plan_detail_id, answered_by_id, questions } = req.body;
            if (!plan_detail_id || !answered_by_id || !Array.isArray(questions)) {
                return res.status(400).json({ message: "Missing or invalid fields", status: false });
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
            const repo = data_source_1.AppDataSource.getRepository(SamplingPlanQuestion_entity_1.SamplingPlanQuestion);
            const newQuestions = questions.map((q) => repo.create({
                plan_detail: planDetail,
                question_text: q.question_text,
                answer: q.answer || "NA",
                comment: q.comment,
                answered_by: { user_id: answered_by_id }
            }));
            const saved = await repo.save(newQuestions);
            return res.status(201).json({ message: "Questions saved successfully", status: true, data: saved });
        }
        catch (error) {
            return res.status(500).json({ message: "Internal Server Error", error: error.message, status: false });
        }
    }
    // ✅ Fetch all questions by plan detail (scoped)
    async getQuestionsByPlanDetail(req, res) {
        try {
            const { plan_detail_id } = req.params;
            const repo = data_source_1.AppDataSource.getRepository(SamplingPlanQuestion_entity_1.SamplingPlanQuestion);
            const qb = repo.createQueryBuilder("spq")
                .leftJoinAndSelect("spq.plan_detail", "plan_detail")
                .leftJoinAndSelect("spq.question", "question")
                .leftJoinAndSelect("spq.answered_by", "answered_by")
                .leftJoin("plan_detail.samplingPlan", "plan")
                .leftJoin("plan.course", "course")
                .innerJoin(UserCourse_entity_1.UserCourse, "uc", "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner_entity_1.Learner, "learner", "learner.learner_id = uc.learner_id")
                .where("plan_detail.id = :plan_detail_id", { plan_detail_id: parseInt(plan_detail_id) });
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(qb, req.user, "learner", { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const questions = await qb.select("spq").addSelect("plan_detail").addSelect("question").addSelect("answered_by").orderBy("spq.created_at", "ASC").getMany();
            return res.status(200).json({ message: "Questions fetched successfully", status: true, data: questions });
        }
        catch (error) {
            return res.status(500).json({ message: "Internal Server Error", error: error.message, status: false });
        }
    }
    // ✅ Update a question’s answer
    async updateSamplingPlanQuestion(req, res) {
        try {
            const { id } = req.params;
            const data = req.body;
            const repo = data_source_1.AppDataSource.getRepository(SamplingPlanQuestion_entity_1.SamplingPlanQuestion);
            const question = await repo.findOne({ where: { id: parseInt(id) } });
            if (!question)
                return res.status(404).json({ message: "Question not found", status: false });
            repo.merge(question, data);
            const updated = await repo.save(question);
            return res.status(200).json({ message: "Question updated successfully", status: true, data: updated });
        }
        catch (error) {
            return res.status(500).json({ message: "Internal Server Error", error: error.message, status: false });
        }
    }
    // ✅ Delete question (optional)
    async deleteSamplingPlanQuestion(req, res) {
        try {
            const { id } = req.params;
            const repo = data_source_1.AppDataSource.getRepository(SamplingPlanQuestion_entity_1.SamplingPlanQuestion);
            const question = await repo.findOne({ where: { id: parseInt(id) } });
            if (!question)
                return res.status(404).json({ message: "Question not found", status: false });
            await repo.remove(question);
            return res.status(200).json({ message: "Question deleted successfully", status: true });
        }
        catch (error) {
            return res.status(500).json({ message: "Internal Server Error", error: error.message, status: false });
        }
    }
}
exports.SamplingPlanQuestionController = SamplingPlanQuestionController;
exports.default = new SamplingPlanQuestionController();
//# sourceMappingURL=SamplingPlanQuestionController.js.map