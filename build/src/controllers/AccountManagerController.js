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
const AccountManager_entity_1 = require("../entity/AccountManager.entity");
const AccountManagerOrganisation_entity_1 = require("../entity/AccountManagerOrganisation.entity");
const User_entity_1 = require("../entity/User.entity");
const constants_1 = require("../util/constants");
const bcrypt_1 = require("../util/bcrypt");
const AuditLogController_1 = __importDefault(require("./AuditLogController"));
const AuditLog_entity_1 = require("../entity/AuditLog.entity");
const typeorm_1 = require("typeorm");
const notification_1 = require("../util/socket/notification");
const constants_2 = require("../util/constants");
class AccountManagerController {
    async CreateAccountManager(req, res) {
        try {
            // Only MasterAdmin can create account managers
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can create account managers",
                    status: false
                });
            }
            const { email, password, firstName, lastName } = req.body;
            if (!email || !password) {
                return res.status(400).json({
                    message: "Email and password are required",
                    status: false
                });
            }
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const accountManagerRepository = data_source_1.AppDataSource.getRepository(AccountManager_entity_1.AccountManager);
            // Check if user with email already exists
            const existingUser = await userRepository.findOne({
                where: { email }
            });
            if (existingUser) {
                return res.status(409).json({
                    message: "User with this email already exists",
                    status: false
                });
            }
            // Create user with AccountManager role
            const hashedPassword = await (0, bcrypt_1.bcryptpassword)(password);
            const user = userRepository.create({
                email,
                password: hashedPassword,
                first_name: firstName || null,
                last_name: lastName || null,
                roles: [constants_1.UserRole.AccountManager],
                status: constants_1.UserStatus.Active,
                password_changed: true
            });
            const savedUser = await userRepository.save(user);
            // Create account manager record
            const accountManager = accountManagerRepository.create({
                user_id: savedUser.user_id
            });
            const savedAccountManager = await accountManagerRepository.save(accountManager);
            // Log audit
            await AuditLogController_1.default.createAuditLog(AuditLog_entity_1.AuditActionType.AccountManagerAction, req.user.user_id || null, 'AccountManager', savedAccountManager.id, null, null, { action: 'create', email: savedUser.email }, req.ip, req.get('user-agent'));
            return res.status(201).json({
                message: "Account manager created successfully",
                status: true,
                data: {
                    id: savedAccountManager.id,
                    email: savedUser.email,
                    firstName: savedUser.first_name,
                    lastName: savedUser.last_name,
                    isActive: savedUser.status === constants_1.UserStatus.Active,
                    assignedOrganisationIds: [],
                    createdAt: savedAccountManager.assigned_at,
                    updatedAt: savedAccountManager.updated_at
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
    async GetAccountManagers(req, res) {
        try {
            // Only MasterAdmin can view account managers
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can view account managers",
                    status: false
                });
            }
            const accountManagerRepository = data_source_1.AppDataSource.getRepository(AccountManager_entity_1.AccountManager);
            const amoRepository = data_source_1.AppDataSource.getRepository(AccountManagerOrganisation_entity_1.AccountManagerOrganisation);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const accountManagers = await accountManagerRepository.find({
                where: { deleted_at: null }
            });
            const result = await Promise.all(accountManagers.map(async (manager) => {
                const user = await userRepository.findOne({
                    where: { user_id: manager.user_id }
                });
                // Get assigned organisations
                const assignments = await amoRepository.find({
                    where: { account_manager_id: manager.id },
                    relations: ['organisation']
                });
                const assignedOrganisationIds = assignments.map(a => a.organisation_id);
                return {
                    id: manager.id,
                    email: user?.email || '',
                    firstName: user?.first_name || null,
                    lastName: user?.last_name || null,
                    isActive: user?.status === constants_1.UserStatus.Active,
                    assignedOrganisationIds,
                    createdAt: manager.assigned_at,
                    updatedAt: manager.updated_at
                };
            }));
            return res.status(200).json({
                message: "Account managers retrieved successfully",
                status: true,
                data: result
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
    async GetAccountManager(req, res) {
        try {
            // Only MasterAdmin can view account manager details
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can view account manager details",
                    status: false
                });
            }
            const managerId = parseInt(req.params.id);
            const accountManagerRepository = data_source_1.AppDataSource.getRepository(AccountManager_entity_1.AccountManager);
            const amoRepository = data_source_1.AppDataSource.getRepository(AccountManagerOrganisation_entity_1.AccountManagerOrganisation);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const accountManager = await accountManagerRepository.findOne({
                where: { id: managerId }
            });
            if (!accountManager) {
                return res.status(404).json({
                    message: "Account manager not found",
                    status: false
                });
            }
            const user = await userRepository.findOne({
                where: { user_id: accountManager.user_id }
            });
            // Get assigned organisations
            const assignments = await amoRepository.find({
                where: { account_manager_id: managerId },
                relations: ['organisation']
            });
            const assignedOrganisationIds = assignments.map(a => a.organisation_id);
            return res.status(200).json({
                message: "Account manager retrieved successfully",
                status: true,
                data: {
                    id: accountManager.id,
                    email: user?.email || '',
                    firstName: user?.first_name || null,
                    lastName: user?.last_name || null,
                    isActive: user?.status === constants_1.UserStatus.Active,
                    assignedOrganisationIds,
                    createdAt: accountManager.assigned_at,
                    updatedAt: accountManager.updated_at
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
    async UpdateAccountManager(req, res) {
        try {
            // Only MasterAdmin can update account managers
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can update account managers",
                    status: false
                });
            }
            const managerId = parseInt(req.params.id);
            const { email, firstName, lastName } = req.body;
            const accountManagerRepository = data_source_1.AppDataSource.getRepository(AccountManager_entity_1.AccountManager);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const accountManager = await accountManagerRepository.findOne({
                where: { id: managerId }
            });
            if (!accountManager) {
                return res.status(404).json({
                    message: "Account manager not found",
                    status: false
                });
            }
            const user = await userRepository.findOne({
                where: { user_id: accountManager.user_id }
            });
            if (!user) {
                return res.status(404).json({
                    message: "User not found",
                    status: false
                });
            }
            // Check if email is being changed and if new email already exists
            if (email && email !== user.email) {
                const existingUser = await userRepository.findOne({
                    where: { email }
                });
                if (existingUser) {
                    return res.status(409).json({
                        message: "User with this email already exists",
                        status: false
                    });
                }
                user.email = email;
            }
            if (firstName !== undefined)
                user.first_name = firstName;
            if (lastName !== undefined)
                user.last_name = lastName;
            await userRepository.save(user);
            const amoRepository = data_source_1.AppDataSource.getRepository(AccountManagerOrganisation_entity_1.AccountManagerOrganisation);
            const assignments = await amoRepository.find({
                where: { account_manager_id: managerId }
            });
            const assignedOrganisationIds = assignments.map(a => a.organisation_id);
            return res.status(200).json({
                message: "Account manager updated successfully",
                status: true,
                data: {
                    id: accountManager.id,
                    email: user.email,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    isActive: user.status === constants_1.UserStatus.Active,
                    assignedOrganisationIds,
                    createdAt: accountManager.assigned_at,
                    updatedAt: accountManager.updated_at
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
    async ActivateAccountManager(req, res) {
        try {
            // Only MasterAdmin can activate account managers
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can activate account managers",
                    status: false
                });
            }
            const managerId = parseInt(req.params.id);
            const accountManagerRepository = data_source_1.AppDataSource.getRepository(AccountManager_entity_1.AccountManager);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const accountManager = await accountManagerRepository.findOne({
                where: { id: managerId }
            });
            if (!accountManager) {
                return res.status(404).json({
                    message: "Account manager not found",
                    status: false
                });
            }
            const user = await userRepository.findOne({
                where: { user_id: accountManager.user_id }
            });
            if (!user) {
                return res.status(404).json({
                    message: "User not found",
                    status: false
                });
            }
            user.status = constants_1.UserStatus.Active;
            await userRepository.save(user);
            const amoRepository = data_source_1.AppDataSource.getRepository(AccountManagerOrganisation_entity_1.AccountManagerOrganisation);
            const assignments = await amoRepository.find({
                where: { account_manager_id: managerId }
            });
            const assignedOrganisationIds = assignments.map(a => a.organisation_id);
            return res.status(200).json({
                message: "Account manager activated successfully",
                status: true,
                data: {
                    id: accountManager.id,
                    email: user.email,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    isActive: true,
                    assignedOrganisationIds,
                    createdAt: accountManager.assigned_at,
                    updatedAt: accountManager.updated_at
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
    async DeactivateAccountManager(req, res) {
        try {
            // Only MasterAdmin can deactivate account managers
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can deactivate account managers",
                    status: false
                });
            }
            const managerId = parseInt(req.params.id);
            const accountManagerRepository = data_source_1.AppDataSource.getRepository(AccountManager_entity_1.AccountManager);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const accountManager = await accountManagerRepository.findOne({
                where: { id: managerId }
            });
            if (!accountManager) {
                return res.status(404).json({
                    message: "Account manager not found",
                    status: false
                });
            }
            const user = await userRepository.findOne({
                where: { user_id: accountManager.user_id }
            });
            if (!user) {
                return res.status(404).json({
                    message: "User not found",
                    status: false
                });
            }
            user.status = constants_1.UserStatus.InActive;
            await userRepository.save(user);
            const amoRepository = data_source_1.AppDataSource.getRepository(AccountManagerOrganisation_entity_1.AccountManagerOrganisation);
            const assignments = await amoRepository.find({
                where: { account_manager_id: managerId }
            });
            const assignedOrganisationIds = assignments.map(a => a.organisation_id);
            return res.status(200).json({
                message: "Account manager deactivated successfully",
                status: true,
                data: {
                    id: accountManager.id,
                    email: user.email,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    isActive: false,
                    assignedOrganisationIds,
                    createdAt: accountManager.assigned_at,
                    updatedAt: accountManager.updated_at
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
    async AssignOrganisations(req, res) {
        try {
            // Only MasterAdmin can assign organisations
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can assign organisations",
                    status: false
                });
            }
            const { accountManagerId, organisationIds } = req.body;
            if (!accountManagerId || !Array.isArray(organisationIds)) {
                return res.status(400).json({
                    message: "accountManagerId and organisationIds array are required",
                    status: false
                });
            }
            const accountManagerRepository = data_source_1.AppDataSource.getRepository(AccountManager_entity_1.AccountManager);
            const amoRepository = data_source_1.AppDataSource.getRepository(AccountManagerOrganisation_entity_1.AccountManagerOrganisation);
            const { Organisation } = await Promise.resolve().then(() => __importStar(require("../entity/Organisation.entity")));
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation);
            const accountManager = await accountManagerRepository.findOne({
                where: { id: accountManagerId }
            });
            if (!accountManager) {
                return res.status(404).json({
                    message: "Account manager not found",
                    status: false
                });
            }
            // Verify all organisations exist
            const organisations = await organisationRepository.find({
                where: { id: (0, typeorm_1.In)(organisationIds) }
            });
            if (organisations.length !== organisationIds.length) {
                return res.status(404).json({
                    message: "One or more organisations not found",
                    status: false
                });
            }
            // Remove existing assignments
            await amoRepository.delete({ account_manager_id: accountManagerId });
            // Create new assignments
            const assignments = organisationIds.map(orgId => amoRepository.create({
                account_manager_id: accountManagerId,
                organisation_id: orgId
            }));
            await amoRepository.save(assignments);
            // Log audit
            await AuditLogController_1.default.createAuditLog(AuditLog_entity_1.AuditActionType.AccountManagerAction, req.user.user_id || null, 'AccountManager', accountManager.id, null, null, { action: 'assign_organisations', organisationIds }, req.ip, req.get('user-agent'));
            // Notification 
            await (0, notification_1.SendNotification)(accountManager.user_id, {
                data: {
                    title: "Organisations assigned",
                    message: `You have been assigned to ${organisationIds.length} organisation(s)`,
                    type: constants_2.NotificationType.Notification
                }
            });
            return res.status(200).json({
                message: "Organisations assigned successfully",
                status: true,
                data: {
                    id: accountManager.id,
                    assignedOrganisationIds: organisationIds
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
    async RemoveOrganisationAssignment(req, res) {
        try {
            // Only MasterAdmin can remove organisation assignments
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can remove organisation assignments",
                    status: false
                });
            }
            const { accountManagerId, organisationId } = req.body;
            if (!accountManagerId || !organisationId) {
                return res.status(400).json({
                    message: "accountManagerId and organisationId are required",
                    status: false
                });
            }
            const amoRepository = data_source_1.AppDataSource.getRepository(AccountManagerOrganisation_entity_1.AccountManagerOrganisation);
            const assignment = await amoRepository.findOne({
                where: {
                    account_manager_id: accountManagerId,
                    organisation_id: organisationId
                }
            });
            if (!assignment) {
                return res.status(404).json({
                    message: "Assignment not found",
                    status: false
                });
            }
            await amoRepository.remove(assignment);
            return res.status(200).json({
                message: "Organisation assignment removed successfully",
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
    async GetAssignedOrganisations(req, res) {
        try {
            const managerId = parseInt(req.params.id);
            const amoRepository = data_source_1.AppDataSource.getRepository(AccountManagerOrganisation_entity_1.AccountManagerOrganisation);
            const assignments = await amoRepository.find({
                where: { account_manager_id: managerId }
            });
            const organisationIds = assignments.map(a => a.organisation_id);
            return res.status(200).json({
                message: "Assigned organisations retrieved successfully",
                status: true,
                data: organisationIds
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
    async DeleteAccountManager(req, res) {
        try {
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can delete account managers",
                    status: false
                });
            }
            const managerId = parseInt(req.params.id);
            const accountManagerRepository = data_source_1.AppDataSource.getRepository(AccountManager_entity_1.AccountManager);
            const amoRepository = data_source_1.AppDataSource.getRepository(AccountManagerOrganisation_entity_1.AccountManagerOrganisation);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const accountManager = await accountManagerRepository.findOne({
                where: { id: managerId, deleted_at: null }
            });
            if (!accountManager) {
                return res.status(404).json({
                    message: "Account manager not found",
                    status: false
                });
            }
            const user = await userRepository.findOne({
                where: { user_id: accountManager.user_id }
            });
            if (!user) {
                return res.status(404).json({
                    message: "User not found",
                    status: false
                });
            }
            // Remove organisation assignments
            await amoRepository.delete({ account_manager_id: managerId });
            // Soft delete account manager and user
            await accountManagerRepository.softDelete(managerId);
            await userRepository.softDelete(accountManager.user_id);
            await AuditLogController_1.default.createAuditLog(AuditLog_entity_1.AuditActionType.AccountManagerAction, req.user.user_id || null, 'AccountManager', managerId, null, null, { action: 'delete', email: user.email }, req.ip, req.get('user-agent'));
            return res.status(200).json({
                message: "Account manager deleted successfully",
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
}
exports.default = AccountManagerController;
//# sourceMappingURL=AccountManagerController.js.map