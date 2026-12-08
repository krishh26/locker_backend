"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateLearnerOrganisationCentre = exports.validateEmployerOrganisation = exports.validateCentreOrganisation = exports.employerCanAccessCourseForLearner = exports.canEmployerAccessLearnerUser = exports.getEmployerIdsForUser = exports.applyLearnerScope = exports.applyUserScopedFilter = exports.applyEmployerScope = exports.applyScope = exports.addUserScopeFilter = exports.addUserOrganisationFilter = exports.addOrganisationFilter = exports.canAccessCentre = exports.canAccessOrganisation = exports.addCentreFilter = exports.getAccessibleCentreAdminUserIds = exports.getCentreAdminUserIds = exports.getUserIdsToNotifyForNewTicket = exports.getAccessibleUserIds = exports.getAccessibleCentreIds = exports.validateOneOrganisationPerUser = exports.getUserOrganisationIds = exports.getAccessibleOrganisationIds = exports.getRequiredOrganisationId = exports.getScopeContext = exports.resolveUserRole = void 0;
const constants_1 = require("./constants");
const data_source_1 = require("../data-source");
const AccountManager_entity_1 = require("../entity/AccountManager.entity");
const AccountManagerOrganisation_entity_1 = require("../entity/AccountManagerOrganisation.entity");
const UserOrganisation_entity_1 = require("../entity/UserOrganisation.entity");
const Centre_entity_1 = require("../entity/Centre.entity");
const Employer_entity_1 = require("../entity/Employer.entity");
const UserCentre_entity_1 = require("../entity/UserCentre.entity");
const UserCourse_entity_1 = require("../entity/UserCourse.entity");
const Organisation_entity_1 = require("../entity/Organisation.entity");
const User_entity_1 = require("../entity/User.entity");
const Learner_entity_1 = require("../entity/Learner.entity");
const UserEmployers_entity_1 = require("../entity/UserEmployers.entity");
const typeorm_1 = require("typeorm");
/** Normalise role from user (single role or roles array). Exported for controllers/middleware. */
function resolveUserRole(user) {
    if (user?.role)
        return user.role;
    if (Array.isArray(user?.roles) && user.roles.length)
        return user.roles[0];
    return undefined;
}
exports.resolveUserRole = resolveUserRole;
/**
 * Get scope context from request (organisation_id for MasterAdmin).
 * Reads req.query.organisation_id or req.headers['x-organisation-id'].
 * Do not default to first organisation; return undefined if missing.
 */
function getScopeContext(req) {
    if (!req)
        return undefined;
    const fromQuery = req.query?.organisation_id;
    const fromHeader = req.headers?.['x-organisation-id'];
    const raw = fromQuery ?? fromHeader;
    if (raw == null || raw === '')
        return undefined;
    const id = typeof raw === 'string' ? parseInt(raw, 10) : Number(raw);
    if (isNaN(id))
        return undefined;
    return { organisationId: id };
}
exports.getScopeContext = getScopeContext;
/**
 * Require organisation context for MasterAdmin when endpoint needs it.
 * Returns organisationId if present or MasterAdmin has context; otherwise returns null (caller should return 400).
 */
function getRequiredOrganisationId(user, scopeContext) {
    const role = resolveUserRole(user);
    if (role !== constants_1.UserRole.MasterAdmin)
        return null; // Non-MasterAdmin don't need this check
    if (scopeContext?.organisationId != null)
        return scopeContext.organisationId;
    return null;
}
exports.getRequiredOrganisationId = getRequiredOrganisationId;
/**
 * Get accessible organisation IDs for a user - fetches fresh from database.
 * Layer 1 — Organisation scope.
 * - MasterAdmin: null (full access) unless scopeContext.organisationId set, then [that id].
 * - OrganisationAdmin / CentreAdmin / AccountManager: as before.
 * - Trainer: org IDs from learners they are assigned to (user_course.trainer_id).
 * @param user - User object from request (req.user)
 * @param scopeContext - Optional { organisationId } for MasterAdmin (from getScopeContext(req))
 * @returns null if MasterAdmin with no context (all access), array of IDs otherwise
 */
