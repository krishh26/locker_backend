import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { CustomRequest } from "../util/Interface/expressInterface";
import { Course } from "../entity/Course.entity";
import fs from "fs";
import { spawn } from "child_process"
import { User } from "../entity/User.entity";
import { Learner } from "../entity/Learner.entity";
import { SendNotification } from "../util/socket/notification";
import { UserCourse } from "../entity/UserCourse.entity";
import { RiskRating } from "../entity/RiskRating.entity";
import { SamplingPlan } from "../entity/samplingPlan.entity";
import { Assignment } from "../entity/Assignment.entity";
import { AssignmentMapping } from "../entity/AssignmentMapping.entity";
import { AssignmentReview } from "../entity/AssignmentReview.entity";
import { AssignmentPCReview } from "../entity/AssignmentPCReview.entity";
import { AssignmentSignature } from "../entity/AssignmentSignature.entity";
import { LearnerPlan } from "../entity/LearnerPlan.entity";
import { SamplingPlanDetail } from "../entity/SamplingPlanDetail.entity";
import { SessionLearnerAction } from "../entity/SessionLearnerAction.entity";
import { OrganisationCourseExclusion } from "../entity/OrganisationCourseExclusion.entity";
import {
    getOrganisationCourseExclusion,
    getOrganisationCourseExclusionMap,
} from "../util/organisationCourseExclusion";
import { NotificationType, SocketDomain, UserRole, CourseType, CourseStatus } from "../util/constants";
import { convertDataToJson } from "../util/convertDataToJson";
import { EnhancedUnit, LearningOutcome, AssessmentCriterion } from "../types/courseBuilder.types";
import { In, Raw, EntityManager } from 'typeorm';
import { canAccessOrganisation, getAccessibleOrganisationIds, getScopeContext, resolveUserRole } from "../util/organisationFilter";
import { countLicenceEligibleLearners, notifyMasterAdminsIfLicenceExceeded } from "../util/subscriptionLicence";

const enhanceCourseData = (course: any) => {
    return {
        ...course,
        scope: course.organisation_id == null ? 'global' : 'organisation',
        duration_period: course.duration_period || '',
        duration_value: course.duration_value || '',
        two_page_standard_link: course.two_page_standard_link || '',
        assessment_plan_link: course.assessment_plan_link || '',
        active: course.active ?? true,
        included_in_off_the_job: course.included_in_off_the_job || false,
        assigned_gateway_id: course.assigned_gateway_id || null,
        assigned_gateway_name: course.assigned_gateway_name || '',
        checklist: course.checklist || [],
        assigned_standards: course.assigned_standards || []
    };
};

const cleanupRelatedLearnerCourseData = async (manager: EntityManager, learnerId: number, courseId: number) => {
    const learnerRepository = manager.getRepository(Learner);
    const learner = await learnerRepository.findOne({
        where: { learner_id: learnerId },
        relations: ['user_id'],
    });

    if (!learner?.user_id?.user_id) {
        return;
    }

    const learnerUserId = learner.user_id.user_id;
    const assignmentMappingRepository = manager.getRepository(AssignmentMapping);
    const assignmentRepository = manager.getRepository(Assignment);
    const samplingPlanDetailRepository = manager.getRepository(SamplingPlanDetail);
    const learnerPlanRepository = manager.getRepository(LearnerPlan);
    const sessionLearnerActionRepository = manager.getRepository(SessionLearnerAction);
    const relevantMappings = await assignmentMappingRepository
        .createQueryBuilder('mapping')
        .leftJoinAndSelect('mapping.assignment', 'assignment')
        .leftJoinAndSelect('assignment.user', 'assignmentUser')
        .leftJoinAndSelect('mapping.course', 'course')
        .where('course.course_id = :courseId', { courseId })
        .andWhere('assignmentUser.user_id = :learnerUserId', { learnerUserId })
        .getMany();

    const assignmentIds = [
        ...new Set(
            relevantMappings
                .map((m) => m.assignment?.assignment_id)
                .filter(Boolean)
        ),
    ];

    const assignmentMappingCounts = new Map<number, number>();

    if (assignmentIds.length) {
        const counts = await assignmentMappingRepository
            .createQueryBuilder('mapping')
            .select('mapping.assignment_id', 'assignment_id')
            .addSelect('COUNT(*)', 'count')
            .where('mapping.assignment_id IN (:...assignmentIds)', {
                assignmentIds,
            })
            .groupBy('mapping.assignment_id')
            .getRawMany();

        counts.forEach((row) => {
            assignmentMappingCounts.set(
                Number(row.assignment_id),
                Number(row.count)
            );
        });
    }

    const assignmentsToDelete = new Map<number, Assignment>();

    for (const mapping of relevantMappings) {
        const assignment = mapping.assignment;

        await assignmentMappingRepository.remove(mapping);

        if (
            assignment?.assignment_id &&
            assignmentMappingCounts.get(assignment.assignment_id) === 1
        ) {
            assignmentsToDelete.set(
                assignment.assignment_id,
                assignment
            );
        }
    }

    if (assignmentsToDelete.size) {
        await assignmentRepository.remove(
            [...assignmentsToDelete.values()]
        );
    }
    const relevantSamplingDetails = await samplingPlanDetailRepository
        .createQueryBuilder('detail')
        .leftJoinAndSelect('detail.samplingPlan', 'plan')
        .leftJoinAndSelect('plan.course', 'course')
        .leftJoinAndSelect('detail.learner', 'learner')
        .where('learner.learner_id = :learnerId', { learnerId })
        .andWhere('course.course_id = :courseId', { courseId })
        .getMany();

    if (relevantSamplingDetails.length) {
        await samplingPlanDetailRepository.remove(relevantSamplingDetails);
    }

    const learnerPlans = await learnerPlanRepository
        .createQueryBuilder('plan')
        .leftJoinAndSelect('plan.learners', 'learners')
        .leftJoinAndSelect('plan.courses', 'courses')
        .where('learners.learner_id = :learnerId', { learnerId })
        .andWhere('courses.course_id = :courseId', { courseId })
        .getMany();

    for (const plan of learnerPlans) {
        const updatedMapping = (plan.participant_course_mapping || [])
            .map((entry: any) => {
                if (Number(entry.learner_id) !== learnerId) {
                    return entry;
                }

                return {
                    ...entry,
                    courses: (entry.courses || []).filter(
                        (courseIdEntry: any) => Number(courseIdEntry) !== courseId
                    ),
                };
            })
            .filter((entry: any) => (entry.courses || []).length > 0);

        const remainingLearnerIds = [
            ...new Set(updatedMapping.map((m: any) => Number(m.learner_id))),
        ];

        const remainingCourseIds = [
            ...new Set(
                updatedMapping.flatMap((m: any) =>
                    (m.courses || []).map((c: any) => Number(c))
                )
            ),
        ];
        plan.learners = (plan.learners || []).filter((l) =>
            remainingLearnerIds.includes(l.learner_id)
        );

        plan.courses = (plan.courses || []).filter((c) =>
            remainingCourseIds.includes(c.course_id)
        );
        plan.participant_course_mapping = updatedMapping;

        if (
            plan.participant_course_mapping.length === 0 ||
            plan.learners.length === 0 ||
            plan.courses.length === 0
        ) {
            const relatedActions = await sessionLearnerActionRepository.find({
                where: { learner_plan: { learner_plan_id: plan.learner_plan_id } },
            });

            if (relatedActions.length) {
                await sessionLearnerActionRepository.remove(relatedActions);
            }

            await learnerPlanRepository.remove(plan);
        } else {
            await learnerPlanRepository.save(plan);
        }
    }
}
class CourseController {

