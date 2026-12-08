"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const Organisation_entity_1 = require("../entity/Organisation.entity");
const constants_1 = require("../util/constants");
const typeorm_1 = require("typeorm");
const AuditLogController_1 = __importDefault(require("./AuditLogController"));
const AuditLog_entity_1 = require("../entity/AuditLog.entity");
const organisationFilter_1 = require("../util/organisationFilter");
const mailSend_1 = require("../util/mailSend");
class OrganisationController {
    // Helper method to get accessible organisation IDs for user
    async CreateOrganisation(req, res) {
        try {
            // Only MasterAdmin can create organisations
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can create organisations",
                    status: false
                });
            }
            const { name, email, status } = req.body;
            if (!name) {
                return res.status(400).json({
                    message: "Name is required",
                    status: false
                });
            }
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
            // Check if organisation with same name exists
            const existingOrg = await organisationRepository.findOne({
                where: { name }
            });
            if (existingOrg) {
                return res.status(409).json({
                    message: "Organisation with this name already exists",
                    status: false
                });
            }
            const organisation = organisationRepository.create({
                name,
                email: email || null,
                status: status || Organisation_entity_1.OrganisationStatus.Active
            });
            const savedOrganisation = await organisationRepository.save(organisation);
            // Log audit
            await AuditLogController_1.default.createAuditLog(AuditLog_entity_1.AuditActionType.OrganisationChange, req.user.user_id || null, 'Organisation', savedOrganisation.id, savedOrganisation.id, null, { action: 'create', name: savedOrganisation.name }, req.ip, req.get('user-agent'));
            return res.status(201).json({
                message: "Organisation created successfully",
                status: true,
                data: savedOrganisation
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
    async GetOrganisations(req, res) {
        try {
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
            let queryBuilder = organisationRepository.createQueryBuilder("organisation")
                .where("organisation.deleted_at IS NULL");
            // Filter by accessible organisations
            if (accessibleIds !== null) {
                if (accessibleIds.length === 0) {
                    return res.status(200).json({
                        message: "Organisations retrieved successfully",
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
                queryBuilder.andWhere("organisation.id IN (:...ids)", { ids: accessibleIds });
            }
            // Search filter
            if (req.query.search) {
                queryBuilder.andWhere("(organisation.name ILIKE :search OR organisation.email ILIKE :search)", { search: `%${req.query.search}%` });
            }
            // Status filter
            if (req.query.status) {
                queryBuilder.andWhere("organisation.status = :status", { status: req.query.status });
            }
            // Pagination
            if (req.query.meta === "true" && req.pagination) {
                queryBuilder.skip(req.pagination.skip).take(req.pagination.limit);
            }
            queryBuilder.orderBy("organisation.createdAt", "DESC");
            const [organisations, count] = await queryBuilder.getManyAndCount();
            return res.status(200).json({
                message: "Organisations retrieved successfully",
                status: true,
                data: organisations,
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
    async GetOrganisation(req, res) {
        try {
            const organisationId = parseInt(req.params.id);
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
            // Check access permission
            if (!await (0, organisationFilter_1.canAccessOrganisation)(req.user, organisationId, (0, organisationFilter_1.getScopeContext)(req))) {
                return res.status(403).json({
                    message: "You do not have access to this organisation",
                    status: false
                });
            }
            const organisation = await organisationRepository.findOne({
                where: { id: organisationId },
                relations: ['centres', 'userOrganisations', 'userOrganisations.user']
            });
            if (!organisation) {
                return res.status(404).json({
                    message: "Organisation not found",
                    status: false
                });
            }
            //only role admin
            const admins = (organisation.userOrganisations ?? [])
                .map((uo) => uo.user)
                .filter(Boolean)
                .filter((u) => u.roles?.includes(constants_1.UserRole.Admin))
                .map((u) => ({
                user_id: u.user_id,
                first_name: u.first_name,
                last_name: u.last_name,
                email: u.email,
                roles: u.roles ?? [],
            }));
            const { userOrganisations: _uo, ...rest } = organisation;
            const data = { ...rest, admins };
            return res.status(200).json({
                message: "Organisation retrieved successfully",
                status: true,
                data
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
    async UpdateOrganisation(req, res) {
        try {
            // Only MasterAdmin can update organisations
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can update organisations",
                    status: false
                });
            }
            const organisationId = parseInt(req.params.id);
            const { name, email, status } = req.body;
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
            const organisation = await organisationRepository.findOne({
                where: { id: organisationId }
            });
            if (!organisation) {
                return res.status(404).json({
                    message: "Organisation not found",
                    status: false
                });
            }
            // Check if name is being changed and if new name already exists
            if (name && name !== organisation.name) {
                const existingOrg = await organisationRepository.findOne({
                    where: { name }
                });
                if (existingOrg) {
                    return res.status(409).json({
                        message: "Organisation with this name already exists",
                        status: false
                    });
                }
                organisation.name = name;
            }
            if (email !== undefined)
                organisation.email = email;
            if (status !== undefined)
                organisation.status = status;
            const updatedOrganisation = await organisationRepository.save(organisation);
            // Log audit
            await AuditLogController_1.default.createAuditLog(AuditLog_entity_1.AuditActionType.OrganisationChange, req.user.user_id || null, 'Organisation', updatedOrganisation.id, updatedOrganisation.id, null, { action: 'update', changes: req.body }, req.ip, req.get('user-agent'));
            return res.status(200).json({
                message: "Organisation updated successfully",
                status: true,
                data: updatedOrganisation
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
    async ActivateOrganisation(req, res) {
        try {
            // Only MasterAdmin can activate organisations
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can activate organisations",
                    status: false
                });
            }
            const organisationId = parseInt(req.params.id);
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
            const organisation = await organisationRepository.findOne({
                where: { id: organisationId }
            });
            if (!organisation) {
                return res.status(404).json({
                    message: "Organisation not found",
                    status: false
                });
            }
            organisation.status = Organisation_entity_1.OrganisationStatus.Active;
            const updatedOrganisation = await organisationRepository.save(organisation);
            // Log audit
            await AuditLogController_1.default.createAuditLog(AuditLog_entity_1.AuditActionType.OrganisationChange, req.user.user_id || null, 'Organisation', updatedOrganisation.id, updatedOrganisation.id, null, { action: 'activate' }, req.ip, req.get('user-agent'));
            return res.status(200).json({
                message: "Organisation activated successfully",
                status: true,
                data: updatedOrganisation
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
    async SuspendOrganisation(req, res) {
        try {
            // Only MasterAdmin can suspend organisations
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can suspend organisations",
                    status: false
                });
            }
            const organisationId = parseInt(req.params.id);
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
            const organisation = await organisationRepository.findOne({
                where: { id: organisationId }
            });
            if (!organisation) {
                return res.status(404).json({
                    message: "Organisation not found",
                    status: false
                });
            }
            organisation.status = Organisation_entity_1.OrganisationStatus.Suspended;
            const updatedOrganisation = await organisationRepository.save(organisation);
            // Log audit
            await AuditLogController_1.default.createAuditLog(AuditLog_entity_1.AuditActionType.OrganisationChange, req.user.user_id || null, 'Organisation', updatedOrganisation.id, updatedOrganisation.id, null, { action: 'suspend' }, req.ip, req.get('user-agent'));
            return res.status(200).json({
                message: "Organisation suspended successfully",
                status: true,
                data: updatedOrganisation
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
    async AssignAdminToOrganisation(req, res) {
        try {
            // Only MasterAdmin can assign admins
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can assign admins to organisations",
                    status: false
                });
            }
            const organisationId = parseInt(req.params.id);
            const { user_id } = req.body;
            if (!user_id) {
                return res.status(400).json({
                    message: "user_id is required",
                    status: false
                });
            }
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
            const { User } = await Promise.resolve().then(() => __importStar(require("../entity/User.entity")));
            const userRepository = data_source_1.AppDataSource.getRepository(User);
            const organisation = await organisationRepository.findOne({
                where: { id: organisationId }
            });
            if (!organisation) {
                return res.status(404).json({
                    message: "Organisation not found",
                    status: false
                });
            }
            const user = await userRepository.findOne({
                where: { user_id }
            });
            if (!user) {
                return res.status(404).json({
                    message: "User not found",
                    status: false
                });
            }
            // One organisation per user: block if user already belongs to a different organisation
            const oneOrgError = await (0, organisationFilter_1.validateOneOrganisationPerUser)(user.user_id, organisationId);
            if (oneOrgError) {
                return res.status(400).json({
                    message: oneOrgError,
                    status: false
                });
            }
            // Add OrganisationAdmin and Admin roles if not present (so JWT gets OrganisationAdmin for scoping)
            const rolesToAdd = [];
            if (!user.roles.includes(constants_1.UserRole.OrganisationAdmin))
                rolesToAdd.push(constants_1.UserRole.OrganisationAdmin);
            if (!user.roles.includes(constants_1.UserRole.Admin))
                rolesToAdd.push(constants_1.UserRole.Admin);
            if (rolesToAdd.length > 0) {
                user.roles = [...user.roles, ...rolesToAdd];
                await userRepository.save(user);
            }
            // Create UserOrganisation record to link user to organization
            const { UserOrganisation } = await Promise.resolve().then(() => __importStar(require("../entity/UserOrganisation.entity")));
            const userOrganisationRepository = data_source_1.AppDataSource.getRepository(UserOrganisation);
            // Check if UserOrganisation record already exists
            const existingUserOrg = await userOrganisationRepository.findOne({
                where: {
                    user_id: user.user_id,
                    organisation_id: organisationId
                }
            });
            if (!existingUserOrg) {
                const userOrganisation = userOrganisationRepository.create({
                    user: { user_id: user.user_id },
                    organisation: { id: organisationId }
                });
                await userOrganisationRepository.save(userOrganisation);
            }
            // Send email notification (do not block response on email failures)
            await (0, mailSend_1.sendAdminAssignmentEmail)(user.email, {
                type: "organisation",
                organisationName: organisation.name,
                assignedByName: `${req.user?.first_name || ""} ${req.user?.last_name || ""}`.trim() || undefined,
            });
            return res.status(200).json({
                message: "Admin assigned to organisation successfully",
                status: true,
                data: { organisation_id: organisationId, user_id }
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
    async RemoveAdminFromOrganisation(req, res) {
        try {
            // Only MasterAdmin can remove admins
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can remove admins from organisations",
                    status: false
                });
            }
            const organisationId = parseInt(req.params.id);
            const { user_id } = req.body;
            if (!user_id) {
                return res.status(400).json({
                    message: "user_id is required",
                    status: false
                });
            }
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
            const { User } = await Promise.resolve().then(() => __importStar(require("../entity/User.entity")));
            const userRepository = data_source_1.AppDataSource.getRepository(User);
            const organisation = await organisationRepository.findOne({
                where: { id: organisationId }
            });
            if (!organisation) {
                return res.status(404).json({
                    message: "Organisation not found",
                    status: false
                });
            }
            const user = await userRepository.findOne({
                where: { user_id }
            });
            if (!user) {
                return res.status(404).json({
                    message: "User not found",
                    status: false
                });
            }
            // Delete UserOrganisation record to unlink user from organization
            const { UserOrganisation } = await Promise.resolve().then(() => __importStar(require("../entity/UserOrganisation.entity")));
            const userOrganisationRepository = data_source_1.AppDataSource.getRepository(UserOrganisation);
            await userOrganisationRepository.delete({
                user_id: user.user_id,
                organisation_id: organisationId
            });
            // Remove OrganisationAdmin and Admin roles if user has no other organisation assignments
            const remainingAssignments = await userOrganisationRepository.count({
                where: { user_id: user.user_id }
            });
            if (remainingAssignments === 0) {
                const hadOrgAdmin = user.roles.includes(constants_1.UserRole.OrganisationAdmin) || user.roles.includes(constants_1.UserRole.Admin);
                if (hadOrgAdmin) {
                    user.roles = user.roles.filter(role => role !== constants_1.UserRole.OrganisationAdmin && role !== constants_1.UserRole.Admin);
                    await userRepository.save(user);
                }
            }
            return res.status(200).json({
                message: "Admin removed from organisation successfully",
                status: true,
                data: { organisation_id: organisationId, user_id }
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
    async SetOrganisationAdmins(req, res) {
        try {
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can set organisation admins",
                    status: false
                });
            }
            const organisationId = parseInt(req.params.id);
            const user_ids = Array.isArray(req.body.user_ids) ? req.body.user_ids : [];
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
            const { User } = await Promise.resolve().then(() => __importStar(require("../entity/User.entity")));
            const userRepository = data_source_1.AppDataSource.getRepository(User);
            const { UserOrganisation } = await Promise.resolve().then(() => __importStar(require("../entity/UserOrganisation.entity")));
            const userOrganisationRepository = data_source_1.AppDataSource.getRepository(UserOrganisation);
            const organisation = await organisationRepository.findOne({
                where: { id: organisationId }
            });
            if (!organisation) {
                return res.status(404).json({
                    message: "Organisation not found",
                    status: false
                });
            }
            // Get user_ids currently assigned to this org (to clean up roles when removed)
            const existingRows = await userOrganisationRepository.find({
                where: { organisation_id: organisationId },
                select: ['user_id']
            });
            const previousUserIds = [...new Set(existingRows.map(r => r.user_id))];
            const prevSet = new Set(previousUserIds);
            const newlyAddedUserIds = user_ids.filter(id => !prevSet.has(id));
            await userOrganisationRepository.delete({ organisation_id: organisationId });
            if (user_ids.length > 0) {
                const users = await userRepository.find({ where: { user_id: (0, typeorm_1.In)(user_ids) } });
                for (const user of users) {
                    // One organisation per user: block if user is already in another organisation
                    const existingOrgs = await (0, organisationFilter_1.getUserOrganisationIds)(user.user_id);
                    if (existingOrgs.length > 0) {
                        return res.status(400).json({
                            message: "User can only belong to one organisation. One or more selected users are already assigned to another organisation.",
                            status: false
                        });
                    }
                    const rolesToAdd = [];
                    if (!user.roles.includes(constants_1.UserRole.OrganisationAdmin))
                        rolesToAdd.push(constants_1.UserRole.OrganisationAdmin);
                    if (!user.roles.includes(constants_1.UserRole.Admin))
                        rolesToAdd.push(constants_1.UserRole.Admin);
                    if (rolesToAdd.length > 0) {
                        user.roles = [...user.roles, ...rolesToAdd];
                        await userRepository.save(user);
                    }
                    const userOrganisation = userOrganisationRepository.create({
                        user: { user_id: user.user_id },
                        organisation: { id: organisationId }
                    });
                    await userOrganisationRepository.save(userOrganisation);
                    if (newlyAddedUserIds.includes(user.user_id)) {
                        await (0, mailSend_1.sendAdminAssignmentEmail)(user.email, {
                            type: "organisation",
                            organisationName: organisation.name,
                            assignedByName: `${req.user?.first_name || ""} ${req.user?.last_name || ""}`.trim() || undefined,
                        });
                    }
                }
            }
            // Remove OrganisationAdmin/Admin from users who were removed from this org and have no other orgs
            const removedUserIds = previousUserIds.filter(id => !user_ids.includes(id));
            for (const uid of removedUserIds) {
                const remaining = await userOrganisationRepository.count({ where: { user_id: uid } });
                if (remaining === 0) {
                    const u = await userRepository.findOne({ where: { user_id: uid } });
                    if (u && (u.roles.includes(constants_1.UserRole.OrganisationAdmin) || u.roles.includes(constants_1.UserRole.Admin))) {
                        u.roles = u.roles.filter(role => role !== constants_1.UserRole.OrganisationAdmin);
                        await userRepository.save(u);
                    }
                }
            }
            return res.status(200).json({
                message: "Organisation admins updated successfully",
                status: true,
                data: { organisation_id: organisationId, user_ids }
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
exports.default = OrganisationController;
//# sourceMappingURL=OrganisationController.js.map