async function getAccessibleOrganisationIds(user, scopeContext) {
    const role = resolveUserRole(user);
    if (role === constants_1.UserRole.PhoenixTeam) {
        return null;
    }
    if (role === constants_1.UserRole.MasterAdmin) {
        if (scopeContext?.organisationId != null) {
            const orgRepo = data_source_1.AppDataSource.getRepository(Organisation_entity_1.Organisation);
            const org = await orgRepo.findOne({ where: { id: scopeContext.organisationId }, select: ['id'] });
            if (!org)
                return []; // Invalid org: no access (validate organisation exists)
            return [scopeContext.organisationId];
        }
        return null; // Full system access
    }
    if (role === constants_1.UserRole.Trainer) {
        const ucRepo = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
        const rows = await ucRepo
            .createQueryBuilder('uc')
            .innerJoin('uc.learner_id', 'l')
            .where('uc.trainer_id = :userId', { userId: user.user_id })
            .select('DISTINCT l.organisation_id', 'organisation_id')
            .getRawMany();
        const ids = rows.map(r => r.organisation_id).filter((id) => id != null);
        return [...new Set(ids)];
    }
    // IQA / LIQA / EQA: accessible orgs = orgs of learners assigned to them via user_course
    if (role === constants_1.UserRole.IQA || role === constants_1.UserRole.LIQA || role === constants_1.UserRole.EQA) {
        const ucRepo = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
        const column = role === constants_1.UserRole.IQA ? 'IQA_id' : role === constants_1.UserRole.LIQA ? 'LIQA_id' : 'EQA_id';
        const rows = await ucRepo
            .createQueryBuilder('uc')
            .innerJoin('uc.learner_id', 'l')
            .where(`uc.${column} = :userId`, { userId: user.user_id })
            .select('DISTINCT l.organisation_id', 'organisation_id')
            .getRawMany();
        const ids = rows.map(r => r.organisation_id).filter((id) => id != null);
        const result = [...new Set(ids)];
        return result;
    }
    if (role === constants_1.UserRole.AccountManager) {
        // Fetch fresh from database for AccountManager
        const accountManagerRepository = data_source_1.AppDataSource.getRepository(AccountManager_entity_1.AccountManager);
        const amoRepository = data_source_1.AppDataSource.getRepository(AccountManagerOrganisation_entity_1.AccountManagerOrganisation);
        const accountManager = await accountManagerRepository.findOne({
            where: { user_id: user.user_id }
        });
        if (accountManager) {
            const assignments = await amoRepository.find({
                where: { account_manager_id: accountManager.id }
            });
            return assignments.map(a => a.organisation_id);
        }
        return [];
    }
    if (role === constants_1.UserRole.Employer) {
        const employerRepository = data_source_1.AppDataSource.getRepository(Employer_entity_1.Employer);
        const userOrganisationRepository = data_source_1.AppDataSource.getRepository(UserOrganisation_entity_1.UserOrganisation);
        const employer = await employerRepository.findOne({
            where: { user: { user_id: user.user_id } },
            select: ['employer_id', 'organisation_id']
        });
        const userOrganisations = await userOrganisationRepository.find({
            where: { user_id: user.user_id }
        });
        const orgIds = [
            ...(employer && employer.organisation_id != null ? [employer.organisation_id] : []),
            ...userOrganisations.map(uo => uo.organisation_id)
        ];
        return [...new Set(orgIds)];
    }
    if (role === constants_1.UserRole.OrganisationAdmin) {
        // OrganisationAdmin: get their organisation_id from UserOrganisation (should be single org)
        const userOrganisationRepository = data_source_1.AppDataSource.getRepository(UserOrganisation_entity_1.UserOrganisation);
        const userOrganisations = await userOrganisationRepository.find({
            where: { user_id: user.user_id }
        });
        return userOrganisations.map(uo => uo.organisation_id);
    }
    if (role === constants_1.UserRole.CentreAdmin) {
        const userCentreRepository = data_source_1.AppDataSource.getRepository(UserCentre_entity_1.UserCentre);
        const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
        const userCentres = await userCentreRepository.find({
            where: { user_id: user.user_id }
        });
        if (!userCentres.length) {
            return [];
        }
        const centreIds = userCentres.map(uc => uc.centre_id);
        const centres = await centreRepository.find({
            where: { id: (0, typeorm_1.In)(centreIds) }
        });
        const orgIds = [...new Set(centres.map(c => c.organisation_id))];
        return orgIds;
    }
    // For other roles (including CentreAdmin), fetch from UserOrganisation
    const userOrganisationRepository = data_source_1.AppDataSource.getRepository(UserOrganisation_entity_1.UserOrganisation);
    const userOrganisations = await userOrganisationRepository.find({
        where: { user_id: user.user_id }
    });
    return userOrganisations.map(uo => uo.organisation_id);
}
exports.getAccessibleOrganisationIds = getAccessibleOrganisationIds;
/**
 * Get organisation IDs assigned to a user (from UserOrganisation).
 * Used for one-organisation-per-user business rule validation.
 * Schema supports multiple; currently we enforce at most one per user.
 */
