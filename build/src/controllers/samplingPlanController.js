"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SamplingPlanController = void 0;
const data_source_1 = require("../data-source");
const samplingPlan_entity_1 = require("../entity/samplingPlan.entity");
const UserCourse_entity_1 = require("../entity/UserCourse.entity");
const RiskRating_entity_1 = require("../entity/RiskRating.entity");
const Course_entity_1 = require("../entity/Course.entity");
const User_entity_1 = require("../entity/User.entity");
const SamplingPlanDetail_entity_1 = require("../entity/SamplingPlanDetail.entity");
const Learner_entity_1 = require("../entity/Learner.entity");
const typeorm_1 = require("typeorm");
const IQAQuestion_entity_1 = require("../entity/IQAQuestion.entity");
const SamplingPlanQuestion_entity_1 = require("../entity/SamplingPlanQuestion.entity");
const AssignmentReview_entity_1 = require("../entity/AssignmentReview.entity");
const AssignmentPCReview_entity_1 = require("../entity/AssignmentPCReview.entity");
//import { LearnerUnit } from "../entity/LearnerUnit.entity";
const unitCompletion_1 = require("../util/unitCompletion");
const organisationFilter_1 = require("../util/organisationFilter");
const aws_1 = require("../util/aws");
const AssignmentMapping_entity_1 = require("../entity/AssignmentMapping.entity");
const mapSampleTypeToIQAType = (sampleType) => {
    switch (sampleType) {
        case "ObserveAssessor":
            return IQAQuestion_entity_1.IQAQuestionType.OBSERVE_ASSESSOR;
        case "LearnerInterview":
            return IQAQuestion_entity_1.IQAQuestionType.LEARNER_INTERVIEW;
        case "EmployerInterview":
            return IQAQuestion_entity_1.IQAQuestionType.EMPLOYER_INTERVIEW;
        case "Final":
        case "Portfolio":
        default:
            return IQAQuestion_entity_1.IQAQuestionType.FINAL_CHECK;
    }
};
const seedIQAQuestionsForDetails = async (details, questionRepo, planQuestionRepo) => {
    for (const detail of details) {
        const iqaType = mapSampleTypeToIQAType(detail.sampleType);
        console.log(iqaType);
        const questions = await questionRepo.find({
            where: {
                questionType: iqaType,
                isActive: true
            }
        });
        console.log(questionRepo);
        if (!questions.length)
            continue;
        const planQuestions = questions.map(q => planQuestionRepo.create({
            plan_detail: detail,
            question_text: q.question,
            answer: "NA",
            comment: ""
        }));
        console.log(planQuestions);
        await planQuestionRepo.save(planQuestions);
    }
};
class SamplingPlanController {
    async getSamplingPlans(req, res) {
        try {
            const { iqa_id, course_id } = req.query;
            const samplingPlanRepo = data_source_1.AppDataSource.getRepository(samplingPlan_entity_1.SamplingPlan);
            const query = samplingPlanRepo
                .createQueryBuilder("plan")
                .leftJoinAndSelect("plan.course", "course")
                .leftJoinAndSelect("plan.iqa", "iqa")
                .innerJoin(UserCourse_entity_1.UserCourse, "uc", "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner_entity_1.Learner, "learner", "learner.learner_id = uc.learner_id");
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(query, req.user, "learner", { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            if (iqa_id) {
                query.andWhere("iqa.user_id = :iqa_id", { iqa_id });
            }
            if (course_id) {
                query.andWhere("course.course_id = :course_id", { course_id });
            }
            // Note: do NOT use DISTINCT here because Course has JSON columns,
            // and PostgreSQL cannot apply equality operators on type json for DISTINCT.
            const plans = await query
                .select("plan")
                .addSelect("course")
                .addSelect("iqa")
                .orderBy("plan.createdAt", "DESC")
                .getMany();
            //const plan = plans[0] ?? null;
            return res.status(200).json({
                message: "Sampling plans fetched successfully",
                data: plans,
                status: true,
            });
        }
        catch (error) {
            console.error("Error fetching sampling plans:", error);
            return res.status(500).json({
                message: "Internal Server Error",
                error: error.message,
                status: false,
            });
        }
    }
    async getLearnersByPlan(req, res) {
        try {
            const { plan_id, eqaId } = req.params;
            if (!plan_id) {
                return res.status(400).json({
                    message: "Sampling Plan ID is required",
                    status: false,
                });
            }
            const samplingPlanRepo = data_source_1.AppDataSource.getRepository(samplingPlan_entity_1.SamplingPlan);
            const detailRepo = data_source_1.AppDataSource.getRepository(SamplingPlanDetail_entity_1.SamplingPlanDetail);
            const userCourseRepo = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
            const riskRepo = data_source_1.AppDataSource.getRepository(RiskRating_entity_1.RiskRating);
            // Fetch plan + course
            const plan = await samplingPlanRepo.findOne({
                where: { id: Number(plan_id) },
                relations: ["course"]
            });
            if (!plan) {
                return res.status(404).json({
                    message: "Sampling Plan not found",
                    status: false,
                });
            }
            const courseId = plan.course.course_id;
            // Ensure plan is in scope (course has at least one learner in user's org/centre)
            if (req.user) {
                const accessQb = userCourseRepo
                    .createQueryBuilder("uc")
                    .innerJoin("uc.learner_id", "learner")
                    .where("uc.course ->> 'course_id' = :courseId", { courseId });
                await (0, organisationFilter_1.applyLearnerScope)(accessQb, req.user, "learner", { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
                if ((await accessQb.getCount()) === 0) {
                    return res.status(403).json({
                        message: "You do not have access to this sampling plan",
                        status: false,
                    });
                }
            }
            // Fetch all sampled details for plan
            const allDetails = await detailRepo.find({
                where: { samplingPlan: { id: Number(plan_id) } },
                relations: ["learner", "learner.user_id"]
            });
            // Map learner_id → its sampling records (fast lookup)
            const detailsMap = new Map();
            for (const d of allDetails) {
                const lid = d.learner.learner_id;
                if (!detailsMap.has(lid))
                    detailsMap.set(lid, []);
                detailsMap.get(lid).push(d);
            }
            // Fetch learner + trainer + employer in single query
            const qb = userCourseRepo
                .createQueryBuilder("uc")
                .leftJoinAndSelect("uc.learner_id", "learner")
                .leftJoinAndSelect("learner.user_id", "user")
                .leftJoinAndSelect("uc.trainer_id", "trainer")
                .leftJoinAndSelect("uc.employer_id", "employer")
                .where("uc.course ->> 'course_id' = :courseId", { courseId });
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(qb, req.user, "learner", { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            if (eqaId) {
                qb.andWhere('uc."EQA_id" = :eqaId', { eqaId });
            }
            const learners = await qb.getMany();
            const courseUnits = learners[0]?.course?.units || [];
            // Fetch learner unit preferences for all learners in this plan (if any)
            // const learnerIds = learners.map(uc => uc.learner_id?.learner_id).filter(Boolean);
            // const learnerUnitRepository = AppDataSource.getRepository(LearnerUnit as any);
            // const learnerUnitsForPlan = learnerIds.length ? await learnerUnitRepository.createQueryBuilder('lu')
            //   .leftJoinAndSelect('lu.course', 'course')
            //   .where('lu.learner_id IN (:...learnerIds)', { learnerIds })
            //   .andWhere('course.course_id = :courseId', { courseId })
            //   .getMany() : [];
            // const learnerUnitsMap = new Map<number, { hasRecords: boolean, activeSet: Set<string> }>();
            // for (const rec of learnerUnitsForPlan) {
            //   const lid = (rec.learner_id as any).learner_id;
            //   if (!learnerUnitsMap.has(lid)) learnerUnitsMap.set(lid, { hasRecords: false, activeSet: new Set() });
            //   const v = learnerUnitsMap.get(lid)!;
            //   v.hasRecords = true;
            //   if (rec.active) v.activeSet.add(String(rec.unit_id));
            // }
            // 4️⃣ Fetch all trainer risk info (single query)
            const trainerIds = learners
                .map((uc) => uc.trainer_id?.user_id)
                .filter(Boolean);
            const risks = trainerIds.length
                ? await riskRepo
                    .createQueryBuilder("r")
                    .where("r.trainer IN (:...trainerIds)", { trainerIds })
                    .getMany()
                : [];
            const riskMap = new Map();
            risks.forEach(r => riskMap.set(r.trainer?.user_id, r));
            const response = [];
            for (const uc of learners) {
                if (!uc.learner_id)
                    continue;
                const learner = uc.learner_id;
                const trainer = uc.trainer_id;
                const employer = uc.employer_id;
                const learnerDetails = detailsMap.get(learner.learner_id) || [];
                // Get risk for trainer
                let risk_level = "Not Set";
                let risk_percentage = null;
                if (trainer?.user_id && riskMap.has(trainer.user_id)) {
                    const risk = riskMap.get(trainer.user_id);
                    const courseRisk = risk.courses?.find((c) => c.course_id === courseId);
                    if (courseRisk?.overall_risk_level) {
                        risk_level = courseRisk.overall_risk_level;
                        risk_percentage =
                            risk_level === "High" ? risk.high_percentage :
                                risk_level === "Medium" ? risk.medium_percentage :
                                    risk_level === "Low" ? risk.low_percentage : null;
                    }
                }
                // 🔍 Unit Completion tracking
                const fullyCompletedUnits = new Set();
                const partiallyCompletedUnits = new Set();
                learnerDetails.forEach(detail => {
                    detail.sampledUnits?.forEach(unit => {
                        const courseUnit = courseUnits.find((cu) => cu.id === unit.unit_code);
                        if (!courseUnit)
                            return;
                        const status = (0, unitCompletion_1.getUnitCompletionStatus)(courseUnit);
                        if (status.fullyCompleted) {
                            fullyCompletedUnits.add(unit.unit_code);
                        }
                        else if (status.partiallyCompleted) {
                            partiallyCompletedUnits.add(unit.unit_code);
                        }
                    });
                });
                // Apply learner's unit filtering if present
                // const filterInfo = learnerUnitsMap.get(learner.learner_id);
                // const unitsToConsider = (filterInfo && filterInfo.hasRecords) ? courseUnits.filter((u: any) => filterInfo.activeSet.has(String(u.id)) || filterInfo.activeSet.has(String(u.unit_ref))) : courseUnits;
                const finalUnits = courseUnits.map((u) => {
                    const sampledEntry = learnerDetails
                        .flatMap(d => d.sampledUnits || [])
                        .find(su => su.unit_code === u.id);
                    let status = "Not Started";
                    if (fullyCompletedUnits.has(u.id))
                        status = "Fully Completed";
                    else if (partiallyCompletedUnits.has(u.id))
                        status = "Partially Completed";
                    return {
                        unit_code: u.id,
                        code: u.code,
                        unit_name: u.title || "Unnamed",
                        unit_ref: u.unit_ref ? u.unit_ref : "",
                        status,
                        type: u.type ? u.type : "",
                        sample_history: learnerDetails
                            .filter(d => (d.sampledUnits || []).some(su => su.unit_code === u.id))
                            .map(d => ({
                            detail_id: d.id,
                            sample_type: d.sampleType,
                            planned_date: d.plannedDate,
                            completed_date: d.completedDate,
                            status: d.status,
                            assessment_methods: d.assessment_methods || {}
                        }))
                    };
                });
                response.push({
                    learner_id: learner.learner_id,
                    learner_name: learner.user_id
                        ? `${learner.user_id.first_name} ${learner.user_id.last_name}`
                        : "N/A",
                    assessor_name: trainer
                        ? `${trainer.first_name} ${trainer.last_name}`
                        : "Unassigned",
                    employer,
                    risk_level,
                    risk_percentage,
                    total_samples: learnerDetails.length,
                    units: finalUnits
                });
            }
            return res.status(200).json({
                message: "Learners fetched successfully",
                status: true,
                data: {
                    plan_id,
                    course_name: plan.course.course_name,
                    learners: response
                }
            });
        }
        catch (error) {
            console.error("Error fetching learners for plan:", error);
            return res.status(500).json({
                message: "Internal Server Error",
                error: error.message,
                status: false,
            });
        }
    }
    async addSampledLearners(req, res) {
        try {
            const { plan_id, learners, sample_type, created_by, assessment_methods } = req.body;
            if (!plan_id || !Array.isArray(learners) || learners.length === 0) {
                return res.status(400).json({
                    message: "plan_id and learners array are required",
                    status: false,
                });
            }
            const samplingPlanRepo = data_source_1.AppDataSource.getRepository(samplingPlan_entity_1.SamplingPlan);
            const detailRepo = data_source_1.AppDataSource.getRepository(SamplingPlanDetail_entity_1.SamplingPlanDetail);
            const learnerRepo = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
            const userRepo = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const questionRepo = data_source_1.AppDataSource.getRepository(IQAQuestion_entity_1.IQAQuestion);
            const planQuestionRepo = data_source_1.AppDataSource.getRepository(SamplingPlanQuestion_entity_1.SamplingPlanQuestion);
            // Find the plan
            const plan = await samplingPlanRepo.findOne({
                where: { id: plan_id },
                relations: ["course", "iqa"],
            });
            if (!plan) {
                return res.status(404).json({
                    message: "Sampling Plan not found",
                    status: false,
                });
            }
            // ✅ Validate IQA user
            const iqaUser = await userRepo.findOne({ where: { user_id: created_by } });
            if (!iqaUser) {
                return res.status(404).json({
                    message: "IQA user not found",
                    status: false,
                });
            }
            const newDetails = [];
            for (const item of learners) {
                const learner = await learnerRepo.findOne({ where: { learner_id: item.learner_id } });
                if (!learner)
                    continue;
                // ALWAYS create new SamplingPlanDetail
                const detail = detailRepo.create({
                    samplingPlan: plan,
                    learner,
                    createdBy: iqaUser,
                    sampleType: sample_type,
                    status: "Planned",
                    plannedDate: item.plannedDate ? new Date(item.plannedDate) : null,
                    sampledUnits: (item.units || []).map((u) => ({
                        unit_code: u.id,
                        unit_name: u.title,
                        completed: false,
                    })),
                    assessment_methods: assessment_methods || {},
                });
                newDetails.push(detail);
            }
            const savedDetails = await detailRepo.save(newDetails);
            await seedIQAQuestionsForDetails(savedDetails, questionRepo, planQuestionRepo);
            // Update total samples count
            const totalSampled = await detailRepo.count({
                where: { samplingPlan: { id: plan_id } },
            });
            plan.totalSampled = totalSampled;
            plan.status = "In Progress";
            await samplingPlanRepo.save(plan);
            return res.status(200).json({
                message: "Sampled learners added successfully",
                status: true,
                data: {
                    plan_id: plan.id,
                    totalSampled,
                    addedLearners: newDetails.length,
                },
            });
        }
        catch (error) {
            console.error("Error adding sampled learners:", error);
            return res.status(500).json({
                message: "Internal Server Error",
                error: error.message,
                status: false,
            });
        }
    }
    async reviewSampledLearner(req, res) {
        try {
            const { detail_id, outcome, feedback, status } = req.body;
            if (!detail_id) {
                return res.status(400).json({
                    message: "detail_id is required",
                    status: false,
                });
            }
            const detailRepo = data_source_1.AppDataSource.getRepository(SamplingPlanDetail_entity_1.SamplingPlanDetail);
            const planRepo = data_source_1.AppDataSource.getRepository(samplingPlan_entity_1.SamplingPlan);
            // 🔹 Find the specific learner detail entry
            const detail = await detailRepo.findOne({
                where: { id: detail_id },
                relations: ["samplingPlan"],
            });
            if (!detail) {
                return res.status(404).json({
                    message: "Sampling detail not found",
                    status: false,
                });
            }
            // 🔹 Update the review data
            detail.outcome = outcome || detail.outcome;
            detail.feedback = feedback || detail.feedback;
            detail.status = status || "Reviewed";
            detail.completedDate = new Date();
            await detailRepo.save(detail);
            // 🔹 Update parent plan progress
            const planId = detail.samplingPlan.id;
            const totalDetails = await detailRepo.count({
                where: { samplingPlan: { id: planId } },
            });
            const completedCount = await detailRepo.count({
                where: { samplingPlan: { id: planId }, status: "Reviewed" },
            });
            const plan = await planRepo.findOne({ where: { id: planId } });
            if (plan) {
                if (completedCount === totalDetails) {
                    plan.status = "Completed";
                }
                else if (completedCount > 0) {
                    plan.status = "In Progress";
                }
                else {
                    plan.status = "Pending";
                }
                plan.totalSampled = totalDetails;
                await planRepo.save(plan);
            }
            return res.status(200).json({
                message: "Sampling detail updated successfully",
                status: true,
                data: {
                    detail_id: detail.id,
                    plan_id: planId,
                    outcome: detail.outcome,
                    feedback: detail.feedback,
                    plan_status: plan?.status,
                },
            });
        }
        catch (error) {
            console.error("Error updating sampled learner:", error);
            return res.status(500).json({
                message: "Internal Server Error",
                error: error.message,
                status: false,
            });
        }
    }
    async getPlanDetails(req, res) {
        try {
            const { plan_id } = req.params;
            if (!plan_id) {
                return res.status(400).json({
                    message: "Sampling Plan ID is required",
                    status: false,
                });
            }
            const planRepo = data_source_1.AppDataSource.getRepository(samplingPlan_entity_1.SamplingPlan);
            const detailRepo = data_source_1.AppDataSource.getRepository(SamplingPlanDetail_entity_1.SamplingPlanDetail);
            // 🔹 Fetch plan header (course + IQA)
            const plan = await planRepo
                .createQueryBuilder("plan")
                .leftJoinAndSelect("plan.course", "course")
                .leftJoinAndSelect("plan.iqa", "iqa")
                .where("plan.id = :plan_id", { plan_id })
                .getOne();
            if (!plan) {
                return res.status(404).json({
                    message: "Sampling Plan not found",
                    status: false,
                });
            }
            // 🔹 Fetch all sampled learner details for this plan
            const details = await detailRepo
                .createQueryBuilder("detail")
                .leftJoinAndSelect("detail.learner", "learner")
                .leftJoinAndSelect("learner.user_id", "user")
                .where("detail.samplingPlan = :plan_id", { plan_id })
                .orderBy("detail.createdAt", "ASC")
                .getMany();
            const learnerDetails = details.map((d) => ({
                detail_id: d.id,
                learner_id: d.learner?.learner_id,
                learner_name: d.learner?.user_id
                    ? `${d.learner.user_id.first_name} ${d.learner.user_id.last_name}`
                    : "N/A",
                sample_type: d.sampleType,
                status: d.status,
                outcome: d.outcome,
                feedback: d.feedback,
                planned_date: d.plannedDate,
                completed_date: d.completedDate,
                assessment_methods: d.assessment_methods,
                iqa_conclusion: d.iqa_conclusion,
                assessor_decision_correct: d.assessor_decision_correct
            }));
            return res.status(200).json({
                message: "Sampling plan details fetched successfully",
                status: true,
                data: {
                    plan_id: plan.id,
                    course_name: plan.course.course_name,
                    iqa_name: `${plan.iqa.first_name} ${plan.iqa.last_name}`,
                    status: plan.status,
                    totalLearners: plan.totalLearners,
                    totalSampled: plan.totalSampled,
                    createdAt: plan.createdAt,
                    updatedAt: plan.updatedAt,
                    sampled_learners: learnerDetails,
                },
            });
        }
        catch (error) {
            console.error("Error fetching sampling plan details:", error);
            return res.status(500).json({
                message: "Internal Server Error",
                error: error.message,
                status: false,
            });
        }
    }
    async removeSampledLearner(req, res) {
        try {
            const { detail_id } = req.params;
            if (!detail_id) {
                return res.status(400).json({
                    message: "detail_id is required",
                    status: false,
                });
            }
            const detailRepo = data_source_1.AppDataSource.getRepository(SamplingPlanDetail_entity_1.SamplingPlanDetail);
            const planRepo = data_source_1.AppDataSource.getRepository(samplingPlan_entity_1.SamplingPlan);
            // 🔹 Find detail with its plan
            const detail = await detailRepo.findOne({
                where: { id: parseInt(detail_id) },
                relations: ["samplingPlan"],
            });
            if (!detail) {
                return res.status(404).json({
                    message: "Sampling detail not found",
                    status: false,
                });
            }
            const plan = detail.samplingPlan;
            if (plan.status === "Completed") {
                return res.status(400).json({
                    message: "Cannot remove learner — sampling plan already completed",
                    status: false,
                });
            }
            // 🔹 Delete the learner detail
            await detailRepo.delete({ id: parseInt(detail_id) });
            // 🔹 Update plan counts
            const remainingCount = await detailRepo.count({
                where: { samplingPlan: { id: plan.id } },
            });
            plan.totalSampled = remainingCount;
            plan.status = remainingCount > 0 ? "In Progress" : "Pending";
            await planRepo.save(plan);
            return res.status(200).json({
                message: "Sampled learner removed successfully",
                status: true,
                data: {
                    plan_id: plan.id,
                    totalSampled: remainingCount,
                    plan_status: plan.status,
                },
            });
        }
        catch (error) {
            console.error("Error removing sampled learner:", error);
            return res.status(500).json({
                message: "Internal Server Error",
                error: error.message,
                status: false,
            });
        }
    }
    async applySamplingPlan(req, res) {
        try {
            const { plan_id, iqa_id } = req.body;
            if (!plan_id || !iqa_id) {
                return res.status(400).json({
                    message: "plan_id and iqa_id are required",
                    status: false,
                });
            }
            const planRepo = data_source_1.AppDataSource.getRepository(samplingPlan_entity_1.SamplingPlan);
            const detailRepo = data_source_1.AppDataSource.getRepository(SamplingPlanDetail_entity_1.SamplingPlanDetail);
            const courseRepo = data_source_1.AppDataSource.getRepository(Course_entity_1.Course);
            const riskRepo = data_source_1.AppDataSource.getRepository(RiskRating_entity_1.RiskRating);
            const plan = await planRepo.findOne({
                where: { id: plan_id },
                relations: ["course"],
            });
            if (!plan) {
                return res.status(404).json({
                    message: "Sampling Plan not found",
                    status: false,
                });
            }
            const course = plan.course;
            if (!course?.units?.length) {
                return res.status(400).json({
                    message: "Course has no units defined",
                    status: false,
                });
            }
            // Fetch all sampled learners for this plan
            const details = await detailRepo.find({
                where: { samplingPlan: { id: plan_id } },
                relations: ["learner"],
            });
            if (!details.length) {
                return res.status(400).json({
                    message: "No learners found in this plan",
                    status: false,
                });
            }
            let updatedCount = 0;
            const userCourseRepo = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
            for (const detail of details) {
                const learnerCourse = await userCourseRepo
                    .createQueryBuilder("uc")
                    .leftJoinAndSelect("uc.trainer_id", "trainer")
                    .where("uc.learner_id = :learnerId", { learnerId: detail.learner.learner_id })
                    .andWhere("uc.course ->> 'course_id' = :courseId", { courseId: course.course_id })
                    .getOne();
                const trainerId = learnerCourse?.trainer_id?.user_id;
                const risk = trainerId
                    ? await riskRepo
                        .createQueryBuilder("risk")
                        .leftJoin("risk.trainer", "trainer")
                        .where("trainer.user_id = :trainerId", { trainerId })
                        .getOne()
                    : null;
                const courseRisk = risk?.courses?.find((c) => c.course_id === course.course_id)?.overall_risk_level ||
                    "Medium";
                // Risk-level % logic
                let percentage = 20;
                if (courseRisk === "High")
                    percentage = 50;
                else if (courseRisk === "Low")
                    percentage = 10;
                const totalUnits = course.units.length;
                const numToSelect = Math.max(1, Math.round((totalUnits * percentage) / 100));
                // Random unit selection
                const shuffled = [...course.units].sort(() => 0.5 - Math.random());
                const selectedUnits = shuffled.slice(0, numToSelect).map((u) => ({
                    unit_code: u.id, // your course.units[id]
                    unit_name: u.title, // readable unit reference
                    completed: false
                }));
                detail.sampledUnits = selectedUnits;
                detail.assessment_methods = req.body.assessment_methods || {};
                await detailRepo.save(detail);
                updatedCount++;
            }
            return res.status(200).json({
                message: "Random sampling applied successfully",
                status: true,
                data: { updatedCount, totalLearners: details.length },
            });
        }
        catch (error) {
            console.error("Error in applyRandomSampling:", error);
            return res.status(500).json({
                message: "Internal Server Error",
                error: error.message,
                status: false,
            });
        }
    }
    async assignIQAtoPlan(req, res) {
        try {
            const { plan_id, assignedIQAs } = req.body;
            // assignedIQAs: array of user_ids for IQAs who are assigned to this plan
            if (!plan_id || !Array.isArray(assignedIQAs)) {
                return res.status(400).json({ message: "plan_id and assignedIQAs[] are required", status: false });
            }
            const planRepo = data_source_1.AppDataSource.getRepository(samplingPlan_entity_1.SamplingPlan);
            const userRepo = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const plan = await planRepo.findOne({
                where: { id: plan_id },
                relations: ["course", "iqa"],
            });
            if (!plan) {
                return res.status(404).json({ message: "Sampling Plan not found", status: false });
            }
            // Fetch all IQA users by ID
            const iqas = await userRepo
                .createQueryBuilder("user")
                .where("user.user_id IN (:...ids)", { ids: assignedIQAs })
                .getMany();
            if (!iqas.length) {
                return res.status(400).json({ message: "No valid IQAs found for given IDs", status: false });
            }
            // Attach these IQAs to plan (multi-IQA support)
            plan.assignedIQAs = iqas; // new relation field we’ll add in entity below
            await planRepo.save(plan);
            return res.status(200).json({
                message: "IQAs assigned to plan successfully",
                status: true,
                data: {
                    plan_id: plan.id,
                    iqas: iqas.map((u) => ({ user_id: u.user_id, name: `${u.first_name} ${u.last_name}` })),
                },
            });
        }
        catch (error) {
            console.error("assignIQAtoPlan error:", error);
            return res.status(500).json({ message: "Internal Server Error", error: error.message, status: false });
        }
    }
    async transferPlanToAnotherIQA(req, res) {
        try {
            const { plan_id, new_iqa_id } = req.body;
            if (!plan_id || !new_iqa_id) {
                return res.status(400).json({ message: "plan_id and new_iqa_id are required", status: false });
            }
            const planRepo = data_source_1.AppDataSource.getRepository(samplingPlan_entity_1.SamplingPlan);
            const userRepo = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const plan = await planRepo.findOne({
                where: { id: plan_id },
                relations: ["iqa", "course"],
            });
            if (!plan) {
                return res.status(404).json({ message: "Sampling Plan not found", status: false });
            }
            const newIQA = await userRepo.findOne({ where: { user_id: new_iqa_id } });
            if (!newIQA) {
                return res.status(404).json({ message: "New IQA not found", status: false });
            }
            // Update plan IQA
            plan.iqa = newIQA;
            plan.updatedAt = new Date();
            await planRepo.save(plan);
            return res.status(200).json({
                message: "Plan successfully transferred to new IQA",
                status: true,
                data: {
                    plan_id: plan.id,
                    course_name: plan.course?.course_name,
                    new_iqa: `${newIQA.first_name} ${newIQA.last_name}`,
                },
            });
        }
        catch (error) {
            console.error("transferPlanToAnotherIQA error:", error);
            return res.status(500).json({ message: "Internal Server Error", error: error.message, status: false });
        }
    }
    async getPlanAllocationView(req, res) {
        try {
            const { iqa_id, course_id, status } = req.query;
            const planRepo = data_source_1.AppDataSource.getRepository(samplingPlan_entity_1.SamplingPlan);
            const detailRepo = data_source_1.AppDataSource.getRepository(SamplingPlanDetail_entity_1.SamplingPlanDetail);
            const scopeQb = planRepo
                .createQueryBuilder("plan")
                .innerJoin("plan.course", "course")
                .innerJoin(UserCourse_entity_1.UserCourse, "uc", "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner_entity_1.Learner, "learner", "learner.learner_id = uc.learner_id")
                .leftJoin("plan.iqa", "iqa")
                .select("plan.id");
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(scopeQb, req.user, "learner", { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            if (iqa_id)
                scopeQb.andWhere("iqa.user_id = :iqa_id", { iqa_id });
            if (course_id)
                scopeQb.andWhere("course.course_id = :course_id", { course_id });
            if (status)
                scopeQb.andWhere("plan.status = :status", { status });
            const scopedPlanIds = await scopeQb.distinct(true).getRawMany().then(rows => rows.map((r) => r.plan_id));
            if (scopedPlanIds.length === 0) {
                return res.status(200).json({ message: "Plan allocation data fetched successfully", status: true, data: [] });
            }
            let query = planRepo
                .createQueryBuilder("plan")
                .leftJoinAndSelect("plan.course", "course")
                .leftJoinAndSelect("plan.iqa", "iqa")
                .leftJoinAndSelect("plan.assignedIQAs", "assignedIQAs")
                .leftJoinAndSelect("plan.details", "details")
                .where("plan.id IN (:...ids)", { ids: scopedPlanIds });
            if (iqa_id)
                query = query.andWhere("iqa.user_id = :iqa_id", { iqa_id });
            if (course_id)
                query = query.andWhere("course.course_id = :course_id", { course_id });
            if (status)
                query = query.andWhere("plan.status = :status", { status });
            const plans = await query.getMany();
            if (!plans.length) {
                return res.status(404).json({ message: "No plans found", status: false });
            }
            // Format response for Plan Allocation table
            const data = await Promise.all(plans.map(async (plan) => {
                const samplesInProgress = await detailRepo.count({
                    where: { samplingPlan: { id: plan.id }, status: "Planned" },
                });
                const otherIQAs = plan.assignedIQAs?.length > 0
                    ? plan.assignedIQAs
                        .filter((iq) => iq.user_id !== plan.iqa?.user_id)
                        .map((iq) => `${iq.first_name} ${iq.last_name}`)
                        .join(", ")
                    : "N/A";
                return {
                    plan_id: plan.id,
                    plan_name: `[${plan.createdAt.toISOString().slice(2, 10)}] ${plan.course.course_name}`,
                    course_name: plan.course.course_name,
                    course_id: plan.course.course_id,
                    main_iqa: plan.iqa ? `${plan.iqa.first_name} ${plan.iqa.last_name}` : "Unassigned",
                    other_iqas: otherIQAs,
                    samples_in_progress: samplesInProgress,
                    total_sampled: plan.totalSampled || 0,
                    total_learners: plan.totalLearners || 0,
                    status: plan.status,
                    created_at: plan.createdAt,
                };
            }));
            return res.status(200).json({
                message: "Plan allocation data fetched successfully",
                status: true,
                data,
            });
        }
        catch (error) {
            console.error("getPlanAllocationView error:", error);
            return res.status(500).json({
                message: "Internal Server Error",
                error: error.message,
                status: false,
            });
        }
    }
    async signOffLearner(req, res) {
        try {
            const { learner_id, course_id, iqa_id } = req.body;
            if (!learner_id || !course_id || !iqa_id) {
                return res.status(400).json({
                    message: "learner_id, course_id, and iqa_id are required",
                    status: false,
                });
            }
            const detailRepo = data_source_1.AppDataSource.getRepository(SamplingPlanDetail_entity_1.SamplingPlanDetail);
            const planRepo = data_source_1.AppDataSource.getRepository(samplingPlan_entity_1.SamplingPlan);
            // ✅ Find all sampling plans for this course and IQA
            const plans = await planRepo.find({
                where: {
                    course: { course_id },
                    iqa: { user_id: iqa_id },
                },
                relations: ["details"],
            });
            if (!plans.length) {
                return res.status(404).json({
                    message: "No sampling plans found for this course and IQA",
                    status: false,
                });
            }
            let updatedCount = 0;
            // ✅ Update all details for this learner
            for (const plan of plans) {
                for (const detail of plan.details) {
                    if (detail.learner.learner_id === learner_id) {
                        detail.status = "Reviewed";
                        detail.outcome = "SignedOff";
                        detail.completedDate = new Date();
                        await detailRepo.save(detail);
                        updatedCount++;
                    }
                }
                // Optional: Check if all details are reviewed, mark plan Completed
                const total = await detailRepo.count({ where: { samplingPlan: { id: plan.id } } });
                const reviewed = await detailRepo.count({
                    where: { samplingPlan: { id: plan.id }, status: "Reviewed" },
                });
                if (reviewed === total && total > 0) {
                    plan.status = "Completed";
                    await planRepo.save(plan);
                }
            }
            return res.status(200).json({
                message: `Learner ${learner_id} signed off successfully across ${plans.length} plan(s)`,
                updatedCount,
                status: true,
            });
        }
        catch (error) {
            console.error("Error signing off learner:", error);
            return res.status(500).json({
                message: "Internal Server Error",
                error: error.message,
                status: false,
            });
        }
    }
    async updateSamplingPlanDetail(req, res) {
        try {
            const { id } = req.params;
            const { completedDate, feedback, iqa_conclusion, status, assessment_methods, assessor_decision_correct, sample_type, plannedDate } = req.body;
            const repo = data_source_1.AppDataSource.getRepository(SamplingPlanDetail_entity_1.SamplingPlanDetail);
            const detail = await repo.findOne({ where: { id: parseInt(id) } });
            if (!detail) {
                return res.status(404).json({ message: "Sampling Plan Detail not found", status: false });
            }
            // Update fields
            detail.completedDate = completedDate ? new Date(completedDate) : detail.completedDate;
            detail.feedback = feedback ?? detail.feedback;
            detail.status = status ?? detail.status;
            detail.assessment_methods = assessment_methods ?? detail.assessment_methods;
            detail.assessor_decision_correct = assessor_decision_correct ?? detail.assessor_decision_correct;
            detail.iqa_conclusion = iqa_conclusion ?? detail.iqa_conclusion;
            detail.sampleType = sample_type ?? detail.sampleType;
            detail.plannedDate = plannedDate ?? detail.plannedDate;
            const updated = await repo.save(detail);
            return res.status(200).json({
                message: "Sampling Plan Detail updated successfully",
                status: true,
                data: updated
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                error: error.message,
                status: false
            });
        }
    }
    async getEvidenceForSamplePlanDetail(req, res) {
        try {
            const detailId = Number(req.params.detailId);
            const { unit_code } = req.query;
            if (!detailId || !unit_code) {
                return res.status(400).json({
                    status: false,
                    message: "detailId and unit_code are required",
                });
            }
            const planDetailRepo = data_source_1.AppDataSource.getRepository(SamplingPlanDetail_entity_1.SamplingPlanDetail);
            const mappingRepo = data_source_1.AppDataSource.getRepository(AssignmentMapping_entity_1.AssignmentMapping);
            const reviewRepo = data_source_1.AppDataSource.getRepository(AssignmentReview_entity_1.AssignmentReview);
            const pcReviewRepo = data_source_1.AppDataSource.getRepository(AssignmentPCReview_entity_1.AssignmentPCReview);
            // 1️⃣ Load sampling plan detail
            const detail = await planDetailRepo
                .createQueryBuilder("spd")
                .leftJoinAndSelect("spd.learner", "learner")
                .leftJoinAndSelect("learner.user_id", "learnerUser")
                .leftJoinAndSelect("spd.samplingPlan", "plan")
                .leftJoinAndSelect("plan.course", "course")
                .where("spd.id = :id", { id: detailId })
                .getOne();
            if (!detail) {
                return res.status(404).json({
                    status: false,
                    message: "Sample plan detail not found",
                });
            }
            const learnerUserId = detail.learner?.user_id?.user_id;
            const courseId = detail.samplingPlan?.course?.course_id;
            if (!learnerUserId || !courseId) {
                return res.status(200).json({ status: true, data: [] });
            }
            // 2️⃣ Fetch assignment mappings for this sampled learner only
            const mappings = await mappingRepo
                .createQueryBuilder("mapping")
                .leftJoinAndSelect("mapping.assignment", "assignment")
                .leftJoin("assignment.user", "user")
                .where("mapping.course = :courseId", { courseId: Number(courseId) })
                .andWhere("mapping.unit_code = :unit_code", { unit_code })
                .andWhere("mapping.learnerMap = :learnerMap", { learnerMap: true })
                .andWhere("user.user_id = :learnerUserId", { learnerUserId: Number(learnerUserId) })
                .orderBy("mapping.created_at", "DESC")
                .getMany();
            if (!mappings.length) {
                return res.status(200).json({
                    status: true,
                    message: "No mapped evidence found",
                    data: [],
                });
            }
            const mappingIds = mappings.map(m => m.mapping_id);
            // 3️⃣ Load role-level reviews (bottom table)
            const reviews = await reviewRepo.find({
                where: {
                    mapping: { mapping_id: (0, typeorm_1.In)(mappingIds) },
                    plan_detail: { id: detailId },
                },
                relations: ["signed_off_by", "mapping"],
            });
            const reviewMap = {};
            reviews.forEach(r => {
                const mid = r.mapping.mapping_id;
                if (!reviewMap[mid])
                    reviewMap[mid] = {};
                reviewMap[mid][r.role] = {
                    id: r.id,
                    completed: r.completed,
                    comment: r.comment,
                    signed_off_at: r.signed_off_at,
                    signed_off_by: r.signed_off_by
                        ? {
                            user_id: r.signed_off_by.user_id,
                            name: `${r.signed_off_by.first_name} ${r.signed_off_by.last_name}`,
                        }
                        : null,
                };
            });
            // 4️⃣ Load PC reviews (blue/orange ticks)
            const pcReviews = await pcReviewRepo.find({
                where: {
                    mapping: { mapping_id: (0, typeorm_1.In)(mappingIds) },
                    unit_code,
                },
                relations: ["signed_by", "mapping"],
            });
            const pcReviewMap = {};
            pcReviews.forEach(pr => {
                const mid = pr.mapping.mapping_id;
                if (!pcReviewMap[mid])
                    pcReviewMap[mid] = {};
                pcReviewMap[mid][pr.pc_id] = {
                    signed_off: pr.signed_off,
                    signed_at: pr.signed_at,
                    signed_by: pr.signed_by
                        ? {
                            user_id: pr.signed_by.user_id,
                            name: `${pr.signed_by.first_name} ${pr.signed_by.last_name}`,
                        }
                        : null,
                };
            });
            // 5️⃣ Build response (UI-SAFE)
            // const data = mappings.map(m => {
            //   const assignment = m.assignment;
            //   return {
            //     mapping_id: m.mapping_id,
            //     assignment_id: assignment.assignment_id,
            //     title: assignment.title || assignment.file?.name,
            //     description: assignment.description,
            //     file: assignment.file,
            //     created_at: assignment.created_at,
            //     unit: {
            //       unit_ref: unit_code,
            //     },
            //     mappedSubUnits: m.sub_unit_id
            //       ? [
            //         {
            //           id: m.sub_unit_id,
            //           learnerMapped: m.learnerMap,
            //           trainerMapped: m.trainerMap,
            //           review: pcReviewMap[m.mapping_id]?.[m.sub_unit_id] || null,
            //         },
            //       ]
            //       : [
            //         {
            //           id: unit_code,
            //           learnerMapped: m.learnerMap,
            //           trainerMapped: m.trainerMap,
            //           review: pcReviewMap[m.mapping_id]?.[unit_code] || null,
            //         },
            //       ],
            //     reviews: reviewMap[m.mapping_id] || {},
            //   };
            // });
            const grouped = {};
            mappings.forEach((m) => {
                const assignment = m.assignment;
                const aid = assignment.assignment_id;
                if (!grouped[aid]) {
                    grouped[aid] = {
                        assignment_id: aid,
                        title: assignment.title || assignment.file?.name,
                        description: assignment.description,
                        file: assignment.file,
                        created_at: assignment.created_at,
                        unit: {
                            unit_ref: unit_code,
                        },
                        mappedSubUnits: [],
                        reviews: {}
                    };
                }
                grouped[aid].mappedSubUnits.push({
                    mapping_id: m.mapping_id,
                    id: m.sub_unit_id,
                    topic_id: m.topic_id,
                    learnerMapped: m.learnerMap,
                    trainerMapped: m.trainerMap,
                    review: pcReviewMap[m.mapping_id]?.[m.sub_unit_id] || null
                });
                if (reviewMap[m.mapping_id]) {
                    grouped[aid].reviews = {
                        ...grouped[aid].reviews,
                        ...reviewMap[m.mapping_id]
                    };
                }
            });
            const data = Object.values(grouped);
            return res.status(200).json({
                status: true,
                message: "Evidence list loaded",
                data,
            });
        }
        catch (error) {
            return res.status(500).json({
                status: false,
                message: "Internal Server Error",
                error: error.message,
            });
        }
    }
    // helper to update sampledUnits + status (called from saveReview)
    static async updateSamplingProgress(detailId, unit_code) {
        const planDetailRepo = data_source_1.AppDataSource.getRepository(SamplingPlanDetail_entity_1.SamplingPlanDetail);
        const reviewRepo = data_source_1.AppDataSource.getRepository(AssignmentReview_entity_1.AssignmentReview);
        const mappingRepo = data_source_1.AppDataSource.getRepository(AssignmentMapping_entity_1.AssignmentMapping);
        const detail = await planDetailRepo.findOne({
            where: { id: detailId }
        });
        if (!detail)
            return;
        // 🔹 Get all mappings for this unit
        const mappings = await mappingRepo.find({
            where: {
                course: { course_id: detail.samplingPlan?.course?.course_id },
                unit_code: unit_code
            }
        });
        if (!mappings.length)
            return;
        const mappingIds = mappings.map(m => m.mapping_id);
        // 🔹 Check IQA completion
        const iqaReviews = await reviewRepo.find({
            where: {
                mapping: { mapping_id: (0, typeorm_1.In)(mappingIds) },
                plan_detail: { id: detailId },
                role: AssignmentReview_entity_1.ReviewRole.IQA
            }
        });
        const anyCompleted = iqaReviews.some(r => r.completed === true);
        const sampledUnits = Array.isArray(detail.sampledUnits)
            ? detail.sampledUnits
            : [];
        const updatedSampledUnits = sampledUnits.map((u) => {
            if (u.unit_code === unit_code || u.unit_name === unit_code) {
                return {
                    ...u,
                    completed: anyCompleted
                };
            }
            return u;
        });
        detail.sampledUnits = updatedSampledUnits;
        // 🔹 Mark detail as Reviewed if all completed
        const allDone = updatedSampledUnits.length > 0 &&
            updatedSampledUnits.every((u) => u.completed === true);
        if (allDone) {
            detail.status = 'Reviewed';
            if (!detail.completedDate) {
                detail.completedDate = new Date();
            }
        }
        await planDetailRepo.save(detail);
    }
    async upsertAssignmentReview(req, res) {
        try {
            const { mapping_id, sampling_plan_detail_id, role, completed, signed_off, comment, unit_code } = req.body;
            if (!mapping_id || !sampling_plan_detail_id || !role || !unit_code) {
                return res.status(400).json({
                    status: false,
                    message: "mapping_id, sampling_plan_detail_id, role and unit_code are required",
                });
            }
            const reviewRepo = data_source_1.AppDataSource.getRepository(AssignmentReview_entity_1.AssignmentReview);
            let review = await reviewRepo.findOne({
                where: {
                    mapping: { mapping_id },
                    plan_detail: { id: sampling_plan_detail_id },
                    role,
                },
                relations: ["signed_off_by"],
            });
            if (!review) {
                review = reviewRepo.create({
                    mapping: { mapping_id },
                    plan_detail: { id: sampling_plan_detail_id },
                    role,
                });
            }
            if (completed !== undefined) {
                review.completed = completed;
            }
            if (comment !== undefined) {
                review.comment = comment;
            }
            if (signed_off !== undefined) {
                if (signed_off) {
                    review.signed_off_by = { user_id: req.user.user_id };
                    review.signed_off_at = new Date();
                }
                else {
                    review.signed_off_by = null;
                    review.signed_off_at = null;
                }
            }
            // optional file upload
            if (req.file) {
                const uploaded = await (0, aws_1.uploadToS3)(req.file, "assignment-review");
                review.file = {
                    name: req.file.originalname,
                    size: req.file.size,
                    url: uploaded.url,
                    key: uploaded.key,
                };
            }
            const saved = await reviewRepo.save(review);
            // 🔁 VERY IMPORTANT — update sampling progress
            await SamplingPlanController.updateSamplingProgress(sampling_plan_detail_id, unit_code);
            return res.status(200).json({
                status: true,
                message: "Assignment review saved successfully",
                data: saved,
            });
        }
        catch (error) {
            return res.status(500).json({
                status: false,
                message: "Internal Server Error",
                error: error.message,
            });
        }
    }
    // POST /assignment-pc-review
    async upsertAssignmentPCReview(req, res) {
        try {
            const { mapping_id, unit_code, pc_id, signed_off } = req.body;
            if (!mapping_id ||
                !unit_code ||
                !pc_id ||
                signed_off === undefined) {
                return res.status(400).json({
                    status: false,
                    message: "mapping_id, unit_code, pc_id and signed_off are required"
                });
            }
            const repo = data_source_1.AppDataSource.getRepository(AssignmentPCReview_entity_1.AssignmentPCReview);
            let pcReview = await repo.findOne({
                where: {
                    mapping: { mapping_id },
                    unit_code,
                    pc_id: String(pc_id)
                },
                relations: ["signed_by"]
            });
            // create if not exists
            if (!pcReview) {
                pcReview = repo.create({
                    mapping: { mapping_id },
                    unit_code,
                    pc_id: String(pc_id)
                });
            }
            pcReview.signed_off = !!signed_off;
            if (signed_off) {
                pcReview.signed_by = { user_id: req.user.user_id };
                pcReview.signed_at = new Date();
            }
            else {
                // un-sign
                pcReview.signed_by = null;
                pcReview.signed_at = null;
            }
            const saved = await repo.save(pcReview);
            return res.status(200).json({
                status: true,
                message: signed_off
                    ? "PC signed off successfully"
                    : "PC sign-off removed",
                data: saved
            });
        }
        catch (error) {
            return res.status(500).json({
                status: false,
                message: "Internal Server Error",
                error: error.message
            });
        }
    }
    // POST /assignment-pc-review/bulk
    async upsertAssignmentPCReviewBulk(req, res) {
        try {
            const { mapping_id, unit_code, pc_ids, signed_off } = req.body;
            if (!mapping_id ||
                !unit_code ||
                !Array.isArray(pc_ids) ||
                pc_ids.length === 0 ||
                signed_off === undefined) {
                return res.status(400).json({
                    status: false,
                    message: "mapping_id, unit_code, pc_ids[] and signed_off are required",
                });
            }
            const pcReviewRepo = data_source_1.AppDataSource.getRepository(AssignmentPCReview_entity_1.AssignmentPCReview);
            const results = [];
            for (const pc_id of pc_ids) {
                const pcIdStr = String(pc_id);
                let pcReview = await pcReviewRepo.findOne({
                    where: {
                        mapping: { mapping_id }, // ✅ CORRECT
                        unit_code,
                        pc_id: pcIdStr,
                    },
                    relations: ["mapping", "signed_by"],
                });
                if (!pcReview) {
                    pcReview = pcReviewRepo.create({
                        mapping: { mapping_id }, // ✅ CORRECT
                        unit_code,
                        pc_id: pcIdStr,
                    });
                }
                pcReview.signed_off = signed_off;
                if (signed_off) {
                    pcReview.signed_by = { user_id: req.user.user_id };
                    pcReview.signed_at = new Date();
                }
                else {
                    pcReview.signed_by = null;
                    pcReview.signed_at = null;
                }
                const saved = await pcReviewRepo.save(pcReview);
                results.push(saved);
            }
            return res.status(200).json({
                status: true,
                message: signed_off
                    ? "PC reviews signed off successfully"
                    : "PC sign-offs removed successfully",
                data: results,
            });
        }
        catch (error) {
            return res.status(500).json({
                status: false,
                message: "Internal Server Error",
                error: error.message,
            });
        }
    }
    async getUnitMappingByPlanDetail(req, res) {
        try {
            const detailId = Number(req.params.detailId);
            const { type } = req.query;
            if (!detailId) {
                return res.status(400).json({
                    status: false,
                    message: "detailId is required",
                });
            }
            const planDetailRepo = data_source_1.AppDataSource.getRepository(SamplingPlanDetail_entity_1.SamplingPlanDetail);
            const mappingRepo = data_source_1.AppDataSource.getRepository(AssignmentMapping_entity_1.AssignmentMapping);
            // 1️⃣ Load sample plan detail + course
            const detail = await planDetailRepo
                .createQueryBuilder("spd")
                .leftJoinAndSelect("spd.learner", "learner")
                .leftJoinAndSelect("learner.user_id", "learnerUser")
                .leftJoinAndSelect("spd.samplingPlan", "plan")
                .leftJoinAndSelect("plan.course", "course")
                .where("spd.id = :id", { id: detailId })
                .getOne();
            if (!detail) {
                return res.status(404).json({
                    status: false,
                    message: "Sample plan detail not found",
                });
            }
            const learnerUserId = detail.learner?.user_id?.user_id;
            const course = detail.samplingPlan?.course;
            if (!learnerUserId || !course) {
                return res.status(200).json({
                    status: true,
                    data: [],
                });
            }
            const courseUnits = Array.isArray(course.units) ? course.units : [];
            // 2️⃣ Load all mappings for learner + course
            const mappings = await mappingRepo.find({
                where: {
                    course: { course_id: course.course_id },
                },
            });
            // 3️⃣ Build lookup: unit_ref → subUnit_ref → topics/flags
            const unitMap = new Map();
            mappings.forEach((m) => {
                if (!unitMap.has(m.unit_code)) {
                    unitMap.set(m.unit_code, {
                        learnerMapped: false,
                        trainerMapped: false,
                        subUnits: new Map(),
                    });
                }
                const u = unitMap.get(m.unit_code);
                // Unit-level mapping (no sub-unit, no topic)
                if (!m.sub_unit_id && !m.topic_id) {
                    if (m.learnerMap)
                        u.learnerMapped = true;
                    if (m.trainerMap)
                        u.trainerMapped = true;
                }
                // Sub-unit level mapping
                if (m.sub_unit_id && !m.topic_id) {
                    if (!u.subUnits.has(m.sub_unit_id)) {
                        u.subUnits.set(m.sub_unit_id, {
                            learnerMapped: false,
                            trainerMapped: false,
                            topics: new Map(),
                        });
                    }
                    const subUnit = u.subUnits.get(m.sub_unit_id);
                    if (m.learnerMap)
                        subUnit.learnerMapped = true;
                    if (m.trainerMap)
                        subUnit.trainerMapped = true;
                }
                // Topic level mapping (qualification courses)
                if (m.sub_unit_id && m.topic_id) {
                    if (!u.subUnits.has(m.sub_unit_id)) {
                        u.subUnits.set(m.sub_unit_id, {
                            learnerMapped: false,
                            trainerMapped: false,
                            topics: new Map(),
                        });
                    }
                    const subUnit = u.subUnits.get(m.sub_unit_id);
                    if (!subUnit.topics.has(m.topic_id)) {
                        subUnit.topics.set(m.topic_id, {
                            learnerMapped: false,
                            trainerMapped: false,
                        });
                    }
                    const topic = subUnit.topics.get(m.topic_id);
                    if (m.learnerMap)
                        topic.learnerMapped = true;
                    if (m.trainerMap)
                        topic.trainerMapped = true;
                    return;
                }
            });
            // 4️⃣ Build response from course JSON + mapping overlay
            const result = courseUnits
                .filter((unit) => {
                if (!type)
                    return true;
                return unit.type === type;
            })
                .map((unit) => {
                const unitRef = unit.id || unit.unit_ref;
                const unitMapping = unitMap.get(unitRef);
                let learnerMapped = unitMapping?.learnerMapped || false;
                let trainerMapped = unitMapping?.trainerMapped || false;
                // 🔹 CASE-1: unit has subUnits
                if (Array.isArray(unit.subUnit) && unit.subUnit.length) {
                    const subUnits = unit.subUnit.map((su) => {
                        const suMap = unitMapping?.subUnits.get(su.id);
                        return {
                            id: su.id,
                            title: su.title,
                            code: su.code,
                            // derive from topics if exist
                            learnerMapped: Array.isArray(su.topics)
                                ? su.topics.some((t) => {
                                    const tMap = suMap?.topics?.get(t.id);
                                    return tMap?.learnerMapped;
                                })
                                : suMap?.learnerMapped || false,
                            trainerMapped: Array.isArray(su.topics)
                                ? su.topics.some((t) => {
                                    const tMap = suMap?.topics?.get(t.id);
                                    return tMap?.trainerMapped;
                                })
                                : suMap?.trainerMapped || false,
                            // ADD THIS (topics mapping)
                            topics: Array.isArray(su.topics)
                                ? su.topics.map((t) => {
                                    const tMap = suMap?.topics?.get(t.id);
                                    return {
                                        id: t.id,
                                        title: t.title,
                                        learnerMapped: tMap?.learnerMapped || false,
                                        trainerMapped: tMap?.trainerMapped || false,
                                        code: t.code
                                    };
                                })
                                : [],
                        };
                    });
                    // update unit level from subUnits
                    learnerMapped = subUnits.some((s) => s.learnerMapped);
                    trainerMapped = subUnits.some((s) => s.trainerMapped);
                    return {
                        unit_code: unitRef,
                        code: unit.code,
                        unit_title: unit.title,
                        type: unit.type,
                        learnerMapped,
                        trainerMapped,
                        subUnits,
                    };
                }
                // 🔹 CASE-2: unit-only course (NO subUnits)
                return {
                    unit_code: unitRef,
                    code: unit.code,
                    unit_title: unit.title,
                    type: unit.type,
                    learnerMapped,
                    trainerMapped,
                    subUnits: [],
                };
            });
            return res.status(200).json({
                status: true,
                data: result,
            });
        }
        catch (error) {
            return res.status(500).json({
                status: false,
                message: "Internal Server Error",
                error: error.message,
            });
        }
    }
    async deleteAssignmentReviewFile(req, res) {
        try {
            const { assignment_review_id } = req.body;
            if (!assignment_review_id) {
                return res.status(400).json({
                    message: "assignment_review_id is required",
                    status: false,
                });
            }
            const reviewRepo = data_source_1.AppDataSource.getRepository(AssignmentReview_entity_1.AssignmentReview);
            const review = await reviewRepo.findOne({
                where: { id: assignment_review_id },
            });
            if (!review) {
                return res.status(404).json({
                    message: "Assignment review not found",
                    status: false,
                });
            }
            if (!review.file || !review.file.key) {
                return res.status(400).json({
                    message: "No file attached to this review",
                    status: false,
                });
            }
            // delete from S3
            await (0, aws_1.deleteFromS3)(review.file);
            // remove file reference from DB
            review.file = null;
            await reviewRepo.save(review);
            return res.status(200).json({
                message: "File deleted successfully",
                status: true,
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message,
            });
        }
    }
}
exports.SamplingPlanController = SamplingPlanController;
exports.default = new SamplingPlanController();
//# sourceMappingURL=samplingPlanController.js.map