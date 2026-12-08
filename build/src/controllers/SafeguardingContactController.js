"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SafeguardingContactController = void 0;
const data_source_1 = require("../data-source");
const SafeguardingContact_entity_1 = require("../entity/SafeguardingContact.entity");
const User_entity_1 = require("../entity/User.entity");
const organisationFilter_1 = require("../util/organisationFilter");
const constants_1 = require("../util/constants");
class SafeguardingContactController {
    // Add new Safeguarding Contact
    async upsertContact(req, res) {
        try {
            const { telNumber, mobileNumber, emailAddress, additionalInfo } = req.body;
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            let organisationId = req.body?.organisation_id != null
                ? Number(req.body.organisation_id)
                : scopeContext?.organisationId ?? null;
            if (organisationId == null || isNaN(organisationId)) {
                return res.status(400).json({
                    message: 'organisation_id is required (body or query/header X-Organisation-Id)',
                    status: false,
                });
            }
            if (req.user && !(await (0, organisationFilter_1.canAccessOrganisation)(req.user, organisationId, scopeContext))) {
                return res.status(403).json({
                    message: 'You do not have access to this organisation',
                    status: false,
                });
            }
            if (!emailAddress) {
                return res.status(400).json({
                    message: "Email address is required",
                    status: false
                });
            }
            const repo = data_source_1.AppDataSource.getRepository(SafeguardingContact_entity_1.SafeguardingContact);
            let existing = await repo.findOne({ where: { emailAddress, organisation_id: organisationId } });
            if (existing && req.user && (0, organisationFilter_1.resolveUserRole)(req.user) !== constants_1.UserRole.MasterAdmin) {
                const role = (0, organisationFilter_1.resolveUserRole)(req.user);
                const checkQb = repo.createQueryBuilder('sc')
                    .leftJoin(User_entity_1.User, 'u', 'u.user_id = CAST(sc.createdBy AS INT)')
                    .where('sc.id = :id', { id: existing.id });
                if (role === constants_1.UserRole.CentreAdmin) {
                    const centreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
                    if (centreIds === null || centreIds.length === 0) {
                        return res.status(403).json({ message: 'You do not have access to this contact', status: false });
                    }
                    checkQb.innerJoin('u.userCentres', 'uc').andWhere('uc.centre_id IN (:...centreIds)', { centreIds });
                }
                else {
                    const orgIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
                    if (orgIds === null || orgIds.length === 0) {
                        return res.status(403).json({ message: 'You do not have access to this contact', status: false });
                    }
                    checkQb.innerJoin('u.userOrganisations', 'uo').andWhere('uo.organisation_id IN (:...orgIds)', { orgIds });
                }
                const inScope = await checkQb.getOne();
                if (!inScope) {
                    return res.status(403).json({ message: 'You do not have access to this contact', status: false });
                }
            }
            if (existing) {
                // Update existing
                repo.merge(existing, {
                    organisation_id: organisationId,
                    telNumber: telNumber ?? existing.telNumber,
                    mobileNumber: mobileNumber ?? existing.mobileNumber,
                    additionalInfo: additionalInfo ?? existing.additionalInfo,
                    updatedBy: String(req.user.user_id),
                });
                const saved = await repo.save(existing);
                return res.status(200).json({
                    message: "Safeguarding Contact updated successfully",
                    status: true,
                    data: saved
                });
            }
            else {
                // Create new
                const entity = repo.create({
                    organisation_id: organisationId,
                    telNumber: telNumber || null,
                    mobileNumber: mobileNumber || null,
                    emailAddress,
                    additionalInfo: additionalInfo || null,
                    createdBy: String(req.user.user_id),
                    updatedBy: null,
                });
                const saved = await repo.save(entity);
                return res.status(201).json({
                    message: "Safeguarding Contact created successfully",
                    status: true,
                    data: saved
                });
            }
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
    // Update Safeguarding Contact
    async updateContact(req, res) {
        try {
            const id = parseInt(req.params.id);
            const { telNumber, mobileNumber, emailAddress, additionalInfo } = req.body;
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const organisationId = scopeContext?.organisationId ??
                (req.query?.organisation_id != null ? Number(req.query.organisation_id) : NaN);
            if (organisationId == null || isNaN(organisationId)) {
                return res.status(400).json({
                    message: 'organisation_id is required (query or X-Organisation-Id header)',
                    status: false,
                });
            }
            const repo = data_source_1.AppDataSource.getRepository(SafeguardingContact_entity_1.SafeguardingContact);
            const qb = repo.createQueryBuilder('sc')
                .leftJoin(User_entity_1.User, 'u', 'u.user_id = CAST(sc.createdBy AS INT)')
                .where('sc.id = :id', { id })
                .andWhere('sc.organisation_id = :organisationId', { organisationId });
            const existing = await qb.getOne();
            if (!existing) {
                return res.status(403).json({
                    message: 'Safeguarding Contact not found or you do not have access',
                    status: false
                });
            }
            repo.merge(existing, {
                telNumber: telNumber ?? existing.telNumber,
                mobileNumber: mobileNumber ?? existing.mobileNumber,
                emailAddress: emailAddress ?? existing.emailAddress,
                additionalInfo: additionalInfo ?? existing.additionalInfo,
                updatedBy: String(req.user.user_id)
            });
            const saved = await repo.save(existing);
            return res.status(200).json({
                message: 'Safeguarding Contact updated successfully',
                status: true,
                data: saved
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message
            });
        }
    }
    // Get all Safeguarding Contacts
    async getAllContacts(req, res) {
        try {
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const organisationId = scopeContext?.organisationId ??
                (req.query?.organisation_id != null ? Number(req.query.organisation_id) : NaN);
            if (organisationId == null || isNaN(organisationId)) {
                return res.status(400).json({
                    message: 'organisation_id is required (query or X-Organisation-Id header)',
                    status: false,
                });
            }
            const repo = data_source_1.AppDataSource.getRepository(SafeguardingContact_entity_1.SafeguardingContact);
            const qb = repo.createQueryBuilder('sc')
                .leftJoin(User_entity_1.User, 'u', 'u.user_id = CAST(sc.createdBy AS INT)')
                .addSelect(['u.first_name', 'u.last_name'])
                .leftJoin(User_entity_1.User, 'uu', 'uu.user_id = CAST(sc.updatedBy AS INT)')
                .addSelect(['uu.first_name AS updated_first_name', 'uu.last_name AS updated_last_name'])
                .where('sc.organisation_id = :organisationId', { organisationId });
            const contacts = await qb
                .orderBy('sc.createdAt', 'DESC')
                .getMany();
            return res.status(200).json({
                message: 'Safeguarding Contacts retrieved successfully',
                status: true,
                data: contacts
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message
            });
        }
    }
    // Get Safeguarding Contact by ID
    async getContactById(req, res) {
        try {
            const id = parseInt(req.params.id);
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const organisationId = scopeContext?.organisationId ??
                (req.query?.organisation_id != null ? Number(req.query.organisation_id) : NaN);
            if (organisationId == null || isNaN(organisationId)) {
                return res.status(400).json({
                    message: 'organisation_id is required (query or X-Organisation-Id header)',
                    status: false,
                });
            }
            const repo = data_source_1.AppDataSource.getRepository(SafeguardingContact_entity_1.SafeguardingContact);
            const qb = repo.createQueryBuilder('sc')
                .leftJoin(User_entity_1.User, 'u', 'u.user_id = CAST(sc.createdBy AS INT)')
                .addSelect(['u.first_name', 'u.last_name'])
                .leftJoin(User_entity_1.User, 'uu', 'uu.user_id = CAST(sc.updatedBy AS INT)')
                .addSelect(['uu.first_name AS updated_first_name', 'uu.last_name AS updated_last_name'])
                .where('sc.id = :id', { id })
                .andWhere('sc.organisation_id = :organisationId', { organisationId });
            const contact = await qb.getOne();
            if (!contact) {
                return res.status(404).json({
                    message: 'Safeguarding Contact not found',
                    status: false
                });
            }
            return res.status(200).json({
                message: 'Safeguarding Contact retrieved successfully',
                status: true,
                data: contact
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message
            });
        }
    }
    // Toggle active status
    async toggleActive(req, res) {
        try {
            const id = parseInt(req.params.id);
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const organisationId = scopeContext?.organisationId ??
                (req.query?.organisation_id != null ? Number(req.query.organisation_id) : NaN);
            if (organisationId == null || isNaN(organisationId)) {
                return res.status(400).json({
                    message: 'organisation_id is required (query or X-Organisation-Id header)',
                    status: false,
                });
            }
            const repo = data_source_1.AppDataSource.getRepository(SafeguardingContact_entity_1.SafeguardingContact);
            const qb = repo.createQueryBuilder('sc')
                .leftJoin(User_entity_1.User, 'u', 'u.user_id = CAST(sc.createdBy AS INT)')
                .where('sc.id = :id', { id })
                .andWhere('sc.organisation_id = :organisationId', { organisationId });
            const contact = await qb.getOne();
            if (!contact) {
                return res.status(403).json({
                    message: 'Safeguarding Contact not found or you do not have access',
                    status: false
                });
            }
            contact.updatedBy = String(req.user.user_id);
            await repo.save(contact);
            return res.status(200).json({
                message: 'Safeguarding Contact status toggled successfully',
                status: true,
                data: {
                    id: contact.id
                }
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message
            });
        }
    }
    // Delete Safeguarding Contact (soft delete by setting isActive to false)
    async deleteContact(req, res) {
        try {
            const id = parseInt(req.params.id);
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const organisationId = scopeContext?.organisationId ??
                (req.query?.organisation_id != null ? Number(req.query.organisation_id) : NaN);
            if (organisationId == null || isNaN(organisationId)) {
                return res.status(400).json({
                    message: 'organisation_id is required (query or X-Organisation-Id header)',
                    status: false,
                });
            }
            const repo = data_source_1.AppDataSource.getRepository(SafeguardingContact_entity_1.SafeguardingContact);
            const contact = await repo.findOne({ where: { id, organisation_id: organisationId } });
            if (!contact) {
                return res.status(404).json({
                    message: 'Safeguarding Contact not found',
                    status: false
                });
            }
            contact.updatedBy = String(req.user.user_id);
            await repo.save(contact);
            return res.status(200).json({
                message: 'Safeguarding Contact deleted successfully',
                status: true
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message
            });
        }
    }
}
exports.SafeguardingContactController = SafeguardingContactController;
exports.default = SafeguardingContactController;
//# sourceMappingURL=SafeguardingContactController.js.map