async function getUserOrganisationIds(userId) {
    const userOrganisationRepository = data_source_1.AppDataSource.getRepository(UserOrganisation_entity_1.UserOrganisation);
    const rows = await userOrganisationRepository.find({
        where: { user_id: userId },
        select: ['organisation_id']
    });
    return rows.map(r => r.organisation_id);
}
exports.getUserOrganisationIds = getUserOrganisationIds;
/**
 * Validate one-organisation-per-user rule before assigning a user to an organisation.
 * Returns error message if user already has a different organisation; null if valid.
 * Same organisation is allowed (idempotent assign).
 */
async function validateOneOrganisationPerUser(userId, organisationIdToAssign) {
    const existing = await getUserOrganisationIds(userId);
    if (existing.length === 0)
        return null;
    if (existing.includes(organisationIdToAssign))
        return null; // same org, idempotent
    return "User can only belong to one organisation. They are already assigned to another organisation.";
}
exports.validateOneOrganisationPerUser = validateOneOrganisationPerUser;
/**
 * Get accessible centre IDs for a user.
 * Layer 2 — Centre scope.
 * - MasterAdmin: null (all) unless scopeContext.organisationId set, then centres in that org.
 * - CentreAdmin: only assigned centre(s) via UserCentre.
 * - Trainer: centre IDs from learners they are assigned to (user_course.trainer_id).
 * - OrganisationAdmin / AccountManager: all centres in accessible orgs.
 * @param user - User object from request (req.user)
 * @param scopeContext - Optional for MasterAdmin (from getScopeContext(req))
 */
async function getAccessibleCentreIds(user, scopeContext) {
    const role = resolveUserRole(user);
    if (role === constants_1.UserRole.MasterAdmin) {
        if (scopeContext?.organisationId == null)
            return null;
        const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
        const centres = await centreRepository
            .createQueryBuilder('centre')
            .where('centre.deleted_at IS NULL')
            .andWhere('centre.organisation_id = :orgId', { orgId: scopeContext.organisationId })
            .select('centre.id')
            .getMany();
        return centres.map(c => c.id);
    }
    if (role === constants_1.UserRole.Trainer) {
        const ucRepo = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
        const rows = await ucRepo
            .createQueryBuilder('uc')
            .innerJoin('uc.learner_id', 'l')
            .where('uc.trainer_id = :userId', { userId: user.user_id })
            .select('DISTINCT l.centre_id', 'centre_id')
            .getRawMany();
        const ids = rows.map(r => r.centre_id).filter((id) => id != null);
        return [...new Set(ids)];
    }
    const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
    const userCentreRepository = data_source_1.AppDataSource.getRepository(UserCentre_entity_1.UserCentre);
    const userCentreRows = await userCentreRepository.find({
        where: { user_id: user.user_id }
    });
    if (userCentreRows.length > 0) {
        const centreIds = [...new Set(userCentreRows.map(uc => uc.centre_id))];
        return centreIds;
    }
    const orgIds = await getAccessibleOrganisationIds(user, scopeContext);
    if (orgIds === null)
        return null;
    if (orgIds.length === 0)
        return [];
    const centresInOrgs = await centreRepository
        .createQueryBuilder('centre')
        .where('centre.deleted_at IS NULL')
        .andWhere('centre.organisation_id IN (:...orgIds)', { orgIds })
        .select('centre.id')
        .getMany();
    return centresInOrgs.map(c => c.id);
}
exports.getAccessibleCentreIds = getAccessibleCentreIds;
/**
 * Get accessible user IDs for filtering entities that are scoped by user (e.g. CPD, RiskRating trainer).
 * - MasterAdmin: null (all users).
 * - CentreAdmin: user IDs assigned to their centres via UserCentre.
 * - OrganisationAdmin / AccountManager: user IDs in their organisation(s) via UserOrganisation.
 */
