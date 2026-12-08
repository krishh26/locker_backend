"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const Resource_entity_1 = require("../entity/Resource.entity");
const User_entity_1 = require("../entity/User.entity");
const ResourceStatus_entity_1 = require("../entity/ResourceStatus.entity");
const aws_1 = require("../util/aws");
const UserCourse_entity_1 = require("../entity/UserCourse.entity");
const Learner_entity_1 = require("../entity/Learner.entity");
const organisationFilter_1 = require("../util/organisationFilter");
class ResourceStatusController {
    async getUnitResources(req, res) {
        try {
            // const unitId = parseInt(req.params.id);
            // const userId = req.user.user_id;
            // const unitRepository = AppDataSource.getRepository(Unit);
            // const unit = await unitRepository
            //     .createQueryBuilder('unit')
            //     .leftJoinAndSelect('unit.resources', 'resources')
            //     .leftJoinAndSelect('resources.resourceStatus', 'resourceStatus', 'resourceStatus.unit_id = :userId', { userId })
            //     .where('unit.unit_id = :unitId', { unitId })
            //     .getOne();
            // if (!unit) {
            //     return res.status(404).json({
            //         message: 'Unit not found',
            //         status: false,
            //     });
            // }
            // const resources = unit.resources.map(resource => ({
            //     ...resource,
            //     isAccessed: resource.resourceStatus.length > 0,
            // }));
            // return res.status(200).json({
            //     message: 'Resources retrieved successfully',
            //     status: true,
            //     data: resources,
            // });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }
    async addResourceStatus(req, res) {
        try {
            const { resource_id, user_id } = req.body;
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const ResourceRepository = data_source_1.AppDataSource.getRepository(Resource_entity_1.Resource);
            const resourceStatusRepository = data_source_1.AppDataSource.getRepository(ResourceStatus_entity_1.ResourceStatus);
            const user = await userRepository.findOne({ where: { user_id: parseInt(user_id) } });
            if (!user) {
                return res.status(404).json({ message: 'User not found', status: false });
            }
            const resourceQb = ResourceRepository.createQueryBuilder('resource')
                .innerJoin('resource.course_id', 'course')
                .innerJoin(UserCourse_entity_1.UserCourse, 'uc', "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner_entity_1.Learner, 'learner', 'learner.learner_id = uc.learner_id')
                .where('resource.resource_id = :resource_id', { resource_id });
            if (req.user)
                await (0, organisationFilter_1.applyLearnerScope)(resourceQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            const resource = await resourceQb.getOne();
            if (!resource) {
                return res.status(404).json({ message: 'Resource not found', status: false });
            }
            let resourceStatus = await resourceStatusRepository.findOne({
                relations: ['resource', 'user'],
                where: {
                    resource: { resource_id: Number(resource_id) },
                    user: { user_id },
                },
            });
            if (!resourceStatus) {
                resourceStatus = await resourceStatusRepository.create({ user, resource: resource, last_viewed: new Date() });
            }
            resourceStatus.user = user;
            resourceStatus.last_viewed = new Date();
            await resourceStatusRepository.save(resourceStatus);
            return res.status(200).json({ message: 'User added to ResourceStatus successfully', status: true });
        }
        catch (error) {
            return res.status(500).json({ message: 'Internal server error' });
        }
    }
    async updateResourceStatus(req, res) {
        try {
            const { resource_id, user_id, url } = req.body;
            if (!req.file) {
                return res.status(400).json({
                    message: "File Required",
                    status: false
                });
            }
            const resourceStatusRepository = data_source_1.AppDataSource.getRepository(ResourceStatus_entity_1.ResourceStatus);
            const ResourceRepository = data_source_1.AppDataSource.getRepository(Resource_entity_1.Resource);
            const resourceQb = ResourceRepository.createQueryBuilder('resource')
                .innerJoin('resource.course_id', 'course')
                .innerJoin(UserCourse_entity_1.UserCourse, 'uc', "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner_entity_1.Learner, 'learner', 'learner.learner_id = uc.learner_id')
                .where('resource.resource_id = :resource_id', { resource_id });
            if (req.user)
                await (0, organisationFilter_1.applyLearnerScope)(resourceQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            const resourceInScope = await resourceQb.getOne();
            if (!resourceInScope) {
                return res.status(404).json({ message: 'Resource not found', status: false });
            }
            let resourceStatus = await resourceStatusRepository.findOne({
                relations: ['resource', 'user'],
                where: {
                    resource: { resource_id: Number(resource_id) },
                    user: { user_id },
                },
            });
            resourceStatus.url = await (0, aws_1.uploadToS3)(req.file, "Resourse-user");
            await resourceStatusRepository.save(resourceStatus);
            return res.status(200).json({ message: 'ResourceStatus update successfully', status: true });
        }
        catch (error) {
            return res.status(500).json({ message: 'Internal server error' });
        }
    }
}
exports.default = ResourceStatusController;
//# sourceMappingURL=ResourseStatusController.js.map