"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const Assignment_entity_1 = require("../entity/Assignment.entity");
const aws_1 = require("../util/aws");
const UserCourse_entity_1 = require("../entity/UserCourse.entity");
const constants_1 = require("../util/constants");
const AssignmentSignature_entity_1 = require("../entity/AssignmentSignature.entity");
const Learner_entity_1 = require("../entity/Learner.entity");
const AssignmentMapping_entity_1 = require("../entity/AssignmentMapping.entity");
const AssignmentPCReview_entity_1 = require("../entity/AssignmentPCReview.entity");
const AssignmentReview_entity_1 = require("../entity/AssignmentReview.entity");
const constants_2 = require("../util/constants");
const organisationFilter_1 = require("../util/organisationFilter");
class AssignmentController {
    /** Trainer notes. Learners must not read or overwrite them. */
    static requesterCanSeeImprovement(req) {
        const roles = req.user?.roles || (req.user?.role ? [req.user.role] : []);
        return roles.some((role) => [constants_1.UserRole.Trainer, constants_1.UserRole.Admin, constants_1.UserRole.IQA, constants_1.UserRole.MasterAdmin].includes(role));
    }
    static omitImprovement(req, row) {
        if (AssignmentController.requesterCanSeeImprovement(req))
            return row;
        const copy = { ...row };
        delete copy.points_for_improvement;
        return copy;
    }
    /**
     * Check if user is authorized to access an assignment
     * Users can access assignments if:
     * 1. They own the assignment (created it)
     * 2. They are Admin
     * 3. They are involved in the course (trainer, IQA, LIQA, EQA, employer) for that assignment
     */
    static async isUserAuthorizedForAssignment(userId, userRoles, assignment) {
        try {
            // Admin can access all assignments
            if (userRoles.includes(constants_1.UserRole.Admin)) {
                return true;
            }
            if (assignment.user.user_id === userId) {
                return true;
            }
            const userCourseRepository = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
            //const courseId = assignment.course_id.course_id;
            if (userRoles.includes(constants_1.UserRole.Employer)) {
                return (0, organisationFilter_1.canEmployerAccessLearnerUser)(userId, assignment.user.user_id);
            }
            const userCourseInvolvement = await userCourseRepository.createQueryBuilder('user_course')
                .leftJoin('user_course.learner_id', 'learner')
                .leftJoin('learner.user_id', 'learner_user')
                .leftJoin('user_course.trainer_id', 'trainer')
                .leftJoin('user_course.IQA_id', 'IQA')
                .leftJoin('user_course.LIQA_id', 'LIQA')
                .leftJoin('user_course.EQA_id', 'EQA')
                .leftJoin('user_course.employer_id', 'employer')
                .where('(trainer.user_id = :userId OR IQA.user_id = :userId OR LIQA.user_id = :userId OR EQA.user_id = :userId OR employer.user_id = :userId)', { userId })
                .getOne();
            return !!userCourseInvolvement;
        }
        catch (error) {
            console.error('Error checking user authorization:', error);
            return false;
        }
    }
    static parseAssessmentMethod(input) {
        if (input === undefined || input === null || input === "")
            return undefined;
        const raw = Array.isArray(input)
            ? input.map((v) => String(v))
            : String(input)
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);
        const allowed = new Set(Object.values(constants_2.AssessmentMethod));
        const cleaned = raw.filter((v) => allowed.has(v));
        return cleaned.length ? cleaned : undefined;
    }
    // Assignment listing with course and signature summary for roles: Trainer, Learner, Employer, IQA
    async listWithSignatures(req, res) {
        try {
            const { assessor_id, learner_name, search, page = 1, limit = 10 } = req.query;
            const qb = data_source_1.AppDataSource.getRepository(AssignmentMapping_entity_1.AssignmentMapping)
                .createQueryBuilder('am')
                .leftJoinAndSelect('am.assignment', 'a')
                .leftJoinAndSelect('a.user', 'assignmentLearnerUser')
                .leftJoinAndSelect('am.course', 'course')
                .leftJoinAndSelect('am.signatures', 'sig')
                .leftJoinAndSelect('sig.user', 'sigUser')
                .leftJoinAndSelect('sig.requested_by', 'requestedBy')
                .leftJoin(UserCourse_entity_1.UserCourse, 'uc', 'uc.learner_id = assignmentLearnerUser.user_id')
                .leftJoin('uc.trainer_id', 'trainer')
                .leftJoin('uc.employer_id', 'employer')
                .where('sig.is_requested = true');
            // Filters
            if (assessor_id) {
                qb.andWhere('trainer.user_id = :assessor_id', { assessor_id });
            }
            if (learner_name) {
                qb.andWhere("LOWER(assignmentLearnerUser.first_name || ' ' || assignmentLearnerUser.last_name) LIKE :learner_name", { learner_name: `%${learner_name.toLowerCase()}%` });
            }
            if (search) {
                qb.andWhere("LOWER(a.file->>'name') LIKE :search", { search: `%${search.toLowerCase()}%` });
            }
            // Apply scope filtering through learner
            if (req.user) {
                qb.leftJoin(Learner_entity_1.Learner, 'learner', 'learner.user_id = assignmentLearnerUser.user_id')
                    .leftJoin('learner.organisation', 'org')
                    .leftJoin('learner.centre', 'centre');
                await (0, organisationFilter_1.applyLearnerScope)(qb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            // Pagination
            const take = Number(limit);
            const skip = (Number(page) - 1) * take;
            qb.skip(skip).take(take);
            qb.orderBy('a.created_at', 'DESC');
            const [rows, total] = await qb.getManyAndCount();
            const result = rows.map((am) => {
                const a = am.assignment;
                const roleSig = {};
                (am.signatures || []).forEach((s) => {
                    roleSig[s.role] = {
                        id: s.id,
                        user_id: s.user?.user_id || null,
                        name: s.user ? `${s.user.first_name} ${s.user.last_name}`.trim() : null,
                        isSigned: s.is_signed,
                        signedAt: s.signed_at,
                        is_requested: s.is_requested,
                        requestedAt: s.requested_at,
                        requestedBy: s.requested_by
                            ? `${s.requested_by.first_name} ${s.requested_by.last_name}`.trim()
                            : null,
                    };
                });
                return {
                    assignment_id: a.assignment_id,
                    mapping_id: am.mapping_id,
                    learner: {
                        id: a.user?.user_id || null,
                        name: a.user ? `${a.user.first_name} ${a.user.last_name}`.trim() : null,
                    },
                    course: {
                        id: am.course?.course_id || null,
                        name: am.course?.course_name || null,
                        code: am.course?.course_code || null,
                    },
                    employer_name: a.employer
                        ? `${a.employer.first_name} ${a.employer.last_name}`.trim()
                        : null,
                    trainer_name: a.trainer
                        ? `${a.trainer.first_name} ${a.trainer.last_name}`.trim()
                        : null,
                    file_type: 'Evidence',
                    file_name: a.file?.name || null,
                    file_description: a.description || null,
                    uploaded_at: a.created_at,
                    signatures: {
                        Trainer: roleSig['Trainer'] || null,
                        Learner: roleSig['Learner'] || null,
                        Employer: roleSig['Employer'] || null,
                        IQA: roleSig['IQA'] || null,
                    },
                };
            });
            return res.status(200).json({
                message: 'Assignments fetched successfully',
                status: true,
                page: Number(page),
                limit: Number(limit),
                total,
                data: result,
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
    async CreateAssignment(req, res) {
        try {
            const { evidence_time_log, title, description, declaration, user_id, learner_comments, points_for_improvement, assessment_method, session, grade, trainer_feedback, } = req.body;
            let userId = user_id ? user_id : req.user.user_id;
            if (!req.file) {
                return res.status(400).json({
                    message: "All field is required",
                    status: false,
                });
            }
            const assignmentRepository = data_source_1.AppDataSource.getRepository(Assignment_entity_1.Assignment);
            const fileUpload = await (0, aws_1.uploadToS3)(req.file, "Assignment");
            const assignment = assignmentRepository.create({
                file: {
                    name: req.file.originalname,
                    size: req.file.size,
                    ...fileUpload
                },
                user: userId,
                title,
                description,
                declaration,
                evidence_time_log: evidence_time_log || false,
                learner_comments,
                points_for_improvement: AssignmentController.requesterCanSeeImprovement(req)
                    ? points_for_improvement
                    : undefined,
                assessment_method: AssignmentController.parseAssessmentMethod(assessment_method),
                session,
                grade,
                trainer_feedback,
                status: constants_2.AssessmentStatus.NotStarted
            });
            const savedAssignment = await assignmentRepository.save(assignment);
            res.status(200).json({
                message: "Assignment created successfully",
                status: true,
                data: AssignmentController.omitImprovement(req, savedAssignment),
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                error: error.message,
                status: false,
            });
        }
    }
    async updateAssignment(req, res) {
        try {
            const AssignmentId = Number(req.params.id);
            const { file, declaration, description, trainer_feedback, external_feedback, learner_comments, points_for_improvement, assessment_method, session, grade, title, status, evidence_time_log, user_id, } = req.body;
            if (!file &&
                declaration === undefined &&
                !description &&
                !trainer_feedback &&
                !external_feedback &&
                !learner_comments &&
                !points_for_improvement &&
                !assessment_method &&
                !session &&
                !grade &&
                !title &&
                !status &&
                evidence_time_log === undefined) {
                return res.status(400).json({
                    message: "At least one field required",
                    status: false,
                });
            }
            const assignmentRepository = data_source_1.AppDataSource.getRepository(Assignment_entity_1.Assignment);
            const assignment = await assignmentRepository.findOne({
                where: { assignment_id: AssignmentId },
                relations: ["user"], // course removed
            });
            if (!assignment) {
                return res.status(404).json({
                    message: "Assignment not found",
                    status: false,
                });
            }
            // Authorization (unchanged)
            const userRoles = req.user.roles || [req.user.role];
            const isAuthorized = await AssignmentController.isUserAuthorizedForAssignment(req.user.user_id, userRoles, assignment);
            if (!isAuthorized) {
                return res.status(403).json({
                    message: "You are not authorized to update this assignment",
                    status: false,
                });
            }
            // ✅ Update evidence-level fields
            assignment.user = user_id ? user_id : assignment.user;
            assignment.file = file || assignment.file;
            assignment.declaration =
                declaration !== undefined ? declaration : assignment.declaration;
            assignment.description = description || assignment.description;
            assignment.title = title || assignment.title;
            assignment.evidence_time_log =
                evidence_time_log !== undefined
                    ? evidence_time_log
                    : assignment.evidence_time_log;
            assignment.trainer_feedback =
                trainer_feedback ?? assignment.trainer_feedback;
            assignment.external_feedback =
                external_feedback ?? assignment.external_feedback;
            assignment.learner_comments =
                learner_comments ?? assignment.learner_comments;
            if (AssignmentController.requesterCanSeeImprovement(req)) {
                assignment.points_for_improvement =
                    points_for_improvement ?? assignment.points_for_improvement;
            }
            if (assessment_method !== undefined) {
                assignment.assessment_method =
                    AssignmentController.parseAssessmentMethod(assessment_method);
            }
            assignment.session = session ?? assignment.session;
            assignment.grade = grade ?? assignment.grade;
            assignment.status = status ?? assignment.status;
            const updatedAssignment = await assignmentRepository.save(assignment);
            return res.status(200).json({
                message: "Assignment updated successfully",
                status: true,
                data: AssignmentController.omitImprovement(req, updatedAssignment),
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
    async getAssignmentBycourse(req, res) {
        try {
            const { user_id, course_id, search } = req.query;
            const assignmentRepo = data_source_1.AppDataSource.getRepository(Assignment_entity_1.Assignment);
            const mappingRepo = data_source_1.AppDataSource.getRepository(AssignmentMapping_entity_1.AssignmentMapping);
            const signatureRepo = data_source_1.AppDataSource.getRepository(AssignmentSignature_entity_1.AssignmentSignature);
            const userCourseRepo = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
            const requestingUserId = req.user.user_id;
            const requestingUserRoles = req.user.roles || [req.user.role];
            /* ================= AUTH CHECK ================= */
            const privilegedRoles = [
                constants_1.UserRole.Admin,
                constants_1.UserRole.MasterAdmin,
                constants_1.UserRole.OrganisationAdmin,
                constants_1.UserRole.CentreAdmin,
                constants_1.UserRole.PhoenixTeam,
            ];
            const isPrivileged = privilegedRoles.some((role) => requestingUserRoles.includes(role));
            const isLearnerViewingSelf = requestingUserRoles.includes(constants_1.UserRole.Learner) &&
                (!user_id || Number(user_id) === requestingUserId);
            if (!isPrivileged && !isLearnerViewingSelf) {
                if (requestingUserRoles.includes(constants_1.UserRole.Employer)) {
                    if (!user_id) {
                        return res.status(400).json({
                            status: false,
                            message: "user_id is required to view learner assignments",
                        });
                    }
                    const allowed = course_id
                        ? await (0, organisationFilter_1.employerCanAccessCourseForLearner)(requestingUserId, Number(user_id), course_id)
                        : await (0, organisationFilter_1.canEmployerAccessLearnerUser)(requestingUserId, Number(user_id));
                    if (!allowed) {
                        return res.status(403).json({
                            status: false,
                            message: "You are not authorized to view assignments for this course",
                        });
                    }
                }
                else if (course_id) {
                    const directInvolvement = await userCourseRepo
                        .createQueryBuilder("uc")
                        .leftJoin("uc.learner_id", "learner")
                        .leftJoin("learner.user_id", "learner_user")
                        .leftJoin("uc.trainer_id", "trainer")
                        .leftJoin("uc.IQA_id", "IQA")
                        .leftJoin("uc.LIQA_id", "LIQA")
                        .leftJoin("uc.EQA_id", "EQA")
                        .leftJoin("uc.employer_id", "employer")
                        .where(user_id
                        ? `learner_user.user_id = :targetUserId AND (
                            trainer.user_id = :uid
                            OR IQA.user_id = :uid
                            OR LIQA.user_id = :uid
                            OR EQA.user_id = :uid
                            OR employer.user_id = :uid)`
                        : `(learner_user.user_id = :uid
                            OR trainer.user_id = :uid
                            OR IQA.user_id = :uid
                            OR LIQA.user_id = :uid
                            OR EQA.user_id = :uid
                            OR employer.user_id = :uid)`, user_id
                        ? { uid: requestingUserId, targetUserId: Number(user_id) }
                        : { uid: requestingUserId })
                        .andWhere(`uc.course ->> 'course_id' = :courseId`, {
                        courseId: String(course_id),
                    })
                        .getOne();
                    if (!directInvolvement) {
                        return res.status(403).json({
                            status: false,
                            message: "You are not authorized to view assignments for this course",
                        });
                    }
                }
            }
            /* ================= STEP 1: COURSE FILTER (ONLY IF course_id EXISTS) ================= */
            let allowedAssignmentIds = null;
            if (course_id) {
                const mappedAssignments = await mappingRepo
                    .createQueryBuilder("m")
                    .leftJoin("m.assignment", "assignment")
                    .leftJoin("m.course", "course")
                    .where("course.course_id = :course_id", {
                    course_id: Number(course_id),
                })
                    .select("assignment.assignment_id", "assignment_id")
                    .distinct(true)
                    .getRawMany();
                allowedAssignmentIds = mappedAssignments.map((m) => m.assignment_id);
                if (!allowedAssignmentIds.length) {
                    return res.status(200).json({
                        status: true,
                        data: [],
                    });
                }
            }
            /* ================= STEP 2: FETCH ASSIGNMENTS ================= */
            const assignmentQB = assignmentRepo
                .createQueryBuilder("assignment")
                .leftJoinAndSelect("assignment.user", "user")
                .where("user.user_id = :user_id", { user_id })
                .orderBy("assignment.created_at", "DESC")
                .skip(req.pagination.skip)
                .take(Number(req.pagination.limit));
            if (allowedAssignmentIds) {
                assignmentQB.andWhere("assignment.assignment_id IN (:...ids)", { ids: allowedAssignmentIds });
            }
            if (search) {
                assignmentQB.andWhere("(assignment.title ILIKE :search OR assignment.description ILIKE :search)", { search: `%${search}%` });
            }
            // Apply scope filtering through learner
            // if (req.user) {
            //     assignmentQB.leftJoin(Learner, 'learner', 'learner.user_id = user.user_id')
            //                 .leftJoin('learner.organisation', 'org')
            //                 .leftJoin('learner.centre', 'centre');
            //     await applyLearnerScope(assignmentQB, req.user, 'learner', { scopeContext: getScopeContext(req) });
            // }
            const [assignments, count] = await assignmentQB.getManyAndCount();
            /* ================= STEP 3: FETCH & ATTACH MAPPINGS ================= */
            const assignmentIds = assignments.map(a => a.assignment_id);
            let mappings = [];
            if (assignmentIds.length) {
                const mappingQB = mappingRepo
                    .createQueryBuilder("m")
                    .leftJoinAndSelect("m.course", "course")
                    .leftJoinAndSelect("m.assignment", "assignment")
                    .where("assignment.assignment_id IN (:...ids)", {
                    ids: assignmentIds,
                });
                if (course_id) {
                    mappingQB.andWhere("course.course_id = :course_id", {
                        course_id: Number(course_id),
                    });
                }
                mappings = await mappingQB.getMany();
            }
            const mappingByAssignment = new Map();
            mappings.forEach(m => {
                const aid = m.assignment.assignment_id;
                if (!mappingByAssignment.has(aid)) {
                    mappingByAssignment.set(aid, []);
                }
                mappingByAssignment.get(aid).push(m);
            });
            const result = assignments.map(a => AssignmentController.omitImprovement(req, {
                ...a,
                mappings: mappingByAssignment.get(a.assignment_id) || [],
            }));
            /* ================= RESPONSE ================= */
            return res.status(200).json({
                status: true,
                message: "Assignments retrieved successfully",
                data: result,
                ...(req.query.meta === "true" && {
                    meta_data: {
                        page: req.pagination.page,
                        items: count,
                        page_size: req.pagination.limit,
                        pages: Math.ceil(count / req.pagination.limit),
                    },
                }),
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
    async deleteAssignment(req, res) {
        try {
            const assignmentId = parseInt(req.params.id);
            const assignmentRepository = data_source_1.AppDataSource.getRepository(Assignment_entity_1.Assignment);
            const assignment = await assignmentRepository.findOne({
                where: { assignment_id: assignmentId },
                relations: ['user']
            });
            if (!assignment) {
                return res.status(404).json({
                    message: 'Assignment not found',
                    status: false,
                });
            }
            if (assignment.user?.user_id !== req.user?.user_id &&
                !req.user?.roles?.includes(constants_1.UserRole.Admin)) {
                return res.status(403).json({
                    message: 'Not authorized',
                    status: false,
                });
            }
            const externalMeta = assignment.external_feedback;
            await data_source_1.AppDataSource.transaction(async (manager) => {
                const mappingRepo = manager.getRepository(AssignmentMapping_entity_1.AssignmentMapping);
                const mappings = await mappingRepo.find({
                    where: { assignment: { assignment_id: assignmentId } },
                });
                const mappingIds = mappings.map((m) => m.mapping_id);
                if (mappingIds.length > 0) {
                    await manager
                        .createQueryBuilder()
                        .delete()
                        .from(AssignmentSignature_entity_1.AssignmentSignature)
                        .where('mapping_id IN (:...ids)', { ids: mappingIds })
                        .execute();
                    await manager
                        .createQueryBuilder()
                        .delete()
                        .from(AssignmentPCReview_entity_1.AssignmentPCReview)
                        .where('mapping_id IN (:...ids)', { ids: mappingIds })
                        .execute();
                    await manager
                        .createQueryBuilder()
                        .delete()
                        .from(AssignmentReview_entity_1.AssignmentReview)
                        .where('mapping_id IN (:...ids)', { ids: mappingIds })
                        .execute();
                }
                await manager
                    .createQueryBuilder()
                    .delete()
                    .from(AssignmentMapping_entity_1.AssignmentMapping)
                    .where('assignment_id = :aid', { aid: assignmentId })
                    .execute();
                await manager.getRepository(Assignment_entity_1.Assignment).delete({
                    assignment_id: assignmentId,
                });
            });
            (0, aws_1.deleteFromS3)(assignment.file);
            if (externalMeta &&
                typeof externalMeta === 'object' &&
                externalMeta.key) {
                await (0, aws_1.deleteFromS3)({ key: externalMeta.key });
            }
            return res.status(200).json({
                message: 'Assignment deleted successfully',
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
    // Request a signature for an assignment for a role/user
    async requestSignature(req, res) {
        try {
            const assignmentId = parseInt(req.params.id);
            const { role, roles } = req.body;
            const signatureRepo = data_source_1.AppDataSource.getRepository(AssignmentSignature_entity_1.AssignmentSignature);
            const mappingRepo = data_source_1.AppDataSource.getRepository(AssignmentMapping_entity_1.AssignmentMapping);
            const userCourseRepo = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
            const rolesToProcess = Array.isArray(roles) && roles.length
                ? roles
                : role
                    ? [role]
                    : [];
            if (!rolesToProcess.length) {
                return res.status(400).json({
                    message: "role or roles[] is required",
                    status: false,
                });
            }
            const signatureRoles = ["Learner", "Trainer", "Employer", "IQA"];
            if (rolesToProcess.some((r) => !signatureRoles.includes(r))) {
                return res.status(400).json({
                    message: "Invalid signature role",
                    status: false,
                });
            }
            const assignmentRepo = data_source_1.AppDataSource.getRepository(Assignment_entity_1.Assignment);
            const assignment = await assignmentRepo.findOne({
                where: { assignment_id: assignmentId },
                relations: ["user"],
            });
            if (!assignment) {
                return res.status(404).json({
                    message: "Assignment not found",
                    status: false,
                });
            }
            const callerRoles = req.user.roles || [req.user.role];
            const canAccess = await AssignmentController.isUserAuthorizedForAssignment(req.user.user_id, callerRoles, assignment);
            if (!canAccess) {
                return res.status(403).json({
                    message: "You are not authorized to request signatures for this assignment",
                    status: false,
                });
            }
            // The evidence form lets a trainer request any signature row.
            // A learner can request only their own Learner row. No tighter staff matrix exists.
            const canRequestStaffSignatures = callerRoles.some((role) => [constants_1.UserRole.Trainer, constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin].includes(role));
            const requestsStaffRole = rolesToProcess.some((r) => r !== "Learner");
            const ownsAssignment = assignment.user?.user_id === req.user.user_id;
            if (!canRequestStaffSignatures && (requestsStaffRole || !ownsAssignment)) {
                return res.status(403).json({
                    message: "Not authorized to request this signature role",
                    status: false,
                });
            }
            /* 1️⃣ Get mappings */
            const mappings = await mappingRepo.find({
                where: { assignment: { assignment_id: assignmentId } },
                relations: ["course", "assignment"],
            });
            if (!mappings.length) {
                return res.status(404).json({
                    message: "No mappings found for assignment",
                    status: false,
                });
            }
            const results = [];
            const mapping = mappings[0];
            const courseId = mapping.course?.course_id;
            /* 2️⃣ Get course users */
            const userCourse = await userCourseRepo
                .createQueryBuilder("uc")
                .leftJoinAndSelect("uc.learner_id", "learner")
                .leftJoinAndSelect("learner.user_id", "learner_user")
                .leftJoinAndSelect("uc.trainer_id", "trainer")
                .leftJoinAndSelect("uc.employer_id", "employer")
                .leftJoinAndSelect("uc.IQA_id", "IQA")
                .where("uc.course->>'course_id' = :courseId", { courseId })
                .getOne();
            for (const r of rolesToProcess) {
                let sig = await signatureRepo.findOne({
                    where: {
                        mapping: { mapping_id: mapping.mapping_id },
                        role: r,
                    },
                    relations: ["user"],
                });
                if (!sig) {
                    sig = signatureRepo.create({
                        mapping,
                        role: r,
                    });
                }
                /* 3️⃣ Assign user based on role */
                if (r === "Learner" && userCourse?.learner_id?.user_id) {
                    sig.user = { user_id: userCourse.learner_id.user_id.user_id };
                }
                if (r === "Trainer" && userCourse?.trainer_id?.user_id) {
                    sig.user = { user_id: userCourse.trainer_id.user_id };
                }
                if (r === "Employer" && userCourse?.employer_id?.user_id) {
                    sig.user = { user_id: userCourse.employer_id.user_id };
                }
                if (r === "IQA" && userCourse?.IQA_id?.user_id) {
                    sig.user = { user_id: userCourse.IQA_id.user_id };
                }
                sig.is_requested = true;
                sig.requested_at = new Date();
                sig.requested_by = { user_id: req.user.user_id };
                const saved = await signatureRepo.save(sig);
                results.push(saved);
            }
            return res.status(200).json({
                message: "Signature request(s) processed",
                status: true,
                data: results,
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
    // Mark signature as signed by current user
    async signAssignment(req, res) {
        try {
            const assignmentId = parseInt(req.params.id);
            const { role, is_signed } = req.body;
            const signatureRepo = data_source_1.AppDataSource.getRepository(AssignmentSignature_entity_1.AssignmentSignature);
            const assignmentRepo = data_source_1.AppDataSource.getRepository(Assignment_entity_1.Assignment);
            const mappingRepo = data_source_1.AppDataSource.getRepository(AssignmentMapping_entity_1.AssignmentMapping);
            const userCourseRepo = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
            // Validate assignment
            const assignment = await assignmentRepo.findOne({
                where: { assignment_id: assignmentId },
                relations: ['user'],
            });
            if (!assignment) {
                return res.status(404).json({
                    message: 'Assignment not found',
                    status: false,
                });
            }
            const userId = req.user.user_id;
            const roles = req.user.roles || [req.user.role];
            const isAdmin = roles.includes(constants_1.UserRole.Admin);
            // Permission checks
            let canSign = false;
            // Learner = owner of assignment
            if (role === 'Learner') {
                canSign = assignment.user.user_id === userId || isAdmin;
            }
            // Trainer / Employer / IQA / EQA
            else {
                // Get courses where this assignment is mapped
                const mappings = await mappingRepo
                    .createQueryBuilder('m')
                    .leftJoinAndSelect('m.course', 'course')
                    .where('m.assignment.assignment_id = :assignmentId', { assignmentId })
                    .getMany();
                const courseIds = mappings.map(m => m.course.course_id);
                if (!courseIds.length) {
                    return res.status(403).json({
                        message: 'No course mappings found for assignment',
                        status: false,
                    });
                }
                const qb = userCourseRepo.createQueryBuilder('uc')
                    .where('(uc.course->>\'course_id\')::int IN (:...courseIds)', { courseIds });
                if (role === 'Trainer') {
                    qb.leftJoin('uc.trainer_id', 'r').andWhere('r.user_id = :userId', { userId });
                }
                if (role === 'Employer') {
                    qb.leftJoin('uc.employer_id', 'r').andWhere('r.user_id = :userId', { userId });
                }
                if (role === 'IQA') {
                    qb.leftJoin('uc.IQA_id', 'r').andWhere('r.user_id = :userId', { userId });
                }
                if (role === 'EQA') {
                    qb.leftJoin('uc.EQA_id', 'r').andWhere('r.user_id = :userId', { userId });
                }
                const involvement = await qb.getOne();
                canSign = !!involvement || isAdmin;
            }
            if (!canSign) {
                return res.status(403).json({
                    message: 'Not authorized to sign for this role',
                    status: false,
                });
            }
            // Fetch signature row (assignment-level via mapping)
            const signatureRow = await signatureRepo
                .createQueryBuilder('sig')
                .leftJoin('sig.mapping', 'mapping')
                .leftJoin('mapping.assignment', 'assignment')
                .where('assignment.assignment_id = :assignmentId', { assignmentId })
                .andWhere('sig.role = :role', { role })
                .getOne();
            if (!signatureRow) {
                return res.status(404).json({
                    message: 'Signature row not found for role',
                    status: false,
                });
            }
            // Sign / un-sign
            const shouldSign = typeof is_signed === 'boolean' ? is_signed : true;
            signatureRow.is_signed = shouldSign;
            signatureRow.signed_at = shouldSign ? new Date() : null;
            if (shouldSign) {
                signatureRow.user = { user_id: userId };
            }
            const updated = await signatureRepo.save(signatureRow);
            return res.status(200).json({
                message: shouldSign ? 'Signed successfully' : 'Signature removed',
                status: true,
                data: updated,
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
    async getAssignmentSignatures(req, res) {
        try {
            const assignmentId = parseInt(req.params.id);
            const signatureRepository = data_source_1.AppDataSource.getRepository(AssignmentSignature_entity_1.AssignmentSignature);
            const signatures = await signatureRepository
                .createQueryBuilder('sig')
                .leftJoinAndSelect('sig.user', 'user')
                .leftJoinAndSelect('sig.requested_by', 'requested_by')
                .leftJoin('sig.mapping', 'mapping')
                .leftJoin('mapping.assignment', 'assignment')
                .where('assignment.assignment_id = :assignmentId', { assignmentId })
                .getMany();
            const result = signatures.map((s) => {
                const requestedByUser = s.requested_by || null;
                return {
                    id: s.id,
                    role: s.role,
                    user_id: s.user?.user_id || null,
                    name: s.user
                        ? `${s.user.first_name || ''} ${s.user.last_name || ''}`.trim()
                        : null,
                    isSigned: s.is_signed,
                    isRequested: s.is_requested,
                    signedAt: s.signed_at,
                    requestedAt: s.requested_at,
                    requestedBy: requestedByUser
                        ? `${requestedByUser.first_name || ''} ${requestedByUser.last_name || ''}`.trim()
                        : null,
                    requestedByNameId: requestedByUser?.user_id || null,
                    requestedByName: requestedByUser
                        ? `${requestedByUser.first_name} ${requestedByUser.last_name}`
                        : null,
                };
            });
            return res.status(200).json({
                message: 'Signatures fetched',
                status: true,
                data: result,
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
    async getAssignment(req, res) {
        try {
            const { id } = req.params;
            const assignmentRepository = data_source_1.AppDataSource.getRepository(Assignment_entity_1.Assignment);
            const mappingRepo = data_source_1.AppDataSource.getRepository(AssignmentMapping_entity_1.AssignmentMapping);
            const signatureRepo = data_source_1.AppDataSource.getRepository(AssignmentSignature_entity_1.AssignmentSignature);
            const assignment = await assignmentRepository.findOne({
                where: { assignment_id: Number(id) },
                relations: ['user'], // evidence owner only
            });
            if (!assignment) {
                return res.status(404).json({
                    message: "Assignment not Found",
                    status: false,
                });
            }
            // Authorization (unchanged)
            const userRoles = req.user.roles || [req.user.role];
            const isAuthorized = await AssignmentController.isUserAuthorizedForAssignment(req.user.user_id, userRoles, assignment);
            if (!isAuthorized) {
                return res.status(403).json({
                    message: "You are not authorized to view this assignment",
                    status: false,
                });
            }
            // Check access via learner scope
            // if (req.user) {
            //     const learnerRepo = AppDataSource.getRepository(Learner);
            //     const learner = await learnerRepo.findOne({ 
            //         where: { user_id: assignment.user.user_id } as any,
            //         relations: ['organisation', 'centre']
            //     });
            //     if (!learner) {
            //         return res.status(403).json({
            //             message: "You are not authorized to view this assignment",
            //             status: false,
            //         });
            //     }
            //     // Check organisation access
            //     if (!(await canAccessOrganisation(req.user, learner.organisation_id, getScopeContext(req)))) {
            //         return res.status(403).json({
            //             message: "You are not authorized to view this assignment",
            //             status: false,
            //         });
            //     }
            //     // Check centre access
            //     if (!(await canAccessCentre(req.user, learner.centre_id, getScopeContext(req)))) {
            //         return res.status(403).json({
            //             message: "You are not authorized to view this assignment",
            //             status: false,
            //         });
            //     }
            // }
            // add mapping all details including course id
            const mappings = await mappingRepo.find({
                where: { assignment: { assignment_id: assignment.assignment_id } },
                relations: ['course']
            });
            const mappingDetails = mappings.map((m) => ({
                mapping_id: m.mapping_id,
                unit_code: m.unit_code,
                sub_unit_id: m.sub_unit_id,
                topic_id: m.topic_id,
                course_id: m.course.course_id,
                learner_map: m.learnerMap,
                trainer_map: m.trainerMap,
                signed_off: m.signed_off,
                comment: m.comment,
                comment_updated_by: m.comment_updated_by,
                comment_updated_at: m.comment_updated_at
            }));
            // add signature details
            const signatures = await signatureRepo
                .createQueryBuilder('sig')
                .leftJoin('sig.mapping', 'mapping')
                .leftJoin('mapping.assignment', 'assignment')
                .where('assignment.assignment_id = :assignmentId', { assignmentId: assignment.assignment_id })
                .getMany();
            // Return FULL evidence object
            return res.status(200).json({
                message: "Assignment retrieved successfully",
                status: true,
                data: {
                    assignment_id: assignment.assignment_id,
                    user: assignment.user,
                    // file + basic info
                    file: assignment.file,
                    title: assignment.title,
                    description: assignment.description,
                    declaration: assignment.declaration,
                    // 🔑 Smart Assessor evidence-level fields
                    trainer_feedback: assignment.trainer_feedback,
                    external_feedback: assignment.external_feedback,
                    learner_comments: assignment.learner_comments,
                    ...(AssignmentController.requesterCanSeeImprovement(req)
                        ? { points_for_improvement: assignment.points_for_improvement }
                        : {}),
                    assessment_method: assignment.assessment_method,
                    session: assignment.session,
                    grade: assignment.grade,
                    status: assignment.status,
                    mappings: mappingDetails,
                    signatures: signatures,
                    created_at: assignment.created_at,
                    updated_at: assignment.updated_at,
                },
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
    async reuploadAssignmentFile(req, res) {
        try {
            const assignmentId = Number(req.params.id);
            if (!req.file) {
                return res.status(400).json({
                    message: "File is required",
                    status: false,
                });
            }
            const assignmentRepository = data_source_1.AppDataSource.getRepository(Assignment_entity_1.Assignment);
            const assignment = await assignmentRepository.findOne({
                where: { assignment_id: assignmentId },
                relations: ["user"],
            });
            if (!assignment) {
                return res.status(404).json({
                    message: "Assignment not found",
                    status: false,
                });
            }
            // 🔐 Authorization (req.user set by authorizeRoles middleware)
            const ownerUserId = assignment.user?.user_id;
            const requesterUserId = req.user?.user_id;
            if (ownerUserId !== requesterUserId &&
                !req.user?.roles?.includes(constants_1.UserRole.Admin)) {
                return res.status(403).json({
                    message: "Not authorized",
                    status: false,
                });
            }
            // 🔹 store old key
            const oldKey = assignment.file?.key;
            // 🔹 upload new file
            const fileUpload = await (0, aws_1.uploadToS3)(req.file, "Assignment");
            assignment.file = {
                name: req.file.originalname,
                size: req.file.size,
                ...fileUpload,
            };
            const updated = await assignmentRepository.save(assignment);
            // 🔹 delete old file (if exists)
            if (oldKey) {
                await (0, aws_1.deleteFromS3)(oldKey);
            }
            return res.status(200).json({
                message: "File reuploaded successfully",
                status: true,
                data: AssignmentController.omitImprovement(req, updated),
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
    async uploadAudioFeedback(req, res) {
        try {
            const assignmentId = parseInt(req.params.id);
            if (!req.file) {
                return res.status(400).json({
                    message: 'file is required',
                    status: false,
                });
            }
            const assignmentRepository = data_source_1.AppDataSource.getRepository(Assignment_entity_1.Assignment);
            const assignment = await assignmentRepository.findOne({
                where: { assignment_id: assignmentId },
                relations: ['course_id', 'user']
            });
            if (!assignment) {
                return res.status(404).json({
                    message: 'Assignment not found',
                    status: false,
                });
            }
            const audioUpload = await (0, aws_1.uploadToS3)(req.file, 'AudioFeedback');
            const audioFeedbackData = {
                name: req.file.originalname,
                size: req.file.size,
                type: req.file.mimetype,
                ...audioUpload,
                uploaded_at: new Date(),
                uploaded_by: req.user.user_id,
            };
            assignment.external_feedback = audioFeedbackData;
            const updatedAssignment = await assignmentRepository.save(assignment);
            return res.status(200).json({
                message: 'Feedback uploaded successfully',
                status: true,
                data: {
                    assignment_id: updatedAssignment.assignment_id,
                    updated_at: updatedAssignment.updated_at
                },
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                error: error.message,
                status: false,
            });
        }
    }
    async deleteAudioFeedback(req, res) {
        try {
            const assignmentId = parseInt(req.params.id);
            const assignmentRepository = data_source_1.AppDataSource.getRepository(Assignment_entity_1.Assignment);
            const assignment = await assignmentRepository.findOne({
                where: { assignment_id: assignmentId },
                relations: ['user'],
            });
            if (!assignment) {
                return res.status(404).json({
                    message: 'Assignment not found',
                    status: false,
                });
            }
            assignment.external_feedback = null;
            const updatedAssignment = await assignmentRepository.save(assignment);
            return res.status(200).json({
                message: 'Audio feedback deleted successfully',
                status: true,
                data: {
                    assignment_id: updatedAssignment.assignment_id,
                    updated_at: updatedAssignment.updated_at
                },
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                error: error.message,
                status: false,
            });
        }
    }
    async mapAssignment(req, res) {
        try {
            const { assignment_id, course_id, unit_code, sub_unit_ids = [], // Backward compatibility for standard courses
            mappings = [], // New nested structure for qualification courses: [{ sub_unit_id, topic_id }]
            mapped_by, learnerMap, trainerMap, comment, topic_id // Backward compatibility
             } = req.body;
            if (!assignment_id || !course_id || !unit_code) {
                return res.status(400).json({
                    status: false,
                    message: "assignment_id, course_id and unit_code are required"
                });
            }
            const assignmentRepo = data_source_1.AppDataSource.getRepository(Assignment_entity_1.Assignment);
            const mappingRepo = data_source_1.AppDataSource.getRepository(AssignmentMapping_entity_1.AssignmentMapping);
            const assignment = await assignmentRepo.findOne({
                where: { assignment_id }
            });
            if (!assignment) {
                return res.status(404).json({
                    status: false,
                    message: "Assignment not found"
                });
            }
            const isLearner = mapped_by === "Learner";
            const rows = [];
            // Determine mapping strategy based on input
            let mappingItems = [];
            if (mappings.length > 0) {
                // New nested structure for qualification courses
                mappingItems = mappings.map((m) => ({
                    sub_unit_id: m.sub_unit_id || null,
                    topic_id: m.topic_id || null
                }));
            }
            else if (sub_unit_ids.length > 0) {
                // Backward compatibility: standard courses with multiple sub-units
                mappingItems = sub_unit_ids.map((sid) => ({
                    sub_unit_id: sid,
                    topic_id: null
                }));
            }
            else if (topic_id) {
                // Backward compatibility: single topic_id (if provided)
                mappingItems = [{ sub_unit_id: null, topic_id }];
            }
            else {
                // Unit-only mapping
                mappingItems = [{ sub_unit_id: null, topic_id: null }];
            }
            // Create ONE mapping record per combination (each = one evidence box)
            for (const item of mappingItems) {
                const row = mappingRepo.create({
                    assignment,
                    course: { course_id },
                    unit_code,
                    sub_unit_id: item.sub_unit_id,
                    topic_id: item.topic_id,
                    learnerMap: learnerMap !== undefined ? learnerMap : isLearner,
                    trainerMap: trainerMap !== undefined ? trainerMap : !isLearner,
                    comment: comment ? String(comment) : null
                });
                if (comment && req.user?.user_id) {
                    row.comment_updated_by = { user_id: req.user.user_id };
                    row.comment_updated_at = new Date();
                }
                rows.push(row);
            }
            const saved = await mappingRepo.save(rows);
            return res.status(200).json({
                status: true,
                message: "Evidence mapped successfully",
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
    async getMappedEvidence(req, res) {
        try {
            const { course_id, unit_code, user_id } = req.query;
            if (!course_id || !unit_code || !user_id) {
                return res.status(400).json({
                    status: false,
                    message: "course_id, unit_code and user_id are required",
                });
            }
            const repo = data_source_1.AppDataSource.getRepository(AssignmentMapping_entity_1.AssignmentMapping);
            const qb = repo.createQueryBuilder('mapping')
                .leftJoinAndSelect('mapping.assignment', 'assignment')
                .leftJoinAndSelect('assignment.user', 'user')
                .leftJoin(Learner_entity_1.Learner, 'learner', 'learner.user_id = user.user_id')
                .where('mapping.course = :course_id', { course_id: Number(course_id) })
                .andWhere('mapping.unit_code = :unit_code', { unit_code })
                .andWhere('mapping.learnerMap = :learnerMap', { learnerMap: true })
                .andWhere('user.user_id = :user_id', { user_id: Number(user_id) });
            // Apply scope filtering
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(qb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const mappings = await qb
                .orderBy('mapping.created_at', 'DESC')
                .getMany();
            const data = mappings.map((m) => ({
                mapping_id: m.mapping_id,
                assignment_id: m.assignment.assignment_id,
                title: m.assignment.title,
                file: m.assignment.file,
                unit_ref: m.unit_code,
                sub_unit_ref: m.sub_unit_id,
                topic_id: m.topic_id,
                learnerMap: m.learnerMap,
                trainerMap: m.trainerMap,
                signed_off: m.signed_off,
                uploaded_at: m.assignment.created_at,
            }));
            return res.status(200).json({
                status: true,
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
    async toggleMappingFlag(req, res) {
        try {
            const { mapping_id, learnerMap, trainerMap, comment, signed_off } = req.body;
            // Note: topic_id updates are NOT allowed - create new mapping instead
            // This prevents data shifting to wrong topics in UI
            if (!mapping_id ||
                (learnerMap === undefined &&
                    trainerMap === undefined &&
                    comment === undefined &&
                    signed_off === undefined)) {
                return res.status(400).json({
                    status: false,
                    message: "Invalid payload - at least one field to update is required",
                });
            }
            const repo = data_source_1.AppDataSource.getRepository(AssignmentMapping_entity_1.AssignmentMapping);
            const row = await repo.findOne({
                where: { mapping_id },
            });
            if (!row) {
                return res.status(404).json({
                    status: false,
                    message: "Mapping not found",
                });
            }
            if (learnerMap !== undefined)
                row.learnerMap = learnerMap;
            if (trainerMap !== undefined)
                row.trainerMap = trainerMap;
            if (signed_off !== undefined)
                row.signed_off = signed_off;
            if (comment !== undefined) {
                row.comment = comment;
                row.comment_updated_by = { user_id: req.user.user_id };
                row.comment_updated_at = new Date();
            }
            const saved = await repo.save(row);
            return res.status(200).json({
                status: true,
                data: saved,
            });
        }
        catch (e) {
            return res.status(500).json({
                status: false,
                error: e.message,
            });
        }
    }
    async unmapAssignment(req, res) {
        try {
            const { mapping_id, assignment_id, course_id, unit_code, sub_unit_id, topic_id } = req.body;
            // Prefer mapping_id for safety (each mapping = one evidence box)
            if (mapping_id) {
                const repo = data_source_1.AppDataSource.getRepository(AssignmentMapping_entity_1.AssignmentMapping);
                await repo.delete({ mapping_id });
                return res.status(200).json({ status: true, message: "Unmapped successfully" });
            }
            // Fallback: full combination (but still dangerous - can affect multiple boxes)
            if (!assignment_id || !course_id || !unit_code) {
                return res.status(400).json({
                    status: false,
                    message: "Either mapping_id OR (assignment_id, course_id, unit_code) are required"
                });
            }
            const repo = data_source_1.AppDataSource.getRepository(AssignmentMapping_entity_1.AssignmentMapping);
            await repo.delete({
                assignment: { assignment_id },
                course: { course_id },
                unit_code,
                sub_unit_id: sub_unit_id ?? null,
                topic_id: topic_id ?? null,
            });
            return res.status(200).json({ status: true, message: "Unmapped successfully" });
        }
        catch (e) {
            return res.status(500).json({ status: false, error: e.message });
        }
    }
}
exports.default = AssignmentController;
//# sourceMappingURL=AssignmentController.js.map