async function getAccessibleUserIds(user, scopeContext) {
    const role = resolveUserRole(user);
    if (role === constants_1.UserRole.MasterAdmin) {
        if (scopeContext?.organisationId != null) {
            const userOrgRepository = data_source_1.AppDataSource.getRepository(UserOrganisation_entity_1.UserOrganisation);
            const rows = await userOrgRepository
                .createQueryBuilder('uo')
                .select('DISTINCT uo.user_id', 'user_id')
                .where('uo.organisation_id = :orgId', { orgId: scopeContext.organisationId })
                .getRawMany();
            const orgUserIds = rows.map((r) => r.user_id);
            // PhoenixTeam is global-full-admin: include PhoenixTeam users even if they don't have
            // UserOrganisation rows for the currently selected org context.
            const userRepo = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const phoenixRows = await userRepo
                .createQueryBuilder('user')
                .where(':phoenixRole = ANY(user.roles)', { phoenixRole: constants_1.UserRole.PhoenixTeam })
                .select('user.user_id')
                .getMany();
            const phoenixUserIds = phoenixRows.map((u) => u.user_id).filter((id) => id != null);
            return [...new Set([...orgUserIds, ...phoenixUserIds])];
        }
        return null;
    }
    if (role === constants_1.UserRole.Trainer) {
        return [user.user_id];
    }
    if (role === constants_1.UserRole.CentreAdmin) {
        return getAccessibleCentreAdminUserIds(user);
    }
    const orgIds = await getAccessibleOrganisationIds(user, scopeContext);
    if (orgIds === null)
        return null;
    if (orgIds.length === 0)
        return [];
    const userOrgRepository = data_source_1.AppDataSource.getRepository(UserOrganisation_entity_1.UserOrganisation);
    const rows = await userOrgRepository
        .createQueryBuilder('uo')
        .select('DISTINCT uo.user_id', 'user_id')
        .where('uo.organisation_id IN (:...orgIds)', { orgIds })
        .getRawMany();
    return rows.map((r) => r.user_id);
}
exports.getAccessibleUserIds = getAccessibleUserIds;
/**
 * Get user IDs to notify when a new ticket is created in the given org/centre.
 * Returns non-Learner users who have access to the ticket (org members + centre members if centreId set, plus MasterAdmins).
 * Used for "new ticket" notifications so admins in scope can be notified.
 */
async function getUserIdsToNotifyForNewTicket(organisationId, centreId) {
    const userOrgRepo = data_source_1.AppDataSource.getRepository(UserOrganisation_entity_1.UserOrganisation);
    const userCentreRepo = data_source_1.AppDataSource.getRepository(UserCentre_entity_1.UserCentre);
    const userRepo = data_source_1.AppDataSource.getRepository(User_entity_1.User);
    const orgUserRows = await userOrgRepo
        .createQueryBuilder('uo')
        .select('DISTINCT uo.user_id', 'user_id')
        .where('uo.organisation_id = :orgId', { orgId: organisationId })
        .getRawMany();
    let userIds = [...new Set(orgUserRows.map((r) => r.user_id))];
    if (centreId != null) {
        const centreUserRows = await userCentreRepo
            .createQueryBuilder('uc')
            .select('DISTINCT uc.user_id', 'user_id')
            .where('uc.centre_id = :centreId', { centreId })
            .getRawMany();
        const centreUserIds = centreUserRows.map((r) => r.user_id);
        userIds = [...new Set([...userIds, ...centreUserIds])];
    }
    if (userIds.length === 0) {
        const masterAdmins = await userRepo
            .createQueryBuilder('user')
            .where(':role = ANY(user.roles)', { role: constants_1.UserRole.MasterAdmin })
            .select('user.user_id')
            .getMany();
        return masterAdmins.map((u) => u.user_id).filter((id) => id != null);
    }
    const users = await userRepo.find({
        where: { user_id: (0, typeorm_1.In)(userIds) },
        select: ['user_id', 'roles'],
    });
    const nonLearnerIds = users
        .filter((u) => {
        const roles = u.roles ?? [];
        return !(Array.isArray(roles) && roles.includes(constants_1.UserRole.Learner));
    })
        .map((u) => u.user_id)
        .filter((id) => id != null);
    const masterAdmins = await userRepo
        .createQueryBuilder('user')
        .where(':role = ANY(user.roles)', { role: constants_1.UserRole.MasterAdmin })
        .select('user.user_id')
        .getMany();
    const masterAdminIds = masterAdmins.map((u) => u.user_id).filter((id) => id != null);
    return [...new Set([...nonLearnerIds, ...masterAdminIds])];
}
exports.getUserIdsToNotifyForNewTicket = getUserIdsToNotifyForNewTicket;
/**
 * Get user IDs of Centre Admins for a given centre (users with UserCentre row for that centre_id).
 * Used e.g. to notify Centre Admins when a ticket's status changes in their centre.
 */
