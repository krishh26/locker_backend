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
const Feature_entity_1 = require("../entity/Feature.entity");
const FeaturePlan_entity_1 = require("../entity/FeaturePlan.entity");
const Subscription_entity_1 = require("../entity/Subscription.entity");
const constants_1 = require("../util/constants");
class FeatureControlController {
    async CreateFeature(req, res) {
        try {
            // Only MasterAdmin can create features
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can create features",
                    status: false
                });
            }
            const { name, code, description, limits } = req.body;
            if (!name || !code) {
                return res.status(400).json({
                    message: "Name and code are required",
                    status: false
                });
            }
            const featureRepository = data_source_1.AppDataSource.getRepository(Feature_entity_1.Feature);
            // Check if feature with same code exists
            const existingFeature = await featureRepository.findOne({
                where: { code }
            });
            if (existingFeature) {
                return res.status(409).json({
                    message: "Feature with this code already exists",
                    status: false
                });
            }
            const feature = featureRepository.create({
                name,
                code,
                description: description || null,
                type: Feature_entity_1.FeatureType.Limit // default type
            });
            const savedFeature = await featureRepository.save(feature);
            return res.status(201).json({
                message: "Feature created successfully",
                status: true,
                data: {
                    id: savedFeature.id,
                    name: savedFeature.name,
                    code: savedFeature.code,
                    description: savedFeature.description,
                    isActive: true,
                    limits: limits || {}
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
    async GetFeatures(req, res) {
        try {
            const featureRepository = data_source_1.AppDataSource.getRepository(Feature_entity_1.Feature);
            const featurePlanRepository = data_source_1.AppDataSource.getRepository(FeaturePlan_entity_1.FeaturePlan);
            const features = await featureRepository.find({
                where: { deleted_at: null }
            });
            const result = await Promise.all(features.map(async (feature) => {
                const featurePlans = await featurePlanRepository.find({
                    where: { feature_id: feature.id }
                });
                const limits = {};
                featurePlans.forEach(fp => {
                    if (fp.limit_value !== null) {
                        limits[feature.code] = fp.limit_value;
                    }
                });
                return {
                    id: feature.id,
                    name: feature.name,
                    code: feature.code,
                    description: feature.description,
                    isActive: true,
                    limits
                };
            }));
            return res.status(200).json({
                message: "Features retrieved successfully",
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
    async GetFeature(req, res) {
        try {
            const featureId = parseInt(req.params.id);
            const featureRepository = data_source_1.AppDataSource.getRepository(Feature_entity_1.Feature);
            const featurePlanRepository = data_source_1.AppDataSource.getRepository(FeaturePlan_entity_1.FeaturePlan);
            const feature = await featureRepository.findOne({
                where: { id: featureId }
            });
            if (!feature) {
                return res.status(404).json({
                    message: "Feature not found",
                    status: false
                });
            }
            const featurePlans = await featurePlanRepository.find({
                where: { feature_id: featureId }
            });
            const limits = {};
            featurePlans.forEach(fp => {
                if (fp.limit_value !== null) {
                    limits[feature.code] = fp.limit_value;
                }
            });
            return res.status(200).json({
                message: "Feature retrieved successfully",
                status: true,
                data: {
                    id: feature.id,
                    name: feature.name,
                    code: feature.code,
                    description: feature.description,
                    isActive: true,
                    limits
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
    async MapFeatureToPlan(req, res) {
        try {
            // Only MasterAdmin can map features to plans
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can map features to plans",
                    status: false
                });
            }
            const { featureId, planId, enabled } = req.body;
            if (!featureId || !planId) {
                return res.status(400).json({
                    message: "featureId and planId are required",
                    status: false
                });
            }
            const featureRepository = data_source_1.AppDataSource.getRepository(Feature_entity_1.Feature);
            const { Plan } = await Promise.resolve().then(() => __importStar(require("../entity/Plan.entity")));
            const planRepository = data_source_1.AppDataSource.getRepository(Plan);
            const featurePlanRepository = data_source_1.AppDataSource.getRepository(FeaturePlan_entity_1.FeaturePlan);
            const feature = await featureRepository.findOne({
                where: { id: featureId }
            });
            if (!feature) {
                return res.status(404).json({
                    message: "Feature not found",
                    status: false
                });
            }
            const plan = await planRepository.findOne({
                where: { id: planId }
            });
            if (!plan) {
                return res.status(404).json({
                    message: "Plan not found",
                    status: false
                });
            }
            // Check if mapping already exists
            let featurePlan = await featurePlanRepository.findOne({
                where: {
                    feature_id: featureId,
                    plan_id: planId
                }
            });
            if (featurePlan) {
                featurePlan.enabled = enabled !== undefined ? enabled : true;
                await featurePlanRepository.save(featurePlan);
            }
            else {
                featurePlan = featurePlanRepository.create({
                    feature_id: featureId,
                    plan_id: planId,
                    enabled: enabled !== undefined ? enabled : true
                });
                await featurePlanRepository.save(featurePlan);
            }
            return res.status(200).json({
                message: "Feature mapped to plan successfully",
                status: true,
                data: {
                    id: feature.id,
                    name: feature.name,
                    code: feature.code,
                    planId: plan.id,
                    planName: plan.name,
                    enabled: featurePlan.enabled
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
    async UpdateFeatureLimits(req, res) {
        try {
            // Only MasterAdmin can update feature limits
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can update feature limits",
                    status: false
                });
            }
            const featureId = parseInt(req.params.id);
            const { limits } = req.body;
            if (!limits) {
                return res.status(400).json({
                    message: "limits are required",
                    status: false
                });
            }
            const featureRepository = data_source_1.AppDataSource.getRepository(Feature_entity_1.Feature);
            const featurePlanRepository = data_source_1.AppDataSource.getRepository(FeaturePlan_entity_1.FeaturePlan);
            const feature = await featureRepository.findOne({
                where: { id: featureId }
            });
            if (!feature) {
                return res.status(404).json({
                    message: "Feature not found",
                    status: false
                });
            }
            // Update limits for all plans that have this feature
            const featurePlans = await featurePlanRepository.find({
                where: { feature_id: featureId }
            });
            for (const fp of featurePlans) {
                if (limits[feature.code] !== undefined) {
                    fp.limit_value = limits[feature.code];
                    await featurePlanRepository.save(fp);
                }
            }
            return res.status(200).json({
                message: "Feature limits updated successfully",
                status: true,
                data: {
                    id: feature.id,
                    name: feature.name,
                    code: feature.code,
                    limits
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
    async CheckFeatureAccess(req, res) {
        try {
            const { featureCode, organisationId, centreId } = req.body;
            if (!featureCode) {
                return res.status(400).json({
                    message: "featureCode is required",
                    status: false
                });
            }
            const featureRepository = data_source_1.AppDataSource.getRepository(Feature_entity_1.Feature);
            const subscriptionRepository = data_source_1.AppDataSource.getRepository(Subscription_entity_1.Subscription);
            const featurePlanRepository = data_source_1.AppDataSource.getRepository(FeaturePlan_entity_1.FeaturePlan);
            const feature = await featureRepository.findOne({
                where: { code: featureCode }
            });
            if (!feature) {
                return res.status(404).json({
                    message: "Feature not found",
                    status: false,
                    data: { hasAccess: false }
                });
            }
            let hasAccess = false;
            let currentUsage = 0;
            let limit = undefined;
            if (organisationId) {
                // Get organisation's subscription
                const subscription = await subscriptionRepository.findOne({
                    where: { organisation_id: organisationId },
                    relations: ['plan']
                });
                if (subscription && subscription.plan) {
                    // Check if feature is mapped to plan
                    const featurePlan = await featurePlanRepository.findOne({
                        where: {
                            feature_id: feature.id,
                            plan_id: subscription.plan.id
                        }
                    });
                    if (featurePlan && featurePlan.enabled) {
                        hasAccess = true;
                        limit = featurePlan.limit_value || undefined;
                        // Calculate current usage (simplified - you'd implement actual usage tracking)
                        // For now, return 0 as placeholder
                        currentUsage = 0;
                    }
                }
            }
            return res.status(200).json({
                message: "Feature access checked successfully",
                status: true,
                data: {
                    hasAccess,
                    currentUsage,
                    limit,
                    reason: hasAccess ? undefined : "Feature not available for this organisation's plan"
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
    async CheckUsageCount(req, res) {
        try {
            const { featureCode, organisationId, centreId } = req.body;
            if (!featureCode) {
                return res.status(400).json({
                    message: "featureCode is required",
                    status: false
                });
            }
            const featureRepository = data_source_1.AppDataSource.getRepository(Feature_entity_1.Feature);
            const subscriptionRepository = data_source_1.AppDataSource.getRepository(Subscription_entity_1.Subscription);
            const featurePlanRepository = data_source_1.AppDataSource.getRepository(FeaturePlan_entity_1.FeaturePlan);
            const feature = await featureRepository.findOne({
                where: { code: featureCode }
            });
            if (!feature) {
                return res.status(404).json({
                    message: "Feature not found",
                    status: false
                });
            }
            let currentUsage = 0;
            let limit = undefined;
            if (organisationId) {
                const subscription = await subscriptionRepository.findOne({
                    where: { organisation_id: organisationId },
                    relations: ['plan']
                });
                if (subscription && subscription.plan) {
                    const featurePlan = await featurePlanRepository.findOne({
                        where: {
                            feature_id: feature.id,
                            plan_id: subscription.plan.id
                        }
                    });
                    if (featurePlan) {
                        limit = featurePlan.limit_value || undefined;
                        // Calculate current usage (simplified - implement actual usage tracking)
                        currentUsage = 0;
                    }
                }
            }
            const isWithinLimit = limit === undefined || currentUsage < limit;
            return res.status(200).json({
                message: "Usage count checked successfully",
                status: true,
                data: {
                    currentUsage,
                    limit,
                    isWithinLimit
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
    async BlockRestrictedAction(req, res) {
        try {
            const { featureCode, organisationId, centreId } = req.body;
            if (!featureCode) {
                return res.status(400).json({
                    message: "featureCode is required",
                    status: false
                });
            }
            // Check feature access
            const featureRepository = data_source_1.AppDataSource.getRepository(Feature_entity_1.Feature);
            const subscriptionRepository = data_source_1.AppDataSource.getRepository(Subscription_entity_1.Subscription);
            const featurePlanRepository = data_source_1.AppDataSource.getRepository(FeaturePlan_entity_1.FeaturePlan);
            const feature = await featureRepository.findOne({
                where: { code: featureCode }
            });
            if (!feature) {
                return res.status(403).json({
                    message: "Feature not found - action blocked",
                    status: false
                });
            }
            if (organisationId) {
                const subscription = await subscriptionRepository.findOne({
                    where: { organisation_id: organisationId },
                    relations: ['plan']
                });
                if (subscription && subscription.plan) {
                    const featurePlan = await featurePlanRepository.findOne({
                        where: {
                            feature_id: feature.id,
                            plan_id: subscription.plan.id
                        }
                    });
                    if (!featurePlan || !featurePlan.enabled) {
                        return res.status(403).json({
                            message: "This action is not available for your plan",
                            status: false
                        });
                    }
                }
                else {
                    return res.status(403).json({
                        message: "No active subscription found",
                        status: false
                    });
                }
            }
            return res.status(200).json({
                message: "Action allowed",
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
    async EnableReadOnlyMode(req, res) {
        try {
            // Only MasterAdmin can enable read-only mode
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can enable read-only mode",
                    status: false
                });
            }
            const { organisationId, enabled, reason } = req.body;
            if (!organisationId) {
                return res.status(400).json({
                    message: "organisationId is required",
                    status: false
                });
            }
            const subscriptionRepository = data_source_1.AppDataSource.getRepository(Subscription_entity_1.Subscription);
            const subscription = await subscriptionRepository.findOne({
                where: { organisation_id: organisationId }
            });
            if (!subscription) {
                return res.status(404).json({
                    message: "Subscription not found",
                    status: false
                });
            }
            // In a real implementation, you'd have a read_only_mode field
            // For now, we'll use the status field
            if (enabled) {
                subscription.status = Subscription_entity_1.SubscriptionStatus.Suspended;
            }
            else {
                subscription.status = Subscription_entity_1.SubscriptionStatus.Active;
            }
            await subscriptionRepository.save(subscription);
            return res.status(200).json({
                message: `Read-only mode ${enabled ? 'enabled' : 'disabled'} successfully`,
                status: true,
                data: {
                    organisationId,
                    readOnlyMode: enabled,
                    reason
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
    async GetFeaturePlans(req, res) {
        try {
            const featureId = parseInt(req.params.id, 10);
            if (isNaN(featureId)) {
                return res.status(400).json({
                    message: "Invalid feature ID",
                    status: false
                });
            }
            const featureRepository = data_source_1.AppDataSource.getRepository(Feature_entity_1.Feature);
            const featurePlanRepository = data_source_1.AppDataSource.getRepository(FeaturePlan_entity_1.FeaturePlan);
            const feature = await featureRepository.findOne({
                where: { id: featureId }
            });
            if (!feature) {
                return res.status(404).json({
                    message: "Feature not found",
                    status: false
                });
            }
            const featurePlans = await featurePlanRepository.find({
                where: { feature_id: featureId },
                relations: ['plan']
            });
            const data = featurePlans.map((fp) => ({
                planId: fp.plan_id,
                planName: fp.plan?.name ?? "Unknown",
                enabled: fp.enabled,
                limitValue: fp.limit_value ?? null
            }));
            return res.status(200).json({
                message: "Feature plans retrieved successfully",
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
}
exports.default = FeatureControlController;
//# sourceMappingURL=FeatureControlController.js.map