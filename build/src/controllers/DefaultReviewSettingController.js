"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const DefaultReviewSetting_entity_1 = require("../entity/DefaultReviewSetting.entity");
const data_source_1 = require("../data-source");
const organisationFilter_1 = require("../util/organisationFilter");
const constants_1 = require("../util/constants");
class DefaultReviewSettingController {
    async createOrUpdateReviewSetting(req, res) {
        try {
            const { noReviewWeeks, noInductionWeeks, requireFileUpload, organisation_id: bodyOrgId } = req.body;
            // Validate required fields
            if (!noReviewWeeks || !noInductionWeeks) {
                return res.status(400).json({
                    message: "noReviewWeeks and noInductionWeeks are required",
                    status: false
                });
            }
            // Validate that values are positive numbers
            if (noReviewWeeks <= 0 || noInductionWeeks <= 0) {
                return res.status(400).json({
                    message: "noReviewWeeks and noInductionWeeks must be positive numbers",
                    status: false
                });
            }
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const role = (0, organisationFilter_1.resolveUserRole)(req.user);
            let organisationId = bodyOrgId != null ? Number(bodyOrgId) : null;
            if (organisationId == null || isNaN(organisationId)) {
                const accessibleIds = req.user ? await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext) : null;
                if (role === constants_1.UserRole.MasterAdmin) {
                    organisationId = scopeContext?.organisationId ?? null;
                    if (organisationId == null) {
                        return res.status(400).json({
                            message: "organisation_id is required (or set X-Organisation-Id header for MasterAdmin)",
                            status: false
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
                    status: false
                });
            }
            if (req.user && !(await (0, organisationFilter_1.canAccessOrganisation)(req.user, organisationId, scopeContext))) {
                return res.status(403).json({
                    message: "You do not have access to this organisation",
                    status: false
                });
            }
            const reviewSettingRepository = data_source_1.AppDataSource.getRepository(DefaultReviewSetting_entity_1.DefaultReviewSetting);
            const existingSetting = await reviewSettingRepository.findOne({
                where: { organisation_id: organisationId }
            });
            let reviewSetting;
            if (existingSetting) {
                existingSetting.noReviewWeeks = noReviewWeeks;
                existingSetting.noInductionWeeks = noInductionWeeks;
                existingSetting.requireFileUpload = requireFileUpload !== undefined ? requireFileUpload : false;
                reviewSetting = await reviewSettingRepository.save(existingSetting);
                return res.status(200).json({
                    message: "Review setting updated successfully",
                    status: true,
                    data: reviewSetting
                });
            }
            else {
                const newReviewSetting = reviewSettingRepository.create({
                    noReviewWeeks,
                    noInductionWeeks,
                    requireFileUpload: requireFileUpload !== undefined ? requireFileUpload : false,
                    organisation_id: organisationId
                });
                reviewSetting = await reviewSettingRepository.save(newReviewSetting);
                return res.status(201).json({
                    message: "Review setting created successfully",
                    status: true,
                    data: reviewSetting
                });
            }
        }
        catch (error) {
            console.error("Error in createOrUpdateReviewSetting:", error);
            return res.status(500).json({
                message: "Internal server error",
                status: false
            });
        }
    }
    async getReviewSetting(req, res) {
        try {
            const reviewSettingRepository = data_source_1.AppDataSource.getRepository(DefaultReviewSetting_entity_1.DefaultReviewSetting);
            const qb = reviewSettingRepository.createQueryBuilder("default_review_setting");
            if (req.user) {
                await (0, organisationFilter_1.applyScope)(qb, req.user, "default_review_setting", {
                    organisationOnly: true,
                    scopeContext: (0, organisationFilter_1.getScopeContext)(req)
                });
            }
            const reviewSetting = await qb.getOne();
            if (!reviewSetting) {
                return res.status(404).json({
                    message: "No review setting found",
                    status: false
                });
            }
            return res.status(200).json({
                message: "Review setting retrieved successfully",
                status: true,
                data: reviewSetting
            });
        }
        catch (error) {
            console.error("Error in getReviewSetting:", error);
            return res.status(500).json({
                message: "Internal server error",
                status: false
            });
        }
    }
}
exports.default = DefaultReviewSettingController;
//# sourceMappingURL=DefaultReviewSettingController.js.map