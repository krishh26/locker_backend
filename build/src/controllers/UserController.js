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
Object.defineProperty(exports, "__esModule", { value: true });
const User_entity_1 = require("../entity/User.entity");
const data_source_1 = require("../data-source");
const bcrypt_1 = require("../util/bcrypt");
const JwtAuth_1 = require("../util/JwtAuth");
const Learner_entity_1 = require("../entity/Learner.entity");
const typeorm_1 = require("typeorm");
const aws_1 = require("../util/aws");
const mailSend_1 = require("../util/mailSend");
const constants_1 = require("../util/constants");
const UserCourse_entity_1 = require("../entity/UserCourse.entity");
const Employer_entity_1 = require("../entity/Employer.entity");
const typeorm_2 = require("typeorm");
const AssignmentSignature_entity_1 = require("../entity/AssignmentSignature.entity");
const AssignmentMapping_entity_1 = require("../entity/AssignmentMapping.entity");
const UserEmployers_entity_1 = require("../entity/UserEmployers.entity");
const organisationFilter_1 = require("../util/organisationFilter");
/**
 * Same `data` shape as GET /user/get (password stripped; includes assigned_* and org centres tree).
 * Module-level so Express can call controller methods without losing `this`.
 */
async function buildUserProfileForClient(userId) {
    const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
    const user = await userRepository.findOne({
        where: { user_id: userId },
        relations: {
            userEmployers: {
                employer: true
            },
            userOrganisations: {
                organisation: true
            },
            userCentres: {
                centre: true
            }
        }
    });
    if (!user) {
        return null;
    }
    const assignedEmployers = user.userEmployers?.map(ue => ({
        employer_id: ue.employer.employer_id,
        employer_name: ue.employer.employer_name
    })) || [];
    const assignedOrganisations = user.userOrganisations?.map(uo => ({
        id: uo.organisation.id,
        name: uo.organisation.name
    })) || [];
    const orgIds = assignedOrganisations.map(o => o.id);
    let centresByOrg = {};
    if (orgIds.length) {
        const { Centre } = await Promise.resolve().then(() => __importStar(require("../entity/Centre.entity")));
        const centreRepo = data_source_1.AppDataSource.getRepository(Centre);
        const centres = await centreRepo.find({
            where: { organisation_id: (0, typeorm_2.In)(orgIds) },
            select: ["id", "name", "status", "organisation_id"],
        });
        const activeCentres = centres.filter((c) => c.status === "active");
        centresByOrg = activeCentres.reduce((acc, centre) => {
            const orgId = centre.organisation_id;
            if (!acc[orgId])
                acc[orgId] = [];
            acc[orgId].push({
                id: centre.id,
                name: centre.name,
                status: centre.status,
            });
            return acc;
        }, {});
    }
    const enrichedAssignedOrganisations = assignedOrganisations.map(org => ({
        ...org,
        centres: centresByOrg[org.id] ?? [],
    }));
    const assignedCentres = user.userCentres?.map(uc => ({
        id: uc.centre.id,
        name: uc.centre.name
    })) || [];
    delete user.password;
    return {
        ...user,
        assigned_employers: assignedEmployers,
        assigned_organisations: enrichedAssignedOrganisations,
        assigned_centers: assignedCentres
    };
}
class UserController {
    async CreateUser(req, res) {
        try {
            const { user_name, first_name, last_name, email, password, confirmPassword, roles, line_manager_id } = req.body;
            if (!user_name || !first_name || !last_name || !email || !password || !roles || !confirmPassword) {
                return res.status(400).json({
                    message: "All Field Required",
                    status: false
                });
            }
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const userEmail = await userRepository.findOne({ where: { email: email } });
            if (userEmail) {
                return res.status(409).json({
                    message: "Email already exist",
                    status: false
                });
            }
            if (password !== confirmPassword) {
                return res.status(400).json({
                    message: "Password and confrim password not match",
                    status: false
                });
            }
            if (roles.includes(constants_1.UserRole.Admin)) {
                req.body.password_changed = true;
            }
            // Validate line manager if provided
            if (line_manager_id) {
                const lineManager = await userRepository.findOne({
                    where: { user_id: line_manager_id }
                });
                if (!lineManager) {
                    return res.status(400).json({
                        message: "Line manager not found",
                        status: false
                    });
                }
                if (!lineManager.roles.includes(constants_1.UserRole.LineManager)) {
                    return res.status(400).json({
                        message: "Selected user is not a line manager",
                        status: false
                    });
                }
            }
            req.body.password = await (0, bcrypt_1.bcryptpassword)(req.body.password);
            const user = await userRepository.create({
                ...req.body,
                line_manager: line_manager_id ? { user_id: line_manager_id } : null
            });
            const users = await userRepository.save(user);
            if (Array.isArray(req.body.employer_ids) && req.body.employer_ids.length) {
                const userEmployerRepo = data_source_1.AppDataSource.getRepository(UserEmployers_entity_1.UserEmployer);
                const mappings = req.body.employer_ids.map((employer_id) => userEmployerRepo.create({
                    user: { user_id: users.user_id },
                    employer: { employer_id }
                }));
                await userEmployerRepo.save(mappings);
            }
            // Trainer must have exactly one organisation and one centre (centre selection mandatory)
            const isTrainer = Array.isArray(roles) && roles.includes(constants_1.UserRole.Trainer);
            if (isTrainer) {
                if (!Array.isArray(req.body.organisation_ids) || req.body.organisation_ids.length !== 1) {
                    return res.status(400).json({
                        message: "Trainer must have exactly one organisation assigned.",
                        status: false
                    });
                }
                if (!Array.isArray(req.body.centre_ids) || req.body.centre_ids.length !== 1) {
                    return res.status(400).json({
                        message: "Trainer must have exactly one centre assigned. Centre selection is mandatory.",
                        status: false
                    });
                }
                const orgId = req.body.organisation_ids[0];
                const centreId = req.body.centre_ids[0];
                if (req.user && !(await (0, organisationFilter_1.canAccessOrganisation)(req.user, orgId, (0, organisationFilter_1.getScopeContext)(req)))) {
                    return res.status(403).json({
                        message: "You do not have access to assign this organisation.",
                        status: false
                    });
                }
                if (req.user && !(await (0, organisationFilter_1.canAccessCentre)(req.user, centreId, (0, organisationFilter_1.getScopeContext)(req)))) {
                    return res.status(403).json({
                        message: "You do not have access to assign this centre.",
                        status: false
                    });
                }
                const centreBelongsToOrg = await (0, organisationFilter_1.validateCentreOrganisation)(centreId, orgId);
                if (!centreBelongsToOrg) {
                    return res.status(400).json({
                        message: "Centre does not belong to the specified organisation.",
                        status: false
                    });
                }
            }
            // Handle organisation_ids assignment (one organisation per user)
            if (Array.isArray(req.body.organisation_ids) && req.body.organisation_ids.length) {
                if (req.body.organisation_ids.length > 1) {
                    return res.status(400).json({
                        message: "A user can only belong to one organisation.",
                        status: false
                    });
                }
                const { UserOrganisation } = await Promise.resolve().then(() => __importStar(require("../entity/UserOrganisation.entity")));
                const { Organisation } = await Promise.resolve().then(() => __importStar(require("../entity/Organisation.entity")));
                const userOrganisationRepo = data_source_1.AppDataSource.getRepository(UserOrganisation);
                const organisationRepo = data_source_1.AppDataSource.getRepository(Organisation);
                // Validate that all organisation IDs exist
                const organisations = await organisationRepo.find({
                    where: { id: (0, typeorm_2.In)(req.body.organisation_ids) }
                });
                if (organisations.length !== req.body.organisation_ids.length) {
                    return res.status(400).json({
                        message: "One or more organisation IDs are invalid",
                        status: false
                    });
                }
                const organisationMappings = req.body.organisation_ids.map((organisation_id) => userOrganisationRepo.create({
                    user: { user_id: users.user_id },
                    organisation: { id: organisation_id }
                }));
                await userOrganisationRepo.save(organisationMappings);
            }
            // Handle centre_ids for Trainer (exactly one centre)
            if (Array.isArray(req.body.centre_ids) && req.body.centre_ids.length === 1) {
                const { UserCentre } = await Promise.resolve().then(() => __importStar(require("../entity/UserCentre.entity")));
                const userCentreRepo = data_source_1.AppDataSource.getRepository(UserCentre);
                const centreId = req.body.centre_ids[0];
                const userCentre = userCentreRepo.create({
                    user_id: users.user_id,
                    centre_id: centreId
                });
                await userCentreRepo.save(userCentre);
            }
            res.status(200).json({
                message: "User create successfully",
                status: true,
                data: users
            });
            (0, mailSend_1.sendPasswordByEmail)(user_name, users.email, req.body.confirmPassword);
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
    async GetUser(req, res) {
        try {
            const id = parseInt(req.user.user_id.toString());
            const data = await buildUserProfileForClient(id);
            if (!data) {
                return res.status(404).json({
                    message: "User does not exist",
                    status: false
                });
            }
            return res.status(200).json({
                message: "User fetched successfully",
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
    async UpdateUser(req, res) {
        try {
            const { user_name, first_name, last_name, sso_id, mobile, phone, roles, time_zone, email, status, line_manager_id } = req.body;
            const userId = parseInt(req.params.id);
            if (!user_name && !first_name && !last_name && !sso_id && !mobile && !phone && !roles && !time_zone && !email && !status) {
                return res.status(400).json({
                    message: "At least one field required",
                    status: false
                });
            }
            // if (req.tokenrole !== UserRole.Admin && (Boolean(roles?.length) || Boolean(email) || Boolean(mobile) || Boolean(sso_id))) {
            //     return res.status(401).json({
            //         message: "Admin role is required",
            //         status: false
            //     })
            // }
            const userEmployerRepo = data_source_1.AppDataSource.getRepository(UserEmployers_entity_1.UserEmployer);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const user = await userRepository.findOne({
                where: { user_id: userId },
            });
            if (!user) {
                return res.status(404).json({
                    message: "User does not exist",
                    status: false
                });
            }
            if (user.email !== email) {
                const user = await userRepository.findOne({
                    where: { email },
                });
                if (user) {
                    return res.status(404).json({
                        message: "email already exists",
                        status: false
                    });
                }
            }
            for (const key in req.body) {
                user[key] = req.body[key];
            }
            if (Array.isArray(req.body.employer_ids)) {
                // remove old mappings
                await userEmployerRepo.delete({
                    user: { user_id: userId }
                });
                // insert new mappings
                const mappings = req.body.employer_ids.map((employer_id) => userEmployerRepo.create({
                    user: { user_id: userId },
                    employer: { employer_id }
                }));
                await userEmployerRepo.save(mappings);
            }
            if (line_manager_id) {
                const lineManager = await userRepository.findOne({
                    where: { user_id: line_manager_id }
                });
                console.log(lineManager);
                if (!lineManager) {
                    return res.status(400).json({
                        message: "Line manager not found",
                        status: false
                    });
                }
                console.log(lineManager.roles.includes(constants_1.UserRole.LineManager));
                if (!lineManager.roles.includes(constants_1.UserRole.LineManager)) {
                    return res.status(400).json({
                        message: "Selected user is not a line manager",
                        status: false
                    });
                }
                user.line_manager = line_manager_id ? line_manager_id : null;
            }
            // Handle organisation_ids assignment (one organisation per user)
            if (Array.isArray(req.body.organisation_ids)) {
                if (req.body.organisation_ids.length > 1) {
                    return res.status(400).json({
                        message: "A user can only belong to one organisation.",
                        status: false
                    });
                }
                const { UserOrganisation } = await Promise.resolve().then(() => __importStar(require("../entity/UserOrganisation.entity")));
                const { Organisation } = await Promise.resolve().then(() => __importStar(require("../entity/Organisation.entity")));
                const userOrganisationRepo = data_source_1.AppDataSource.getRepository(UserOrganisation);
                const organisationRepo = data_source_1.AppDataSource.getRepository(Organisation);
                // Remove old mappings
                await userOrganisationRepo.delete({
                    user: { user_id: userId }
                });
                // Insert new mappings if organisation_ids array is not empty
                if (req.body.organisation_ids.length > 0) {
                    // Validate that all organisation IDs exist
                    const organisations = await organisationRepo.find({
                        where: { id: (0, typeorm_2.In)(req.body.organisation_ids) }
                    });
                    if (organisations.length !== req.body.organisation_ids.length) {
                        return res.status(400).json({
                            message: "One or more organisation IDs are invalid",
                            status: false
                        });
                    }
                    const organisationMappings = req.body.organisation_ids.map((organisation_id) => userOrganisationRepo.create({
                        user: { user_id: userId },
                        organisation: { id: organisation_id }
                    }));
                    await userOrganisationRepo.save(organisationMappings);
                }
            }
            // Trainer must have exactly one centre (centre selection mandatory)
            const isTrainer = Array.isArray(roles) && roles.includes(constants_1.UserRole.Trainer);
            if (isTrainer) {
                if (!Array.isArray(req.body.centre_ids) || req.body.centre_ids.length !== 1) {
                    return res.status(400).json({
                        message: "Trainer must have exactly one centre assigned. Centre selection is mandatory.",
                        status: false
                    });
                }
                const centreId = req.body.centre_ids[0];
                let orgId = Array.isArray(req.body.organisation_ids) && req.body.organisation_ids.length === 1 ? req.body.organisation_ids[0] : undefined;
                if (orgId == null) {
                    const { UserOrganisation } = await Promise.resolve().then(() => __importStar(require("../entity/UserOrganisation.entity")));
                    const uoRepo = data_source_1.AppDataSource.getRepository(UserOrganisation);
                    const uo = await uoRepo.findOne({ where: { user_id: userId }, select: ['organisation_id'] });
                    orgId = uo?.organisation_id;
                }
                if (orgId != null) {
                    if (req.user && !(await (0, organisationFilter_1.canAccessCentre)(req.user, centreId, (0, organisationFilter_1.getScopeContext)(req)))) {
                        return res.status(403).json({
                            message: "You do not have access to assign this centre.",
                            status: false
                        });
                    }
                    const centreBelongsToOrg = await (0, organisationFilter_1.validateCentreOrganisation)(centreId, orgId);
                    if (!centreBelongsToOrg) {
                        return res.status(400).json({
                            message: "Centre does not belong to the specified organisation.",
                            status: false
                        });
                    }
                }
                const { UserCentre } = await Promise.resolve().then(() => __importStar(require("../entity/UserCentre.entity")));
                const userCentreRepo = data_source_1.AppDataSource.getRepository(UserCentre);
                await userCentreRepo.delete({ user_id: userId });
                await userCentreRepo.save(userCentreRepo.create({ user_id: userId, centre_id: centreId }));
            }
            const updatedUser = await userRepository.save(user);
            return res.status(200).json({
                message: "User updated successfully",
                status: true,
                data: updatedUser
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
    async LoginUser(req, res) {
        try {
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const learnerRepository = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
            const { email, password } = req.body;
            if (!email || !password) {
                return res.status(400).json({
                    message: "Email and password field required",
                    status: false
                });
            }
            let user = await userRepository.findOne({
                where: { email: email },
            });
            if (!user) {
                return res.status(404).json({
                    message: "Invalid credentials, please try again.",
                    status: false
                });
            }
            const hashedPassword = await (0, bcrypt_1.comparepassword)(password, user.password);
            if (hashedPassword !== true) {
                return res.status(402).json({
                    message: "Invalid credentials, please try again.",
                    status: true
                });
            }
            delete user.password;
            delete user.created_at;
            delete user.updated_at;
            delete user.deleted_at;
            const learner = await learnerRepository.findOne({ where: { user_id: user.user_id } });
            if (learner) {
                user.learner_id = learner.learner_id;
                learner.last_login = new Date();
                learnerRepository.save(learner);
            }
            const role = (0, constants_1.getHighestPriorityRole)(user.roles);
            let accessToken = (0, JwtAuth_1.generateToken)({
                ...user,
                displayName: user.first_name + " " + user.last_name,
                role
            });
            let responce = {
                password_changed: user.password_changed,
                accessToken: accessToken,
                user: { ...user, role }
            };
            return res.status(200).json({
                data: responce,
                message: "Login successful",
                status: true
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false
            });
        }
    }
    async UpdatePassword(req, res) {
        try {
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const { email, password } = req.body;
            if (!email || !password) {
                return res.status(400).json({
                    message: "Email and password field required",
                    status: false
                });
            }
            const user = await userRepository.findOne({
                where: { email: email },
            });
            if (!user) {
                return res.status(404).json({
                    message: "User does not exist",
                    status: false
                });
            }
            const hashedPassword = await (0, bcrypt_1.bcryptpassword)(req.body.password);
            user.password = hashedPassword;
            if (!user.password_changed) {
                user.password_changed = true;
            }
            await userRepository.save(user);
            return res.status(200).json({
                message: "Password changed successfully",
                status: true
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false
            });
        }
    }
    async ChangePassword(req, res) {
        try {
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const { currentPassword, newPassword, confirmPassword, user_id } = req.body;
            if (!currentPassword || !newPassword || !confirmPassword || !user_id) {
                return res.status(400).json({
                    message: "All field required",
                    status: false
                });
            }
            if (newPassword !== confirmPassword) {
                return res.status(400).json({
                    message: "New password and Confirm Password must be the same",
                    status: false
                });
            }
            const user = await userRepository.findOne({ where: { user_id } });
            if (!user) {
                return res.status(404).json({
                    message: "User does not exist",
                    status: false
                });
            }
            const compated = await (0, bcrypt_1.comparepassword)(currentPassword, user.password);
            if (!compated) {
                return res.status(400).json({
                    message: "Current password is incorrect",
                    status: false
                });
            }
            const hashedPassword = await (0, bcrypt_1.bcryptpassword)(newPassword);
            user.password = hashedPassword;
            if (!user.password_changed) {
                user.password_changed = true;
            }
            await userRepository.save(user);
            return res.status(200).json({
                message: "Password changed successfully",
                status: true
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false
            });
        }
    }
    async mailPassword(req, res) {
        try {
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const { email } = req.body;
            if (!email) {
                return res.status(400).json({
                    message: "Email field required",
                    status: false
                });
            }
            const user = await userRepository.findOne({ where: { email } });
            if (!user) {
                return res.status(404).json({
                    message: "User does not exist",
                    status: false
                });
            }
            const role = (0, constants_1.getHighestPriorityRole)(user.roles);
            let accessToken = (0, JwtAuth_1.generateToken)({
                ...user,
                displayName: user.first_name + " " + user.last_name,
                role
            }, '24h');
            await (0, mailSend_1.resetPasswordByEmail)(email, `${process.env.FRONTEND}/reset-password?token=${accessToken}`);
            return res.status(200).json({
                message: "Password reset main send successfully",
                status: true
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false
            });
        }
    }
    async DeleteUser(req, res) {
        try {
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const learnerRepository = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
            const id = parseInt(req.params.id);
            const user = await userRepository.findOne({ where: { user_id: id } });
            if (!user) {
                return res.status(404).json({
                    message: "User does not exist",
                    status: false
                });
            }
            // if (user.role === UserRole.Admin) {
            //     return res.status(403).json({
            //         message: "Deleting admin account is restricted",
            //         status: false
            //     })
            // }
            // if (user?.avatar) {
            //     deleteFromS3(user.avatar)
            // }
            const learners = await learnerRepository.findOneBy({ user_id: (0, typeorm_1.Equal)(id) });
            if (learners) {
                await learnerRepository.softDelete(learners.learner_id);
            }
            await userRepository.softDelete(id);
            return res.status(200).json({
                message: "User deleted successfully",
                status: true
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false
            });
        }
    }
    async GetUserList(req, res) {
        try {
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const qb = userRepository.createQueryBuilder("user")
                .leftJoinAndSelect('user.line_manager', 'line_manager')
                .leftJoinAndSelect('user.userEmployers', 'userEmployers')
                .leftJoinAndSelect('userEmployers.employer', 'employer');
            // Apply scope: organisation for OrgAdmin/AccountManager, centre for CentreAdmin and organisationadmin (from UserOrganisation)
            if (req.user) {
                await (0, organisationFilter_1.addUserScopeFilter)(qb, req.user, 'user', (0, organisationFilter_1.getScopeContext)(req));
            }
            if (req.query.role) {
                qb.andWhere(":role = ANY(user.roles)", { role: req.query.role });
                if (req.query.keyword) {
                    qb.andWhere("(user.email ILIKE :keyword OR user.user_name ILIKE :keyword OR user.first_name ILIKE :keyword OR user.last_name ILIKE :keyword)", { keyword: `%${req.query.keyword}%` });
                }
            }
            else if (req.query.keyword) {
                qb.andWhere("((user.email ILIKE :keyword OR user.user_name ILIKE :keyword OR user.first_name ILIKE :keyword OR user.last_name ILIKE :keyword) AND (ARRAY_LENGTH(user.roles, 1) != 1 OR 'Learner' <> ANY(user.roles)))", { keyword: `%${req.query.keyword}%` });
            }
            else {
                qb.andWhere("(ARRAY_LENGTH(user.roles, 1) != 1 OR 'Learner' <> ANY(user.roles))");
            }
            if (req.query.meta === "true") {
                qb
                    .skip(Number(req.pagination.skip))
                    .take(Number(req.pagination.limit));
            }
            const [users, count] = await qb
                .orderBy("user.user_id", "ASC")
                .getManyAndCount();
            // Add calculated fields for trainers
            const userCourseRepository = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
            const learnerRepository = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
            const enhancedUsers = await Promise.all(users.map(async (user) => {
                let additionalFields = {};
                // Check if user is a trainer and add trainer-specific fields
                if (user.roles && user.roles.includes(constants_1.UserRole.Trainer)) {
                    // Get number of active learners for this trainer
                    const activeLearnerCount = await userCourseRepository
                        .createQueryBuilder('uc')
                        .leftJoin('uc.learner_id', 'learner')
                        .where('uc.trainer_id = :trainerId', { trainerId: user.user_id })
                        .andWhere('learner.deleted_at IS NULL')
                        .getCount();
                    additionalFields = {
                        //date_last_logged_in: user.last_login,
                        number_of_active_learners: activeLearnerCount
                    };
                }
                return {
                    ...user,
                    line_manager: user.line_manager,
                    ...additionalFields,
                    assigned_employers: user.userEmployers?.map((ue) => ({
                        employer_id: ue.employer?.employer_id,
                        employer_name: ue.employer?.employer_name
                    })) || [],
                };
            }));
            return res.status(200).json({
                message: "Users fetched successfully",
                status: true,
                data: enhancedUsers,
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
    async GetUserById(req, res) {
        try {
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const userId = parseInt(req.params.id);
            if (isNaN(userId)) {
                return res.status(400).json({
                    message: "Invalid user ID",
                    status: false
                });
            }
            const user = await userRepository.findOne({
                where: { user_id: userId },
                relations: {
                    line_manager: true,
                    userEmployers: {
                        employer: true
                    },
                    userOrganisations: {
                        organisation: true
                    },
                    userCentres: {
                        centre: true
                    }
                }
            });
            if (!user) {
                return res.status(404).json({
                    message: "User does not exist",
                    status: false
                });
            }
            // Add organization filtering - only return user if accessible
            if (req.user) {
                const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, (0, organisationFilter_1.getScopeContext)(req));
                if (accessibleIds !== null) {
                    // Not MasterAdmin - check if user belongs to accessible orgs
                    const userOrgIds = user.userOrganisations?.map(uo => uo.organisation.id) || [];
                    if (userOrgIds.length > 0) {
                        const hasAccess = userOrgIds.some(orgId => accessibleIds.includes(orgId));
                        if (!hasAccess) {
                            return res.status(403).json({
                                message: "You do not have access to this user",
                                status: false
                            });
                        }
                    }
                    else if (accessibleIds.length > 0) {
                        // User has no org assignment but requester has orgs - deny access
                        return res.status(403).json({
                            message: "You do not have access to this user",
                            status: false
                        });
                    }
                }
            }
            const assignedEmployers = user.userEmployers?.map(ue => ({
                employer_id: ue.employer.employer_id,
                employer_name: ue.employer.employer_name
            })) || [];
            const assignedOrganisations = user.userOrganisations?.map(uo => ({
                id: uo.organisation.id,
                name: uo.organisation.name
            })) || [];
            const assignedCentres = user.userCentres?.map(uc => ({
                id: uc.centre.id,
                name: uc.centre.name
            })) || [];
            // Add calculated fields for trainers
            let additionalFields = {};
            if (user.roles && user.roles.includes(constants_1.UserRole.Trainer)) {
                const userCourseRepository = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
                const activeLearnerCount = await userCourseRepository
                    .createQueryBuilder('uc')
                    .leftJoin('uc.learner_id', 'learner')
                    .where('uc.trainer_id = :trainerId', { trainerId: user.user_id })
                    .andWhere('learner.deleted_at IS NULL')
                    .getCount();
                additionalFields = {
                    number_of_active_learners: activeLearnerCount
                };
            }
            delete user.password;
            return res.status(200).json({
                message: "User fetched successfully",
                status: true,
                data: {
                    ...user,
                    ...additionalFields,
                    assigned_employers: assignedEmployers,
                    assigned_organisations: assignedOrganisations,
                    assigned_centers: assignedCentres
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
    async getPendingSignatures(req, res) {
        try {
            //get only is_requested is true
            const userId = parseInt(req.params.id);
            const signatureRepository = data_source_1.AppDataSource.getRepository(AssignmentSignature_entity_1.AssignmentSignature);
            const pendingRows = await signatureRepository.createQueryBuilder('sig')
                .leftJoinAndSelect('sig.mapping', 'mapping')
                .leftJoinAndSelect('mapping.assignment', 'assignment')
                .leftJoinAndSelect('mapping.course', 'course')
                .leftJoin('sig.user', 'sig_user')
                .where('sig_user.user_id = :userId', { userId })
                .andWhere('sig.is_requested = true')
                .andWhere('sig.is_signed = false')
                .orderBy('sig.requested_at', 'DESC')
                .getMany();
            const seen = new Set();
            const assignmentIds = [];
            for (const row of pendingRows) {
                const aid = row.mapping?.assignment?.assignment_id || row.assignment?.assignment_id;
                if (!aid || seen.has(aid))
                    continue;
                seen.add(aid);
                assignmentIds.push(aid);
            }
            if (!assignmentIds.length) {
                return res.status(200).json({ message: 'Pending signatures', status: true, data: [] });
            }
            const fullSignatures = await signatureRepository.createQueryBuilder('sig')
                .leftJoinAndSelect('sig.user', 'sig_user')
                .leftJoinAndSelect('sig.requested_by', 'requested_by_user')
                .leftJoinAndSelect('sig.mapping', 'mapping')
                .leftJoinAndSelect('mapping.assignment', 'assignment')
                .where('assignment.assignment_id IN (:...ids)', { ids: assignmentIds })
                .getMany();
            // Fetch mapping(s) for these assignments to obtain course information (fallback to assignment.course_id)
            const mappingRepo = data_source_1.AppDataSource.getRepository(AssignmentMapping_entity_1.AssignmentMapping);
            const mappings = await mappingRepo.createQueryBuilder('mapping')
                .leftJoinAndSelect('mapping.course', 'course')
                .leftJoinAndSelect('mapping.assignment', 'assignment')
                .where('assignment.assignment_id IN (:...ids)', { ids: assignmentIds })
                .select(['mapping', 'course.course_id', 'course.course_name', 'assignment.assignment_id'])
                .getMany();
            const mappingMap = new Map();
            mappings.forEach(m => {
                const aid = m.assignment?.assignment_id;
                if (!aid)
                    return;
                // Prefer first mapping per assignment (keeps existing single-course behavior)
                if (!mappingMap.has(aid))
                    mappingMap.set(aid, m);
            });
            const data = assignmentIds.map((aid) => {
                const row = pendingRows.find(pr => (pr.mapping?.assignment?.assignment_id || pr.assignment?.assignment_id) === aid);
                const signatures = fullSignatures
                    .filter(s => (s.mapping?.assignment?.assignment_id || s.assignment?.assignment_id) === aid)
                    .map(s => ({
                    id: s.id,
                    role: s.role,
                    user_id: s.user?.user_id || null,
                    name: s.user ? (s.user.first_name + ' ' + s.user.last_name).trim() : null,
                    is_requested: s.is_requested,
                    is_signed: s.is_signed,
                    requested_at: s.requested_at,
                    requested_by: s.requested_by?.user_id,
                    requested_by_name: s.requested_by ? (s.requested_by.first_name + ' ' + s.requested_by.last_name).trim() : null,
                    signed_at: s.signed_at
                }));
                const mapping = mappingMap.get(aid);
                const courseFromMapping = mapping?.course;
                const assignmentObj = row?.mapping?.assignment || row?.assignment;
                return {
                    assignment_id: aid,
                    assignment_name: assignmentObj?.title || null,
                    course_id: courseFromMapping?.course_id || assignmentObj?.course_id?.course_id,
                    course_name: courseFromMapping?.course_name || assignmentObj?.course_id?.course_name,
                    assignment_created_at: assignmentObj?.created_at,
                    assignment_created_by: assignmentObj?.user?.user_id,
                    assignment_created_by_name: assignmentObj?.user ? (assignmentObj?.user.first_name + ' ' + assignmentObj?.user.last_name).trim() : null,
                    signatures
                };
            });
            return res.status(200).json({ message: 'Pending signatures', status: true, data });
        }
        catch (error) {
            return res.status(500).json({ message: 'Internal Server Error', status: false, error: error.message });
        }
    }
    async UploadAvatar(req, res) {
        try {
            let userId = parseInt(req.user.user_id);
            if (req.body.user_id) {
                userId = req.body.user_id;
            }
            if (!req.file) {
                return res.status(400).json({
                    message: "Avatar Field Required ",
                    status: false
                });
            }
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const user = await userRepository.findOne({
                where: { user_id: userId },
            });
            if (!user) {
                return res.status(404).json({
                    message: "User does not exist",
                    status: false
                });
            }
            if (user.avatar) {
                (0, aws_1.deleteFromS3)(user.avatar);
            }
            user.avatar = await (0, aws_1.uploadToS3)(req.file, "avatar");
            await userRepository.save(user);
            let accessToken = (0, JwtAuth_1.generateToken)({ ...user, displayName: user.first_name + " " + user.last_name, role: req.body.role });
            return res.status(200).json({
                message: "Avatar uploaded successfully",
                status: true,
                data: accessToken,
                avatar: user.avatar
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
    async ChangeUserRole(req, res) {
        try {
            const user_id = parseInt(req.user.user_id);
            const { role } = req.body;
            const learnerRepository = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
            let profile = await buildUserProfileForClient(user_id);
            if (!profile) {
                return res.status(404).json({
                    message: "User does not exist",
                    status: false,
                });
            }
            if (!profile.roles.includes(role)) {
                return res.status(404).json({
                    message: "You are not allowed to change this user role",
                    status: false,
                });
            }
            if (role === constants_1.UserRole.Learner) {
                const learner = await learnerRepository.findOne({ where: { user_id: { user_id: profile.user_id } } });
                if (learner) {
                    profile = { ...profile, learner_id: learner.learner_id };
                }
            }
            const { userEmployers, userOrganisations, userCentres, assigned_employers, assigned_organisations, assigned_centers, ...jwtPayload } = profile;
            let accessToken = (0, JwtAuth_1.generateToken)({
                ...jwtPayload,
                displayName: profile.first_name + " " + profile.last_name,
                role
            });
            return res.status(200).json({
                message: "Your role has been changed successfully",
                status: true,
                data: {
                    accessToken: accessToken,
                    user: { ...profile, role }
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
    async getUserListForEQA(req, res) {
        try {
            const { EQA_id, user } = req.query;
            const userCourseRepository = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
            let userCourse = await userCourseRepository.find({ where: { EQA_id: { user_id: EQA_id } }, relations: [user], order: { created_at: "ASC" } });
            const uniqueLearnersMap = new Map();
            userCourse.forEach(course => {
                if (user === "learner_id") {
                    uniqueLearnersMap.set(course?.learner_id?.learner_id, course.learner_id);
                }
                else {
                    uniqueLearnersMap.set(course[user]?.user_id, course[user]);
                }
            });
            let users = Array.from(uniqueLearnersMap.values());
            const { page, limit } = req.pagination;
            return res.status(200).json({
                message: "user data fetched successfully",
                status: true,
                data: users.slice((page - 1) * limit, page * limit),
                ...(req.query.meta === "true" && {
                    meta_data: {
                        page: page,
                        items: users.length,
                        page_size: limit,
                        pages: Math.ceil(users.length / limit)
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
    async getToken(req, res) {
        try {
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const learnerRepository = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
            const { email } = req.body;
            let user = await userRepository.findOne({
                where: { email: email },
            });
            if (!user) {
                return res.status(404).json({
                    message: "User not found",
                    status: false
                });
            }
            delete user.password;
            delete user.created_at;
            delete user.updated_at;
            delete user.deleted_at;
            const learner = await learnerRepository.findOne({ where: { user_id: user.user_id } });
            if (learner) {
                user.learner_id = learner.learner_id;
            }
            const role = (0, constants_1.getHighestPriorityRole)(user.roles);
            let accessToken = (0, JwtAuth_1.generateToken)({
                ...user,
                displayName: user.first_name + " " + user.last_name,
                role
            });
            let responce = {
                password_changed: user.password_changed,
                accessToken: accessToken,
                user: { ...user, role }
            };
            return res.status(200).json({
                data: responce,
                message: "Token get successful",
                status: true
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false
            });
        }
    }
    async sendMail(req, res) {
        try {
            const { email, subject, message, adminName } = req.body;
            if (!email || !subject || !message || !adminName) {
                return res.status(400).json({
                    message: "All field required",
                    status: false
                });
            }
            const sendmail = await (0, mailSend_1.sendUserEmail)(email, { subject, message, adminName });
            if (!sendmail) {
                return res.status(532).json({
                    message: "Failed to send email",
                    status: false
                });
            }
            return res.status(200).json({
                message: "Mail send successfully",
                status: true
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false
            });
        }
    }
    async getLineManagerCaseload(req, res) {
        try {
            const { line_manager_id, include_learners, page = 1, limit = 10, line_manager_name } = req.query;
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const learnerRepository = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
            const employerRepository = data_source_1.AppDataSource.getRepository(Employer_entity_1.Employer);
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const accessibleOrgIds = req.user ? await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext) : null;
            console.log("????", accessibleOrgIds);
            // Pagination setup
            const pageNumber = parseInt(page) || 1;
            const pageSize = parseInt(limit) || 10;
            const skip = (pageNumber - 1) * pageSize;
            let queryBuilder = userRepository.createQueryBuilder('line_manager')
                .where(':role = ANY(line_manager.roles)', { role: constants_1.UserRole.LineManager })
                .andWhere('line_manager.deleted_at IS NULL')
                .orderBy('line_manager.first_name', 'ASC');
            // Filter by specific line manager if provided
            if (line_manager_id) {
                queryBuilder.andWhere('line_manager.user_id = :line_manager_id', { line_manager_id });
            }
            // Filter by line manager name if provided
            if (line_manager_name) {
                queryBuilder.andWhere('(LOWER(line_manager.first_name) LIKE LOWER(:line_manager_name) OR LOWER(line_manager.last_name) LIKE LOWER(:line_manager_name) OR LOWER(CONCAT(line_manager.first_name, \' \', line_manager.last_name)) LIKE LOWER(:line_manager_name))', { line_manager_name: `%${line_manager_name}%` });
            }
            // Restrict line managers to current user's organisation(s)
            if (req.user) {
                await (0, organisationFilter_1.addUserScopeFilter)(queryBuilder, req.user, 'line_manager', (0, organisationFilter_1.getScopeContext)(req));
            }
            // Get total count for pagination
            const totalLineManagers = await queryBuilder.getCount();
            // Apply pagination
            const lineManagers = await queryBuilder
                .skip(skip)
                .take(pageSize)
                .getMany();
            if (lineManagers.length === 0) {
                return res.status(404).json({
                    message: 'No line managers found',
                    status: false,
                });
            }
            // Get linked users and learners for each line manager
            const caseloadData = await Promise.all(lineManagers.map(async (lineManager) => {
                // Get users managed by this line manager (only employers and trainers), scoped by org when applicable
                let managedUsers;
                if (accessibleOrgIds !== null && accessibleOrgIds.length > 0) {
                    managedUsers = await userRepository
                        .createQueryBuilder('u')
                        .leftJoin('u.userOrganisations', 'uo')
                        .leftJoinAndSelect('u.userEmployers', 'ue')
                        .leftJoinAndSelect('ue.employer', 'employer')
                        .where('u.line_manager_id = :lmId', { lmId: lineManager.user_id })
                        .andWhere('u.deleted_at IS NULL')
                        .andWhere('uo.organisation_id IN (:...orgIds)', { orgIds: accessibleOrgIds })
                        .select([
                        'u.user_id', 'u.user_name', 'u.first_name', 'u.last_name',
                        'u.email', 'u.mobile', 'u.roles', 'u.status', 'u.created_at',
                        'ue.id',
                        'employer.employer_id',
                        'employer.employer_name'
                    ])
                        .getMany();
                }
                else {
                    managedUsers = await userRepository.find({
                        where: {
                            line_manager: { user_id: lineManager.user_id },
                            deleted_at: null
                        },
                        relations: {
                            userEmployers: {
                                employer: true
                            }
                        },
                        select: [
                            'user_id', 'user_name', 'first_name', 'last_name',
                            'email', 'mobile', 'roles', 'status', 'created_at'
                        ]
                    });
                }
                // Filter to only include employers and trainers
                const employersAndTrainers = managedUsers.filter(user => user.roles.includes(constants_1.UserRole.Employer) || user.roles.includes(constants_1.UserRole.Trainer));
                // Get all learners under employers managed by this line manager
                let managedLearners = [];
                if (employersAndTrainers.length > 0) {
                    // Get employer IDs from managed users who are employers
                    const employerUserIds = employersAndTrainers
                        .filter(user => user.roles.includes(constants_1.UserRole.Employer))
                        .map(user => user.user_id);
                    if (employerUserIds.length > 0) {
                        // Get employers associated with these users
                        const employers = await employerRepository.find({
                            where: {
                                user: { user_id: (0, typeorm_2.In)(employerUserIds) }
                            },
                            select: ['employer_id']
                        });
                        const employerIds = employersAndTrainers
                            .flatMap((user) => user.userEmployers?.map((ue) => ue.employer?.employer_id) || [])
                            .filter(Boolean);
                        if (employerIds.length > 0) {
                            // Get all learners under these employers (optionally scoped by org)
                            let learnerQueryBuilder = learnerRepository.createQueryBuilder('learner')
                                .leftJoinAndSelect('learner.user_id', 'user')
                                .leftJoinAndSelect('learner.employer_id', 'employer')
                                .leftJoinAndSelect('learner.funding_band', 'funding_band')
                                .where('learner.employer_id IN (:...employerIds)', { employerIds })
                                .andWhere('learner.deleted_at IS NULL');
                            if (accessibleOrgIds !== null && accessibleOrgIds.length > 0) {
                                learnerQueryBuilder.andWhere('employer.organisation_id IN (:...orgIds)', { orgIds: accessibleOrgIds });
                            }
                            managedLearners = await learnerQueryBuilder
                                .select([
                                'learner.learner_id', 'learner.first_name', 'learner.last_name',
                                'learner.email', 'learner.mobile', 'learner.job_title',
                                'learner.created_at', 'learner.manager_name',
                                'user.user_id', 'user.user_name',
                                'employer.employer_id', 'employer.employer_name',
                                'funding_band.id', 'funding_band.band_name', 'funding_band.amount'
                            ])
                                .orderBy('learner.first_name', 'ASC')
                                .getMany();
                        }
                    }
                }
                // Calculate statistics
                const totalManagedUsers = employersAndTrainers.length; // Only employers and trainers
                const totalManagedLearners = managedLearners.length; // All learners under managed employers
                const activeUsers = employersAndTrainers.filter(user => user.status === 'Active').length;
                const usersByRole = employersAndTrainers.reduce((acc, user) => {
                    user.roles.forEach(role => {
                        acc[role] = (acc[role] || 0) + 1;
                    });
                    return acc;
                }, {});
                return {
                    line_manager: {
                        user_id: lineManager.user_id,
                        user_name: lineManager.user_name,
                        first_name: lineManager.first_name,
                        last_name: lineManager.last_name,
                        full_name: `${lineManager.first_name} ${lineManager.last_name}`,
                        email: lineManager.email,
                        mobile: lineManager.mobile,
                        status: lineManager.status,
                        created_at: lineManager.created_at
                    },
                    statistics: {
                        total_managed_users: totalManagedUsers,
                        total_managed_learners: totalManagedLearners,
                        active_users: activeUsers,
                        users_by_role: usersByRole
                    },
                    managed_users: employersAndTrainers, // Only employers and trainers
                    ...(include_learners === 'true' && { managed_learners: managedLearners })
                };
            }));
            return res.status(200).json({
                message: 'Line manager caseload fetched successfully',
                status: true,
                data: line_manager_id ? caseloadData[0] : caseloadData,
                meta_data: {
                    total_line_managers: totalLineManagers,
                    current_page: pageNumber,
                    page_size: pageSize,
                    total_pages: Math.ceil(totalLineManagers / pageSize),
                    has_next_page: pageNumber < Math.ceil(totalLineManagers / pageSize),
                    has_previous_page: pageNumber > 1,
                    include_learners: include_learners === 'true',
                    line_manager_search: line_manager_name || null
                }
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
exports.default = UserController;
//# sourceMappingURL=UserController.js.map