    public async CreateCourse(req: CustomRequest, res: Response) {
        try {
            const data = req.body;
            if (!data) {
                return res.status(400).json({
                    message: "please provide a data object",
                    status: false,
                });
            }

            // For Gateway courses, ensure level is set
            if (data.course_core_type === 'Gateway' && !data.level) {
                data.level = 'N/A';
            }

            if (data.questions && !Array.isArray(data.questions)) {
                return res.status(400).json({ message: 'questions must be an array', status: false });
            }

            const role = req.user ? resolveUserRole(req.user) : undefined;
            const hasOrganisationId = data.organisation_id !== undefined && data.organisation_id !== null && data.organisation_id !== '';
            const organisation_id = hasOrganisationId ? Number(data.organisation_id) : null;
            if (hasOrganisationId && isNaN(organisation_id as number)) {
                return res.status(400).json({
                    message: 'organisation_id must be a valid number',
                    status: false,
                });
            }

            if (!hasOrganisationId && role !== UserRole.MasterAdmin) {
                return res.status(400).json({
                    message: 'organisation_id is required when creating a course',
                    status: false,
                });
            }

            if (req.user && organisation_id != null && !(await canAccessOrganisation(req.user, organisation_id, getScopeContext(req)))) {
                return res.status(403).json({
                    message: 'You do not have access to create courses for this organisation',
                    status: false,
                });
            }

            const courseRepository = AppDataSource.getRepository(Course);
            data.organisation_id = organisation_id;
            const course = courseRepository.create(data);
            const savedCourse: any = await courseRepository.save(course);

            const enhancedCourse = enhanceCourseData(savedCourse);

            if (data.course_core_type === 'Gateway' && Array.isArray(data.assigned_standards) && data.assigned_standards.length > 0) {
                const userCourseRepo = AppDataSource.getRepository(UserCourse);

                // Only assign learners in the same organisation (no cross-organisation)
                const assignedLearners = await userCourseRepo
                    .createQueryBuilder('uc')
                    .leftJoinAndSelect('uc.learner_id', 'learner')
                    .leftJoinAndSelect('uc.trainer_id', 'trainer')
                    .leftJoinAndSelect('uc.IQA_id', 'iqa')
                    .leftJoinAndSelect('uc.LIQA_id', 'liqa')
                    .leftJoinAndSelect('uc.EQA_id', 'eqa')
                    .leftJoinAndSelect('uc.employer_id', 'employer')
                    .where("uc.course ->> 'course_id' IN (:...ids)", { ids: data.assigned_standards })
                    .andWhere('learner.organisation_id = :courseOrgId', { courseOrgId: savedCourse.organisation_id })
                    .getMany();

                for (const learnerUC of assignedLearners) {

                    const newUserCourse = userCourseRepo.create({
                        learner_id: learnerUC.learner_id ? { learner_id: learnerUC.learner_id.learner_id } : null,
                        trainer_id: learnerUC.trainer_id ? { user_id: learnerUC.trainer_id.user_id } : null,
                        IQA_id: learnerUC.IQA_id ? { user_id: learnerUC.IQA_id.user_id } : null,
                        LIQA_id: learnerUC.LIQA_id ? { user_id: learnerUC.LIQA_id.user_id } : null,
                        EQA_id: learnerUC.EQA_id ? { user_id: learnerUC.EQA_id.user_id } : null,
                        employer_id: learnerUC.employer_id ? { user_id: learnerUC.employer_id.user_id } : null,
                        course: savedCourse,
                        course_status: CourseStatus.Transferred,
                        start_date: data.start_date ? new Date(data.start_date) : new Date(),
                        end_date: data.end_date ? new Date(data.end_date) : null,
                        created_at: new Date(),
                        updated_at: new Date(),
                    });

                    await userCourseRepo.save(newUserCourse);
                }
            }

            res.status(200).json({
                message: "Course created successfully",
                status: true,
                data: enhancedCourse,
            });

        } catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                error: error.message,
                status: false,
            });
        }
    }

    public async GenerateCourse(req: any, res: any) {
        try {
            if (!req.file) {
                return res.status(400).json({ error: 'No file uploaded' });
            }

            const pdfPath = `temp.pdf`;
            const jsonPath = `temp.json`;

            fs.writeFileSync(pdfPath, req.file.buffer);
            const pythonProcess = spawn('python3', ['main.py', pdfPath]);

            pythonProcess.on('exit', (code) => {
                if (code === 0) {

                    fs.readFile(jsonPath, 'utf-8', (err, data) => {
                        if (err) {
                            console.log(err);
                            return res.status(500).json({ error: 'Failed to read JSON file' });
                        }

                        try {
                            const parsedData = JSON.parse(data);
                            const processedUnits = [];
                            let total_credits = 0;
                            let level = 0;
                            let guided_learning_hours = 0;

                            parsedData.table.forEach((item: any, index: number) => {
                                if (index) {
                                    processedUnits.push(convertDataToJson(item));
                                }
                            });

                            processedUnits.forEach((item: any) => {
                                level = Math.max(Number(item.course_details['Level'] || 0), level);
                                total_credits += Number(item.course_details['Credit value'] || item.course_details['Credit'] || 0);
                                guided_learning_hours += Number(item.course_details['Guided learning hours'] || 0);
                            });

                            // Transform the units to include learning outcomes
                            const enhancedUnits = processedUnits.map((unit: any) => {
                                const { course_details, unit_details, learning_outcomes } = unit;

                                return {
                                    course_details,
                                    unit_details,
                                    learning_outcomes: learning_outcomes || []
                                };
                            });

                            fs.unlinkSync(pdfPath);
                            fs.unlinkSync(jsonPath);

                            res.json({
                                level,
                                total_credits,
                                guided_learning_hours,
                                units: enhancedUnits
                            });
                        } catch (parseError) {
                            console.log(parseError);
                            res.status(500).json({ error: 'Failed to parse JSON data' });
                        }
                    });
                } else {
                    res.status(500).json({ error: 'Failed to convert PDF to JSON' });
                }
            });
        } catch (error) {
            console.log(error);
            res.status(500).json({ error: 'Failed to convert PDF to JSON' });
        }
    };

    public async DeleteCourse(req: any, res: any) {
        try {
            const courseId = parseInt(req.params.id, 10);

            if (isNaN(courseId)) {
                return res.status(400).json({
                    message: "Invalid course ID",
                    status: false,
                });
            }

            const courseRepository = AppDataSource.getRepository(Course);

            const courseToDelete = await courseRepository.findOne({
                where: { course_id: courseId },
                relations: ['resources'],
            });

            if (!courseToDelete) {
                return res.status(404).json({
                    message: "Course not found",
                    status: false,
                });
            }

            // Organisation access check
            if (
                req.user &&
                courseToDelete.organisation_id != null &&
                !(await canAccessOrganisation(
                    req.user,
                    courseToDelete.organisation_id,
                    getScopeContext(req)
                ))
            ) {
                return res.status(403).json({
                    message: 'You do not have access to delete this course',
                    status: false,
                });
            }

            // Global course can only be deleted by Master Admin
            if (req.user && courseToDelete.organisation_id == null) {
                const { resolveUserRole } = await import('../util/organisationFilter');
                const { UserRole } = await import('../util/constants');

                if (resolveUserRole(req.user) !== UserRole.MasterAdmin) {
                    return res.status(403).json({
                        message: 'You do not have access to delete this course',
                        status: false,
                    });
                }
            }

            // Soft delete
            courseToDelete.active = false;
            await courseRepository.save(courseToDelete);

            return res.status(200).json({
                message: "Course deleted successfully",
                status: true,
            });

        } catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                error: error.message,
                status: false,
            });
        }
    }

    public async updateCourse(req: CustomRequest, res: Response): Promise<Response> {
        try {
            const courseId: number = parseInt(req.params.id);
            const data = req.body;

            const courseRepository = AppDataSource.getRepository(Course);
            const existingCourse = await courseRepository.findOne({ where: { course_id: courseId } });

            if (!existingCourse) {
                return res.status(404).json({
                    message: 'Course not found',
                    status: false,
                });
            }

            if (req.user && existingCourse.organisation_id != null && !(await canAccessOrganisation(req.user, existingCourse.organisation_id, getScopeContext(req)))) {
                return res.status(403).json({ message: 'You do not have access to update this course', status: false });
            }
            if (req.user && existingCourse.organisation_id == null) {
                const { resolveUserRole } = await import('../util/organisationFilter');
                const { UserRole } = await import('../util/constants');
                if (resolveUserRole(req.user) !== UserRole.MasterAdmin) {
                    return res.status(403).json({ message: 'You do not have access to update this course', status: false });
                }
            }
            if (data.organisation_id != null && data.organisation_id !== existingCourse.organisation_id && req.user && !(await canAccessOrganisation(req.user, Number(data.organisation_id), getScopeContext(req)))) {
                return res.status(403).json({ message: 'You cannot assign this course to that organisation', status: false });
            }

            // if (!Object.values(CourseType).includes(data.course_type)) {
            //     data.course_type = CourseType.CORE;
            // }

            if (data.course_core_type === 'Gateway' && !data.level) {
                data.level = 'N/A';
            }

            if (data.questions && !Array.isArray(data.questions)) {
                return res.status(400).json({ message: 'questions must be an array', status: false });
            }

            courseRepository.merge(existingCourse, data);
            const updatedCourse = await courseRepository.save(existingCourse);

            // Enhance the updated course data
            const enhancedCourse = enhanceCourseData(updatedCourse);

            const userCourseRepo = AppDataSource.getRepository(UserCourse);
            const courseJson = JSON.parse(JSON.stringify(updatedCourse));
            await userCourseRepo
                .createQueryBuilder()
                .update(UserCourse)
                .set({ course: courseJson })
                .where("course ->> 'course_id' = :courseId", { courseId })
                .execute();

            return res.status(200).json({
                message: 'Course updated successfully',
                status: true,
                data: enhancedCourse,
            });
        } catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                error: error.message,
                status: false,
            });
        }
    }

    public async addFromGlobalToOrganisation(req: CustomRequest, res: Response): Promise<Response> {
        try {
            const { course_id, organisation_id } = req.body;

            const courseRepository = AppDataSource.getRepository(Course);
            const course = await courseRepository.findOne({ where: { course_id } });
            if (!course) {
                return res.status(404).json({ message: 'Course not found', status: false });
            }

            if (course.organisation_id) {
                return res.status(400).json({
                    message: 'Only global courses can be added',
                    status: false
                });
            }

            const existing = await courseRepository.findOne({ where: { organisation_id, parent_course_id: course_id } });
            if (existing) {
                return res.status(400).json({
                    message: 'Course already added to organisation',
                    status: false
                });
            }

            const { course_id: _, created_at, updated_at, ...courseData } = course;
            const newCourse = courseRepository.create({
                ...courseData,
                organisation_id,
                parent_course_id: course.course_id
            });
            await courseRepository.save(newCourse);

            return res.status(200).json({ message: 'Course added to organisation successfully', status: true });
        } catch (error) {
            console.log(error);
            return res.status(500).json({
                message: 'Internal Server Error',
                error: error.message,
                status: false
            });
        }
    };
    public async courseEnrollment(req: CustomRequest, res: Response): Promise<Response> {
        try {
            const { learner_id, course_id, trainer_id, IQA_id, LIQA_id, EQA_id, employer_id, start_date, end_date, is_main_course } = req.body

            const learnerRepository = AppDataSource.getRepository(Learner);
            const courseRepository = AppDataSource.getRepository(Course);
            const userCourseRepository = AppDataSource.getRepository(UserCourse);
            const samplingPlanRepository = AppDataSource.getRepository(SamplingPlan);
            if (!learner_id || !course_id || !trainer_id || !IQA_id || !LIQA_id || !EQA_id || !start_date || !end_date) {
                return res.status(400).json({
                    message: "Please pass all Field",
                    status: false
                })
            }

            const userCourse = await userCourseRepository.createQueryBuilder('user_course')
                .leftJoinAndSelect('user_course.learner_id', 'learner')
                .where('user_course.course->>\'course_id\' = :course_id', { course_id })
                .andWhere('learner.learner_id = :learner_id', { learner_id })
                .getOne();

            if (userCourse) {
                return res.status(400).json({
                    message: "course already assigned",
                    status: false
                })
            }

            const course = await courseRepository.findOne({ where: { course_id } });
            const learner = await learnerRepository.findOne({ where: { learner_id }, relations: ['user_id'] });
            if (!course || !learner) {
                return res.status(404).json({ message: 'course or learner not found', status: false });
            }

            if (course.organisation_id != null && learner.organisation_id !== course.organisation_id) {
                return res.status(400).json({
                    message: 'Learner and course must belong to the same organisation',
                    status: false,
                });
            }
            if (req.user && course.organisation_id != null && !(await canAccessOrganisation(req.user, course.organisation_id, getScopeContext(req)))) {
                return res.status(403).json({ message: 'You do not have access to assign this course', status: false });
            }

            // if learner has one main course, then return error to select other course
            if (is_main_course === true) {
                const mainCourse = await userCourseRepository.findOne({ where: { learner_id, is_main_course: true } });
                if (mainCourse) {
                    return res.status(400).json({ message: 'learner has one main course', status: false });
                }
            }

            delete course.created_at, course.updated_at
            const courseData = {
                ...course,
                units: course.units?.map((unit: any) => {
                    if (unit.learning_outcomes) {
                        return {
                            ...unit,
                            completed: false,
                            learning_outcomes: unit.learning_outcomes.map((lo: LearningOutcome) => ({
                                ...lo,
                                completed: false,
                                assessment_criteria: lo.assessment_criteria.map((ac: AssessmentCriterion) => ({
                                    ...ac,
                                    completed: false
                                }))
                            }))
                        };
                    } else {
                        return {
                            ...unit,
                            completed: false
                        };
                    }
                })
            }

            // // Apply learner-specific unit filtering if learner has chosen units previously
            // const learnerUnitRepository = AppDataSource.getRepository(LearnerUnit);
            // const existingLearnerUnits = await learnerUnitRepository.find({ where: { learner_id: { learner_id }, course: { course_id } } });
            // if (existingLearnerUnits && existingLearnerUnits.length) {
            //     const activeSet = new Set(existingLearnerUnits.filter(r => r.active).map(r => String(r.unit_id)));
            //     courseData.units = (courseData.units || []).filter((u: any) => activeSet.has(String(u.id)) || activeSet.has(String(u.unit_ref)));
            // }

            const orgIdForLicence = Number(learner.organisation_id);
            const usedBeforeChange = await countLicenceEligibleLearners(orgIdForLicence);
            await userCourseRepository.save(userCourseRepository.create({ learner_id, trainer_id, IQA_id, LIQA_id, EQA_id, employer_id, course: courseData, start_date, end_date, is_main_course }))
            await notifyMasterAdminsIfLicenceExceeded(orgIdForLicence, usedBeforeChange);
            if (IQA_id) {
                const existingPlan = await samplingPlanRepository
                    .createQueryBuilder("plan")
                    .where("plan.course = :course_id", { course_id })
                    .andWhere("plan.iqa = :iqa_id", { iqa_id: IQA_id })
                    .getOne();

                if (!existingPlan) {
                    const totalLearners = await userCourseRepository
                        .createQueryBuilder("uc")
                        .where("uc.course ->> 'course_id' = :course_id", { course_id })
                        .getCount();

                    const newPlan = samplingPlanRepository.create({
                        course,
                        planName: course.course_name,
                        iqa: { user_id: IQA_id },
                        totalLearners,
                        totalSampled: 0,
                        status: "Pending",
                    });

                    await samplingPlanRepository.save(newPlan);
                }
            }
            const userRepository = AppDataSource.getRepository(User);
            const admin = await userRepository.findOne({ where: { user_id: req.user.user_id } });
            const data = {
                data: {
                    title: "Course Allocation",
                    message: `${admin.first_name + " " + admin.last_name} assigned you a ${course.course_name} course.`,
                    type: NotificationType.Allocation
                },
                domain: SocketDomain.CourseAllocation
            }
            SendNotification(learner.user_id.user_id, data);

            [{ id: trainer_id, role: UserRole.Trainer }, { id: IQA_id, role: UserRole.IQA }, { id: LIQA_id, role: UserRole.LIQA }, { id: EQA_id, role: UserRole.EQA }].forEach(item => {
                const data = {
                    data: {
                        title: "Course Allocation",
                        message: `${admin.first_name + " " + admin.last_name} assigned you a ${course.course_name} course ${item.role} to ${learner?.user_name} `,
                        type: NotificationType.Allocation,
                        role: item.role,
                        id: item.id
                    },
                    domain: SocketDomain.CourseAllocation
                }
                SendNotification(item.id, data)
            });
            res.status(200).json({ message: 'Learner assigned to course successfully', status: true });

        } catch (error) {
            console.log(error);
            return res.status(500).json({
                message: 'Internal Server Error',
                error: error.message,
                status: false,
            });
        }
    };

    public async getCourse(req: CustomRequest, res: Response): Promise<Response> {
        try {
            const course_id = parseInt(req.params.id);

            const courseRepository = AppDataSource.getRepository(Course);

            const course = await courseRepository.findOne({ where: { course_id } });

            if (!course) {
                return res.status(404).json({ message: 'Course not found', status: false });
            }

            if (req.user && course.organisation_id != null && !(await canAccessOrganisation(req.user, course.organisation_id, getScopeContext(req)))) {
                return res.status(403).json({ message: 'You do not have access to this course', status: false });
            }
            const enhancedCourse = enhanceCourseData(course);
            const scopeContext = getScopeContext(req);
            const organisationId =
                req.query.organisation_id != null && req.query.organisation_id !== ''
                    ? Number(req.query.organisation_id)
                    : scopeContext?.organisationId ?? course.organisation_id ?? null;
            const is_excluded = organisationId
                ? await getOrganisationCourseExclusion(organisationId, course.course_id)
                : false;

            let assignedStandardsDetails: any[] = [];
            const assignedIds: number[] = Array.isArray(course.assigned_standards)
                ? course.assigned_standards.map((id: any) => Number(id)).filter(Boolean)
                : [];

            if (assignedIds.length > 0) {
                assignedStandardsDetails = await courseRepository.findBy({
                    course_id: In(assignedIds),
                });
            }

            return res.status(200).json({
                message: 'Course fetched successfully',
                data: {
                    ...enhancedCourse,
                    assigned_standards_details: assignedStandardsDetails,
                    is_excluded
                },
                status: true,
            });
        } catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                error: error.message,
                status: false,
            });
        }
    }

    public async getAllCourse(req: CustomRequest, res: Response): Promise<Response> {
        try {
            const courseRepository = AppDataSource.getRepository(Course);

            // Direct organisation scope: course.organisation_id in user scope (no join-based visibility)
            // scope filter 
            const scope = String(req.query.scope || '').toLowerCase();

            const qb = courseRepository.createQueryBuilder("course");
            if (scope === 'global') {
                qb.andWhere('course.organisation_id IS NULL');
            } else if (scope === 'organisation') {
                qb.andWhere('course.organisation_id IS NOT NULL');
            }

            if (req.user) {
                const scopeContext = getScopeContext(req);
                const role = resolveUserRole(req.user);
                const accessibleOrgIds = await getAccessibleOrganisationIds(req.user, scopeContext);

                if (!(role === UserRole.MasterAdmin && !scopeContext?.organisationId)) {
                    if (accessibleOrgIds == null) {
                        qb.andWhere('course.organisation_id IS NULL');
                    } else if (accessibleOrgIds.length === 0) {
                        qb.andWhere('course.organisation_id IS NULL');
                    } else {
                        qb.andWhere('(course.organisation_id IS NULL OR course.organisation_id IN (:...orgIds))', {
                            orgIds: accessibleOrgIds,
                        });
                    }
                }
            }

            if (req.query.keyword) {
                qb.andWhere(
                    "(course.course_name ILIKE :keyword OR course.course_code ILIKE :keyword OR CAST(course.level AS TEXT) ILIKE :keyword)",
                    { keyword: `%${req.query.keyword}%` }
                );
            }

            if (req.query.status !== undefined) {
                const status = String(req.query.status).toLowerCase() === 'true';

                qb.andWhere("course.active = :status", {
                    status,
                });
            }

            if (req.query.core_type) {
                qb.andWhere("course.course_core_type = :core_type", { core_type: req.query.core_type });
            }

            const [courses, count] = await qb
                .orderBy('LOWER(course.course_name)', 'ASC')
                .addOrderBy('course.course_id', 'ASC')
                .skip(Number(req.pagination.skip))
                .take(Number(req.pagination.limit))
                .getManyAndCount();

            const scopeContext = getScopeContext(req);
            const organisationIdForExclusion =
                req.query.organisation_id != null && req.query.organisation_id !== ''
                    ? Number(req.query.organisation_id)
                    : scopeContext?.organisationId ?? null;
            const exclusionMap =
                organisationIdForExclusion && courses.length
                    ? await getOrganisationCourseExclusionMap(
                        organisationIdForExclusion,
                        courses.map((c) => c.course_id)
                    )
                    : new Map<number, boolean>();

            // enhance + add assigned_standards_details for Gateway
            const enhancedCourses = await Promise.all(
                courses.map(async (course) => {
                    const enhancedCourse = enhanceCourseData(course);

                    let assignedStandardsDetails: any[] = [];

                    if (course.course_core_type === 'Gateway' && Array.isArray(course.assigned_standards)) {
                        const assignedIds = course.assigned_standards.map((id: any) => Number(id)).filter(Boolean);

                        if (assignedIds.length > 0) {
                            assignedStandardsDetails = await courseRepository.findBy({
                                course_id: In(assignedIds),
                            });
                        }
                    }

                    return {
                        ...enhancedCourse,
                        assigned_standards_details: assignedStandardsDetails,
                        is_excluded: exclusionMap.get(course.course_id) ?? false,
                    };
                })
            );

            return res.status(200).json({
                message: "Course fetched successfully",
                status: true,
                data: enhancedCourses,
                ...(req.query.meta === "true" && {
                    meta_data: {
                        page: req.pagination.page,
                        items: count,
                        page_size: req.pagination.limit,
                        pages: Math.ceil(count / req.pagination.limit)
                    }
                })
            })
        } catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                error: error.message,
                status: false,
            });
        }
    }

    public async getCourseList(req: CustomRequest, res: Response): Promise<Response> {
        try {
            const courseRepository = AppDataSource.getRepository(Course);

            const qb = courseRepository
                .createQueryBuilder("course")
                .select([
                    "course.course_id",
                    "course.course_code",
                    "course.course_name",
                ]);

            // Scope filter
            const scope = String(req.query.scope || '').toLowerCase();

            if (scope === 'global') {
                qb.andWhere('course.organisation_id IS NULL');
            } else if (scope === 'organisation') {
                qb.andWhere('course.organisation_id IS NOT NULL');
            }

            // Organisation access restriction
            if (req.user) {
                const scopeContext = getScopeContext(req);
                const role = resolveUserRole(req.user);
                const accessibleOrgIds = await getAccessibleOrganisationIds(
                    req.user,
                    scopeContext
                );

                if (!(role === UserRole.MasterAdmin && !scopeContext?.organisationId)) {
                    if (!accessibleOrgIds || accessibleOrgIds.length === 0) {
                        qb.andWhere('course.organisation_id IS NULL');
                    } else {
                        qb.andWhere(
                            '(course.organisation_id IS NULL OR course.organisation_id IN (:...orgIds))',
                            { orgIds: accessibleOrgIds }
                        );
                    }
                }
            }

            // Optional filters
            if (req.query.keyword) {
                qb.andWhere('course.course_name ILIKE :keyword', {
                    keyword: `%${req.query.keyword}%`,
                });
            }

            if (req.query.status !== undefined) {
                qb.andWhere('course.active = :status', {
                    status: String(req.query.status).toLowerCase() === 'true',
                });
            }

            if (req.query.core_type) {
                qb.andWhere('course.course_core_type = :core_type', {
                    core_type: req.query.core_type,
                });
            }

            const courses = await qb
                .orderBy('course.course_id', 'ASC')
                .getMany();

            return res.status(200).json({
                message: 'Course list fetched successfully',
                status: true,
                data: courses,
            });

        } catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                error: error.message,
                status: false,
            });
        }
    }
    
    public async upsertCourseExclusion(req: CustomRequest, res: Response): Promise<Response> {
        try {
            const { organisation_id, course_id, is_excluded } = req.body;

            if (!organisation_id || !course_id || typeof is_excluded !== 'boolean') {
                return res.status(400).json({
                    message: 'organisation_id, course_id and is_excluded(boolean) are required',
                    status: false,
                });
            }

            const orgId = Number(organisation_id);
            if (req.user && !(await canAccessOrganisation(req.user, orgId, getScopeContext(req)))) {
                return res.status(403).json({
                    message: 'You do not have access to this organisation',
                    status: false,
                });
            }

            const courseRepository = AppDataSource.getRepository(Course);
            const courseExists = await courseRepository.findOne({ where: { course_id: Number(course_id) } });
            if (!courseExists) {
                return res.status(404).json({ message: 'Course not found', status: false });
            }

            const repo = AppDataSource.getRepository(OrganisationCourseExclusion);
            let exclusion = await repo.findOne({
                where: {
                    organisation_id: orgId,
                    course_id: Number(course_id),
                },
            });

            if (!exclusion) {
                exclusion = repo.create({
                    organisation_id: orgId,
                    course_id: Number(course_id),
                    is_excluded,
                });
            } else {
                exclusion.is_excluded = is_excluded;
            }

            const saved = await repo.save(exclusion);

            return res.status(200).json({
                message: 'Course exclusion saved successfully',
                status: true,
                data: saved,
            });
        } catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                error: error.message,
                status: false,
            });
        }
    }

    public async getCourseExclusions(req: CustomRequest, res: Response): Promise<Response> {
        try {
            const organisation_id = Number(req.query.organisation_id);
            const course_id = req.query.course_id ? Number(req.query.course_id) : undefined;

            if (!organisation_id) {
                return res.status(400).json({
                    message: 'organisation_id is required',
                    status: false,
                });
            }

            if (req.user && !(await canAccessOrganisation(req.user, organisation_id, getScopeContext(req)))) {
                return res.status(403).json({
                    message: 'You do not have access to this organisation',
                    status: false,
                });
            }

            const repo = AppDataSource.getRepository(OrganisationCourseExclusion);
            const where: any = { organisation_id };
            if (course_id) where.course_id = course_id;

            const exclusions = await repo.find({
                where,
                relations: ['course'],
                order: { course_id: 'ASC' },
            });

            const data = exclusions.map((item) => ({
                id: item.id,
                organisation_id: item.organisation_id,
                course_id: item.course_id,
                is_excluded: item.is_excluded,
                course_name: item.course?.course_name || null,
            }));

            return res.status(200).json({
                message: 'Course exclusions retrieved successfully',
                status: true,
                data,
            });
        } catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                error: error.message,
                status: false,
            });
        }
    }

    public async deleteCourseExclusion(req: CustomRequest, res: Response): Promise<Response> {
        try {
            const organisation_id = Number(req.query.organisation_id);
            const course_id = Number(req.query.course_id);

            if (!organisation_id || !course_id) {
                return res.status(400).json({
                    message: 'organisation_id and course_id are required',
                    status: false,
                });
            }

            if (req.user && !(await canAccessOrganisation(req.user, organisation_id, getScopeContext(req)))) {
                return res.status(403).json({
                    message: 'You do not have access to this organisation',
                    status: false,
                });
            }

            const repo = AppDataSource.getRepository(OrganisationCourseExclusion);
            const result = await repo.delete({ organisation_id, course_id });

            return res.status(200).json({
                message: 'Course exclusion removed',
                status: true,
                data: { affected: result.affected ?? 0 },
            });
        } catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                error: error.message,
                status: false,
            });
        }
    }

    public async deleteUserCourse(req: CustomRequest, res: Response): Promise<Response> {
        try {
            let user_course_id = parseInt(req.params.id, 10);
            const learnerIdFromQuery = req.query.learner_id ? parseInt(req.query.learner_id as string, 10) : NaN;
            const courseIdFromQuery = req.query.course_id ? parseInt(req.query.course_id as string, 10) : NaN;

            if (req.params.id && Number.isNaN(user_course_id)) {
                return res.status(400).json({
                    message: 'Invalid user course ID',
                    status: false,
                });
            }

            const userCourseRepository = AppDataSource.getRepository(UserCourse);
            let existing: UserCourse | null = null;

            if (!Number.isNaN(user_course_id)) {
                existing = await userCourseRepository.findOne({
                    where: { user_course_id },
                    relations: ['learner_id'],
                });
            }

            if (!existing && !Number.isNaN(learnerIdFromQuery) && !Number.isNaN(courseIdFromQuery)) {
                existing = await userCourseRepository
                    .createQueryBuilder('user_course')
                    .leftJoinAndSelect('user_course.learner_id', 'learner')
                    .where('learner.learner_id = :learnerId', { learnerId: learnerIdFromQuery })
                    .andWhere("user_course.course ->> 'course_id' = :courseId", { courseId: String(courseIdFromQuery) })
                    .getOne();
            }

            if (!existing) {
                return res.status(404).json({
                    message: 'User Course not found',
                    status: false,
                });
            }

            const organisationId = existing.learner_id?.organisation_id;
            if (
                req.user &&
                organisationId != null &&
                !(await canAccessOrganisation(req.user, Number(organisationId), getScopeContext(req)))
            ) {
                return res.status(403).json({
                    message: 'You do not have access to unassign this course',
                    status: false,
                });
            }

            const learnerId = existing.learner_id?.learner_id;
            const courseData = existing.course as any;
            const courseId = courseData?.course_id ? Number(courseData.course_id) : NaN;
            await AppDataSource.transaction(async (manager) => {
                if (!Number.isNaN(learnerId) && !Number.isNaN(courseId)) {
                    await cleanupRelatedLearnerCourseData(manager, learnerId, courseId);
                }

                await manager.getRepository(UserCourse).remove(existing);

            });
            return res.status(200).json({
                message: 'Course unassigned from learner successfully',
                status: true,
            });
        } catch (error: any) {
            return res.status(500).json({
                message: 'Internal Server Error',
                error: error.message,
                status: false,
            });
        }
    }

    public async getUserCourse(req: Request, res: Response): Promise<Response> {
        try {
            const { learner_id, course_id } = req.query as any;

            const userCourseRepository = AppDataSource.getRepository(UserCourse);

            const course = await userCourseRepository.createQueryBuilder('user_course')
                .where('user_course.learner_id = :learner_id', { learner_id })
                .andWhere('user_course.course ->> \'course_id\' = :course_id', { course_id })
                .getOne();

            if (!course) {
                return res.status(404).json({ message: 'User Course not found', status: false });
            }

            return res.status(200).json({
                message: "User Course get successfully",
                data: course,
                status: true
            });
        } catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                error: error.message,
                status: false,
            });
        }
    }

    // GET /api/v1/course/trainer/:trainer_id → get courses by trainer ID with risk ratings
    public async getCoursesByTrainer(req: CustomRequest, res: Response): Promise<Response> {
        try {
            const { trainer_id } = req.params;

            if (!trainer_id) {
                return res.status(400).json({
                    message: 'Trainer ID is required',
                    status: false,
                });
            }

            const userCourseRepository = AppDataSource.getRepository(UserCourse);
            const riskRatingRepository = AppDataSource.getRepository(RiskRating);
            const courseRepository = AppDataSource.getRepository(Course);

            // Get all courses where the trainer is assigned
            const userCourses = await userCourseRepository
                .createQueryBuilder('user_course')
                .where('user_course.trainer_id = :trainer_id', { trainer_id: parseInt(trainer_id) })
                .getMany();

            // Extract unique courses from the results
            const coursesMap = new Map();
            userCourses.forEach(userCourse => {
                const courseData = userCourse.course as any;
                if (courseData && courseData.course_id) {
                    if (coursesMap.has(courseData.course_id)) {
                        // Update existing course learner count
                        const existingCourse = coursesMap.get(courseData.course_id);
                        existingCourse.learner_count += 1;
                    } else {
                        // Add new course
                        coursesMap.set(courseData.course_id, {
                            course_id: courseData.course_id,
                            course_name: courseData.course_name,
                            course_code: courseData.course_code,
                            level: courseData.level,
                            total_credits: courseData.total_credits,
                            course_core_type: courseData.course_core_type,
                            learner_count: 1
                        });
                    }
                }
            });

            let courses = Array.from(coursesMap.values());

            // Get risk rating for this trainer
            const riskRating = await riskRatingRepository.findOne({
                where: { trainer: { user_id: parseInt(trainer_id) } },
                relations: ['trainer']
            });

            // Enhance courses with risk rating information
            const coursesWithRatings = courses.map(course => {
                let ratingInfo = {
                    overall_risk_level: '',
                    has_rating: false
                };

                // Check if this course has a risk rating
                if (riskRating && riskRating.courses) {
                    const courseRating = riskRating.courses.find((rc: any) => rc.course_id === course.course_id);
                    if (courseRating) {
                        ratingInfo = {
                            overall_risk_level: courseRating.overall_risk_level || '',
                            has_rating: true
                        };
                    }
                }

                return {
                    ...course,
                    risk_rating: ratingInfo
                };
            });

            // If trainer has no assigned courses but has risk ratings, include those courses too
            if (riskRating && riskRating.courses && courses.length === 0) {
                const ratedCourses = await Promise.all(
                    riskRating.courses.map(async (ratedCourse: any) => {
                        // Get full course details
                        const fullCourse = await courseRepository.findOne({
                            where: { course_id: ratedCourse.course_id }
                        });

                        if (fullCourse) {
                            return {
                                course_id: fullCourse.course_id,
                                course_name: fullCourse.course_name,
                                course_code: fullCourse.course_code,
                                level: fullCourse.level,
                                total_credits: fullCourse.total_credits,
                                course_core_type: fullCourse.course_core_type,
                                learner_count: 0, // No learners assigned yet
                                risk_rating: {
                                    overall_risk_level: ratedCourse.overall_risk_level || '',
                                    has_rating: true
                                }
                            };
                        }
                        return null;
                    })
                );

                coursesWithRatings.push(...ratedCourses.filter(course => course !== null));
            }

            return res.status(200).json({
                message: 'Courses with risk ratings retrieved successfully',
                status: true,
                data: {
                    trainer_id: parseInt(trainer_id),
                    total_courses: coursesWithRatings.length,
                    courses_with_ratings: coursesWithRatings.filter(c => c.risk_rating.has_rating).length,
                    courses_without_ratings: coursesWithRatings.filter(c => !c.risk_rating.has_rating).length,
                    risk_rating_info: {
                        id: riskRating?.id || null,
                        assessment_methods: riskRating?.assessment_methods || {},
                        high_percentage: riskRating?.high_percentage || null,
                        medium_percentage: riskRating?.medium_percentage || null,
                        low_percentage: riskRating?.low_percentage || null,
                        is_active: riskRating?.is_active || true,
                        created_at: riskRating?.created_at || null,
                        updated_at: riskRating?.updated_at || null
                    },
                    courses: coursesWithRatings
                }
            });

        } catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                error: error.message,
                status: false,
            });
        }
    }

    public async updateUserCourse(req: Request, res: Response): Promise<Response> {
        try {
            const user_course_id: number = parseInt(req.params.id);

            const userCourseRepository = AppDataSource.getRepository(UserCourse);
            const existingCourse = await userCourseRepository.findOne({ where: { user_course_id } });
            const existingCourseWithRelations = await userCourseRepository.findOne({
                where: { user_course_id },
                relations: ['learner_id', 'trainer_id', 'IQA_id', 'LIQA_id', 'EQA_id', 'employer_id'],
            });
            if (!existingCourse) {
                return res.status(404).json({
                    message: 'User Course not found',
                    status: false,
                });
            }

            const learnerId = existingCourseWithRelations.learner_id?.learner_id;

            if (req.body.is_main_course === true && learnerId) {
                const otherMainCourse = await userCourseRepository
                    .createQueryBuilder('uc')
                    .where('uc.learner_id = :learnerId', { learnerId })
                    .andWhere('uc.is_main_course = true')
                    .getOne();

                if (otherMainCourse && otherMainCourse.user_course_id !== user_course_id) {
                    return res.status(400).json({
                        message: 'Learner has one main course',
                        status: false,
                    });
                }
            }
            delete (req.body as any).bil_return_reminder_sent_at;
            if (req.body.bil_return_date !== undefined) {
                existingCourse.bil_return_reminder_sent_at = null;
            }
            const orgIdForLicence = Number(existingCourseWithRelations.learner_id?.organisation_id);
            const usedBeforeChange =
                Number.isFinite(orgIdForLicence) && orgIdForLicence > 0
                    ? await countLicenceEligibleLearners(orgIdForLicence)
                    : 0;
            userCourseRepository.merge(existingCourse, req.body);
            const updatedCourse = await userCourseRepository.save(existingCourse);
            if (Number.isFinite(orgIdForLicence) && orgIdForLicence > 0) {
                await notifyMasterAdminsIfLicenceExceeded(
                    orgIdForLicence,
                    usedBeforeChange
                );
            }

            return res.status(200).json({
                message: 'User Course updated successfully',
                status: true,
                data: updatedCourse,
            });
        } catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                error: error.message,
                status: false,
            });
        }
    }

    public async updateEqaLearners(req: CustomRequest, res: Response) {
        try {
            const { course_id, eqa_id, learner_ids, action } = req.body;

            if (!course_id || !eqa_id || !Array.isArray(learner_ids) || !learner_ids.length || !action) {
                return res.status(400).json({
                    status: false,
                    message: 'course_id, eqa_id, learner_ids and action are required'
                });
            }

            if (!['assign', 'unassign'].includes(action)) {
                return res.status(400).json({
                    status: false,
                    message: 'Invalid action'
                });
            }

            const userCourseRepo = AppDataSource.getRepository(UserCourse);

            if (action === 'assign') {
                await userCourseRepo
                    .createQueryBuilder()
                    .update(UserCourse)
                    .set({ EQA_id: eqa_id })
                    .where('learner_id IN (:...learner_ids)', { learner_ids })
                    .andWhere("course ->> 'course_id' = :course_id", { course_id })
                    .execute();
            }

            if (action === 'unassign') {
                await userCourseRepo
                    .createQueryBuilder()
                    .update(UserCourse)
                    .set({ EQA_id: null })
                    .where('learner_id IN (:...learner_ids)', { learner_ids })
                    .andWhere("course ->> 'course_id' = :course_id", { course_id })
                    .andWhere('EQA_id = :eqa_id', { eqa_id })
                    .execute();
            }

            return res.status(200).json({
                status: true,
                message: `Learners ${action === 'assign' ? 'assigned' : 'unassigned'} successfully`
            });

        } catch (err: any) {
            console.error(err);
            return res.status(500).json({
                message: 'Internal Server Error',
                error: err.message,
                status: false
            });
        }
    }

    public async getAssignedLearnersForEqa(req: CustomRequest, res: Response) {
        try {
            const eqa_id = Number(req.params.eqa_id);
            const { course_id, status } = req.query as any;

            const page = req.query.page ? Number(req.query.page) : null;
            const limit = req.query.limit ? Number(req.query.limit) : null;

            if (!eqa_id) {
                return res.status(400).json({
                    status: false,
                    message: 'eqa_id is required'
                });
            }

            const userCourseRepo = AppDataSource.getRepository(UserCourse);

            const qb = userCourseRepo
                .createQueryBuilder('uc')
                .leftJoinAndSelect('uc.learner_id', 'learner')
                .leftJoinAndSelect('learner.user_id', 'user')
                .leftJoinAndSelect('uc.trainer_id', 'trainer')
                .leftJoinAndSelect('uc.IQA_id', 'iqa')
                .where('uc."EQA_id" = :eqa_id', { eqa_id });

            // Course filter
            if (course_id) {
                qb.andWhere("uc.course ->> 'course_id' = :course_id", { course_id });
            }

            //Status filter
            if (status) {
                qb.andWhere('uc.course_status = :status', { status });
            }

            let rows;
            let items;

            if (page && limit) {
                const skip = (page - 1) * limit;

                [rows, items] = await qb
                    .skip(skip)
                    .take(limit)
                    .orderBy('uc.user_course_id', 'ASC')
                    .getManyAndCount();

            } else {
                rows = await qb
                    .orderBy('uc.user_course_id', 'ASC')
                    .getMany();

                items = rows.length;
            }

            return res.status(200).json({
                status: true,
                message: 'Assigned learners fetched successfully',
                data: rows,
                ...(page && limit && {
                    meta_data: {
                        page,
                        page_size: limit,
                        items,
                        pages: Math.ceil(items / limit)
                    }
                })
            });

        } catch (err: any) {
            console.error(err);
            return res.status(500).json({
                message: 'Internal Server Error',
                error: err.message,
                status: false
            });
        }
    }


    public async getUnassignedLearnersForEqa(req: CustomRequest, res: Response) {
        try {
            const eqa_id = Number(req.params.eqa_id);
            const course_id = String(req.query.course_id);

            if (!eqa_id || !course_id) {
                return res.status(400).json({
                    status: false,
                    message: 'eqa_id and course_id are required'
                });
            }

            const learnerRepo = AppDataSource.getRepository(Learner);

            const learners = await learnerRepo
                .createQueryBuilder('learner')
                .where(`
        EXISTS (
          SELECT 1
          FROM user_course uc
          WHERE uc.learner_id = learner.learner_id
            AND uc.course ->> 'course_id' = :course_id
            AND (uc."EQA_id" IS NULL OR uc."EQA_id" != :eqa_id)
        )
      `)
                .setParameters({ eqa_id, course_id })
                .getMany();

            return res.status(200).json({
                status: true,
                message: 'Unassigned learners fetched successfully',
                data: learners
            });

        } catch (err: any) {
            console.error(err);
            return res.status(500).json({
                message: 'Internal Server Error',
                error: err.message,
                status: false
            });
        }
    }


    public async submitGatewayAnswers(req: CustomRequest, res: Response) {
        try {
            const courseId = parseInt(req.params.courseId);
            const { learner_id, responses } = req.body;

            if (!learner_id || !Array.isArray(responses)) {
                return res.status(400).json({ message: 'Missing learner_id or responses', status: false });
            }

            const userCourseRepo = AppDataSource.getRepository(UserCourse);

            const userCourse = await userCourseRepo.createQueryBuilder('uc')
                .leftJoinAndSelect('uc.learner_id', 'learner')
                .where('uc.course->>\'course_id\' = :courseId', { courseId })
                .andWhere('learner.learner_id = :learner_id', { learner_id })
                .getOne();

            if (!userCourse) {
                return res.status(404).json({ message: 'UserCourse not found', status: false });
            }

            const courseJson: any = userCourse.course || {};
            courseJson.questions = courseJson.questions || [];

            const updatedQuestions = courseJson.questions.map((q: any) => {
                const resp = responses.find((r: any) => String(r.questionId) === String(q.id));
                if (!resp) return q;

                // Initialize files array
                let learner_files = q.learner_files || [];

                // Handle file additions
                if (Array.isArray(resp.files) && resp.files.length > 0) {
                    resp.files.forEach((file: any) => {
                        if (file?.url) {
                            learner_files.push({
                                url: file.url,
                                uploaded_at: file.uploaded_at || new Date().toISOString()
                            });
                        }
                    });
                }

                // Handle file deletions
                if (Array.isArray(resp.deleteFiles) && resp.deleteFiles.length > 0) {
                    learner_files = learner_files.filter(
                        (f: any) => !resp.deleteFiles.includes(f.url)
                    );
                }

                return {
                    ...q,
                    learner_answer: resp.answer ?? q.learner_answer ?? null,
                    learner_files,
                    answered_at: new Date().toISOString(),
                    assignmentIds: resp.assignmentIds || q.assignmentIds || []
                };
            });

            // Handle new questions
            responses.forEach((r: any) => {
                if (!updatedQuestions.find((uq: any) => String(uq.id) === String(r.questionId))) {
                    updatedQuestions.push({
                        id: r.questionId,
                        question: r.questionText || 'Custom',
                        type: r.type || 'text',
                        learner_answer: r.answer || null,
                        learner_files: (r.files || []).map((f: any) => ({
                            url: f.url,
                            uploaded_at: f.uploaded_at || new Date().toISOString()
                        })),
                        answered_at: new Date().toISOString()
                    });
                }
            });

            courseJson.questions = updatedQuestions;
            userCourse.course = courseJson;

            await userCourseRepo.save(userCourse);

            return res.status(200).json({ message: 'Responses submitted', status: true, data: userCourse });
        } catch (err) {
            console.error(err);
            return res.status(500).json({ message: 'Internal Server Error', error: err.message, status: false });
        }
    }

    public async reviewGatewayForUserCourse(req: CustomRequest, res: Response) {
        try {
            const userCourseId = parseInt(req.params.userCourseId);
            const { questionId, achieved } = req.body; // achieved: true/false

            if (!questionId) {
                return res.status(400).json({ message: 'questionId is required', status: false });
            }

            const userCourseRepo = AppDataSource.getRepository(UserCourse);
            const uc = await userCourseRepo.findOne({ where: { user_course_id: userCourseId } });

            if (!uc) {
                return res.status(404).json({ message: 'UserCourse not found', status: false });
            }

            const courseJson: any = uc.course || {};
            if (!Array.isArray(courseJson.questions)) courseJson.questions = [];

            //update specific question achieved status
            courseJson.questions = courseJson.questions.map((q: any) => {
                if (String(q.id) === String(questionId)) {
                    return {
                        ...q,
                        achieved: achieved === true,
                        achieved_at: achieved ? new Date().toISOString() : null
                    };
                }
                return q;
            });

            uc.course = courseJson;

            const saved = await userCourseRepo.save(uc);

            return res.status(200).json({
                message: 'Question achievement status updated successfully',
                status: true,
                data: saved
            });
        } catch (err) {
            console.error(err);
            return res.status(500).json({
                message: 'Internal Server Error',
                error: err.message,
                status: false
            });
        }
    }

}

export default CourseController;