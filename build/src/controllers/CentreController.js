"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const Centre_entity_1 = require("../entity/Centre.entity");
const Organisation_entity_1 = require("../entity/Organisation.entity");
const User_entity_1 = require("../entity/User.entity");
const organisationFilter_1 = require("../util/organisationFilter");
const constants_1 = require("../util/constants");
const typeorm_1 = require("typeorm");
const UserCentre_entity_1 = require("../entity/UserCentre.entity");
const UserOrganisation_entity_1 = require("../entity/UserOrganisation.entity");
const mailSend_1 = require("../util/mailSend");
class CentreController {
    async CreateCentre(req, res) {
        try {
            const { name, organisation_id, status } = req.body;
            if (!name || !organisation_id) {
                return res.status(400).json({
                    message: "Name and organisation_id are required",
                    status: false
                });
            }
            const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
            // Check if organisation exists
            const organisation = await organisationRepository.findOne({
                where: { id: organisation_id }
            });
            if (!organisation) {
                return res.status(404).json({
                    message: "Organisation not found",
                    status: false
                });
            }
            // Check access permission (organisation-based)
            const canAccess = await (0, organisationFilter_1.canAccessOrganisation)(req.user, organisation_id, (0, organisationFilter_1.getScopeContext)(req));
            if (!canAccess) {
                return res.status(403).json({
                    message: "You do not have access to this organisation",
                    status: false
                });
            }
            const centre = centreRepository.create({
                name,
                organisation_id,
                status: status || Centre_entity_1.CentreStatus.Active
            });
            const savedCentre = await centreRepository.save(centre);
            return res.status(201).json({
                message: "Centre created successfully",
                status: true,
                data: savedCentre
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
    async GetCentres(req, res) {
        try {
            const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
            let queryBuilder = centreRepository.createQueryBuilder("centre")
                .leftJoinAndSelect("centre.organisation", "organisation")
                .where("centre.deleted_at IS NULL");
            // Filter by organisation if provided (optional query param)
            if (req.query.organisationId) {
                const orgId = parseInt(req.query.organisationId);
                queryBuilder.andWhere("centre.organisation_id = :orgId", { orgId });
            }
            // Central scope: organisation and centre-level filtering
            if (req.user) {
                await (0, organisationFilter_1.applyScope)(queryBuilder, req.user, "centre", {
                    organisationColumn: "centre.organisation_id",
                    centreColumn: "centre.id",
                    scopeContext: (0, organisationFilter_1.getScopeContext)(req)
                });
            }
            // Status filter
            if (req.query.status) {
                queryBuilder.andWhere("centre.status = :status", { status: req.query.status });
            }
            // Pagination
            if (req.query.meta === "true" && req.pagination) {
                queryBuilder.skip(req.pagination.skip).take(req.pagination.limit);
            }
            queryBuilder.orderBy("centre.createdAt", "DESC");
            const [centres, count] = await queryBuilder.getManyAndCount();
            return res.status(200).json({
                message: "Centres retrieved successfully",
                status: true,
                data: centres,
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
    async GetCentre(req, res) {
        try {
            const centreId = parseInt(req.params.id);
            const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
            const userCentreRepository = data_source_1.AppDataSource.getRepository(UserCentre_entity_1.UserCentre);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const centre = await centreRepository.findOne({
                where: { id: centreId },
                relations: ['organisation']
            });
            if (!centre) {
                return res.status(404).json({
                    message: "Centre not found",
                    status: false
                });
            }
            const canAccess = await (0, organisationFilter_1.canAccessCentre)(req.user, centre.id, (0, organisationFilter_1.getScopeContext)(req));
            if (!canAccess) {
                return res.status(403).json({
                    message: "You do not have access to this centre",
                    status: false
                });
            }
            const admins = await userCentreRepository.find({
                where: { centre_id: centre.id },
                relations: ['user']
            });
            const adminIds = admins.map(a => a.user_id);
            const adminUsers = await userRepository.find({
                where: { user_id: (0, typeorm_1.In)(adminIds) },
                select: ['user_id', 'first_name', 'last_name', 'email', 'roles']
            });
            const data = {
                ...centre,
                admins: adminUsers
            };
            return res.status(200).json({
                message: "Centre retrieved successfully",
                status: true,
                data: data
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
    async UpdateCentre(req, res) {
        try {
            const centreId = parseInt(req.params.id);
            const { name, status } = req.body;
            const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
            const centre = await centreRepository.findOne({
                where: { id: centreId },
                relations: ['organisation']
            });
            if (!centre) {
                return res.status(404).json({
                    message: "Centre not found",
                    status: false
                });
            }
            const canAccess = await (0, organisationFilter_1.canAccessCentre)(req.user, centre.id, (0, organisationFilter_1.getScopeContext)(req));
            if (!canAccess) {
                return res.status(403).json({
                    message: "You do not have access to this centre",
                    status: false
                });
            }
            if (name !== undefined)
                centre.name = name;
            if (status !== undefined)
                centre.status = status;
            const updatedCentre = await centreRepository.save(centre);
            return res.status(200).json({
                message: "Centre updated successfully",
                status: true,
                data: updatedCentre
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
    async ActivateCentre(req, res) {
        try {
            const centreId = parseInt(req.params.id);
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
            const canAccess = await (0, organisationFilter_1.canAccessCentre)(req.user, centre.id, (0, organisationFilter_1.getScopeContext)(req));
            if (!canAccess) {
                return res.status(403).json({
                    message: "You do not have access to this centre",
                    status: false
                });
            }
            centre.status = Centre_entity_1.CentreStatus.Active;
            const updatedCentre = await centreRepository.save(centre);
            return res.status(200).json({
                message: "Centre activated successfully",
                status: true,
                data: updatedCentre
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
    async SuspendCentre(req, res) {
        try {
            const centreId = parseInt(req.params.id);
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
            const canAccess = await (0, organisationFilter_1.canAccessCentre)(req.user, centre.id, (0, organisationFilter_1.getScopeContext)(req));
            if (!canAccess) {
                return res.status(403).json({
                    message: "You do not have access to this centre",
                    status: false
                });
            }
            centre.status = Centre_entity_1.CentreStatus.Suspended;
            const updatedCentre = await centreRepository.save(centre);
            return res.status(200).json({
                message: "Centre suspended successfully",
                status: true,
                data: updatedCentre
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
    async AssignAdminToCentre(req, res) {
        try {
            const centreId = parseInt(req.params.id);
            const { user_id } = req.body;
            if (!user_id) {
                return res.status(400).json({
                    message: "user_id is required",
                    status: false
                });
            }
            const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const userCentreRepository = data_source_1.AppDataSource.getRepository(UserCentre_entity_1.UserCentre);
            const userOrgRepository = data_source_1.AppDataSource.getRepository(UserOrganisation_entity_1.UserOrganisation);
            const centre = await centreRepository.findOne({
                where: { id: centreId },
                relations: ['organisation']
            });
            if (!centre) {
                return res.status(404).json({
                    message: "Centre not found",
                    status: false
                });
            }
            const canAccess = await (0, organisationFilter_1.canAccessCentre)(req.user, centre.id, (0, organisationFilter_1.getScopeContext)(req));
            if (!canAccess) {
                return res.status(403).json({
                    message: "You do not have access to this centre",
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
            // Validate user and centre belong to same organisation
            const userOrgs = await userOrgRepository.find({
                where: { user_id: user.user_id }
            });
            const userOrgIds = userOrgs.map(uo => uo.organisation_id);
            if (!userOrgIds.includes(centre.organisation_id)) {
                return res.status(400).json({
                    message: "User and centre must belong to the same organisation",
                    status: false
                });
            }
            // Create mapping in user_centres if not already present
            const existing = await userCentreRepository.findOne({
                where: { user_id: user.user_id, centre_id: centre.id }
            });
            if (!existing) {
                const uc = userCentreRepository.create({
                    user_id: user.user_id,
                    centre_id: centre.id
                });
                await userCentreRepository.save(uc);
            }
            // Add CentreAdmin role so JWT gets CentreAdmin for scoping
            if (!user.roles.includes(constants_1.UserRole.CentreAdmin)) {
                user.roles = [...user.roles, constants_1.UserRole.CentreAdmin];
                await userRepository.save(user);
            }
            // Send email notification (do not block response on email failures)
            await (0, mailSend_1.sendAdminAssignmentEmail)(user.email, {
                type: "centre",
                centreName: centre.name,
                organisationName: centre.organisation?.name,
                assignedByName: `${req.user?.first_name || ""} ${req.user?.last_name || ""}`.trim() || undefined,
            });
            return res.status(200).json({
                message: "Admin assigned to centre successfully",
                status: true,
                data: { centre_id: centreId, user_id }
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
    async RemoveAdminFromCentre(req, res) {
        try {
            const centreId = parseInt(req.params.id);
            const { user_id } = req.body;
            if (!user_id) {
                return res.status(400).json({
                    message: "user_id is required",
                    status: false
                });
            }
            const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
            const userCentreRepository = data_source_1.AppDataSource.getRepository(UserCentre_entity_1.UserCentre);
            const centre = await centreRepository.findOne({
                where: { id: centreId }
            });
            if (!centre) {
                return res.status(404).json({
                    message: "Centre not found",
                    status: false
                });
            }
            const canAccess = await (0, organisationFilter_1.canAccessCentre)(req.user, centre.id, (0, organisationFilter_1.getScopeContext)(req));
            if (!canAccess) {
                return res.status(403).json({
                    message: "You do not have access to this centre",
                    status: false
                });
            }
            // Remove user-centre mapping
            await userCentreRepository.delete({
                user_id,
                centre_id: centre.id
            });
            // Remove CentreAdmin role if user has no other centre assignments
            const remainingCentres = await userCentreRepository.count({
                where: { user_id }
            });
            if (remainingCentres === 0) {
                const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
                const user = await userRepository.findOne({ where: { user_id } });
                if (user?.roles.includes(constants_1.UserRole.CentreAdmin)) {
                    user.roles = user.roles.filter(role => role !== constants_1.UserRole.CentreAdmin);
                    await userRepository.save(user);
                }
            }
            return res.status(200).json({
                message: "Admin removed from centre successfully",
                status: true,
                data: { centre_id: centreId, user_id }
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
    async SetCentreAdmins(req, res) {
        try {
            const centreId = parseInt(req.params.id);
            const user_ids = Array.isArray(req.body.user_ids) ? req.body.user_ids : [];
            const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const userCentreRepository = data_source_1.AppDataSource.getRepository(UserCentre_entity_1.UserCentre);
            const userOrgRepository = data_source_1.AppDataSource.getRepository(UserOrganisation_entity_1.UserOrganisation);
            const centre = await centreRepository.findOne({
                where: { id: centreId },
                relations: ['organisation']
            });
            if (!centre) {
                return res.status(404).json({
                    message: "Centre not found",
                    status: false
                });
            }
            const canAccess = await (0, organisationFilter_1.canAccessCentre)(req.user, centre.id, (0, organisationFilter_1.getScopeContext)(req));
            if (!canAccess) {
                return res.status(403).json({
                    message: "You do not have access to this centre",
                    status: false
                });
            }
            // Fetch users, validate same organisation, and reset mappings
            let users = [];
            if (user_ids.length > 0) {
                users = await userRepository.find({ where: { user_id: (0, typeorm_1.In)(user_ids) } });
                const userOrgRows = await userOrgRepository.find({
                    where: { user_id: (0, typeorm_1.In)(user_ids) }
                });
                const userIdToOrgIds = new Map();
                for (const row of userOrgRows) {
                    const arr = userIdToOrgIds.get(row.user_id) || [];
                    arr.push(row.organisation_id);
                    userIdToOrgIds.set(row.user_id, arr);
                }
                // for (const u of users) {
                //     const orgIds = userIdToOrgIds.get(u.user_id) || [];
                //     if (!orgIds.includes(centre.organisation_id)) {
                //         return res.status(400).json({
                //             message: `User ${u.user_id} does not belong to the centre's organisation`,
                //             status: false
                //         });
                //     }
                // }
            }
            // Get user_ids currently assigned to this centre (to clean up CentreAdmin when removed)
            const existingMappings = await userCentreRepository.find({
                where: { centre_id: centre.id },
                select: ['user_id']
            });
            const previousUserIds = [...new Set(existingMappings.map(m => m.user_id))];
            const prevSet = new Set(previousUserIds);
            const newlyAddedUserIds = user_ids.filter(id => !prevSet.has(id));
            // Remove existing mappings for this centre
            await userCentreRepository.delete({ centre_id: centre.id });
            // Insert new mappings and add CentreAdmin role to each user
            if (users.length > 0) {
                const newMappings = users.map(u => userCentreRepository.create({
                    user_id: u.user_id,
                    centre_id: centre.id
                }));
                await userCentreRepository.save(newMappings);
                for (const u of users) {
                    if (!u.roles.includes(constants_1.UserRole.CentreAdmin)) {
                        u.roles = [...u.roles, constants_1.UserRole.CentreAdmin];
                        await userRepository.save(u);
                    }
                }
            }
            if (newlyAddedUserIds.length > 0) {
                const newUsers = users.filter(u => newlyAddedUserIds.includes(u.user_id));
                for (const user of newUsers) {
                    await (0, mailSend_1.sendAdminAssignmentEmail)(user.email, {
                        type: "centre",
                        centreName: centre.name,
                        organisationName: centre.organisation?.name,
                        assignedByName: `${req.user?.first_name || ""} ${req.user?.last_name || ""}`.trim() || undefined,
                    });
                }
            }
            // Remove CentreAdmin from users who were removed from this centre and have no other centres
            const removedUserIds = previousUserIds.filter(id => !user_ids.includes(id));
            for (const uid of removedUserIds) {
                const remaining = await userCentreRepository.count({ where: { user_id: uid } });
                if (remaining === 0) {
                    const u = await userRepository.findOne({ where: { user_id: uid } });
                    if (u?.roles.includes(constants_1.UserRole.CentreAdmin)) {
                        u.roles = u.roles.filter(role => role !== constants_1.UserRole.CentreAdmin);
                        await userRepository.save(u);
                    }
                }
            }
            return res.status(200).json({
                message: "Centre admins updated successfully",
                status: true,
                data: { centre_id: centreId, user_ids }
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
    // Get centres assigned to a given user
    async GetUserCentres(req, res) {
        try {
            const userId = parseInt(req.params.userId);
            const userCentreRepository = data_source_1.AppDataSource.getRepository(UserCentre_entity_1.UserCentre);
            const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
            // Ensure caller has organisation-level access; leverage existing centre/org filters via getAccessibleCentreIds
            const accessibleCentreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, (0, organisationFilter_1.getScopeContext)(req));
            const userCentres = await userCentreRepository.find({
                where: { user_id: userId }
            });
            let centreIds = userCentres.map(uc => uc.centre_id);
            if (accessibleCentreIds !== null) {
                centreIds = centreIds.filter(id => accessibleCentreIds.includes(id));
            }
            if (!centreIds.length) {
                return res.status(200).json({
                    message: "User centres retrieved successfully",
                    status: true,
                    data: []
                });
            }
            const centres = await centreRepository.findByIds(centreIds);
            return res.status(200).json({
                message: "User centres retrieved successfully",
                status: true,
                data: centres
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
    // Get users assigned to a given centre
    async GetCentreUsers(req, res) {
        try {
            const centreId = parseInt(req.params.id);
            const canAccess = await (0, organisationFilter_1.canAccessCentre)(req.user, centreId, (0, organisationFilter_1.getScopeContext)(req));
            if (!canAccess) {
                return res.status(403).json({
                    message: "You do not have access to this centre",
                    status: false
                });
            }
            const userCentreRepository = data_source_1.AppDataSource.getRepository(UserCentre_entity_1.UserCentre);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const mappings = await userCentreRepository.find({
                where: { centre_id: centreId }
            });
            const userIds = mappings.map(m => m.user_id);
            if (!userIds.length) {
                return res.status(200).json({
                    message: "Centre users retrieved successfully",
                    status: true,
                    data: []
                });
            }
            const users = await userRepository.findByIds(userIds);
            return res.status(200).json({
                message: "Centre users retrieved successfully",
                status: true,
                data: users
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
exports.default = CentreController;
//# sourceMappingURL=CentreController.js.map