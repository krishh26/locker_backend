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
const data_source_1 = require("../data-source");
const Organisation_entity_1 = require("../entity/Organisation.entity");
const Centre_entity_1 = require("../entity/Centre.entity");
const User_entity_1 = require("../entity/User.entity");
const AccountManager_entity_1 = require("../entity/AccountManager.entity");
const AccountManagerOrganisation_entity_1 = require("../entity/AccountManagerOrganisation.entity");
const Subscription_entity_1 = require("../entity/Subscription.entity");
const AuditLog_entity_1 = require("../entity/AuditLog.entity");
const organisationFilter_1 = require("../util/organisationFilter");
const Learner_entity_1 = require("../entity/Learner.entity");
const subscriptionLicence_1 = require("../util/subscriptionLicence");
class DashboardController {
    constructor() {
        this.GetSystemSummary = this.GetSystemSummary.bind(this);
        this.GetOrganisationMetrics = this.GetOrganisationMetrics.bind(this);
        this.GetUserMetrics = this.GetUserMetrics.bind(this);
        this.GetAccountManagerMetrics = this.GetAccountManagerMetrics.bind(this);
        this.GetActivityMetrics = this.GetActivityMetrics.bind(this);
        this.GetStatusOverview = this.GetStatusOverview.bind(this);
    }
    getLicenceWarningMessage(status) {
        if (status === "exceeded")
            return "Licence limit exceeded";
        if (status === "near_limit")
            return "Approaching licence limit";
        return "Licence usage is within limit";
    }
    async getSingleOrgLicenceUsage(organisationId) {
        const subscriptionRepository = data_source_1.AppDataSource.getRepository(Subscription_entity_1.Subscription);
        const subscription = await subscriptionRepository.findOne({
            where: { organisation_id: organisationId, deleted_at: null },
        });
        if (!subscription)
            return null;
        const usedLicences = await (0, subscriptionLicence_1.countLicenceEligibleLearners)(organisationId);
        const licence = (0, subscriptionLicence_1.buildLicencePayload)({
            total_licenses: subscription.total_licenses,
            tolerance_percentage: subscription.tolerance_percentage,
            warning_threshold_percentage: subscription.warning_threshold_percentage,
            used_licenses: usedLicences,
        });
        return {
            ...licence,
            warning_message: this.getLicenceWarningMessage(licence.warning_status),
        };
    }
    async GetSystemSummary(req, res) {
        try {
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
            const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const subscriptionRepository = data_source_1.AppDataSource.getRepository(Subscription_entity_1.Subscription);
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
            let orgQuery = organisationRepository.createQueryBuilder("org")
                .where("org.deleted_at IS NULL");
            if (accessibleIds !== null) {
                if (accessibleIds.length === 0) {
                    return res.status(200).json({
                        message: "System summary retrieved successfully",
                        status: true,
                        data: {
                            totalOrganisations: 0,
                            totalCentres: 0,
                            totalUsers: 0,
                            totalLearners: 0,
                            totalSubscriptions: 0,
                            totalLicenses: 0,
                            activeOrganisations: 0,
                            activeSubscriptions: 0,
                            licenceUsage: null,
                        }
                    });
                }
                orgQuery.andWhere("org.id IN (:...ids)", { ids: accessibleIds });
            }
            const totalOrganisations = await orgQuery.getCount();
            const activeOrganisations = await orgQuery
                .andWhere("org.status = :status", { status: 'active' })
                .getCount();
            let centreQuery = centreRepository.createQueryBuilder("centre")
                .where("centre.deleted_at IS NULL");
            if (accessibleIds !== null) {
                centreQuery.andWhere("centre.organisation_id IN (:...ids)", { ids: accessibleIds });
            }
            const accessibleCentreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
            if (accessibleCentreIds !== null) {
                if (accessibleCentreIds.length === 0) {
                    centreQuery.andWhere("1 = 0");
                }
                else {
                    centreQuery.andWhere("centre.id IN (:...centreIds)", { centreIds: accessibleCentreIds });
                }
            }
            const totalCentres = await centreQuery.getCount();
            let userCountQuery = userRepository.createQueryBuilder("user")
                .where("user.deleted_at IS NULL");
            if (accessibleIds !== null) {
                if (accessibleIds.length === 0) {
                    userCountQuery.andWhere("1 = 0");
                }
                else {
                    userCountQuery
                        .innerJoin("user.userOrganisations", "uo")
                        .andWhere("uo.organisation_id IN (:...ids)", { ids: accessibleIds });
                }
            }
            const totalUsers = await userCountQuery.getCount();
            const learnerRepository = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
            let learnerCountQuery = learnerRepository.createQueryBuilder("learner")
                .where("learner.deleted_at IS NULL")
                .select("COUNT(DISTINCT learner.learner_id)", "count");
            if (req.user)
                await (0, organisationFilter_1.applyLearnerScope)(learnerCountQuery, req.user, "learner", { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            const totalLearnersResult = await learnerCountQuery.getRawOne();
            const totalLearners = parseInt(totalLearnersResult?.count ?? "0", 10);
            let subQuery = subscriptionRepository.createQueryBuilder("sub")
                .where("sub.deleted_at IS NULL");
            if (accessibleIds !== null) {
                subQuery.andWhere("sub.organisation_id IN (:...ids)", { ids: accessibleIds });
            }
            const totalSubscriptions = await subQuery.getCount();
            const totalLicensesResult = await subQuery
                .clone()
                .select("SUM(sub.total_licenses)", "totalLicenses")
                .getRawOne();
            const totalLicenses = Number(totalLicensesResult?.totalLicenses ?? 0);
            const activeSubscriptions = await subQuery
                .clone()
                .andWhere("sub.status = :status", { status: 'active' })
                .getCount();
            let licenceOrgId = null;
            if (scopeContext?.organisationId != null) {
                // MasterAdmin org-mode via X-Organisation-Id / organisation_id query.
                licenceOrgId = scopeContext.organisationId;
            }
            else if (accessibleIds !== null && accessibleIds.length === 1) {
                // Role is already single-org scoped (e.g. OrganisationAdmin).
                licenceOrgId = accessibleIds[0];
            }
            else if (totalSubscriptions === 1) {
                // Global-scope users with exactly one subscription in current scope.
                const onlySub = await subQuery
                    .clone()
                    .select("sub.organisation_id", "organisation_id")
                    .getRawOne();
                licenceOrgId = onlySub?.organisation_id ? Number(onlySub.organisation_id) : null;
            }
            const licenceUsage = licenceOrgId !== null
                ? await this.getSingleOrgLicenceUsage(licenceOrgId)
                : null;
            return res.status(200).json({
                message: "System summary retrieved successfully",
                status: true,
                data: {
                    totalOrganisations,
                    totalCentres,
                    totalUsers,
                    totalLearners,
                    totalSubscriptions,
                    totalLicenses,
                    activeOrganisations,
                    activeSubscriptions,
                    licenceUsage,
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
    async GetOrganisationMetrics(req, res) {
        try {
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
            let query = organisationRepository.createQueryBuilder("org")
                .where("org.deleted_at IS NULL");
            if (accessibleIds !== null) {
                if (accessibleIds.length === 0) {
                    return res.status(200).json({
                        message: "Organisation metrics retrieved successfully",
                        status: true,
                        data: {
                            total: 0,
                            active: 0,
                            suspended: 0
                        }
                    });
                }
                query.andWhere("org.id IN (:...ids)", { ids: accessibleIds });
            }
            const total = await query.getCount();
            const active = await query.clone()
                .andWhere("org.status = :status", { status: 'active' })
                .getCount();
            const suspended = await query.clone()
                .andWhere("org.status = :status", { status: 'suspended' })
                .getCount();
            return res.status(200).json({
                message: "Organisation metrics retrieved successfully",
                status: true,
                data: {
                    total,
                    active,
                    suspended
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
    async GetUserMetrics(req, res) {
        try {
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const { UserRole: Roles } = await Promise.resolve().then(() => __importStar(require("../util/constants")));
            const qb = userRepository.createQueryBuilder("user")
                .where("user.deleted_at IS NULL");
            await (0, organisationFilter_1.addUserScopeFilter)(qb, req.user, "user", (0, organisationFilter_1.getScopeContext)(req));
            const users = await qb.getMany();
            const metrics = {};
            users.forEach(user => {
                user.roles.forEach(role => {
                    metrics[role] = (metrics[role] || 0) + 1;
                });
            });
            return res.status(200).json({
                message: "User metrics retrieved successfully",
                status: true,
                data: {
                    total: users.length,
                    byRole: metrics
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
    async GetAccountManagerMetrics(req, res) {
        try {
            const accountManagerRepository = data_source_1.AppDataSource.getRepository(AccountManager_entity_1.AccountManager);
            const amoRepository = data_source_1.AppDataSource.getRepository(AccountManagerOrganisation_entity_1.AccountManagerOrganisation);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
            let accountManagers;
            if (accessibleIds !== null) {
                if (accessibleIds.length === 0) {
                    return res.status(200).json({
                        message: "Account manager metrics retrieved successfully",
                        status: true,
                        data: { totalAccountManagers: 0, totalManagedOrganisations: 0, managers: [] }
                    });
                }
                accountManagers = await accountManagerRepository.createQueryBuilder("am")
                    .innerJoin("am.accountManagerOrganisations", "amo")
                    .where("amo.organisation_id IN (:...ids)", { ids: accessibleIds })
                    .andWhere("am.deleted_at IS NULL")
                    .distinct(true)
                    .getMany();
            }
            else {
                accountManagers = await accountManagerRepository.find({
                    where: { deleted_at: null }
                });
            }
            const metrics = await Promise.all(accountManagers.map(async (manager) => {
                const user = await userRepository.findOne({
                    where: { user_id: manager.user_id }
                });
                const assignmentsQb = amoRepository.createQueryBuilder("amo")
                    .where("amo.account_manager_id = :id", { id: manager.id });
                if (accessibleIds !== null) {
                    assignmentsQb.andWhere("amo.organisation_id IN (:...ids)", { ids: accessibleIds });
                }
                const assignments = await assignmentsQb.getMany();
                return {
                    accountManagerId: manager.id,
                    email: user?.email || '',
                    managedOrganisations: assignments.length
                };
            }));
            const totalManagedOrganisations = metrics.reduce((sum, m) => sum + m.managedOrganisations, 0);
            return res.status(200).json({
                message: "Account manager metrics retrieved successfully",
                status: true,
                data: {
                    totalAccountManagers: accountManagers.length,
                    totalManagedOrganisations,
                    managers: metrics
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
    async GetActivityMetrics(req, res) {
        try {
            const auditLogRepository = data_source_1.AppDataSource.getRepository(AuditLog_entity_1.AuditLog);
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
            let query = auditLogRepository.createQueryBuilder("log");
            if (accessibleIds !== null) {
                if (accessibleIds.length === 0) {
                    return res.status(200).json({
                        message: "Activity metrics retrieved successfully",
                        status: true,
                        data: {
                            totalActions: 0,
                            actionsLast24Hours: 0,
                            actionsLast7Days: 0,
                            actionsLast30Days: 0
                        }
                    });
                }
                query.andWhere("(log.organisation_id IN (:...ids) OR log.organisation_id IS NULL)", { ids: accessibleIds });
            }
            const accessibleCentreIdsForLog = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
            if (accessibleCentreIdsForLog !== null && accessibleCentreIdsForLog.length > 0) {
                query.andWhere("(log.centre_id IS NULL OR log.centre_id IN (:...centreIds))", { centreIds: accessibleCentreIdsForLog });
            }
            else if (accessibleCentreIdsForLog !== null && accessibleCentreIdsForLog.length === 0) {
                query.andWhere("log.centre_id IS NULL");
            }
            const totalActions = await query.getCount();
            const now = new Date();
            const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
            const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            const actionsLast24Hours = await query.clone()
                .andWhere("log.createdAt >= :date", { date: last24Hours })
                .getCount();
            const actionsLast7Days = await query.clone()
                .andWhere("log.createdAt >= :date", { date: last7Days })
                .getCount();
            const actionsLast30Days = await query.clone()
                .andWhere("log.createdAt >= :date", { date: last30Days })
                .getCount();
            return res.status(200).json({
                message: "Activity metrics retrieved successfully",
                status: true,
                data: {
                    totalActions,
                    actionsLast24Hours,
                    actionsLast7Days,
                    actionsLast30Days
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
    async GetStatusOverview(req, res) {
        try {
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
            const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const subscriptionRepository = data_source_1.AppDataSource.getRepository(Subscription_entity_1.Subscription);
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
            let orgQuery = organisationRepository.createQueryBuilder("org")
                .where("org.deleted_at IS NULL");
            if (accessibleIds !== null) {
                if (accessibleIds.length === 0) {
                    return res.status(200).json({
                        message: "Status overview retrieved successfully",
                        status: true,
                        data: {
                            organisations: { active: 0, suspended: 0 },
                            centres: { active: 0, suspended: 0 },
                            users: { active: 0, inactive: 0 },
                            subscriptions: { active: 0, suspended: 0, expired: 0 }
                        }
                    });
                }
                orgQuery.andWhere("org.id IN (:...ids)", { ids: accessibleIds });
            }
            const orgActive = await orgQuery.clone()
                .andWhere("org.status = :status", { status: 'active' })
                .getCount();
            const orgSuspended = await orgQuery.clone()
                .andWhere("org.status = :status", { status: 'suspended' })
                .getCount();
            let centreQuery = centreRepository.createQueryBuilder("centre")
                .where("centre.deleted_at IS NULL");
            if (accessibleIds !== null) {
                centreQuery.andWhere("centre.organisation_id IN (:...ids)", { ids: accessibleIds });
            }
            const accessibleCentreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
            if (accessibleCentreIds !== null) {
                if (accessibleCentreIds.length === 0) {
                    centreQuery.andWhere("1 = 0");
                }
                else {
                    centreQuery.andWhere("centre.id IN (:...centreIds)", { centreIds: accessibleCentreIds });
                }
            }
            const centreActive = await centreQuery.clone()
                .andWhere("centre.status = :status", { status: 'active' })
                .getCount();
            const centreSuspended = await centreQuery.clone()
                .andWhere("centre.status = :status", { status: 'suspended' })
                .getCount();
            let userActiveQuery = userRepository.createQueryBuilder("user")
                .where("user.deleted_at IS NULL")
                .andWhere("user.status = :active", { active: 'Active' });
            await (0, organisationFilter_1.addUserScopeFilter)(userActiveQuery, req.user, "user", (0, organisationFilter_1.getScopeContext)(req));
            const userActive = await userActiveQuery.getCount();
            let userInactiveQuery = userRepository.createQueryBuilder("user")
                .where("user.deleted_at IS NULL")
                .andWhere("user.status = :inactive", { inactive: 'InActive' });
            await (0, organisationFilter_1.addUserScopeFilter)(userInactiveQuery, req.user, "user", (0, organisationFilter_1.getScopeContext)(req));
            const userInactive = await userInactiveQuery.getCount();
            let subQuery = subscriptionRepository.createQueryBuilder("sub")
                .where("sub.deleted_at IS NULL");
            if (accessibleIds !== null) {
                subQuery.andWhere("sub.organisation_id IN (:...ids)", { ids: accessibleIds });
            }
            const subActive = await subQuery.clone()
                .andWhere("sub.status = :status", { status: 'active' })
                .getCount();
            const subSuspended = await subQuery.clone()
                .andWhere("sub.status = :status", { status: 'suspended' })
                .getCount();
            const subExpired = await subQuery.clone()
                .andWhere("sub.status = :status", { status: 'expired' })
                .getCount();
            return res.status(200).json({
                message: "Status overview retrieved successfully",
                status: true,
                data: {
                    organisations: { active: orgActive, suspended: orgSuspended },
                    centres: { active: centreActive, suspended: centreSuspended },
                    users: { active: userActive, inactive: userInactive },
                    subscriptions: { active: subActive, suspended: subSuspended, expired: subExpired }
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
exports.default = DashboardController;
//# sourceMappingURL=DashboardController.js.map