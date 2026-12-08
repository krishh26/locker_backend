"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const Resource_entity_1 = require("../entity/Resource.entity");
const aws_1 = require("../util/aws");
const Course_entity_1 = require("../entity/Course.entity");
const UserCourse_entity_1 = require("../entity/UserCourse.entity");
const Learner_entity_1 = require("../entity/Learner.entity");
const organisationFilter_1 = require("../util/organisationFilter");
class ResourceController {
    async createResource(req, res) {
        try {
            const { name, description, size, hours, minute, job_type, resource_type, course_id } = req.body;
            if (!course_id || !name || !description || !size || !hours || !minute || !job_type || !resource_type) {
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
            const resourceRepository = data_source_1.AppDataSource.getRepository(Resource_entity_1.Resource);
            const courseRepository = data_source_1.AppDataSource.getRepository(Course_entity_1.Course);
            const userCourseRepository = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
            const courseQb = courseRepository.createQueryBuilder('course')
                .innerJoin(UserCourse_entity_1.UserCourse, 'uc', "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner_entity_1.Learner, 'learner', 'learner.learner_id = uc.learner_id')
                .where('course.course_id = :course_id', { course_id });
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(courseQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const course = await courseQb.getOne();
            if (!course) {
                return res.status(403).json({
                    message: 'Course not found or you do not have access',
                    status: false,
                });
            }
            const url = await (0, aws_1.uploadToS3)(req.file, "Resourse");
            const resource = resourceRepository.create({
                course_id: course,
                name,
                description,
                size,
                hours,
                minute,
                job_type,
                resource_type,
                url
            });
            const savedResource = await resourceRepository.save(resource);
            return res.status(200).json({
                message: 'Resource created successfully',
                status: true,
                data: savedResource,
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
    async getResources(req, res) {
        try {
            const { search, job_type } = req.query;
            const resourceRepository = data_source_1.AppDataSource.getRepository(Resource_entity_1.Resource);
            const query = resourceRepository.createQueryBuilder('resource')
                .innerJoin('resource.course_id', 'course')
                .innerJoin(UserCourse_entity_1.UserCourse, 'uc', "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner_entity_1.Learner, 'learner', 'learner.learner_id = uc.learner_id');
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(query, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            if (search) {
                query.andWhere('(resource.name ILIKE :search OR resource.description ILIKE :search)', { search: `%${search}%` });
            }
            if (job_type) {
                query.andWhere('resource.job_type = :job_type', { job_type });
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
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }
    async getResource(req, res) {
        try {
            const resourceId = parseInt(req.params.id);
            const resourceRepository = data_source_1.AppDataSource.getRepository(Resource_entity_1.Resource);
            const qb = resourceRepository.createQueryBuilder('resource')
                .innerJoin('resource.course_id', 'course')
                .innerJoin(UserCourse_entity_1.UserCourse, 'uc', "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner_entity_1.Learner, 'learner', 'learner.learner_id = uc.learner_id')
                .where('resource.resource_id = :resourceId', { resourceId });
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(qb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const resource = await qb.select('resource').getOne();
            if (!resource) {
                return res.status(404).json({
                    message: 'Resource not found',
                    status: false,
                });
            }
            return res.status(200).json({
                message: 'Resource fetched successfully',
                status: true,
                data: resource,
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
    async updateResource(req, res) {
        try {
            const resourceId = parseInt(req.params.id);
            const { course_id, name, description, size, hours, minute, job_type, resource_type } = req.body;
            if (!course_id && !name && !description && !size && !hours && !minute && !job_type && !resource_type && !req.file) {
                return res.status(400).json({
                    message: 'At least one field required',
                    status: false,
                });
            }
            const resourceRepository = data_source_1.AppDataSource.getRepository(Resource_entity_1.Resource);
            const courseRepository = data_source_1.AppDataSource.getRepository(Course_entity_1.Course);
            const resQb = resourceRepository.createQueryBuilder('resource')
                .innerJoinAndSelect('resource.course_id', 'course')
                .innerJoin(UserCourse_entity_1.UserCourse, 'uc', "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner_entity_1.Learner, 'learner', 'learner.learner_id = uc.learner_id')
                .where('resource.resource_id = :resourceId', { resourceId });
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(resQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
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
                    .innerJoin(UserCourse_entity_1.UserCourse, 'uc2', "uc2.course ->> 'course_id' = CAST(course.course_id AS text)")
                    .innerJoin(Learner_entity_1.Learner, 'learner2', 'learner2.learner_id = uc2.learner_id')
                    .where('course.course_id = :course_id', { course_id });
                if (req.user) {
                    await (0, organisationFilter_1.applyLearnerScope)(courseQb, req.user, 'learner2', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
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
                (0, aws_1.deleteFromS3)(resource.url);
                resource.url = await (0, aws_1.uploadToS3)(req.file, "Resourse");
            }
            resource.name = name || resource.name;
            resource.description = description || resource.description;
            resource.size = size || resource.size;
            resource.hours = hours || resource.hours;
            resource.minute = minute || resource.minute;
            resource.job_type = job_type || resource.job_type;
            resource.resource_type = resource_type || resource.resource_type;
            const updatedResource = await resourceRepository.save(resource);
            return res.status(200).json({
                message: 'Resource updated successfully',
                status: true,
                data: updatedResource,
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
    async deleteResource(req, res) {
        try {
            const resourceId = parseInt(req.params.id);
            const resourceRepository = data_source_1.AppDataSource.getRepository(Resource_entity_1.Resource);
            const resQb = resourceRepository.createQueryBuilder('resource')
                .innerJoin('resource.course_id', 'course')
                .innerJoin(UserCourse_entity_1.UserCourse, 'uc', "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner_entity_1.Learner, 'learner', 'learner.learner_id = uc.learner_id')
                .where('resource.resource_id = :resourceId', { resourceId });
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(resQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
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
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }
    async getCourseResources(req, res) {
        try {
            const { user_id, course_id, search, job_type } = req.query;
            const courseRepository = data_source_1.AppDataSource.getRepository(Course_entity_1.Course);
            const query = courseRepository
                .createQueryBuilder('course')
                .leftJoinAndSelect('course.resources', 'resources')
                .leftJoinAndSelect('resources.resourceStatus', 'resourceStatus', 'resourceStatus.user = :user_id', { user_id })
                .where('course.course_id = :course_id', { course_id });
            if (search) {
                query.andWhere('(resources.name ILIKE :search OR resources.description ILIKE :search)', { search: `%${search}%` });
            }
            if (job_type) {
                query.andWhere('resources.job_type = :job_type', { job_type });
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
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }
}
exports.default = ResourceController;
//# sourceMappingURL=ResourseController.js.map