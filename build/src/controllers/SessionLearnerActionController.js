"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionLearnerActionController = void 0;
const data_source_1 = require("../data-source");
const SessionLearnerAction_entity_1 = require("../entity/SessionLearnerAction.entity");
const LearnerPlan_entity_1 = require("../entity/LearnerPlan.entity");
const User_entity_1 = require("../entity/User.entity");
const Course_entity_1 = require("../entity/Course.entity");
const aws_1 = require("../util/aws");
const organisationFilter_1 = require("../util/organisationFilter");
/** Accepts enum values or common API aliases (e.g. in_progress → in progress). */
function normalizeActionStatus(input) {
    if (input === undefined || input === null || input === '')
        return undefined;
    const s = String(input)
        .trim()
        .toLowerCase()
        .replace(/_/g, ' ')
        .replace(/\s+/g, ' ');
    if (s === 'not started')
        return SessionLearnerAction_entity_1.ActionStatus.NotStarted;
    if (s === 'in progress')
        return SessionLearnerAction_entity_1.ActionStatus.InProgress;
    if (s === 'completed')
        return SessionLearnerAction_entity_1.ActionStatus.Completed;
    return undefined;
}
class SessionLearnerActionController {
    async uploadFile(req, res) {
        try {
            const actionRepository = data_source_1.AppDataSource.getRepository(SessionLearnerAction_entity_1.SessionLearnerAction);
            const { action_id } = req.params;
            if (!req.file) {
                return res.status(400).json({
                    message: "File is required",
                    status: false
                });
            }
            if (!action_id) {
                return res.status(400).json({
                    message: "Action ID is required",
                    status: false
                });
            }
            // Find the action
            const action = await actionRepository.findOne({
                where: { action_id: parseInt(action_id) },
                relations: ['learner_plan', 'added_by']
            });
            if (!action) {
                return res.status(404).json({
                    message: "Session learner action not found",
                    status: false
                });
            }
            // Upload file to S3
            const s3Upload = await (0, aws_1.uploadToS3)(req.file, "SessionLearnerAction");
            // Update action with file attachment
            const fileAttachment = {
                file_name: req.file.originalname,
                file_size: req.file.size,
                file_url: s3Upload.url,
                s3_key: s3Upload.key,
                uploaded_at: new Date()
            };
            action.file_attachment = fileAttachment;
            const updatedAction = await actionRepository.save(action);
            return res.status(200).json({
                message: "File uploaded successfully",
                status: true,
                data: updatedAction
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
    async createAction(req, res) {
        try {
            const actionRepository = data_source_1.AppDataSource.getRepository(SessionLearnerAction_entity_1.SessionLearnerAction);
            const learnerPlanRepository = data_source_1.AppDataSource.getRepository(LearnerPlan_entity_1.LearnerPlan);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const { learner_plan_id, action_name, action_description, target_date, job_type, unit, file_data, status, trainer_feedback, learner_feedback, time_spent, learner_status, trainer_status, who } = req.body;
            // Validate required fields
            if (!learner_plan_id || !action_name || !target_date) {
                return res.status(400).json({
                    message: "Learner Plan ID, Action Name, and Target Date are required",
                    status: false
                });
            }
            // Verify learner plan exists
            const learnerPlan = await learnerPlanRepository.findOne({ where: { learner_plan_id } });
            if (!learnerPlan) {
                return res.status(404).json({
                    message: "Learner plan not found",
                    status: false
                });
            }
            // Get the user who is adding the action
            const addedBy = await userRepository.findOne({ where: { user_id: req.user.user_id } });
            let fileAttachment = null;
            if (file_data) {
                // Parse file data from request (S3 upload handled by frontend)
                try {
                    const parsedFileData = typeof file_data === 'string' ? JSON.parse(file_data) : file_data;
                    fileAttachment = {
                        file_name: parsedFileData.file_name,
                        file_size: parsedFileData.file_size,
                        file_url: parsedFileData.file_url,
                        s3_key: parsedFileData.s3_key,
                        uploaded_at: new Date()
                    };
                }
                catch (error) {
                    return res.status(400).json({
                        message: "Invalid file data format",
                        status: false
                    });
                }
            }
            const boolStatus = typeof status === 'boolean' ? status : false;
            const resolvedLearnerStatus = normalizeActionStatus(learner_status) ?? SessionLearnerAction_entity_1.ActionStatus.NotStarted;
            const resolvedTrainerStatus = normalizeActionStatus(trainer_status) ??
                (typeof status !== 'boolean'
                    ? normalizeActionStatus(status)
                    : undefined) ??
                SessionLearnerAction_entity_1.ActionStatus.NotStarted;
            // Create action
            const action = actionRepository.create({
                learner_plan: learnerPlan,
                action_name,
                action_description,
                target_date: new Date(target_date),
                job_type: job_type || SessionLearnerAction_entity_1.JobType.OnTheJob,
                added_by: addedBy,
                unit: unit || null,
                file_attachment: fileAttachment,
                status: boolStatus,
                trainer_feedback,
                learner_feedback,
                time_spent,
                learner_status: resolvedLearnerStatus,
                trainer_status: resolvedTrainerStatus,
                who: who || null
            });
            const savedAction = await actionRepository.save(action);
            // Fetch action with relations for response
            const actionWithRelations = await actionRepository.findOne({
                where: { action_id: savedAction.action_id },
                relations: ['learner_plan', 'added_by']
            });
            return res.status(201).json({
                message: "Session learner action created successfully",
                status: true,
                data: actionWithRelations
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
    async getActionsByLearnerPlan(req, res) {
        try {
            const actionRepository = data_source_1.AppDataSource.getRepository(SessionLearnerAction_entity_1.SessionLearnerAction);
            const { learner_plan_id } = req.params;
            let queryBuilder = actionRepository.createQueryBuilder('action')
                .leftJoinAndSelect('action.learner_plan', 'learner_plan')
                .leftJoinAndSelect('action.added_by', 'added_by')
                .leftJoin('learner_plan.learners', 'learner')
                .where('learner_plan.learner_plan_id = :learner_plan_id', { learner_plan_id });
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(queryBuilder, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const actions = await queryBuilder
                .orderBy('action.created_at', 'DESC')
                .getMany();
            return res.status(200).json({
                message: "Learner plan actions fetched successfully",
                status: true,
                data: actions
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
    async getActionsBySession(req, res) {
        try {
            const actionRepository = data_source_1.AppDataSource.getRepository(SessionLearnerAction_entity_1.SessionLearnerAction);
            const { session_id } = req.params;
            let queryBuilder = actionRepository.createQueryBuilder('action')
                .leftJoinAndSelect('action.learner_plan', 'learner_plan')
                .leftJoinAndSelect('action.added_by', 'added_by')
                .leftJoin('learner_plan.learners', 'learner')
                .where('action.action_id = :session_id', { session_id });
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(queryBuilder, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const actions = await queryBuilder
                .orderBy('action.created_at', 'DESC')
                .getOne();
            return res.status(200).json({
                message: "Session learner actions fetched successfully",
                status: true,
                data: actions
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
    async updateAction(req, res) {
        try {
            const actionRepository = data_source_1.AppDataSource.getRepository(SessionLearnerAction_entity_1.SessionLearnerAction);
            const { id } = req.params;
            const { action_name, action_description, target_date, job_type, unit, file_data, status, trainer_feedback, learner_feedback, time_spent, learner_status, trainer_status, who } = req.body;
            const action = await actionRepository.findOne({ where: { action_id: parseInt(id) } });
            if (!action) {
                return res.status(404).json({
                    message: "Action not found",
                    status: false
                });
            }
            // Handle file data if provided
            let fileAttachment = action.file_attachment;
            if (file_data) {
                try {
                    const parsedFileData = typeof file_data === 'string' ? JSON.parse(file_data) : file_data;
                    fileAttachment = {
                        file_name: parsedFileData.file_name,
                        file_size: parsedFileData.file_size,
                        file_url: parsedFileData.file_url,
                        s3_key: parsedFileData.s3_key,
                        uploaded_at: new Date()
                    };
                }
                catch (error) {
                    return res.status(400).json({
                        message: "Invalid file data format",
                        status: false
                    });
                }
            }
            // Update action
            action.action_name = action_name || action.action_name;
            action.action_description = action_description || action.action_description;
            action.target_date = target_date ? new Date(target_date) : action.target_date;
            action.job_type = job_type || action.job_type;
            action.unit = unit !== undefined ? unit : action.unit;
            action.file_attachment = fileAttachment;
            // `status` column is boolean; workflow strings belong on learner_status / trainer_status
            if (typeof status === 'boolean') {
                action.status = status;
            }
            const nextTrainerStatus = normalizeActionStatus(trainer_status);
            if (nextTrainerStatus !== undefined) {
                action.trainer_status = nextTrainerStatus;
            }
            else if (status !== undefined && status !== null && typeof status !== 'boolean') {
                const fromStatus = normalizeActionStatus(status);
                if (fromStatus !== undefined) {
                    action.trainer_status = fromStatus;
                }
            }
            const nextLearnerStatus = normalizeActionStatus(learner_status);
            if (nextLearnerStatus !== undefined) {
                action.learner_status = nextLearnerStatus;
            }
            action.trainer_feedback = trainer_feedback || action.trainer_feedback;
            action.learner_feedback = learner_feedback || action.learner_feedback;
            action.time_spent = time_spent || action.time_spent;
            action.who = who || action.who;
            const updatedAction = await actionRepository.save(action);
            // Fetch with relations
            const actionWithRelations = await actionRepository.findOne({
                where: { action_id: updatedAction.action_id },
                relations: ['learner_plan', 'added_by']
            });
            return res.status(200).json({
                message: "Action updated successfully",
                status: true,
                data: actionWithRelations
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
    async deleteAction(req, res) {
        try {
            const actionRepository = data_source_1.AppDataSource.getRepository(SessionLearnerAction_entity_1.SessionLearnerAction);
            const { id } = req.params;
            const action = await actionRepository.findOne({ where: { action_id: parseInt(id) } });
            if (!action) {
                return res.status(404).json({
                    message: "Action not found",
                    status: false
                });
            }
            await actionRepository.remove(action);
            return res.status(200).json({
                message: "Action deleted successfully",
                status: true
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
    async getActionOptions(req, res) {
        try {
            const courseRepository = data_source_1.AppDataSource.getRepository(Course_entity_1.Course);
            // Get all courses with units for dropdown
            const courses = await courseRepository.find({
                select: ['course_id', 'course_name', 'units']
            });
            // Extract units from all courses
            const allUnits = [];
            courses.forEach(course => {
                if (course.units && Array.isArray(course.units)) {
                    course.units.forEach((unit) => {
                        allUnits.push({
                            unit_id: unit.id || unit.unit_id,
                            unit_name: unit.title || unit.name,
                            unit_ref: unit.unit_ref || unit.component_ref || unit.section_ref,
                            course_name: course.course_name
                        });
                    });
                }
            });
            const options = {
                job_types: Object.values(SessionLearnerAction_entity_1.JobType),
                action_statuses: Object.values(SessionLearnerAction_entity_1.ActionStatus),
                who_options: Object.values(SessionLearnerAction_entity_1.ActionWho),
                units: allUnits
            };
            return res.status(200).json({
                message: "Action options fetched successfully",
                status: true,
                data: options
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
}
exports.SessionLearnerActionController = SessionLearnerActionController;
//# sourceMappingURL=SessionLearnerActionController.js.map