"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const AuditLog_entity_1 = require("../entity/AuditLog.entity");
const organisationFilter_1 = require("../util/organisationFilter");
class AuditLogController {
    // Helper method to create audit log entry
    static async createAuditLog(actionType, userId, entityType, entityId, organisationId, centreId, details, ipAddress, userAgent) {
        try {
            const auditLogRepository = data_source_1.AppDataSource.getRepository(AuditLog_entity_1.AuditLog);
            const auditLog = auditLogRepository.create({
                user_id: userId,
                action_type: actionType,
                entity_type: entityType,
                entity_id: entityId,
                organisation_id: organisationId,
                centre_id: centreId,
                details: details || {},
                ip_address: ipAddress || null,
                user_agent: userAgent || null
            });
            await auditLogRepository.save(auditLog);
        }
        catch (error) {
            console.error("Error creating audit log:", error);
        }
    }
    async LogSystemAction(req, res) {
        try {
            const { action, details } = req.body;
            await AuditLogController.createAuditLog(AuditLog_entity_1.AuditActionType.SystemAction, req.user.user_id || null, null, null, null, null, { action, ...details }, req.ip, req.get('user-agent'));
            return res.status(200).json({
                message: "System action logged successfully",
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
    async LogAccountManagerAction(req, res) {
        try {
            const { action, organisationId, details } = req.body;
            await AuditLogController.createAuditLog(AuditLog_entity_1.AuditActionType.AccountManagerAction, req.user.user_id || null, null, null, organisationId || null, null, { action, ...details }, req.ip, req.get('user-agent'));
            return res.status(200).json({
                message: "Account manager action logged successfully",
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
    async LogOrganisationChange(req, res) {
        try {
            const { organisationId, action, changes } = req.body;
            await AuditLogController.createAuditLog(AuditLog_entity_1.AuditActionType.OrganisationChange, req.user.user_id || null, 'Organisation', organisationId || null, organisationId || null, null, { action, changes }, req.ip, req.get('user-agent'));
            return res.status(200).json({
                message: "Organisation change logged successfully",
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
    async LogAccessChange(req, res) {
        try {
            const { userId, action, details } = req.body;
            await AuditLogController.createAuditLog(AuditLog_entity_1.AuditActionType.AccessChange, req.user.user_id || null, 'User', userId || null, null, null, { action, targetUserId: userId, ...details }, req.ip, req.get('user-agent'));
            return res.status(200).json({
                message: "Access change logged successfully",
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
    async GetAuditLogs(req, res) {
        try {
            const auditLogRepository = data_source_1.AppDataSource.getRepository(AuditLog_entity_1.AuditLog);
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
            const accessibleCentreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
            let queryBuilder = auditLogRepository.createQueryBuilder("log")
                .leftJoinAndSelect("log.user", "user")
                .leftJoinAndSelect("log.organisation", "organisation")
                .leftJoinAndSelect("log.centre", "centre")
                .orderBy("log.createdAt", "DESC");
            // Filter by accessible organisations
            if (accessibleIds !== null) {
                if (accessibleIds.length === 0) {
                    return res.status(200).json({
                        message: "Audit logs retrieved successfully",
                        status: true,
                        data: [],
                        ...(req.query.meta === "true" && {
                            meta_data: {
                                page: req.pagination?.page || 1,
                                items: 0,
                                page_size: req.pagination?.limit || 10,
                                pages: 0
                            }
                        })
                    });
                }
                queryBuilder.andWhere("(log.organisation_id IN (:...ids) OR log.organisation_id IS NULL)", { ids: accessibleIds });
            }
            // Centre-level filter: restrict to accessible centres (or logs with no centre)
            if (accessibleCentreIds !== null) {
                if (accessibleCentreIds.length === 0) {
                    queryBuilder.andWhere("log.centre_id IS NULL");
                }
                else {
                    queryBuilder.andWhere("(log.centre_id IS NULL OR log.centre_id IN (:...centreIds))", { centreIds: accessibleCentreIds });
                }
            }
            // Filter by organisationId
            if (req.query.organisationId) {
                const orgId = parseInt(req.query.organisationId);
                queryBuilder.andWhere("log.organisation_id = :orgId", { orgId });
            }
            // Filter by action
            if (req.query.action) {
                queryBuilder.andWhere("log.action_type = :action", { action: req.query.action });
            }
            // Filter by user
            if (req.query.user) {
                queryBuilder.andWhere("user.email ILIKE :user", { user: `%${req.query.user}%` });
            }
            // Filter by date range
            if (req.query.dateFrom) {
                queryBuilder.andWhere("log.createdAt >= :dateFrom", { dateFrom: req.query.dateFrom });
            }
            if (req.query.dateTo) {
                queryBuilder.andWhere("log.createdAt <= :dateTo", { dateTo: req.query.dateTo });
            }
            // Pagination
            if (req.query.meta === "true" && req.pagination) {
                queryBuilder.skip(req.pagination.skip).take(req.pagination.limit);
            }
            const [logs, count] = await queryBuilder.getManyAndCount();
            const result = logs.map(log => ({
                id: log.id,
                userId: log.user_id,
                userName: log.user ? `${log.user.first_name} ${log.user.last_name}` : null,
                userEmail: log.user?.email || null,
                actionType: log.action_type,
                entityType: log.entity_type,
                entityId: log.entity_id,
                organisationId: log.organisation_id,
                organisationName: log.organisation?.name || null,
                centreId: log.centre_id,
                details: log.details,
                ipAddress: log.ip_address,
                createdAt: log.createdAt
            }));
            return res.status(200).json({
                message: "Audit logs retrieved successfully",
                status: true,
                data: result,
                ...(req.query.meta === "true" && {
                    meta_data: {
                        page: req.pagination?.page || 1,
                        items: count,
                        page_size: req.pagination?.limit || 10,
                        pages: Math.ceil(count / (req.pagination?.limit || 10))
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
    async GetAuditLog(req, res) {
        try {
            const logId = parseInt(req.params.id);
            const auditLogRepository = data_source_1.AppDataSource.getRepository(AuditLog_entity_1.AuditLog);
            const log = await auditLogRepository.findOne({
                where: { id: logId },
                relations: ['user', 'organisation', 'centre']
            });
            if (!log) {
                return res.status(404).json({
                    message: "Audit log not found",
                    status: false
                });
            }
            if (log.organisation_id !== null) {
                const canAccessOrg = await (0, organisationFilter_1.canAccessOrganisation)(req.user, log.organisation_id, (0, organisationFilter_1.getScopeContext)(req));
                if (!canAccessOrg) {
                    return res.status(403).json({
                        message: "You do not have access to this audit log",
                        status: false
                    });
                }
            }
            if (log.centre_id !== null) {
                const canAccessCent = await (0, organisationFilter_1.canAccessCentre)(req.user, log.centre_id, (0, organisationFilter_1.getScopeContext)(req));
                if (!canAccessCent) {
                    return res.status(403).json({
                        message: "You do not have access to this audit log",
                        status: false
                    });
                }
            }
            return res.status(200).json({
                message: "Audit log retrieved successfully",
                status: true,
                data: {
                    id: log.id,
                    userId: log.user_id,
                    userName: log.user ? `${log.user.first_name} ${log.user.last_name}` : null,
                    userEmail: log.user?.email || null,
                    actionType: log.action_type,
                    entityType: log.entity_type,
                    entityId: log.entity_id,
                    organisationId: log.organisation_id,
                    organisationName: log.organisation?.name || null,
                    centreId: log.centre_id,
                    details: log.details,
                    ipAddress: log.ip_address,
                    userAgent: log.user_agent,
                    createdAt: log.createdAt
                }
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
exports.default = AuditLogController;
//# sourceMappingURL=AuditLogController.js.map