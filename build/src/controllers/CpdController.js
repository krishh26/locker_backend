"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const Cpd_entity_1 = require("../entity/Cpd.entity");
const Activity_entity_1 = require("../entity/Activity.entity");
const Evaluation_entity_1 = require("../entity/Evaluation.entity");
const Reflection_entity_1 = require("../entity/Reflection.entity");
const LearnerCpd_entity_1 = require("../entity/LearnerCpd.entity");
const Learner_entity_1 = require("../entity/Learner.entity");
const xlsx_1 = __importDefault(require("xlsx"));
const pdfkit_1 = __importDefault(require("pdfkit"));
const organisationFilter_1 = require("../util/organisationFilter");
class CpdController {
    /** Returns 403 response if CPD's user is not in scope; otherwise null. */
    async assertCpdInScope(cpd, req, res) {
        if (!req.user || !cpd)
            return null;
        const uid = cpd.user_id?.user_id ?? cpd.user_id;
        if (uid == null)
            return null;
        const accessibleUserIds = await (0, organisationFilter_1.getAccessibleUserIds)(req.user, (0, organisationFilter_1.getScopeContext)(req));
        if (accessibleUserIds !== null && !accessibleUserIds.includes(Number(uid))) {
            return res.status(403).json({ message: "You do not have access to this CPD", status: false });
        }
        return null;
    }
    async createCpd(req, res) {
        try {
            const cpdRepository = data_source_1.AppDataSource.getRepository(Cpd_entity_1.CPD);
            const { year, start_date, end_date, cpd_plan, impact_on_you, impact_on_colleagues, impact_on_managers, impact_on_organisation } = req.body;
            const existingCPD = await cpdRepository.findOne({ where: { year, user_id: { user_id: req.user.user_id } } });
            if (existingCPD) {
                return res.status(400).json({
                    message: "This year has already CPD information",
                    status: false,
                });
            }
            let cpd = await cpdRepository.create({ user_id: { user_id: req.user.user_id }, year, start_date, end_date, cpd_plan, impact_on_you, impact_on_colleagues, impact_on_managers, impact_on_organisation });
            cpd = await cpdRepository.save(cpd);
            return res.status(200).json({
                message: "CPD create successfully",
                status: true,
                data: cpd
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
    async updateCpd(req, res) {
        try {
            const cpdRepository = data_source_1.AppDataSource.getRepository(Cpd_entity_1.CPD);
            const { user_id, year, start_date, end_date, cpd_plan, impact_on_you, impact_on_colleagues, impact_on_managers, impact_on_organisation, activity, evaluation, reflection } = req.body;
            let cpd = await cpdRepository.findOne({ where: { user_id, year: year } });
            if (!cpd) {
                return res.status(404).json({
                    message: "CPD not found",
                    status: true,
                    data: cpd
                });
            }
            cpd.start_date = start_date || cpd.start_date;
            cpd.end_date = end_date || cpd.end_date;
            cpd.cpd_plan = cpd_plan || cpd.cpd_plan;
            cpd.impact_on_you = impact_on_you || cpd.impact_on_you;
            cpd.impact_on_colleagues = impact_on_colleagues || cpd.impact_on_colleagues;
            cpd.impact_on_managers = impact_on_managers || cpd.impact_on_managers;
            cpd.impact_on_organisation = impact_on_organisation || cpd.impact_on_organisation;
            // cpd.activity = activity || cpd.activity
            // cpd.evaluation = evaluation || cpd.evaluation
            // cpd.reflection = reflection || cpd.reflection
            cpd = await cpdRepository.save(cpd);
            return res.status(200).json({
                message: "CPD update successfully",
                status: true,
                data: cpd
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
    async getCpd(req, res) {
        try {
            const cpdRepository = data_source_1.AppDataSource.getRepository(Cpd_entity_1.CPD);
            let relations = req.query.table?.split(',') || [];
            const { user_id } = req.params;
            // Enforce scope: only allow viewing CPD for users in scope (org/centre)
            if (req.user) {
                const accessibleUserIds = await (0, organisationFilter_1.getAccessibleUserIds)(req.user, (0, organisationFilter_1.getScopeContext)(req));
                if (accessibleUserIds !== null && !accessibleUserIds.includes(Number(user_id))) {
                    return res.status(403).json({
                        message: "You do not have access to this user's CPD",
                        status: false,
                    });
                }
            }
            const qb = cpdRepository.createQueryBuilder('cpd')
                .where('cpd.user_id = :user_id', { user_id });
            // Add relations
            if (relations.length && relations[0] !== "") {
                relations.forEach(rel => {
                    qb.leftJoinAndSelect(`cpd.${rel}`, rel);
                });
            }
            const cpd = await qb.getMany();
            if (!cpd || cpd.length === 0) {
                return res.status(404).json({
                    message: "CPD not found",
                    status: true,
                });
            }
            const transformedCpd = cpd.map(record => {
                const year = record.year;
                return {
                    ...record,
                    activities: record?.activities?.map(activity => ({ ...activity, year })),
                    evaluations: record?.evaluations?.map(evaluation => ({ ...evaluation, year })),
                    reflections: record?.reflections?.map(reflection => ({ ...reflection, year }))
                };
            });
            return res.status(200).json({
                message: "CPD fetched successfully",
                status: true,
                data: transformedCpd
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
    async deleteCpd(req, res) {
        try {
            const cpdRepository = data_source_1.AppDataSource.getRepository(Cpd_entity_1.CPD);
            const cpd_id = req.params.id;
            const cpd = await cpdRepository.findOne({
                where: { id: cpd_id },
                relations: ['user_id']
            });
            if (!cpd) {
                return res.status(404).json({
                    message: "CPD not found",
                    status: true,
                });
            }
            if (req.user) {
                const uid = cpd.user_id?.user_id ?? cpd.user_id;
                if (uid != null) {
                    const accessibleUserIds = await (0, organisationFilter_1.getAccessibleUserIds)(req.user, (0, organisationFilter_1.getScopeContext)(req));
                    if (accessibleUserIds !== null && !accessibleUserIds.includes(Number(uid))) {
                        return res.status(403).json({
                            message: "You do not have access to this CPD",
                            status: false,
                        });
                    }
                }
            }
            await cpdRepository.remove(cpd);
            return res.status(200).json({
                message: "CPD deleted successfully",
                status: true,
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
    async createActivity(req, res) {
        try {
            const activityRepository = data_source_1.AppDataSource.getRepository(Activity_entity_1.Activity);
            const cpdRepository = data_source_1.AppDataSource.getRepository(Cpd_entity_1.CPD);
            const { cpd_id, date, learning_objective, activity, comment, support_you, timeTake, completed, files } = req.body;
            const cpd = await cpdRepository.findOne({ where: { id: cpd_id }, relations: ['user_id'] });
            if (!cpd) {
                return res.status(404).json({
                    message: "CPD not found",
                    status: true,
                    data: cpd
                });
            }
            const forbidden = await this.assertCpdInScope(cpd, req, res);
            if (forbidden)
                return forbidden;
            const newActivity = activityRepository.create({
                date, learning_objective, activity, comment, support_you, timeTake, completed, files, cpd,
            });
            const saveActivity = await activityRepository.save(newActivity);
            return res.status(200).json({
                message: "Activity created successfully",
                status: true,
                data: saveActivity
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
    async updateActivity(req, res) {
        try {
            const activityRepository = data_source_1.AppDataSource.getRepository(Activity_entity_1.Activity);
            const id = parseInt(req.params.id);
            const { date, learning_objective, activity, comment, support_you, timeTake, completed, files } = req.body;
            let existingActivity = await activityRepository.findOne({ where: { id }, relations: ['cpd', 'cpd.user_id'] });
            if (!existingActivity) {
                return res.status(404).json({
                    message: "Activity not found",
                    status: true
                });
            }
            const forbiddenActivity = await this.assertCpdInScope(existingActivity.cpd, req, res);
            if (forbiddenActivity)
                return forbiddenActivity;
            existingActivity.date = date || existingActivity.date;
            existingActivity.learning_objective = learning_objective || existingActivity.learning_objective;
            existingActivity.activity = activity || existingActivity.activity;
            existingActivity.comment = comment || existingActivity.comment;
            existingActivity.support_you = support_you || existingActivity.support_you;
            existingActivity.timeTake = timeTake || existingActivity.timeTake;
            existingActivity.completed = completed || existingActivity.completed;
            existingActivity.files = files || existingActivity.files;
            existingActivity = await activityRepository.save(existingActivity);
            return res.status(200).json({
                message: "Activity update successfully",
                status: true,
                data: existingActivity
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
    async deleteActivity(req, res) {
        try {
            const id = parseInt(req.params.id);
            const activityRepository = data_source_1.AppDataSource.getRepository(Activity_entity_1.Activity);
            const existing = await activityRepository.findOne({ where: { id }, relations: ['cpd', 'cpd.user_id'] });
            if (!existing) {
                return res.status(404).json({
                    message: 'Activity not found',
                    status: false,
                });
            }
            const forbiddenDel = await this.assertCpdInScope(existing.cpd, req, res);
            if (forbiddenDel)
                return forbiddenDel;
            const deleteResult = await activityRepository.delete(id);
            return res.status(200).json({
                message: 'Activity deleted successfully',
                status: true,
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }
    async createEvaluation(req, res) {
        try {
            const evaluationRepository = data_source_1.AppDataSource.getRepository(Evaluation_entity_1.Evaluation);
            const cpdRepository = data_source_1.AppDataSource.getRepository(Cpd_entity_1.CPD);
            const { cpd_id, learning_objective, completed, example_of_learning, support_you, feedback, files } = req.body;
            const cpd = await cpdRepository.findOne({ where: { id: cpd_id }, relations: ['user_id'] });
            if (!cpd) {
                return res.status(404).json({
                    message: "CPD not found",
                    status: true,
                    data: cpd
                });
            }
            const forbiddenEval = await this.assertCpdInScope(cpd, req, res);
            if (forbiddenEval)
                return forbiddenEval;
            const newEvaluation = evaluationRepository.create({
                learning_objective, completed, example_of_learning, support_you, feedback, files, cpd,
            });
            const saveEvaluation = await evaluationRepository.save(newEvaluation);
            return res.status(200).json({
                message: "Evaluation created successfully",
                status: true,
                data: saveEvaluation
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
    async updateEvaluation(req, res) {
        try {
            const evaluationRepository = data_source_1.AppDataSource.getRepository(Evaluation_entity_1.Evaluation);
            const id = parseInt(req.params.id);
            const { learning_objective, completed, example_of_learning, support_you, feedback, files } = req.body;
            let existingEvaluation = await evaluationRepository.findOne({ where: { id }, relations: ['cpd', 'cpd.user_id'] });
            if (!existingEvaluation) {
                return res.status(404).json({
                    message: "Evaluation not found",
                    status: true
                });
            }
            const forbiddenUpe = await this.assertCpdInScope(existingEvaluation.cpd, req, res);
            if (forbiddenUpe)
                return forbiddenUpe;
            existingEvaluation.learning_objective = learning_objective || existingEvaluation.learning_objective;
            existingEvaluation.completed = completed || existingEvaluation.completed;
            existingEvaluation.example_of_learning = example_of_learning || existingEvaluation.example_of_learning;
            existingEvaluation.support_you = support_you || existingEvaluation.support_you;
            existingEvaluation.feedback = feedback || existingEvaluation.feedback;
            existingEvaluation.files = files || existingEvaluation.files;
            existingEvaluation = await evaluationRepository.save(existingEvaluation);
            return res.status(200).json({
                message: "Evaluation update successfully",
                status: true,
                data: existingEvaluation
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
    async deleteEvaluation(req, res) {
        try {
            const id = parseInt(req.params.id);
            const evaluationRepository = data_source_1.AppDataSource.getRepository(Evaluation_entity_1.Evaluation);
            const existing = await evaluationRepository.findOne({ where: { id }, relations: ['cpd', 'cpd.user_id'] });
            if (!existing) {
                return res.status(404).json({
                    message: 'Evaluation not found',
                    status: false,
                });
            }
            const forbiddenDe = await this.assertCpdInScope(existing.cpd, req, res);
            if (forbiddenDe)
                return forbiddenDe;
            const deleteResult = await evaluationRepository.delete(id);
            return res.status(200).json({
                message: 'Evaluation deleted successfully',
                status: true,
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }
    async createReflection(req, res) {
        try {
            const reflectionRepository = data_source_1.AppDataSource.getRepository(Reflection_entity_1.Reflection);
            const cpdRepository = data_source_1.AppDataSource.getRepository(Cpd_entity_1.CPD);
            const { cpd_id, learning_objective, what_went_well, differently_next_time, feedback, files } = req.body;
            const cpd = await cpdRepository.findOne({ where: { id: cpd_id }, relations: ['user_id'] });
            if (!cpd) {
                return res.status(404).json({
                    message: "CPD not found",
                    status: true,
                    data: cpd
                });
            }
            const forbiddenRef = await this.assertCpdInScope(cpd, req, res);
            if (forbiddenRef)
                return forbiddenRef;
            const newReflection = reflectionRepository.create({
                learning_objective, what_went_well, differently_next_time, feedback, files, cpd,
            });
            const saveReflection = await reflectionRepository.save(newReflection);
            return res.status(200).json({
                message: "Reflection created successfully",
                status: true,
                data: saveReflection
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
    async updateReflection(req, res) {
        try {
            const reflectionRepository = data_source_1.AppDataSource.getRepository(Reflection_entity_1.Reflection);
            const id = parseInt(req.params.id);
            const { learning_objective, what_went_well, differently_next_time, feedback, files } = req.body;
            let existingReflection = await reflectionRepository.findOne({ where: { id }, relations: ['cpd', 'cpd.user_id'] });
            if (!existingReflection) {
                return res.status(404).json({
                    message: "Reflection not found",
                    status: true
                });
            }
            const forbiddenUpr = await this.assertCpdInScope(existingReflection.cpd, req, res);
            if (forbiddenUpr)
                return forbiddenUpr;
            existingReflection.learning_objective = learning_objective || existingReflection.learning_objective;
            existingReflection.what_went_well = what_went_well || existingReflection.what_went_well;
            existingReflection.differently_next_time = differently_next_time || existingReflection.differently_next_time;
            existingReflection.feedback = feedback || existingReflection.feedback;
            existingReflection.files = files || existingReflection.files;
            existingReflection = await reflectionRepository.save(existingReflection);
            return res.status(200).json({
                message: "Reflection update successfully",
                status: true,
                data: existingReflection
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
    async deleteReflection(req, res) {
        try {
            const id = parseInt(req.params.id);
            const reflectionRepository = data_source_1.AppDataSource.getRepository(Reflection_entity_1.Reflection);
            const existing = await reflectionRepository.findOne({ where: { id }, relations: ['cpd', 'cpd.user_id'] });
            if (!existing) {
                return res.status(404).json({
                    message: 'Reflection not found',
                    status: false,
                });
            }
            const forbiddenDr = await this.assertCpdInScope(existing.cpd, req, res);
            if (forbiddenDr)
                return forbiddenDr;
            const deleteResult = await reflectionRepository.delete(id);
            if (deleteResult.affected === 0) {
                return res.status(404).json({
                    message: 'Reflection not found',
                    status: false,
                });
            }
            return res.status(200).json({
                message: 'Reflection deleted successfully',
                status: true,
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }
    async createLearnerCpd(req, res) {
        try {
            const learnerCpdRepository = data_source_1.AppDataSource.getRepository(LearnerCpd_entity_1.LearnerCPD);
            const { what_training, date, how_you_did, what_you_learned, how_it_improved_work } = req.body;
            // Make sure the user is authenticated and we have the user_id
            if (!req.user || !req.user.user_id) {
                return res.status(400).json({
                    message: "User is not authenticated",
                    status: false,
                });
            }
            // optional: same objective check karo agar chaho
            const existingLearnerCPD = await learnerCpdRepository.findOne({
                where: {
                    what_training,
                    user: { user_id: req.user.user_id }, // user_id reference
                },
            });
            if (existingLearnerCPD) {
                return res.status(400).json({
                    message: "This CPD record already exists",
                    status: false,
                });
            }
            // Create a new LearnerCPD record
            let learnerCpd = await learnerCpdRepository.create({
                user: req.user, // Assuming req.user contains the user object
                what_training,
                date,
                how_you_did,
                what_you_learned,
                how_it_improved_work,
            });
            learnerCpd = await learnerCpdRepository.save(learnerCpd);
            return res.status(200).json({
                message: "Learner CPD added successfully",
                status: true,
                data: learnerCpd,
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
    async getLearnerCpdList(req, res) {
        try {
            const learnerCpdRepository = data_source_1.AppDataSource.getRepository(LearnerCpd_entity_1.LearnerCPD);
            // Get learner's CPD records
            const learnerCpdList = await learnerCpdRepository.find({
                where: { user: { user_id: req.user.user_id } }, // Filter by learner (user_id)
            });
            if (learnerCpdList.length === 0) {
                return res.status(404).json({
                    message: "No CPD records found",
                    status: false,
                });
            }
            return res.status(200).json({
                message: "Learner CPD list fetched successfully",
                status: true,
                data: learnerCpdList,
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
    async updateLearnerCpd(req, res) {
        try {
            const learnerCpdRepository = data_source_1.AppDataSource.getRepository(LearnerCpd_entity_1.LearnerCPD);
            const { id } = req.params;
            const { what_training, date, how_you_did, what_you_learned, how_it_improved_work } = req.body;
            // Fetch the existing CPD record
            let learnerCpd = await learnerCpdRepository.findOne({
                where: { id: parseInt(id), user: { user_id: req.user.user_id } },
            });
            if (!learnerCpd) {
                return res.status(404).json({
                    message: "CPD record not found",
                    status: false,
                });
            }
            // Update the CPD record
            learnerCpd.what_training = what_training || learnerCpd.what_training;
            learnerCpd.date = date || learnerCpd.date;
            learnerCpd.how_you_did = how_you_did || learnerCpd.how_you_did;
            learnerCpd.what_you_learned = what_you_learned || learnerCpd.what_you_learned;
            learnerCpd.how_it_improved_work = how_it_improved_work || learnerCpd.how_it_improved_work;
            learnerCpd = await learnerCpdRepository.save(learnerCpd);
            return res.status(200).json({
                message: "Learner CPD updated successfully",
                status: true,
                data: learnerCpd,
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
    async getLearnerCpdDetail(req, res) {
        try {
            const learnerCpdRepository = data_source_1.AppDataSource.getRepository(LearnerCpd_entity_1.LearnerCPD);
            const { id } = req.params;
            // Fetch the CPD record by ID
            const learnerCpd = await learnerCpdRepository.findOne({
                where: { id: parseInt(id), user: { user_id: req.user.user_id } },
            });
            if (!learnerCpd) {
                return res.status(404).json({
                    message: "CPD record not found",
                    status: false,
                });
            }
            return res.status(200).json({
                message: "Learner CPD record fetched successfully",
                status: true,
                data: learnerCpd,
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
    async deleteLearnerCpd(req, res) {
        try {
            const learnerCpdRepository = data_source_1.AppDataSource.getRepository(LearnerCpd_entity_1.LearnerCPD);
            const { id } = req.params;
            // Fetch the CPD record to delete
            const learnerCpd = await learnerCpdRepository.findOne({
                where: { id: parseInt(id), user: { user_id: req.user.user_id } },
            });
            if (!learnerCpd) {
                return res.status(404).json({
                    message: "CPD record not found",
                    status: false,
                });
            }
            // Delete the CPD record
            await learnerCpdRepository.remove(learnerCpd);
            return res.status(200).json({
                message: "Learner CPD record deleted successfully",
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
    async exportLearnerCpdCsv(req, res) {
        try {
            const learnerCpdRepository = data_source_1.AppDataSource.getRepository(LearnerCpd_entity_1.LearnerCPD);
            const learnerRepository = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
            const learnerCpdList = await learnerCpdRepository.find({
                where: { user: { user_id: req.user.user_id } },
                relations: ['user'],
            });
            console.log(learnerCpdList.length);
            if (learnerCpdList.length === 0) {
                return res.status(404).json({
                    message: "No CPD records found to export",
                    status: false,
                });
            }
            // Get learner information for header
            const learner = await learnerRepository.findOne({
                where: { user_id: { user_id: req.user.user_id } },
                relations: ['user_id', 'employer_id'],
            });
            // Create workbook
            const workbook = xlsx_1.default.utils.book_new();
            // Prepare header information
            const headerInfo = [
                ['Username', learner?.user_id?.user_name || req.user.user_name || ''],
                ['Job Title', learner?.job_title || ''],
                ['Employer', learner?.employer_id?.employer_name || ''],
                [''], // Empty row for spacing
            ];
            // Prepare data rows
            const dataRows = learnerCpdList.map(cpd => [
                cpd.what_training,
                cpd.date instanceof Date ? cpd.date.toLocaleDateString() : new Date(cpd.date).toLocaleDateString(),
                cpd.how_you_did,
                cpd.what_you_learned,
                cpd.how_it_improved_work,
                cpd.created_at instanceof Date ? cpd.created_at.toLocaleDateString() : new Date(cpd.created_at).toLocaleDateString(),
            ]);
            // Add column headers
            const columnHeaders = [
                'Training Activity',
                'Date',
                'How You Did',
                'What You Learned',
                'How It Improved Work',
                'Created Date'
            ];
            // Combine all rows
            const worksheetData = [
                ...headerInfo,
                columnHeaders,
                ...dataRows
            ];
            // Create worksheet
            const worksheet = xlsx_1.default.utils.aoa_to_sheet(worksheetData);
            // Set column widths
            const columnWidths = [
                { wch: 30 }, // Training Activity
                { wch: 15 }, // Date
                { wch: 30 }, // How You Did
                { wch: 30 }, // What You Learned
                { wch: 30 }, // How It Improved Work
                { wch: 15 }, // Created Date
            ];
            worksheet['!cols'] = columnWidths;
            // Add worksheet to workbook
            xlsx_1.default.utils.book_append_sheet(workbook, worksheet, 'Learner CPD');
            // Generate buffer
            const buffer = xlsx_1.default.write(workbook, { bookType: 'xlsx', type: 'buffer' });
            // Set headers and send response
            res.setHeader('Content-Disposition', 'attachment; filename="learner_cpd.xlsx"');
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.send(buffer);
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message,
            });
        }
    }
    async exportLearnerCpdPdf(req, res) {
        try {
            const learnerCpdRepository = data_source_1.AppDataSource.getRepository(LearnerCpd_entity_1.LearnerCPD);
            const learnerRepository = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
            const learnerCpdList = await learnerCpdRepository.find({
                where: { user: { user_id: req.user.user_id } },
                relations: ['user'],
            });
            if (learnerCpdList.length === 0) {
                return res.status(404).json({
                    message: "No CPD records found to export",
                    status: false,
                });
            }
            const learner = await learnerRepository
                .createQueryBuilder('learner')
                .leftJoinAndSelect('learner.user_id', 'user_id')
                .leftJoinAndSelect('learner.employer_id', 'employer_id')
                .where('user_id.user_id = :userId', { userId: req.user.user_id })
                .getOne();
            const doc = new pdfkit_1.default({ margin: 50 });
            // Set response headers
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', 'attachment; filename="learner_cpd.pdf"');
            // Pipe PDF to response
            doc.pipe(res);
            // Add header information
            doc.fontSize(18).text('CPD Report', { align: 'center' });
            doc.moveDown();
            doc.fontSize(12).text(`Username: ${learner?.user_id?.user_name || req.user.user_name || ''}`);
            doc.text(`Job Title: ${learner?.job_title || ''}`);
            doc.text(`Employer: ${learner?.employer_id?.employer_name || ''}`);
            doc.moveDown(2);
            const tableTop = doc.y;
            const tableHeaders = ['Training Activity', 'Date', 'How You Did', 'What You Learned', 'How It Improved Work'];
            // Adjust column widths - make Date column smaller and add more space between columns
            const columnWidths = [110, 70, 110, 110, 110]; // Custom width for each column
            const columnPositions = [
                50, // First column position
                50 + columnWidths[0] + 5, // Second column with 5px spacing
                50 + columnWidths[0] + columnWidths[1] + 10, // Third column with 10px spacing
                50 + columnWidths[0] + columnWidths[1] + columnWidths[2] + 15, // Fourth column with 15px spacing
                50 + columnWidths[0] + columnWidths[1] + columnWidths[2] + columnWidths[3] + 20 // Fifth column with 20px spacing
            ];
            // Draw table headers
            doc.fontSize(12).font('Helvetica-Bold');
            tableHeaders.forEach((header, i) => {
                doc.text(header, columnPositions[i], tableTop, { width: columnWidths[i], align: 'left' });
            });
            // Add a line after column headers
            const headerLineY = tableTop + 25; // Increased spacing for more space
            // Calculate the end position of the last column for the line
            const lineEndX = columnPositions[4] + columnWidths[4];
            doc.moveTo(50, headerLineY).lineTo(lineEndX, headerLineY).stroke();
            // Draw table rows
            doc.font('Helvetica');
            let rowTop = tableTop + 30; // Increased from 25 to 30 for more space after the line
            learnerCpdList.forEach((cpd) => {
                // Check if we need a new page
                if (rowTop > 700) {
                    doc.addPage();
                    rowTop = 50;
                    // Redraw headers on new page
                    doc.fontSize(12).font('Helvetica-Bold');
                    tableHeaders.forEach((header, i) => {
                        doc.text(header, columnPositions[i], rowTop, { width: columnWidths[i], align: 'left' });
                    });
                    // Add a line after column headers on new page
                    const newPageHeaderLineY = rowTop + 25; // Increased spacing for more space
                    // Calculate the end position of the last column for the line
                    const newPageLineEndX = columnPositions[4] + columnWidths[4];
                    doc.moveTo(50, newPageHeaderLineY).lineTo(newPageLineEndX, newPageHeaderLineY).stroke();
                    doc.font('Helvetica');
                    rowTop += 30; // Increased from 25 to 30 for more space after the line
                }
                // Format date
                const formattedDate = cpd.date instanceof Date
                    ? cpd.date.toLocaleDateString()
                    : new Date(cpd.date).toLocaleDateString();
                // Draw row
                doc.text(cpd.what_training, columnPositions[0], rowTop, { width: columnWidths[0], align: 'left' });
                doc.text(formattedDate, columnPositions[1], rowTop, { width: columnWidths[1], align: 'left' });
                doc.text(cpd.how_you_did, columnPositions[2], rowTop, { width: columnWidths[2], align: 'left' });
                // Check if we need to move to next line for longer text
                const textHeight = Math.max(doc.heightOfString(cpd.what_training, { width: columnWidths[0] }), doc.heightOfString(formattedDate, { width: columnWidths[1] }), doc.heightOfString(cpd.how_you_did, { width: columnWidths[2] }), doc.heightOfString(cpd.what_you_learned, { width: columnWidths[3] }), doc.heightOfString(cpd.how_it_improved_work, { width: columnWidths[4] }));
                doc.text(cpd.what_you_learned, columnPositions[3], rowTop, { width: columnWidths[3], align: 'left' });
                doc.text(cpd.how_it_improved_work, columnPositions[4], rowTop, { width: columnWidths[4], align: 'left' });
                // Draw line after each row
                rowTop += textHeight + 10;
                // Use the same width as the header line
                doc.moveTo(50, rowTop - 5).lineTo(lineEndX, rowTop - 5).stroke();
            });
            // Finalize PDF
            doc.end();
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
exports.default = CpdController;
//# sourceMappingURL=CpdController.js.map