async function getCentreAdminUserIds(centreId) {
    const userCentreRepo = data_source_1.AppDataSource.getRepository(UserCentre_entity_1.UserCentre);
    const rows = await userCentreRepo
        .createQueryBuilder('uc')
        .select('DISTINCT uc.user_id', 'user_id')
        .where('uc.centre_id = :centreId', { centreId })
        .getRawMany();
    return rows.map((r) => r.user_id);
}
exports.getCentreAdminUserIds = getCentreAdminUserIds;
/**
 * When user is centre-scoped (assigned to specific centre(s) via centre_admins), returns the list of
 * user_ids that are admins of those centres. Used to restrict Learners, CPD, Assignments, Sessions, etc.
 * to only data where the relevant user (e.g. trainer, CPD owner) is in this set.
 * Returns null when user is MasterAdmin or org-scoped (no extra centre-level user filter).
 */
async function getAccessibleCentreAdminUserIds(user) {
    const role = resolveUserRole(user);
    if (role === constants_1.UserRole.MasterAdmin) {
        return null;
    }
    const userCentreRepository = data_source_1.AppDataSource.getRepository(UserCentre_entity_1.UserCentre);
    // Get centres this user is assigned to
    const userCentres = await userCentreRepository.find({
        where: { user_id: user.user_id }
    });
    if (userCentres.length === 0) {
        return null; // Org-scoped: no centre-level user filter
    }
    const centreIds = [...new Set(userCentres.map(uc => uc.centre_id))];
    // Get all users assigned to these centres
    const rows = await userCentreRepository
        .createQueryBuilder('uc')
        .select('DISTINCT uc.user_id', 'user_id')
        .where('uc.centre_id IN (:...centreIds)', { centreIds })
        .getRawMany();
    const userIds = rows.map((r) => r.user_id);
    return userIds.length ? userIds : [];
}
exports.getAccessibleCentreAdminUserIds = getAccessibleCentreAdminUserIds;
/**
 * Add centre filter to query builder (Layer 2).
 * @param scopeContext - Optional for MasterAdmin (from getScopeContext(req))
 */
async function addCentreFilter(qb, user, centreColumn = 'centre_id', scopeContext) {
    const accessibleCentreIds = await getAccessibleCentreIds(user, scopeContext);
    if (accessibleCentreIds === null) {
        return;
    }
    if (accessibleCentreIds.length === 0) {
        qb.andWhere('1 = 0');
        return;
    }
    qb.andWhere(`${centreColumn} IN (:...centreIds)`, { centreIds: accessibleCentreIds });
}
exports.addCentreFilter = addCentreFilter;
/**
 * Check whether the user can access the given organisation (for single-resource checks).
 * MasterAdmin with scopeContext: only true if organisationId matches context.
 */
async function canAccessOrganisation(user, organisationId, scopeContext) {
    const ids = await getAccessibleOrganisationIds(user, scopeContext);
    if (ids === null)
        return true;
    return ids.includes(Number(organisationId));
}
exports.canAccessOrganisation = canAccessOrganisation;
/**
 * Check whether the user can access the given centre (for single-resource checks).
 */
async function canAccessCentre(user, centreId, scopeContext) {
    const ids = await getAccessibleCentreIds(user, scopeContext);
    if (ids === null)
        return true;
    let tempid = Number(centreId);
    return ids.includes(tempid);
}
exports.canAccessCentre = canAccessCentre;
/**
 * Add organization filter to query builder (Layer 1).
 * @param scopeContext - Optional for MasterAdmin (from getScopeContext(req))
 */
async function addOrganisationFilter(qb, user, organisationColumn = 'organisation_id', scopeContext) {
    const accessibleIds = await getAccessibleOrganisationIds(user, scopeContext);
    if (accessibleIds === null) {
        // MasterAdmin - no filter needed
        return;
    }
    if (accessibleIds.length === 0) {
        // No organizations assigned - return empty result
        qb.andWhere(`1 = 0`); // Always false condition
        return;
    }
    qb.andWhere(`${organisationColumn} IN (:...ids)`, { ids: accessibleIds });
}
exports.addOrganisationFilter = addOrganisationFilter;
/**
 * Filter users by their organization assignments
 * This is a special case since users are filtered through UserOrganisation junction table
 * @param qb - TypeORM QueryBuilder for User entity
 * @param user - User object from request
 */
