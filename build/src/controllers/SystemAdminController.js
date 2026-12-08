"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const SystemAdmin_entity_1 = require("../entity/SystemAdmin.entity");
const User_entity_1 = require("../entity/User.entity");
const constants_1 = require("../util/constants");
const bcrypt_1 = require("../util/bcrypt");
const AuditLogController_1 = __importDefault(require("./AuditLogController"));
const AuditLog_entity_1 = require("../entity/AuditLog.entity");
class SystemAdminController {
    async CreateSystemAdmin(req, res) {
        try {
            // Only MasterAdmin can create system admins
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can create system admins",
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
            const systemAdminRepository = data_source_1.AppDataSource.getRepository(SystemAdmin_entity_1.SystemAdmin);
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
            // Create user with MasterAdmin role
            const hashedPassword = await (0, bcrypt_1.bcryptpassword)(password);
            const user = userRepository.create({
                email,
                password: hashedPassword,
                first_name: firstName || null,
                last_name: lastName || null,
                roles: [constants_1.UserRole.MasterAdmin],
                status: constants_1.UserStatus.Active,
                password_changed: true
            });
            const savedUser = await userRepository.save(user);
            // Create system admin record
            const systemAdmin = systemAdminRepository.create({
                user_id: savedUser.user_id,
                is_protected: false
            });
            const savedSystemAdmin = await systemAdminRepository.save(systemAdmin);
            // Log audit
            await AuditLogController_1.default.createAuditLog(AuditLog_entity_1.AuditActionType.SystemAction, req.user.user_id || null, 'SystemAdmin', savedSystemAdmin.id, null, null, { action: 'create', email: savedUser.email }, req.ip, req.get('user-agent'));
            return res.status(201).json({
                message: "System admin created successfully",
                status: true,
                data: {
                    id: savedSystemAdmin.id,
                    email: savedUser.email,
                    firstName: savedUser.first_name,
                    lastName: savedUser.last_name,
                    isActive: savedUser.status === constants_1.UserStatus.Active,
                    isProtected: savedSystemAdmin.is_protected,
                    createdAt: savedSystemAdmin.assigned_at,
                    updatedAt: savedSystemAdmin.updated_at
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
    async GetSystemAdmins(req, res) {
        try {
            // Only MasterAdmin can view system admins
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can view system admins",
                    status: false
                });
            }
            const systemAdminRepository = data_source_1.AppDataSource.getRepository(SystemAdmin_entity_1.SystemAdmin);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const systemAdmins = await systemAdminRepository.find({
                relations: ['user'],
                where: { deleted_at: null }
            });
            const result = await Promise.all(systemAdmins.map(async (admin) => {
                const user = await userRepository.findOne({
                    where: { user_id: admin.user_id }
                });
                return {
                    id: admin.id,
                    email: user?.email || '',
                    firstName: user?.first_name || null,
                    lastName: user?.last_name || null,
                    isActive: user?.status === constants_1.UserStatus.Active,
                    isProtected: admin.is_protected,
                    createdAt: admin.assigned_at,
                    updatedAt: admin.updated_at
                };
            }));
            return res.status(200).json({
                message: "System admins retrieved successfully",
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
    async GetSystemAdmin(req, res) {
        try {
            // Only MasterAdmin can view system admin details
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can view system admin details",
                    status: false
                });
            }
            const adminId = parseInt(req.params.id);
            const systemAdminRepository = data_source_1.AppDataSource.getRepository(SystemAdmin_entity_1.SystemAdmin);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const systemAdmin = await systemAdminRepository.findOne({
                where: { id: adminId },
                relations: ['user']
            });
            if (!systemAdmin) {
                return res.status(404).json({
                    message: "System admin not found",
                    status: false
                });
            }
            const user = await userRepository.findOne({
                where: { user_id: systemAdmin.user_id }
            });
            return res.status(200).json({
                message: "System admin retrieved successfully",
                status: true,
                data: {
                    id: systemAdmin.id,
                    email: user?.email || '',
                    firstName: user?.first_name || null,
                    lastName: user?.last_name || null,
                    isActive: user?.status === constants_1.UserStatus.Active,
                    isProtected: systemAdmin.is_protected,
                    createdAt: systemAdmin.assigned_at,
                    updatedAt: systemAdmin.updated_at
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
    async UpdateSystemAdmin(req, res) {
        try {
            // Only MasterAdmin can update system admins
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can update system admins",
                    status: false
                });
            }
            const adminId = parseInt(req.params.id);
            const { email, firstName, lastName } = req.body;
            const systemAdminRepository = data_source_1.AppDataSource.getRepository(SystemAdmin_entity_1.SystemAdmin);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const systemAdmin = await systemAdminRepository.findOne({
                where: { id: adminId }
            });
            if (!systemAdmin) {
                return res.status(404).json({
                    message: "System admin not found",
                    status: false
                });
            }
            const user = await userRepository.findOne({
                where: { user_id: systemAdmin.user_id }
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
            // Log audit
            await AuditLogController_1.default.createAuditLog(AuditLog_entity_1.AuditActionType.SystemAction, req.user.user_id || null, 'SystemAdmin', systemAdmin.id, null, null, { action: 'update', changes: req.body }, req.ip, req.get('user-agent'));
            const updatedUser = await userRepository.findOne({
                where: { user_id: systemAdmin.user_id }
            });
            return res.status(200).json({
                message: "System admin updated successfully",
                status: true,
                data: {
                    id: systemAdmin.id,
                    email: updatedUser?.email || '',
                    firstName: updatedUser?.first_name || null,
                    lastName: updatedUser?.last_name || null,
                    isActive: updatedUser?.status === constants_1.UserStatus.Active,
                    isProtected: systemAdmin.is_protected,
                    createdAt: systemAdmin.assigned_at,
                    updatedAt: systemAdmin.updated_at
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
    async ActivateSystemAdmin(req, res) {
        try {
            // Only MasterAdmin can activate system admins
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can activate system admins",
                    status: false
                });
            }
            const adminId = parseInt(req.params.id);
            const systemAdminRepository = data_source_1.AppDataSource.getRepository(SystemAdmin_entity_1.SystemAdmin);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const systemAdmin = await systemAdminRepository.findOne({
                where: { id: adminId }
            });
            if (!systemAdmin) {
                return res.status(404).json({
                    message: "System admin not found",
                    status: false
                });
            }
            const user = await userRepository.findOne({
                where: { user_id: systemAdmin.user_id }
            });
            if (!user) {
                return res.status(404).json({
                    message: "User not found",
                    status: false
                });
            }
            user.status = constants_1.UserStatus.Active;
            await userRepository.save(user);
            // Log audit
            await AuditLogController_1.default.createAuditLog(AuditLog_entity_1.AuditActionType.SystemAction, req.user.user_id || null, 'SystemAdmin', systemAdmin.id, null, null, { action: 'activate' }, req.ip, req.get('user-agent'));
            return res.status(200).json({
                message: "System admin activated successfully",
                status: true,
                data: {
                    id: systemAdmin.id,
                    email: user.email,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    isActive: true,
                    isProtected: systemAdmin.is_protected,
                    createdAt: systemAdmin.assigned_at,
                    updatedAt: systemAdmin.updated_at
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
    async DeactivateSystemAdmin(req, res) {
        try {
            // Only MasterAdmin can deactivate system admins
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can deactivate system admins",
                    status: false
                });
            }
            const adminId = parseInt(req.params.id);
            const systemAdminRepository = data_source_1.AppDataSource.getRepository(SystemAdmin_entity_1.SystemAdmin);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const systemAdmin = await systemAdminRepository.findOne({
                where: { id: adminId }
            });
            if (!systemAdmin) {
                return res.status(404).json({
                    message: "System admin not found",
                    status: false
                });
            }
            // Prevent deactivation of protected admins
            if (systemAdmin.is_protected) {
                return res.status(403).json({
                    message: "Cannot deactivate protected system admin",
                    status: false
                });
            }
            const user = await userRepository.findOne({
                where: { user_id: systemAdmin.user_id }
            });
            if (!user) {
                return res.status(404).json({
                    message: "User not found",
                    status: false
                });
            }
            user.status = constants_1.UserStatus.InActive;
            await userRepository.save(user);
            // Log audit
            await AuditLogController_1.default.createAuditLog(AuditLog_entity_1.AuditActionType.SystemAction, req.user.user_id || null, 'SystemAdmin', systemAdmin.id, null, null, { action: 'deactivate' }, req.ip, req.get('user-agent'));
            return res.status(200).json({
                message: "System admin deactivated successfully",
                status: true,
                data: {
                    id: systemAdmin.id,
                    email: user.email,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    isActive: false,
                    isProtected: systemAdmin.is_protected,
                    createdAt: systemAdmin.assigned_at,
                    updatedAt: systemAdmin.updated_at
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
    async AssignMasterAdminRole(req, res) {
        try {
            // Only MasterAdmin can assign master admin role
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can assign master admin role",
                    status: false
                });
            }
            const { userId } = req.body;
            if (!userId) {
                return res.status(400).json({
                    message: "userId is required",
                    status: false
                });
            }
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const systemAdminRepository = data_source_1.AppDataSource.getRepository(SystemAdmin_entity_1.SystemAdmin);
            const user = await userRepository.findOne({
                where: { user_id: userId }
            });
            if (!user) {
                return res.status(404).json({
                    message: "User not found",
                    status: false
                });
            }
            // Add MasterAdmin role if not present
            if (!user.roles.includes(constants_1.UserRole.MasterAdmin)) {
                user.roles = [...user.roles, constants_1.UserRole.MasterAdmin];
                await userRepository.save(user);
            }
            // Create or get system admin record
            let systemAdmin = await systemAdminRepository.findOne({
                where: { user_id: userId }
            });
            if (!systemAdmin) {
                systemAdmin = systemAdminRepository.create({
                    user_id: userId,
                    is_protected: false
                });
                await systemAdminRepository.save(systemAdmin);
            }
            // Log audit
            await AuditLogController_1.default.createAuditLog(AuditLog_entity_1.AuditActionType.AccessChange, req.user.user_id || null, 'User', userId, null, null, { action: 'assign_master_admin_role' }, req.ip, req.get('user-agent'));
            return res.status(200).json({
                message: "Master admin role assigned successfully",
                status: true,
                data: {
                    id: systemAdmin.id,
                    email: user.email,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    isActive: user.status === constants_1.UserStatus.Active,
                    isProtected: systemAdmin.is_protected,
                    createdAt: systemAdmin.assigned_at,
                    updatedAt: systemAdmin.updated_at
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
    async RemoveMasterAdminRole(req, res) {
        try {
            // Only MasterAdmin can remove master admin role
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can remove master admin role",
                    status: false
                });
            }
            const { adminId } = req.body;
            if (!adminId) {
                return res.status(400).json({
                    message: "adminId is required",
                    status: false
                });
            }
            const systemAdminRepository = data_source_1.AppDataSource.getRepository(SystemAdmin_entity_1.SystemAdmin);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const systemAdmin = await systemAdminRepository.findOne({
                where: { id: adminId }
            });
            if (!systemAdmin) {
                return res.status(404).json({
                    message: "System admin not found",
                    status: false
                });
            }
            // Prevent removal of protected admins
            if (systemAdmin.is_protected) {
                return res.status(403).json({
                    message: "Cannot remove role from protected system admin",
                    status: false
                });
            }
            const user = await userRepository.findOne({
                where: { user_id: systemAdmin.user_id }
            });
            if (!user) {
                return res.status(404).json({
                    message: "User not found",
                    status: false
                });
            }
            // Remove MasterAdmin role
            user.roles = user.roles.filter(role => role !== constants_1.UserRole.MasterAdmin);
            await userRepository.save(user);
            // Soft delete system admin record
            await systemAdminRepository.softDelete(adminId);
            // Log audit
            await AuditLogController_1.default.createAuditLog(AuditLog_entity_1.AuditActionType.AccessChange, req.user.user_id || null, 'User', user.user_id, null, null, { action: 'remove_master_admin_role' }, req.ip, req.get('user-agent'));
            return res.status(200).json({
                message: "Master admin role removed successfully",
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
    async ProtectMasterAdmin(req, res) {
        try {
            // Only MasterAdmin can protect master admins
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can protect master admins",
                    status: false
                });
            }
            const adminId = parseInt(req.params.id);
            const systemAdminRepository = data_source_1.AppDataSource.getRepository(SystemAdmin_entity_1.SystemAdmin);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const systemAdmin = await systemAdminRepository.findOne({
                where: { id: adminId }
            });
            if (!systemAdmin) {
                return res.status(404).json({
                    message: "System admin not found",
                    status: false
                });
            }
            systemAdmin.is_protected = true;
            await systemAdminRepository.save(systemAdmin);
            const user = await userRepository.findOne({
                where: { user_id: systemAdmin.user_id }
            });
            return res.status(200).json({
                message: "Master admin protected successfully",
                status: true,
                data: {
                    id: systemAdmin.id,
                    email: user?.email || '',
                    firstName: user?.first_name || null,
                    lastName: user?.last_name || null,
                    isActive: user?.status === constants_1.UserStatus.Active,
                    isProtected: true,
                    createdAt: systemAdmin.assigned_at,
                    updatedAt: systemAdmin.updated_at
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
exports.default = SystemAdminController;
//# sourceMappingURL=SystemAdminController.js.map