"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SupplementaryTrainingController = void 0;
const typeorm_1 = require("typeorm");
const data_source_1 = require("../data-source");
const SupplementaryTrainingResource_entity_1 = require("../entity/SupplementaryTrainingResource.entity");
const LearnerSupplementaryTrainingActivity_entity_1 = require("../entity/LearnerSupplementaryTrainingActivity.entity");
const Learner_entity_1 = require("../entity/Learner.entity");
const aws_1 = require("../util/aws");
const User_entity_1 = require("../entity/User.entity");
const organisationFilter_1 = require("../util/organisationFilter");
const constants_1 = require("../util/constants");
const getAuthUserId_1 = require("../util/getAuthUserId");
const csvExport_1 = require("../util/csvExport");
class SupplementaryTrainingController {
    // Admin: Add Resource
    async addResource(req, res) {
        try {
            let { resource_name, resourceType, description, url, organisation_id: bodyOrgId } = req.body;
            if (!resourceType) {
                return res.status(400).json({ message: 'resourceType is required', status: false });
            }
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const role = (0, organisationFilter_1.resolveUserRole)(req.user);
            let organisationId = bodyOrgId != null ? Number(bodyOrgId) : null;
            if (organisationId == null || isNaN(organisationId)) {
                const accessibleIds = req.user ? await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext) : null;
                if (role === constants_1.UserRole.MasterAdmin) {
                    organisationId = scopeContext?.organisationId ?? null;
                    if (organisationId == null) {
                        return res.status(400).json({
                            message: 'organisation_id is required (or set X-Organisation-Id for MasterAdmin)',
                            status: false,
                        });
                    }
                }
                else if (accessibleIds != null && accessibleIds.length > 0) {
                    organisationId = accessibleIds[0];
                }
            }
            if (organisationId != null && req.user && !(await (0, organisationFilter_1.canAccessOrganisation)(req.user, organisationId, scopeContext))) {
                return res.status(403).json({ message: 'You do not have access to this organisation', status: false });
            }
            const repo = data_source_1.AppDataSource.getRepository(SupplementaryTrainingResource_entity_1.SupplementaryTrainingResource);
            let location;
            if (resourceType === SupplementaryTrainingResource_entity_1.SupplementaryTrainingResourceType.FILE) {
                if (!req.file) {
                    return res.status(400).json({ message: 'file is required for FILE resourceType', status: false });
                }
                const uploaded = await (0, aws_1.uploadToS3)(req.file, 'SupplementaryTrainingResources');
                location = uploaded.url;
                resource_name = req.file.originalname;
            }
            else if (resourceType === SupplementaryTrainingResource_entity_1.SupplementaryTrainingResourceType.URL) {
                if (!url) {
                    return res.status(400).json({ message: 'url is required for URL resourceType', status: false });
                }
                location = url;
                const trimmed = typeof resource_name === 'string' ? resource_name.trim() : resource_name;
                resource_name = trimmed || url;
            }
            else {
                return res.status(400).json({ message: 'Invalid resourceType', status: false });
            }
            const actorId = (0, getAuthUserId_1.getAuthUserId)(req.user);
            if (actorId == null) {
                return res.status(401).json({ message: 'Unauthorized', status: false });
            }
            const entity = repo.create({
                resourceType,
                location,
                description: description || null,
                isActive: true,
                createdBy: String(actorId),
                updatedBy: null,
                resource_name: resource_name || null,
                organisation_id: organisationId,
            });
            const saved = await repo.save(entity);
            return res.status(201).json({ message: 'Supplementary training resource created', status: true, data: saved });
        }
        catch (error) {
            return res.status(500).json({ message: 'Internal Server Error', status: false, error: error.message });
        }
    }
    // Admin: Update Resource
    async updateResource(req, res) {
        try {
            const id = parseInt(req.params.id);
            const { description, resourceType, url, isActive } = req.body;
            const repo = data_source_1.AppDataSource.getRepository(SupplementaryTrainingResource_entity_1.SupplementaryTrainingResource);
            const qb = repo.createQueryBuilder('r').where('r.id = :id', { id });
            if (req.user) {
                await (0, organisationFilter_1.applyScope)(qb, req.user, 'r', { organisationOnly: true, scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const existing = await qb.getOne();
            if (!existing)
                return res.status(404).json({ message: 'Resource not found', status: false });
            let location = existing.location;
            if (resourceType) {
                if (resourceType === SupplementaryTrainingResource_entity_1.SupplementaryTrainingResourceType.FILE) {
                    if (req.file) {
                        const uploaded = await (0, aws_1.uploadToS3)(req.file, 'SupplementaryTrainingResources');
                        location = uploaded.url;
                    }
                    else if (url) {
                        location = url; // if client passed an existing file URL
                    }
                }
                else if (resourceType === SupplementaryTrainingResource_entity_1.SupplementaryTrainingResourceType.URL) {
                    if (!url)
                        return res.status(400).json({ message: 'url required for URL type', status: false });
                    location = url;
                }
            }
            else if (url) {
                location = url;
            }
            const parsedIsActive = typeof isActive === 'string' ? isActive.toLowerCase() === 'true' : (typeof isActive === 'boolean' ? isActive : existing.isActive);
            const actorId = (0, getAuthUserId_1.getAuthUserId)(req.user);
            if (actorId == null) {
                return res.status(401).json({ message: 'Unauthorized', status: false });
            }
            repo.merge(existing, {
                description: description ?? existing.description,
                resourceType: resourceType ?? existing.resourceType,
                isActive: parsedIsActive,
                location,
                updatedBy: String(actorId)
            });
            const saved = await repo.save(existing);
            return res.status(200).json({ message: 'Supplementary training resource updated', status: true, data: saved });
        }
        catch (error) {
            return res.status(500).json({ message: 'Internal Server Error', status: false, error: error.message });
        }
    }
    // Admin: Get All Resources (with search and toggle field exposure)
    async getAllAdmin(req, res) {
        try {
            const { search } = req.query;
            const repo = data_source_1.AppDataSource.getRepository(SupplementaryTrainingResource_entity_1.SupplementaryTrainingResource);
            const qb = repo.createQueryBuilder('r')
                .leftJoin(User_entity_1.User, 'u', 'u.user_id = CAST(r.createdBy AS INT)')
                .addSelect(['u.first_name', 'u.last_name'])
                .leftJoin(LearnerSupplementaryTrainingActivity_entity_1.LearnerSupplementaryTrainingActivity, 'lra', 'lra.resource_id = r.id')
                .leftJoin(User_entity_1.User, 'lu', 'lu.user_id = lra.learner_id')
                .addSelect([
                'lra.id AS lra_id',
                'lra.feedback AS lra_feedback',
                'lra.lastOpenedDate AS lra_lastOpenedDate',
                'lu.user_id AS lu_id',
                'lu.first_name AS lu_first_name',
                'lu.last_name AS lu_last_name',
                'lu.user_name AS lu_user_name'
            ]);
            if (req.user) {
                await (0, organisationFilter_1.applyScope)(qb, req.user, 'r', { organisationOnly: true, scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            if (search) {
                qb.andWhere('r.location ILIKE :search', { search: `%${search}%` });
            }
            const raws = await qb.orderBy('r.createdAt', 'DESC').getRawMany();
            // Group feedbacks under each resource
            const grouped = {};
            raws.forEach(raw => {
                const resourceId = raw.r_id;
                if (!grouped[resourceId]) {
                    grouped[resourceId] = {
                        id: raw.r_id,
                        location: raw.r_location,
                        resource_name: raw.r_resource_name,
                        isActive: raw.r_isActive,
                        createdAt: raw.r_createdAt,
                        createdByName: `${raw.u_first_name || ''} ${raw.u_last_name || ''}`.trim() || null,
                        feedbacks: []
                    };
                }
                if (raw.lra_id) {
                    grouped[resourceId].feedbacks.push({
                        id: raw.lra_id,
                        feedback: raw.lra_feedback,
                        lastOpenedDate: raw.lra_lastOpenedDate,
                        learner: {
                            id: raw.lu_id,
                            first_name: raw.lu_first_name,
                            last_name: raw.lu_last_name,
                            user_name: raw.lu_user_name
                        }
                    });
                }
            });
            const result = Object.values(grouped);
            return res.status(200).json({ message: 'OK', status: true, data: result });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message
            });
        }
    }
    // Admin: Export learner feedback rows as CSV (scoped; optional search)
    async exportFeedbacksCsv(req, res) {
        try {
            const { search } = req.query;
            const actRepo = data_source_1.AppDataSource.getRepository(LearnerSupplementaryTrainingActivity_entity_1.LearnerSupplementaryTrainingActivity);
            const qb = actRepo
                .createQueryBuilder('lra')
                .innerJoinAndSelect('lra.resource', 'r')
                .leftJoinAndSelect('lra.learner', 'lu')
                .where('lra.feedback IS NOT NULL')
                .andWhere("TRIM(COALESCE(lra.feedback, '')) <> ''");
            if (req.user) {
                await (0, organisationFilter_1.applyScope)(qb, req.user, 'r', { organisationOnly: true, scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            if (search) {
                qb.andWhere(new typeorm_1.Brackets((sub) => {
                    sub
                        .where('r.location ILIKE :search', { search: `%${search}%` })
                        .orWhere('r.resource_name ILIKE :search', { search: `%${search}%` });
                }));
            }
            const activities = await qb.orderBy('r.id', 'ASC').addOrderBy('lra.id', 'ASC').getMany();
            if (activities.length === 0) {
                return res.status(404).json({ message: 'No feedback data to export', status: false });
            }
            const header = [
                'Resource ID',
                'Resource Name',
                'Resource Type',
                'Location',
                'Description',
                'Learner User ID',
                'Learner Name',
                'Username',
                'Feedback',
                'Last Opened (UTC)',
                'Resource Created (UTC)',
            ];
            const rows = [header];
            for (const a of activities) {
                const r = a.resource;
                const u = a.learner;
                const learnerName = u
                    ? `${u.first_name || ''} ${u.last_name || ''}`.trim()
                    : '';
                rows.push([
                    String(r.id),
                    r.resource_name ?? '',
                    r.resourceType,
                    r.location,
                    r.description ?? '',
                    u?.user_id != null ? String(u.user_id) : '',
                    learnerName,
                    u?.user_name ?? '',
                    a.feedback ?? '',
                    a.lastOpenedDate ? new Date(a.lastOpenedDate).toISOString() : '',
                    r.createdAt ? new Date(r.createdAt).toISOString() : '',
                ]);
            }
            const csv = (0, csvExport_1.buildCsvWithBom)(rows);
            const dateStamp = new Date().toISOString().slice(0, 10);
            const filename = `supplementary-training-feedbacks-${dateStamp}.csv`;
            res.setHeader('Content-Type', 'text/csv; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`);
            return res.status(200).send(csv);
        }
        catch (error) {
            return res.status(500).json({ message: 'Internal Server Error', status: false, error: error.message });
        }
    }
    // Admin: Toggle activate/deactivate
    async toggleActive(req, res) {
        try {
            const id = parseInt(req.params.id);
            const repo = data_source_1.AppDataSource.getRepository(SupplementaryTrainingResource_entity_1.SupplementaryTrainingResource);
            const qb = repo.createQueryBuilder('r').where('r.id = :id', { id });
            if (req.user) {
                await (0, organisationFilter_1.applyScope)(qb, req.user, 'r', { organisationOnly: true, scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const resource = await qb.getOne();
            if (!resource)
                return res.status(404).json({ message: 'Resource not found', status: false });
            const actorId = (0, getAuthUserId_1.getAuthUserId)(req.user);
            if (actorId == null) {
                return res.status(401).json({ message: 'Unauthorized', status: false });
            }
            resource.isActive = !resource.isActive;
            resource.updatedBy = String(actorId);
            await repo.save(resource);
            return res.status(200).json({ message: 'Toggled', status: true, data: { id: resource.id, isActive: resource.isActive } });
        }
        catch (error) {
            return res.status(500).json({ message: 'Internal Server Error', status: false, error: error.message });
        }
    }
    // Admin: Delete resource (and related learner activity rows)
    async deleteResource(req, res) {
        try {
            const id = parseInt(req.params.id, 10);
            if (isNaN(id)) {
                return res.status(400).json({ message: 'Invalid id', status: false });
            }
            const repo = data_source_1.AppDataSource.getRepository(SupplementaryTrainingResource_entity_1.SupplementaryTrainingResource);
            const qb = repo.createQueryBuilder('r').where('r.id = :id', { id });
            if (req.user) {
                await (0, organisationFilter_1.applyScope)(qb, req.user, 'r', { organisationOnly: true, scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const existing = await qb.getOne();
            if (!existing) {
                return res.status(404).json({ message: 'Resource not found', status: false });
            }
            const actorId = (0, getAuthUserId_1.getAuthUserId)(req.user);
            if (actorId == null) {
                return res.status(401).json({ message: 'Unauthorized', status: false });
            }
            const actRepo = data_source_1.AppDataSource.getRepository(LearnerSupplementaryTrainingActivity_entity_1.LearnerSupplementaryTrainingActivity);
            await actRepo
                .createQueryBuilder()
                .delete()
                .from(LearnerSupplementaryTrainingActivity_entity_1.LearnerSupplementaryTrainingActivity)
                .where('resource_id = :id', { id })
                .execute();
            await repo.remove(existing);
            return res.status(200).json({ message: 'Resource deleted', status: true });
        }
        catch (error) {
            return res.status(500).json({ message: 'Internal Server Error', status: false, error: error.message });
        }
    }
    // Learner: Get all active resources with lastOpenedDate for this learner (scoped by learner's organisation)
    async getAllActiveForLearner(req, res) {
        try {
            const learnerId = (0, getAuthUserId_1.getAuthUserId)(req.user);
            if (learnerId == null) {
                return res.status(401).json({ message: 'Unauthorized', status: false });
            }
            const learnerRepo = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
            const learner = await learnerRepo
                .createQueryBuilder('l')
                .select(['l.learner_id', 'l.organisation_id'])
                .where('l.user_id = :uid', { uid: learnerId })
                .getOne();
            const repo = data_source_1.AppDataSource.getRepository(SupplementaryTrainingResource_entity_1.SupplementaryTrainingResource);
            const actRepo = data_source_1.AppDataSource.getRepository(LearnerSupplementaryTrainingActivity_entity_1.LearnerSupplementaryTrainingActivity);
            const resourcesQb = repo.createQueryBuilder('r')
                .where('r.isActive = :active', { active: true });
            if (learner?.organisation_id != null) {
                resourcesQb.andWhere('(r.organisation_id IS NULL OR r.organisation_id = :learnerOrgId)', { learnerOrgId: learner.organisation_id });
            }
            const resources = await resourcesQb.orderBy('r.createdAt', 'DESC').getMany();
            const activities = await actRepo.createQueryBuilder('a')
                .leftJoinAndSelect('a.resource', 'r')
                .where('a.learner_id = :learnerId', { learnerId })
                .getMany();
            const activityMap = new Map();
            activities.forEach(a => activityMap.set(a.resource.id, a));
            const data = resources.map(r => ({
                id: r.id,
                resource_name: r.resource_name,
                description: r.description,
                resourceType: r.resourceType,
                location: r.location,
                createdAt: r.createdAt,
                lastOpenedDate: activityMap.get(r.id)?.lastOpenedDate || null,
                feedback: activityMap.get(r.id)?.feedback || null
            }));
            return res.status(200).json({ message: 'OK', status: true, data });
        }
        catch (error) {
            return res.status(500).json({ message: 'Internal Server Error', status: false, error: error.message });
        }
    }
    // Learner: Track Resource Open
    async trackOpen(req, res) {
        try {
            const learnerId = (0, getAuthUserId_1.getAuthUserId)(req.user);
            if (learnerId == null) {
                return res.status(401).json({ message: 'Unauthorized', status: false });
            }
            const { resourceId } = req.body;
            if (!resourceId)
                return res.status(400).json({ message: 'resourceId required', status: false });
            const resourceRepo = data_source_1.AppDataSource.getRepository(SupplementaryTrainingResource_entity_1.SupplementaryTrainingResource);
            const actRepo = data_source_1.AppDataSource.getRepository(LearnerSupplementaryTrainingActivity_entity_1.LearnerSupplementaryTrainingActivity);
            const learnerRec = await data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner)
                .createQueryBuilder('l')
                .select(['l.organisation_id'])
                .where('l.user_id = :uid', { uid: learnerId })
                .getOne();
            const resource = await resourceRepo.findOne({ where: { id: Number(resourceId) } });
            if (!resource || !resource.isActive)
                return res.status(404).json({ message: 'Resource not found or inactive', status: false });
            if (resource.organisation_id != null && learnerRec?.organisation_id !== resource.organisation_id) {
                return res.status(403).json({ message: 'You do not have access to this resource', status: false });
            }
            let activity = await actRepo.findOne({ where: { learner: { user_id: learnerId }, resource: { id: resource.id } }, relations: ['learner', 'resource'] });
            if (!activity) {
                activity = actRepo.create({
                    learner: { user_id: learnerId },
                    resource,
                    lastOpenedDate: new Date()
                });
            }
            else {
                activity.lastOpenedDate = new Date();
            }
            await actRepo.save(activity);
            return res.status(200).json({ message: 'Tracked', status: true });
        }
        catch (error) {
            return res.status(500).json({ message: 'Internal Server Error', status: false, error: error.message });
        }
    }
    // Learner: Add Feedback
    async addFeedback(req, res) {
        try {
            const learnerId = (0, getAuthUserId_1.getAuthUserId)(req.user);
            if (learnerId == null) {
                return res.status(401).json({ message: 'Unauthorized', status: false });
            }
            const { resourceId, feedback } = req.body;
            if (!resourceId)
                return res.status(400).json({ message: 'resourceId required', status: false });
            const actRepo = data_source_1.AppDataSource.getRepository(LearnerSupplementaryTrainingActivity_entity_1.LearnerSupplementaryTrainingActivity);
            const resourceRepo = data_source_1.AppDataSource.getRepository(SupplementaryTrainingResource_entity_1.SupplementaryTrainingResource);
            const learnerRec = await data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner)
                .createQueryBuilder('l')
                .select(['l.organisation_id'])
                .where('l.user_id = :uid', { uid: learnerId })
                .getOne();
            const resource = await resourceRepo.findOne({ where: { id: Number(resourceId) } });
            if (!resource)
                return res.status(404).json({ message: 'Resource not found', status: false });
            if (resource.organisation_id != null && learnerRec?.organisation_id !== resource.organisation_id) {
                return res.status(403).json({ message: 'You do not have access to this resource', status: false });
            }
            let activity = await actRepo.findOne({ where: { learner: { user_id: learnerId }, resource: { id: Number(resourceId) } }, relations: ['learner', 'resource'] });
            if (!activity) {
                activity = actRepo.create({
                    learner: { user_id: learnerId },
                    resource: { id: Number(resourceId) },
                    feedback: feedback || null
                });
            }
            else {
                activity.feedback = feedback || null;
            }
            await actRepo.save(activity);
            return res.status(200).json({ message: 'Feedback saved', status: true });
        }
        catch (error) {
            return res.status(500).json({ message: 'Internal Server Error', status: false, error: error.message });
        }
    }
    // Learner: Get own feedback list
    async getOwnFeedback(req, res) {
        try {
            const learnerId = (0, getAuthUserId_1.getAuthUserId)(req.user);
            if (learnerId == null) {
                return res.status(401).json({ message: 'Unauthorized', status: false });
            }
            const actRepo = data_source_1.AppDataSource.getRepository(LearnerSupplementaryTrainingActivity_entity_1.LearnerSupplementaryTrainingActivity);
            const list = await actRepo.createQueryBuilder('a')
                .leftJoinAndSelect('a.resource', 'r')
                .where('a.learner_id = :learnerId', { learnerId })
                .getMany();
            const data = list.map(a => ({
                resourceId: a.resource.id,
                location: a.resource.location,
                feedback: a.feedback || null
            }));
            return res.status(200).json({ message: 'OK', status: true, data });
        }
        catch (error) {
            return res.status(500).json({ message: 'Internal Server Error', status: false, error: error.message });
        }
    }
}
exports.SupplementaryTrainingController = SupplementaryTrainingController;
exports.default = SupplementaryTrainingController;
//# sourceMappingURL=SupplementaryTrainingController.js.map