async function addUserOrganisationFilter(qb, user) {
    const accessibleIds = await getAccessibleOrganisationIds(user);
    if (accessibleIds === null) {
        // MasterAdmin - no filter needed
        return;
    }
    if (accessibleIds.length === 0) {
        // No organizations assigned - return empty result
        qb.andWhere(`1 = 0`); // Always false condition
        return;
    }
    // Join with UserOrganisation and filter by organisation_id
    qb.leftJoin('user.userOrganisations', 'userOrganisation')
        .andWhere('userOrganisation.organisation_id IN (:...ids)', { ids: accessibleIds });
}
exports.addUserOrganisationFilter = addUserOrganisationFilter;
/**
 * Apply scope to User list query based on role. Use for User List API only.
 * - MasterAdmin: no filter.
 * - OrganisationAdmin: users in their organisation(s) via UserOrganisation.
 * - CentreAdmin: only users assigned to their centre(s) via UserCentre (no cross-centre).
 * - AccountManager: users in their assigned organisation(s) via UserOrganisation.
 * @param qb - TypeORM QueryBuilder for User entity (alias must be 'user' or pass userAlias)
 * @param user - User object from request (req.user)
 * @param userAlias - Alias of the User entity in the query (default 'user')
 */
async function addUserScopeFilter(qb, user, userAlias = 'user', scopeContext) {
    const role = resolveUserRole(user);
    if (role === constants_1.UserRole.MasterAdmin && !scopeContext?.organisationId) {
        return;
    }
    if (role === constants_1.UserRole.CentreAdmin) {
        const centreIds = await getAccessibleCentreIds(user, scopeContext);
        if (centreIds === null || centreIds.length === 0) {
            qb.andWhere('1 = 0');
            return;
        }
        // Only users that have at least one UserCentre row for the admin's assigned centres
        qb.andWhere(`${userAlias}.user_id IN (SELECT uc.user_id FROM user_centres uc WHERE uc.centre_id IN (:...centreIds))`, { centreIds });
        return;
    }
    const accessibleIds = await getAccessibleOrganisationIds(user, scopeContext);
    if (accessibleIds === null)
        return;
    if (accessibleIds.length === 0) {
        qb.andWhere('1 = 0');
        return;
    }
    qb.leftJoin(`${userAlias}.userOrganisations`, 'userOrganisation')
        .andWhere('userOrganisation.organisation_id IN (:...ids)', { ids: accessibleIds });
}
exports.addUserScopeFilter = addUserScopeFilter;
/**
 * Central scope helper — applies Layer 1 (organisation) and Layer 2 (centre) and optionally Layer 3 (trainer).
 * Use in every query builder. All three layers apply together; no OR-based visibility.
 *
 * - MasterAdmin: no filter unless scopeContext.organisationId set, then org (and centre in that org if applicable).
 * - OrganisationAdmin: org filter only (no centre restriction).
 * - CentreAdmin: org + centre (assigned centres only).
 * - AccountManager: org filter (assigned orgs).
 * - Trainer: org + centre (from their assigned learners) + optional trainerIdColumn = current user (Layer 3).
 */
async function applyScope(qb, user, entityAlias = 'learner', options) {
    const orgCol = options?.organisationColumn ?? `${entityAlias}.organisation_id`;
    const applyCentre = options?.organisationOnly !== true && options?.centreColumn !== null;
    const centreCol = options?.centreColumn ?? `${entityAlias}.centre_id`;
    const scopeContext = options?.scopeContext;
    const role = resolveUserRole(user);
    if (role === constants_1.UserRole.MasterAdmin && !scopeContext?.organisationId) {
        return;
    }
    const orgIds = await getAccessibleOrganisationIds(user, scopeContext);
    if (orgIds === null) {
        if (role === constants_1.UserRole.MasterAdmin)
            return;
        qb.andWhere('1 = 0');
        return;
    }
    if (orgIds.length === 0) {
        qb.andWhere('1 = 0');
        return;
    }
    qb.andWhere(`${orgCol} IN (:...orgIds)`, { orgIds });
    if (applyCentre) {
        const centreIds = await getAccessibleCentreIds(user, scopeContext);
        if (centreIds !== null && centreIds.length === 0) {
            qb.andWhere('1 = 0');
            return;
        }
        if (centreIds != null && centreIds.length > 0) {
            qb.andWhere(`${centreCol} IN (:...centreIds)`, { centreIds });
        }
    }
    if (role === constants_1.UserRole.Trainer && options?.trainerIdColumn) {
        qb.andWhere(`${options.trainerIdColumn} = :trainerUserId`, { trainerUserId: user.user_id });
    }
}
exports.applyScope = applyScope;
/**
 * Apply scope to Employer list/get. Strict organisation + centre isolation.
 * Order: 1) Organisation filter, 2) Centre filter (CentreAdmin/Trainer see only their centre(s)).
 * - MasterAdmin: global or org mode via scopeContext.
 * - OrganisationAdmin: filter by organisation_id only (all centres in org).
 * - CentreAdmin: filter by organisation_id AND centre_id (assigned centres only).
 * - Trainer: filter by organisation_id AND centre_id (centres from their learners).
 */
