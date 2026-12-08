"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const constants_1 = require("../util/constants");
const AccountManagerOrganisation_entity_1 = require("../entity/AccountManagerOrganisation.entity");
const Centre_entity_1 = require("../entity/Centre.entity");
const Organisation_entity_1 = require("../entity/Organisation.entity");
const typeorm_1 = require("typeorm");
class AccessControlController {
    async GetUserAccessScope(req, res) {
        try {
            const user = req.user;
            let accessibleOrganisationIds = null;
            let accessibleCentreIds = [];
            if (user.role === constants_1.UserRole.MasterAdmin) {
                // MasterAdmin has access to all organisations
                accessibleOrganisationIds = null;
                const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
                const allOrgs = await organisationRepository.find({
                    where: { deleted_at: null },
                    select: ['id']
                });
                accessibleOrganisationIds = null; // null means all
            }
            else if (user.role === constants_1.UserRole.AccountManager) {
                // AccountManager has access to assigned organisations
                const amoRepository = data_source_1.AppDataSource.getRepository(AccountManagerOrganisation_entity_1.AccountManagerOrganisation);
                const assignments = await amoRepository.find({
                    where: { account_manager_id: user.accountManagerId || 0 }
                });
                accessibleOrganisationIds = assignments.map(a => a.organisation_id);
                // Get centres for accessible organisations
                if (accessibleOrganisationIds.length > 0) {
                    const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
                    const centres = await centreRepository.find({
                        where: { organisation_id: (0, typeorm_1.In)(accessibleOrganisationIds) },
                        select: ['id']
                    });
                    accessibleCentreIds = centres.map(c => c.id);
                }
            }
            return res.status(200).json({
                message: "User access scope retrieved successfully",
                status: true,
                data: {
                    role: user.role,
                    accessibleOrganisationIds,
                    accessibleCentreIds,
                    hasFullAccess: user.role === constants_1.UserRole.MasterAdmin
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
    async ValidateAccessToOrganisation(req, res) {
        try {
            const organisationId = parseInt(req.params.id);
            const user = req.user;
            let hasAccess = false;
            if (user.role === constants_1.UserRole.MasterAdmin) {
                hasAccess = true;
            }
            else if (user.role === constants_1.UserRole.AccountManager) {
                const accessibleIds = user.assignedOrganisationIds || [];
                hasAccess = accessibleIds.includes(organisationId);
            }
            // Verify organisation exists
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
            const organisation = await organisationRepository.findOne({
                where: { id: organisationId }
            });
            if (!organisation) {
                return res.status(404).json({
                    message: "Organisation not found",
                    status: false,
                    data: { hasAccess: false }
                });
            }
            return res.status(200).json({
                message: "Access validation completed",
                status: true,
                data: {
                    hasAccess,
                    organisationId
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
    async ValidateAccessToCentre(req, res) {
        try {
            const centreId = parseInt(req.params.id);
            const user = req.user;
            const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
            const centre = await centreRepository.findOne({
                where: { id: centreId },
                relations: ['organisation']
            });
            if (!centre) {
                return res.status(404).json({
                    message: "Centre not found",
                    status: false,
                    data: { hasAccess: false }
                });
            }
            let hasAccess = false;
            if (user.role === constants_1.UserRole.MasterAdmin) {
                hasAccess = true;
            }
            else if (user.role === constants_1.UserRole.AccountManager) {
                const accessibleIds = user.assignedOrganisationIds || [];
                hasAccess = accessibleIds.includes(centre.organisation_id);
            }
            return res.status(200).json({
                message: "Access validation completed",
                status: true,
                data: {
                    hasAccess,
                    centreId,
                    organisationId: centre.organisation_id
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
    async SwitchUserContext(req, res) {
        try {
            const { organisationId, centreId } = req.body;
            const user = req.user;
            // Validate access to the requested context
            if (organisationId) {
                if (user.role === constants_1.UserRole.MasterAdmin) {
                    // MasterAdmin can switch to any organisation
                }
                else if (user.role === constants_1.UserRole.AccountManager) {
                    const accessibleIds = user.assignedOrganisationIds || [];
                    if (!accessibleIds.includes(organisationId)) {
                        return res.status(403).json({
                            message: "You do not have access to this organisation",
                            status: false
                        });
                    }
                }
            }
            if (centreId) {
                const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
                const centre = await centreRepository.findOne({
                    where: { id: centreId }
                });
                if (!centre) {
                    return res.status(404).json({
                        message: "Centre not found",
                        status: false
                    });
                }
                if (user.role === constants_1.UserRole.AccountManager) {
                    const accessibleIds = user.assignedOrganisationIds || [];
                    if (!accessibleIds.includes(centre.organisation_id)) {
                        return res.status(403).json({
                            message: "You do not have access to this centre",
                            status: false
                        });
                    }
                }
            }
            // Return new context (in a real implementation, you might update session/token)
            return res.status(200).json({
                message: "User context switched successfully",
                status: true,
                data: {
                    activeOrganisationId: organisationId || null,
                    activeCentreId: centreId || null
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
    async ResolveLoginRole(req, res) {
        try {
            const user = req.user;
            // Determine the primary role for login context
            // MasterAdmin > AccountManager > Admin > other roles
            let resolvedRole = user.role;
            if (user.roles && Array.isArray(user.roles)) {
                if (user.roles.includes(constants_1.UserRole.MasterAdmin)) {
                    resolvedRole = constants_1.UserRole.MasterAdmin;
                }
                else if (user.roles.includes(constants_1.UserRole.AccountManager)) {
                    resolvedRole = constants_1.UserRole.AccountManager;
                }
                else if (user.roles.includes(constants_1.UserRole.Admin)) {
                    resolvedRole = constants_1.UserRole.Admin;
                }
                else {
                    // Use the first role or highest priority role
                    resolvedRole = user.roles[0] || user.role;
                }
            }
            return res.status(200).json({
                message: "Login role resolved successfully",
                status: true,
                data: {
                    resolvedRole,
                    allRoles: user.roles || [user.role],
                    assignedOrganisationIds: user.assignedOrganisationIds || null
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
exports.default = AccessControlController;
//# sourceMappingURL=AccessControlController.js.map