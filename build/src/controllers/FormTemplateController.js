"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const constants_1 = require("../util/constants");
const FormTemplate_entity_1 = require("../entity/FormTemplate.entity");
const organisationFilter_1 = require("../util/organisationFilter");
class FormTemplateController {
    async CreateFormTemplate(req, res) {
        try {
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const role = (0, organisationFilter_1.resolveUserRole)(req.user);
            let organisationId = req.body.organisation_id != null ? Number(req.body.organisation_id) : null;
            if (organisationId == null || isNaN(organisationId)) {
                const accessibleIds = req.user ? await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext) : null;
                if (role === constants_1.UserRole.MasterAdmin) {
                    organisationId = scopeContext?.organisationId ?? null;
                    if (organisationId == null) {
                        return res.status(400).json({
                            message: "organisation_id is required (or set X-Organisation-Id for MasterAdmin)",
                            status: false,
                        });
                    }
                }
                else if (accessibleIds != null && accessibleIds.length > 0) {
                    organisationId = accessibleIds[0];
                }
            }
            if (organisationId == null) {
                return res.status(400).json({
                    message: "organisation_id is required",
                    status: false,
                });
            }
            if (req.user && !(await (0, organisationFilter_1.canAccessOrganisation)(req.user, organisationId, scopeContext))) {
                return res.status(403).json({
                    message: "You do not have access to this organisation",
                    status: false,
                });
            }
            const formTemplateRepository = data_source_1.AppDataSource.getRepository(FormTemplate_entity_1.FormTemplate);
            const form = formTemplateRepository.create({
                ...req.body,
                organisation_id: organisationId,
            });
            const savedForm = await formTemplateRepository.save(form);
            res.status(200).json({
                message: "Form Template created successfully",
                status: true,
                data: savedForm,
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                error: error.message,
                status: false,
            });
        }
    }
    async updateFormTemplate(req, res) {
        try {
            const id = parseInt(req.params.id);
            const { template_name, data } = req.body;
            const formTemplateRepository = data_source_1.AppDataSource.getRepository(FormTemplate_entity_1.FormTemplate);
            const qb = formTemplateRepository.createQueryBuilder("formtemplate")
                .where("formtemplate.id = :id", { id });
            if (req.user) {
                await (0, organisationFilter_1.applyScope)(qb, req.user, "formtemplate", { organisationOnly: true, scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const form = await qb.getOne();
            if (!form) {
                return res.status(403).json({
                    message: 'Form Template not found or you do not have access',
                    status: false,
                });
            }
            form.template_name = template_name || form.template_name;
            form.data = data || form.data;
            const updatedForm = await formTemplateRepository.save(form);
            return res.status(200).json({
                message: 'Form Template updated successfully',
                status: true,
                data: updatedForm,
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
    async getFormTemplate(req, res) {
        try {
            const id = parseInt(req.params.id);
            const formTemplateRepository = data_source_1.AppDataSource.getRepository(FormTemplate_entity_1.FormTemplate);
            const qb = formTemplateRepository.createQueryBuilder("formtemplate")
                .where("formtemplate.id = :id", { id });
            if (req.user) {
                await (0, organisationFilter_1.applyScope)(qb, req.user, "formtemplate", { organisationOnly: true, scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const form = await qb.getOne();
            if (!form) {
                return res.status(403).json({
                    message: 'Form Template not found or you do not have access',
                    status: false,
                });
            }
            return res.status(200).json({
                message: 'Form Template retrieved successfully',
                status: true,
                data: form,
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
    async getFormTemplates(req, res) {
        try {
            const formTemplateRepository = data_source_1.AppDataSource.getRepository(FormTemplate_entity_1.FormTemplate);
            const qb = formTemplateRepository.createQueryBuilder("formtemplate");
            if (req.user) {
                await (0, organisationFilter_1.applyScope)(qb, req.user, "formtemplate", { organisationOnly: true, scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const [forms, count] = await qb
                .orderBy("formtemplate.created_at", "DESC")
                .getManyAndCount();
            return res.status(200).json({
                message: 'Form Template retrieved successfully',
                status: true,
                data: forms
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
    async deleteFormTemplate(req, res) {
        try {
            const id = parseInt(req.params.id);
            const formTemplateRepository = data_source_1.AppDataSource.getRepository(FormTemplate_entity_1.FormTemplate);
            const qb = formTemplateRepository.createQueryBuilder("formtemplate")
                .where("formtemplate.id = :id", { id });
            if (req.user) {
                await (0, organisationFilter_1.applyScope)(qb, req.user, "formtemplate", { organisationOnly: true, scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const form = await qb.getOne();
            if (!form) {
                return res.status(403).json({
                    message: 'Form Template not found or you do not have access',
                    status: false,
                });
            }
            await formTemplateRepository.remove(form);
            return res.status(200).json({
                message: 'Form Template deleted successfully',
                status: true,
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
exports.default = FormTemplateController;
//# sourceMappingURL=FormTemplateController.js.map