async function applyEmployerScope(qb, user, entityAlias = 'employer', options) {
    await applyScope(qb, user, entityAlias, {
        organisationColumn: `${entityAlias}.organisation_id`,
        centreColumn: `${entityAlias}.centre_id`,
        organisationOnly: false,
        scopeContext: options?.scopeContext,
    });
}
exports.applyEmployerScope = applyEmployerScope;
/**
 * Apply scope filter to entities that are scoped by user_id (e.g. CPD, RiskRating trainer_id).
 * Adds WHERE userIdColumn IN (accessible user IDs). Use when entity has no organisation_id/centre_id.
 */
async function applyUserScopedFilter(qb, user, userIdColumn) {
    const userIds = await getAccessibleUserIds(user);
    if (userIds === null)
        return;
    if (userIds.length === 0) {
        qb.andWhere('1 = 0');
        return;
    }
    qb.andWhere(`${userIdColumn} IN (:...userIds)`, { userIds });
}
exports.applyUserScopedFilter = applyUserScopedFilter;
/**
 * Apply scope filter to Learner query builder. Layer 1 (org) + Layer 2 (centre) + Layer 3 (Trainer: only assigned learners).
 */
async function applyLearnerScope(qb, user, learnerAlias = 'learner', options) {
    const role = resolveUserRole(user);
    const scopeContext = options?.scopeContext;
    if (role === constants_1.UserRole.MasterAdmin && !scopeContext?.organisationId)
        return;
    if (role === constants_1.UserRole.OrganisationAdmin || role === constants_1.UserRole.AccountManager || role === constants_1.UserRole.CentreAdmin || role === constants_1.UserRole.Trainer) {
        await applyScope(qb, user, learnerAlias, { scopeContext });
        if (role === constants_1.UserRole.Trainer) {
            qb.andWhere(`${learnerAlias}.learner_id IN (SELECT uc.learner_id FROM user_course uc WHERE uc.trainer_id = :trainerUserId)`, { trainerUserId: user.user_id });
        }
        return;
    }
    if (role === constants_1.UserRole.Employer) {
        const employerRepository = data_source_1.AppDataSource.getRepository(Employer_entity_1.Employer);
        const employer = await employerRepository.findOne({
            where: { user: { user_id: user.user_id } },
            select: ['employer_id', 'organisation_id']
        });
        if (!employer) {
            qb.andWhere('1 = 0');
            return;
        }
        qb.andWhere(`${learnerAlias}.employer_id = :employerId`, { employerId: employer.employer_id });
        return;
    }
    const orgIds = await getAccessibleOrganisationIds(user, scopeContext);
    if (orgIds === null)
        return;
    if (orgIds.length === 0) {
        qb.andWhere('1 = 0');
        return;
    }
    qb.leftJoin(`${learnerAlias}.user_id`, 'learnerUser')
        .leftJoin('learnerUser.userOrganisations', 'userOrganisation')
        .andWhere('userOrganisation.organisation_id IN (:...orgIds)', { orgIds });
    const centreAdminUserIds = await getAccessibleCentreAdminUserIds(user);
    if (centreAdminUserIds !== null && centreAdminUserIds.length > 0) {
        qb.andWhere(`${learnerAlias}.learner_id IN (SELECT uc.learner_id FROM user_course uc WHERE uc.trainer_id IN (:...centreAdminUserIds))`, { centreAdminUserIds });
    }
}
exports.applyLearnerScope = applyLearnerScope;
/** All employer records linked to a user (primary Employer.user + user_employers). */
async function getEmployerIdsForUser(userId) {
    const employerRepository = data_source_1.AppDataSource.getRepository(Employer_entity_1.Employer);
    const userEmployerRepository = data_source_1.AppDataSource.getRepository(UserEmployers_entity_1.UserEmployer);
    const ids = new Set();
    const owned = await employerRepository
        .createQueryBuilder('e')
        .innerJoin('e.user', 'u')
        .where('u.user_id = :userId', { userId })
        .select('e.employer_id', 'employer_id')
        .getRawMany();
    owned.forEach((row) => ids.add(Number(row.employer_id)));
    const assigned = await userEmployerRepository
        .createQueryBuilder('ue')
        .innerJoin('ue.employer', 'e')
        .where('ue.user_id = :userId', { userId })
        .andWhere('ue.is_active = true')
        .select('e.employer_id', 'employer_id')
        .getRawMany();
    assigned.forEach((row) => ids.add(Number(row.employer_id)));
    return Array.from(ids);
}
exports.getEmployerIdsForUser = getEmployerIdsForUser;
/** Whether an employer user can view a learner's portfolio (by learner user_id). */
async function canEmployerAccessLearnerUser(employerUserId, learnerUserId) {
    const employerIds = await getEmployerIdsForUser(employerUserId);
    if (!employerIds.length)
        return false;
    const learnerRepository = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
    const linkedByEmployer = await learnerRepository
        .createQueryBuilder('learner')
        .innerJoin('learner.user_id', 'user')
        .where('user.user_id = :learnerUserId', { learnerUserId })
        .andWhere('learner.employer_id IN (:...employerIds)', { employerIds })
        .getCount();
    if (linkedByEmployer > 0)
        return true;
    const userCourseRepository = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
    const linkedOnCourse = await userCourseRepository
        .createQueryBuilder('uc')
        .innerJoin('uc.learner_id', 'learner')
        .innerJoin('learner.user_id', 'user')
        .where('user.user_id = :learnerUserId', { learnerUserId })
        .andWhere('uc.employer_id = :employerUserId', { employerUserId })
        .getCount();
    return linkedOnCourse > 0;
}
exports.canEmployerAccessLearnerUser = canEmployerAccessLearnerUser;
/** Employer access to a learner's data for a specific course enrolment. */
async function employerCanAccessCourseForLearner(employerUserId, learnerUserId, courseId) {
    if (!(await canEmployerAccessLearnerUser(employerUserId, learnerUserId))) {
        return false;
    }
    const learnerRepository = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
    const learner = await learnerRepository.findOne({
        where: { user_id: { user_id: learnerUserId } },
        select: ['learner_id'],
    });
    if (!learner)
        return false;
    const userCourseRepository = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
    const enrolled = await userCourseRepository
        .createQueryBuilder('uc')
        .where('uc.learner_id = :learnerId', { learnerId: learner.learner_id })
        .andWhere(`uc.course ->> 'course_id' = :courseId`, { courseId: String(courseId) })
        .getCount();
    return enrolled > 0;
}
exports.employerCanAccessCourseForLearner = employerCanAccessCourseForLearner;
/**
 * Validate that centre belongs to organisation
 */
