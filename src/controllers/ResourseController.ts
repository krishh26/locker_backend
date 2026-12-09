import { Request, Response } from 'express';
import { AppDataSource } from '../data-source';
import { Resource } from '../entity/Resource.entity';
import { CustomRequest } from '../util/Interface/expressInterface';
import { deleteFromS3, uploadToS3 } from '../util/aws';
import { Course } from '../entity/Course.entity';
import { UserCourse } from '../entity/UserCourse.entity';
import { Learner } from '../entity/Learner.entity';
import { applyLearnerScope, getScopeContext, resolveUserRole } from '../util/organisationFilter';
import { UserRole } from '../util/constants';

const STAFF_RESOURCE_ROLES = new Set<string>([
    UserRole.Admin,
    UserRole.MasterAdmin,
    UserRole.OrganisationAdmin,
    UserRole.CentreAdmin,
    UserRole.Trainer,
    UserRole.IQA,
    UserRole.LIQA,
    UserRole.EQA,
    UserRole.AccountManager,
    UserRole.PhoenixTeam,
]);

function canViewStaffResources(user: any): boolean {
    const role = resolveUserRole(user);
    return Boolean(role && STAFF_RESOURCE_ROLES.has(role));
}

function normalizeAccessLevel(value: unknown): 'all' | 'staff' {
    return String(value || '').toLowerCase() === 'staff' ? 'staff' : 'all';
}

