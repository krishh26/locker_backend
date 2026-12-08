"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Innovation_entity_1 = require("../entity/Innovation.entity");
const data_source_1 = require("../data-source");
const User_entity_1 = require("../entity/User.entity");
const socket_1 = require("../socket/socket");
const constants_1 = require("../util/constants");
const notification_1 = require("../util/socket/notification");
const organisationFilter_1 = require("../util/organisationFilter");
class InnovationController {
    async createInnovation(req, res) {
        try {
            const innovationRepository = data_source_1.AppDataSource.getRepository(Innovation_entity_1.Innovation);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const { innovation_propose_by_id, topic, description } = req.body;
            const user = await userRepository.findOneBy({ user_id: innovation_propose_by_id });
            if (!user) {
                return res.status(404).json({
                    message: "User not found",
                    status: false
                });
            }
            const innovation = await innovationRepository.create({
                innovation_propose_by_id,
                topic,
                description
            });
            const savedInnovation = await innovationRepository.save(innovation);
            const adminUsers = await userRepository.createQueryBuilder('user')
                .where(':role = ANY(user.roles)', { role: 'Admin' })
                .getMany();
            const uniqueUserIdSet = new Set();
            adminUsers.forEach(element => {
                uniqueUserIdSet.add(element.user_id);
            });
            const userIds = Array.from(uniqueUserIdSet).filter(a => a);
            const data = {
                data: {
                    title: "Idea Submitted",
                    message: `${user.first_name + " " + user.last_name} Submitted new Idea ${savedInnovation.topic}`
                },
                domain: constants_1.SocketDomain.Notification
            };
            (0, notification_1.SendNotifications)(userIds, data);
            return res.status(200).json({
                message: "Innovation created successfully",
                status: true,
                data: savedInnovation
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
    async updateInnovation(req, res) {
        try {
            const innovationRepository = data_source_1.AppDataSource.getRepository(Innovation_entity_1.Innovation);
            const id = parseInt(req.params.id);
            const { topic, description, comment, status } = req.body;
            const qb = innovationRepository.createQueryBuilder('innovation')
                .leftJoin('innovation.innovation_propose_by_id', 'creator')
                .where('innovation.id = :id', { id });
            if (req.user && (0, organisationFilter_1.resolveUserRole)(req.user) !== constants_1.UserRole.MasterAdmin) {
                const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
                const role = (0, organisationFilter_1.resolveUserRole)(req.user);
                if (role === constants_1.UserRole.CentreAdmin) {
                    const centreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
                    if (centreIds === null || centreIds.length === 0)
                        return res.status(403).json({ message: "Innovation not found or you do not have access", status: false });
                    qb.innerJoin('creator.userCentres', 'uc').andWhere('uc.centre_id IN (:...centreIds)', { centreIds });
                }
                else {
                    const orgIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
                    if (orgIds === null || orgIds.length === 0)
                        return res.status(403).json({ message: "Innovation not found or you do not have access", status: false });
                    qb.innerJoin('creator.userOrganisations', 'uo').andWhere('uo.organisation_id IN (:...orgIds)', { orgIds });
                }
            }
            let innovation = await qb.getOne();
            if (!innovation) {
                return res.status(403).json({
                    message: "Innovation not found or you do not have access",
                    status: false
                });
            }
            innovation.topic = topic || innovation.topic;
            innovation.description = description || innovation.description;
            innovation.status = status || innovation.status;
            innovation = await innovationRepository.save(innovation);
            return res.status(200).json({
                message: "Innovation updated successfully",
                status: true,
                data: innovation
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
    async deleteInnovation(req, res) {
        try {
            const id = parseInt(req.params.id);
            const innovationRepository = data_source_1.AppDataSource.getRepository(Innovation_entity_1.Innovation);
            const qb = innovationRepository.createQueryBuilder('innovation')
                .leftJoin('innovation.innovation_propose_by_id', 'creator')
                .where('innovation.id = :id', { id });
            if (req.user && (0, organisationFilter_1.resolveUserRole)(req.user) !== constants_1.UserRole.MasterAdmin) {
                const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
                const role = (0, organisationFilter_1.resolveUserRole)(req.user);
                if (role === constants_1.UserRole.CentreAdmin) {
                    const centreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
                    if (centreIds === null || centreIds.length === 0)
                        return res.status(403).json({ message: 'Innovation not found or you do not have access', status: false });
                    qb.innerJoin('creator.userCentres', 'uc').andWhere('uc.centre_id IN (:...centreIds)', { centreIds });
                }
                else {
                    const orgIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
                    if (orgIds === null || orgIds.length === 0)
                        return res.status(403).json({ message: 'Innovation not found or you do not have access', status: false });
                    qb.innerJoin('creator.userOrganisations', 'uo').andWhere('uo.organisation_id IN (:...orgIds)', { orgIds });
                }
            }
            const innovation = await qb.getOne();
            if (!innovation) {
                return res.status(403).json({
                    message: 'Innovation not found or you do not have access',
                    status: false,
                });
            }
            await innovationRepository.remove(innovation);
            return res.status(200).json({
                message: 'Innovation deleted successfully',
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
    async getInnovations(req, res) {
        try {
            const innovationRepository = data_source_1.AppDataSource.getRepository(Innovation_entity_1.Innovation);
            const { status, user_id } = req.query;
            const qb = innovationRepository.createQueryBuilder('innovation')
                .leftJoinAndSelect('innovation.innovation_propose_by_id', "user_id")
                .select([
                'innovation.id',
                'innovation.topic',
                'innovation.description',
                'innovation.comment',
                'innovation.status',
                'innovation.created_at',
                'innovation.updated_at',
                'user_id.user_id',
                'user_id.user_name',
                'user_id.email',
                'user_id.avatar'
            ]);
            if (status) {
                qb.andWhere('innovation.status = :status', { status });
            }
            if (user_id) {
                qb.andWhere('user_id.user_id = :user_id', { user_id });
            }
            if (req.user && (0, organisationFilter_1.resolveUserRole)(req.user) !== constants_1.UserRole.MasterAdmin) {
                const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
                const role = (0, organisationFilter_1.resolveUserRole)(req.user);
                if (role === constants_1.UserRole.CentreAdmin) {
                    const centreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
                    if (centreIds === null || centreIds.length === 0)
                        qb.andWhere('1 = 0');
                    else
                        qb.innerJoin('user_id.userCentres', 'uc').andWhere('uc.centre_id IN (:...centreIds)', { centreIds });
                }
                else {
                    const orgIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
                    if (orgIds === null || orgIds.length === 0)
                        qb.andWhere('1 = 0');
                    else
                        qb.innerJoin('user_id.userOrganisations', 'uo').andWhere('uo.organisation_id IN (:...orgIds)', { orgIds });
                }
            }
            qb.skip(req.pagination.skip)
                .take(Number(req.pagination.limit))
                .orderBy('innovation.created_at', 'DESC');
            const [innovations, count] = await qb.getManyAndCount();
            return res.status(200).json({
                message: "Innovations fetched successfully",
                status: true,
                data: innovations,
                ...(req.query.meta === "true" && {
                    meta_data: {
                        page: req.pagination.page,
                        items: count,
                        page_size: req.pagination.limit,
                        pages: Math.ceil(count / req.pagination.limit)
                    }
                })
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
    async getInnovation(req, res) {
        try {
            const innovationRepository = data_source_1.AppDataSource.getRepository(Innovation_entity_1.Innovation);
            const { id } = req.params;
            const qb = innovationRepository.createQueryBuilder('innovation')
                .leftJoinAndSelect('innovation.innovation_propose_by_id', "user_id")
                .where('innovation.id = :id', { id })
                .select([
                'innovation.id',
                'innovation.topic',
                'innovation.description',
                'innovation.comment',
                'innovation.status',
                'user_id.user_id',
                'user_id.user_name',
                'user_id.email',
                'user_id.avatar'
            ]);
            if (req.user && (0, organisationFilter_1.resolveUserRole)(req.user) !== constants_1.UserRole.MasterAdmin) {
                const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
                const role = (0, organisationFilter_1.resolveUserRole)(req.user);
                if (role === constants_1.UserRole.CentreAdmin) {
                    const centreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
                    if (centreIds === null || centreIds.length === 0)
                        return res.status(404).json({ message: "Innovation not found", status: false });
                    qb.innerJoin('user_id.userCentres', 'uc').andWhere('uc.centre_id IN (:...centreIds)', { centreIds });
                }
                else {
                    const orgIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
                    if (orgIds === null || orgIds.length === 0)
                        return res.status(404).json({ message: "Innovation not found", status: false });
                    qb.innerJoin('user_id.userOrganisations', 'uo').andWhere('uo.organisation_id IN (:...orgIds)', { orgIds });
                }
            }
            const innovation = await qb.getOne();
            if (!innovation) {
                return res.status(403).json({
                    message: "Innovation not found or you do not have access",
                    status: false
                });
            }
            return res.status(200).json({
                message: "Innovation fetched successfully",
                status: true,
                data: innovation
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
    async addCommentToInnovation(req, res) {
        try {
            const innovationRepository = data_source_1.AppDataSource.getRepository(Innovation_entity_1.Innovation);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const { innovation_id, type, description, date } = req.body;
            if (!innovation_id || !type || !description || !date) {
                return res.status(400).json({
                    message: "All Field Required",
                    status: false
                });
            }
            const commentQb = innovationRepository.createQueryBuilder('innovation')
                .leftJoinAndSelect('innovation.innovation_propose_by_id', 'creator')
                .where('innovation.id = :id', { id: innovation_id });
            if (req.user && (0, organisationFilter_1.resolveUserRole)(req.user) !== constants_1.UserRole.MasterAdmin) {
                const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
                const role = (0, organisationFilter_1.resolveUserRole)(req.user);
                if (role === constants_1.UserRole.CentreAdmin) {
                    const centreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
                    if (centreIds === null || centreIds.length === 0)
                        return res.status(403).json({ message: "Innovation not found or you do not have access", status: false });
                    commentQb.innerJoin('creator.userCentres', 'uc').andWhere('uc.centre_id IN (:...centreIds)', { centreIds });
                }
                else {
                    const orgIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
                    if (orgIds === null || orgIds.length === 0)
                        return res.status(403).json({ message: "Innovation not found or you do not have access", status: false });
                    commentQb.innerJoin('creator.userOrganisations', 'uo').andWhere('uo.organisation_id IN (:...orgIds)', { orgIds });
                }
            }
            let innovation = await commentQb.getOne();
            if (!innovation) {
                return res.status(403).json({
                    message: "Innovation not found or you do not have access",
                    status: false
                });
            }
            innovation.comment = [...innovation.comment, { type, description, date }];
            innovation = await innovationRepository.save(innovation);
            const adminUsers = await userRepository.createQueryBuilder('user')
                .where(':role = ANY(user.roles)', { role: 'Admin' })
                .getMany();
            const uniqueUserIdSet = new Set();
            adminUsers.forEach(element => {
                uniqueUserIdSet.add(element.user_id);
            });
            uniqueUserIdSet.add(innovation.innovation_propose_by_id.user_id);
            const userIds = Array.from(uniqueUserIdSet).filter(a => a);
            (0, socket_1.sendDataToUser)(userIds, { data: innovation, domain: constants_1.SocketDomain.InnovationChat });
            return res.status(200).json({
                message: "Comment add successfully",
                status: true,
                data: innovation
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
exports.default = InnovationController;
//# sourceMappingURL=InnovationController.js.map