async function validateCentreOrganisation(centreId, organisationId) {
    const centreRepository = data_source_1.AppDataSource.getRepository(Centre_entity_1.Centre);
    const centre = await centreRepository.findOne({
        where: { id: centreId },
        relations: ['organisation']
    });
    if (!centre)
        return false;
    return centre.organisation_id === organisationId;
}
exports.validateCentreOrganisation = validateCentreOrganisation;
/**
 * Validate that employer belongs to organisation
 */
async function validateEmployerOrganisation(employerId, organisationId) {
    const employerRepository = data_source_1.AppDataSource.getRepository(Employer_entity_1.Employer);
    const employer = await employerRepository.findOne({
        where: { employer_id: employerId }
    });
    if (!employer)
        return false;
    return employer.organisation_id === organisationId;
}
exports.validateEmployerOrganisation = validateEmployerOrganisation;
/**
 * Validate learner organisation, centre, and employer relationships
 * - centre.organisation_id must match learner.organisation_id
 * - employer.organisation_id must match learner.organisation_id
 */
async function validateLearnerOrganisationCentre(organisationId, centreId, employerId) {
    // Validate centre belongs to organisation
    const centreValid = await validateCentreOrganisation(centreId, organisationId);
    if (!centreValid) {
        return { valid: false, error: 'Centre does not belong to the specified organisation' };
    }
    // Validate employer belongs to organisation
    const employerValid = await validateEmployerOrganisation(employerId, organisationId);
    if (!employerValid) {
        return { valid: false, error: 'Employer does not belong to the specified organisation' };
    }
    return { valid: true };
}
exports.validateLearnerOrganisationCentre = validateLearnerOrganisationCentre;
//# sourceMappingURL=organisationFilter.js.map