class ResourceController {
    public async createResource(req: CustomRequest, res: Response) {
        try {
            const { name, description, size, hours, minute, job_type, resource_type, course_id, access_level } = req.body;
            if (!course_id || !name || !description || !size || !job_type || !resource_type) {
                return res.status(400).json({
                    message: 'All fields are required',
                    status: false,
                });
            }
            if (!req.file) {
                return res.status(400).json({
                    message: "File Required",
                    status: false
                });
            }

            const resourceRepository = AppDataSource.getRepository(Resource);
            const courseRepository = AppDataSource.getRepository(Course);

            const courseQb = courseRepository.createQueryBuilder('course')
                .innerJoin(UserCourse, 'uc', "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner, 'learner', 'learner.learner_id = uc.learner_id')
                .where('course.course_id = :course_id', { course_id });
            if (req.user) {
                await applyLearnerScope(courseQb, req.user, 'learner', { scopeContext: getScopeContext(req) });
            }
            const course = await courseQb.getOne();
            if (!course) {
                return res.status(403).json({
                    message: 'Course not found or you do not have access',
                    status: false,
                });
            }

            const url = await uploadToS3(req.file, "Resourse")
            const resource = resourceRepository.create({
                course_id: course,
                name,
                description,
                size,
                hours: hours === undefined || hours === null || hours === '' ? 0 : Number(hours),
                minute: minute === undefined || minute === null || minute === '' ? 0 : Number(minute),
                job_type,
                resource_type,
                access_level: normalizeAccessLevel(access_level),
                url
            })

            const savedResource = await resourceRepository.save(resource);

            return res.status(200).json({
                message: 'Resource created successfully',
                status: true,
                data: savedResource,
            });
        } catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }

    public async getResources(req: CustomRequest, res: Response) {
        try {
            const { search, job_type } = req.query;
            const resourceRepository = AppDataSource.getRepository(Resource);

            const query = resourceRepository.createQueryBuilder('resource')
                .innerJoin('resource.course_id', 'course')
                .innerJoin(UserCourse, 'uc', "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner, 'learner', 'learner.learner_id = uc.learner_id');

            if (req.user) {
                await applyLearnerScope(query, req.user, 'learner', { scopeContext: getScopeContext(req) });
            }

            if (search) {
                query.andWhere(
                    '(resource.name ILIKE :search OR resource.description ILIKE :search)',
                    { search: `%${search}%` }
                );
            }

            if (job_type) {
                query.andWhere('resource.job_type = :job_type', { job_type });
            }

            if (req.user && !canViewStaffResources(req.user)) {
                query.andWhere("(resource.access_level IS NULL OR resource.access_level = 'all')");
            }

            // DISTINCT on all columns fails for json columns (e.g. resource.url): Postgres has no = for type json.
            const resources = await query
                .select('resource')
                .distinctOn(['resource.resource_id'])
                .orderBy('resource.resource_id', 'ASC')
                .getMany();

            return res.status(200).json({
                message: 'Resources fetched successfully',
                status: true,
                data: resources,
            });
        } catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }

    public async getResource(req: CustomRequest, res: Response) {
        try {
            const resourceId = parseInt(req.params.id);
            const resourceRepository = AppDataSource.getRepository(Resource);

            const qb = resourceRepository.createQueryBuilder('resource')
                .innerJoin('resource.course_id', 'course')
                .innerJoin(UserCourse, 'uc', "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner, 'learner', 'learner.learner_id = uc.learner_id')
                .where('resource.resource_id = :resourceId', { resourceId });

            if (req.user) {
                await applyLearnerScope(qb, req.user, 'learner', { scopeContext: getScopeContext(req) });
            }

            const resource = await qb.select('resource').getOne();

            if (!resource) {
                return res.status(404).json({
                    message: 'Resource not found',
                    status: false,
                });
            }

            if (resource.access_level === 'staff' && req.user && !canViewStaffResources(req.user)) {
                return res.status(403).json({
                    message: 'You do not have access to this resource',
                    status: false,
                });
            }

            return res.status(200).json({
                message: 'Resource fetched successfully',
                status: true,
                data: resource,
            });
        } catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }

    public async updateResource(req: CustomRequest, res: Response) {
        try {
            const resourceId = parseInt(req.params.id);
            const { course_id, name, description, size, hours, minute, job_type, resource_type, access_level } = req.body;
            if (!course_id && !name && !description && !size && hours === undefined && minute === undefined && !job_type && !resource_type && access_level === undefined && !req.file) {
                return res.status(400).json({
                    message: 'At least one field required',
                    status: false,
                });
            }

            const resourceRepository = AppDataSource.getRepository(Resource);
            const courseRepository = AppDataSource.getRepository(Course);

            const resQb = resourceRepository.createQueryBuilder('resource')
                .innerJoinAndSelect('resource.course_id', 'course')
                .innerJoin(UserCourse, 'uc', "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner, 'learner', 'learner.learner_id = uc.learner_id')
                .where('resource.resource_id = :resourceId', { resourceId });
            if (req.user) {
                await applyLearnerScope(resQb, req.user, 'learner', { scopeContext: getScopeContext(req) });
            }
            const resource = await resQb.getOne();

            if (!resource) {
                return res.status(403).json({
                    message: 'Resource not found or you do not have access',
                    status: false,
                });
            }

            if (course_id) {
                const courseQb = courseRepository.createQueryBuilder('course')
                    .innerJoin(UserCourse, 'uc2', "uc2.course ->> 'course_id' = CAST(course.course_id AS text)")
                    .innerJoin(Learner, 'learner2', 'learner2.learner_id = uc2.learner_id')
                    .where('course.course_id = :course_id', { course_id });
                if (req.user) {
                    await applyLearnerScope(courseQb, req.user, 'learner2', { scopeContext: getScopeContext(req) });
                }
                const course = await courseQb.getOne();
                if (!course) {
                    return res.status(403).json({
                        message: 'Course not found or you do not have access',
                        status: false,
                    });
                }
                resource.course_id = course;
            }

            if (req.file) {
                deleteFromS3(resource.url)
                resource.url = await uploadToS3(req.file, "Resourse")
            }

            resource.name = name || resource.name;
            resource.description = description || resource.description;
            resource.size = size || resource.size;
            if (hours !== undefined && hours !== null && hours !== '') {
                resource.hours = Number(hours);
            }
            if (minute !== undefined && minute !== null && minute !== '') {
                resource.minute = Number(minute);
            }
            resource.job_type = job_type || resource.job_type;
            resource.resource_type = resource_type || resource.resource_type;
            if (access_level !== undefined) {
                resource.access_level = normalizeAccessLevel(access_level);
            }

            const updatedResource = await resourceRepository.save(resource);

            return res.status(200).json({
                message: 'Resource updated successfully',
                status: true,
                data: updatedResource,
            });
        } catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }

    public async deleteResource(req: CustomRequest, res: Response) {
        try {
            const resourceId = parseInt(req.params.id);
            const resourceRepository = AppDataSource.getRepository(Resource);

            const resQb = resourceRepository.createQueryBuilder('resource')
                .innerJoin('resource.course_id', 'course')
                .innerJoin(UserCourse, 'uc', "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner, 'learner', 'learner.learner_id = uc.learner_id')
                .where('resource.resource_id = :resourceId', { resourceId });
            if (req.user) {
                await applyLearnerScope(resQb, req.user, 'learner', { scopeContext: getScopeContext(req) });
            }
            const resource = await resQb.getOne();

            if (!resource) {
                return res.status(403).json({
                    message: 'Resource not found or you do not have access',
                    status: false,
                });
            }

            await resourceRepository.remove(resource);

            return res.status(200).json({
                message: 'Resource deleted successfully',
                status: true,
            });
        } catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }

    public async getCourseResources(req: CustomRequest, res: Response) {
        try {
            const { user_id, course_id, search, job_type } = req.query;
            const courseRepository = AppDataSource.getRepository(Course);
            const query = courseRepository
                .createQueryBuilder('course')
                .leftJoinAndSelect('course.resources', 'resources')
                .leftJoinAndSelect('resources.resourceStatus', 'resourceStatus', 'resourceStatus.user = :user_id', { user_id })
                .where('course.course_id = :course_id', { course_id });

            if (search) {
                query.andWhere(
                    '(resources.name ILIKE :search OR resources.description ILIKE :search)',
                    { search: `%${search}%` }
                );
            }

            if (job_type) {
                query.andWhere('resources.job_type = :job_type', { job_type });
            }

            if (req.user && !canViewStaffResources(req.user)) {
                query.andWhere("(resources.access_level IS NULL OR resources.access_level = 'all')");
            }

            const course = await query.getOne();
            if (!course) {
                return res.status(404).json({
                    message: 'course not found',
                    status: false,
                });
            }

            const resources = course.resources.map(resource => ({
                ...resource,
                isAccessed: resource.resourceStatus.length > 0,
            }));

            return res.status(200).json({
                message: 'Resources retrieved successfully',
                status: true,
                data: resources,
            });
        } catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }

}

export default ResourceController;
