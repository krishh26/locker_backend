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
const Plan_entity_1 = require("../entity/Plan.entity");
const Subscription_entity_1 = require("../entity/Subscription.entity");
const FeaturePlan_entity_1 = require("../entity/FeaturePlan.entity");
const Feature_entity_1 = require("../entity/Feature.entity");
const constants_1 = require("../util/constants");
const organisationFilter_1 = require("../util/organisationFilter");
const subscriptionLicence_1 = require("../util/subscriptionLicence");
class SubscriptionController {
    async CreatePlan(req, res) {
        try {
            // Only MasterAdmin can create plans
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can create plans",
                    status: false
                });
            }
            const { name, code, description, price, currency, billingCycle, userLimit, centreLimit, organisationLimit, features } = req.body;
            if (!name || !code) {
                return res.status(400).json({
                    message: "Name and code are required",
                    status: false
                });
            }
            const planRepository = data_source_1.AppDataSource.getRepository(Plan_entity_1.Plan);
            // Check if plan with same code exists
            const existingPlan = await planRepository.findOne({
                where: { name }
            });
            if (existingPlan) {
                return res.status(409).json({
                    message: "Plan with this name already exists",
                    status: false
                });
            }
            const plan = planRepository.create({
                name,
                description: description || null,
                price: price || 0,
                currency: currency || 'USD',
                billing_period: billingCycle || 'monthly',
                status: Plan_entity_1.PlanStatus.Active
            });
            const savedPlan = await planRepository.save(plan);
            // Map features to plan if provided
            if (features && Array.isArray(features)) {
                const featureRepository = data_source_1.AppDataSource.getRepository(Feature_entity_1.Feature);
                const featurePlanRepository = data_source_1.AppDataSource.getRepository(FeaturePlan_entity_1.FeaturePlan);
                for (const featureCode of features) {
                    const feature = await featureRepository.findOne({
                        where: { code: featureCode }
                    });
                    if (feature) {
                        const featurePlan = featurePlanRepository.create({
                            feature_id: feature.id,
                            plan_id: savedPlan.id,
                            enabled: true
                        });
                        await featurePlanRepository.save(featurePlan);
                    }
                }
            }
            return res.status(201).json({
                message: "Plan created successfully",
                status: true,
                data: {
                    id: savedPlan.id,
                    name: savedPlan.name,
                    code: code || savedPlan.id.toString(),
                    description: savedPlan.description,
                    price: savedPlan.price,
                    currency: currency || 'USD',
                    billingCycle: savedPlan.billing_period,
                    userLimit,
                    centreLimit,
                    organisationLimit,
                    features: features || [],
                    isActive: savedPlan.status === Plan_entity_1.PlanStatus.Active,
                    createdAt: savedPlan.createdAt,
                    updatedAt: savedPlan.updatedAt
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
    async GetPlans(req, res) {
        try {
            const planRepository = data_source_1.AppDataSource.getRepository(Plan_entity_1.Plan);
            const featurePlanRepository = data_source_1.AppDataSource.getRepository(FeaturePlan_entity_1.FeaturePlan);
            const featureRepository = data_source_1.AppDataSource.getRepository(Feature_entity_1.Feature);
            const plans = await planRepository.find({
                where: { deleted_at: null }
            });
            const result = await Promise.all(plans.map(async (plan) => {
                const featurePlans = await featurePlanRepository.find({
                    where: { plan_id: plan.id },
                    relations: ['feature']
                });
                const features = featurePlans
                    .filter(fp => fp.enabled)
                    .map(fp => fp.feature?.code)
                    .filter(Boolean);
                return {
                    id: plan.id,
                    name: plan.name,
                    code: plan.id.toString(),
                    description: plan.description,
                    price: plan.price,
                    currency: plan.currency,
                    billingCycle: plan.billing_period,
                    features,
                    isActive: plan.status === Plan_entity_1.PlanStatus.Active,
                    createdAt: plan.createdAt,
                    updatedAt: plan.updatedAt
                };
            }));
            return res.status(200).json({
                message: "Plans retrieved successfully",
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
    async GetPlan(req, res) {
        try {
            const planId = parseInt(req.params.id);
            const planRepository = data_source_1.AppDataSource.getRepository(Plan_entity_1.Plan);
            const featurePlanRepository = data_source_1.AppDataSource.getRepository(FeaturePlan_entity_1.FeaturePlan);
            const plan = await planRepository.findOne({
                where: { id: planId }
            });
            if (!plan) {
                return res.status(404).json({
                    message: "Plan not found",
                    status: false
                });
            }
            const featurePlans = await featurePlanRepository.find({
                where: { plan_id: planId },
                relations: ['feature']
            });
            const features = featurePlans
                .filter(fp => fp.enabled)
                .map(fp => fp.feature?.code)
                .filter(Boolean);
            return res.status(200).json({
                message: "Plan retrieved successfully",
                status: true,
                data: {
                    id: plan.id,
                    name: plan.name,
                    code: plan.id.toString(),
                    description: plan.description,
                    price: plan.price,
                    currency: plan.currency,
                    billingCycle: plan.billing_period,
                    features,
                    isActive: plan.status === Plan_entity_1.PlanStatus.Active,
                    createdAt: plan.createdAt,
                    updatedAt: plan.updatedAt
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
    async UpdatePlan(req, res) {
        try {
            // Only MasterAdmin can update plans
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can update plans",
                    status: false
                });
            }
            const planId = parseInt(req.params.id);
            const { name, description, price, currency, billingCycle, userLimit, centreLimit, organisationLimit, features } = req.body;
            const planRepository = data_source_1.AppDataSource.getRepository(Plan_entity_1.Plan);
            const plan = await planRepository.findOne({
                where: { id: planId }
            });
            if (!plan) {
                return res.status(404).json({
                    message: "Plan not found",
                    status: false
                });
            }
            if (name !== undefined)
                plan.name = name;
            if (description !== undefined)
                plan.description = description;
            if (price !== undefined)
                plan.price = price;
            if (currency !== undefined)
                plan.currency = currency;
            if (billingCycle !== undefined)
                plan.billing_period = billingCycle;
            await planRepository.save(plan);
            // Update features if provided
            if (features && Array.isArray(features)) {
                const featureRepository = data_source_1.AppDataSource.getRepository(Feature_entity_1.Feature);
                const featurePlanRepository = data_source_1.AppDataSource.getRepository(FeaturePlan_entity_1.FeaturePlan);
                // Remove existing feature mappings
                await featurePlanRepository.delete({ plan_id: planId });
                // Add new feature mappings
                for (const featureCode of features) {
                    const feature = await featureRepository.findOne({
                        where: { code: featureCode }
                    });
                    if (feature) {
                        const featurePlan = featurePlanRepository.create({
                            feature_id: feature.id,
                            plan_id: planId,
                            enabled: true
                        });
                        await featurePlanRepository.save(featurePlan);
                    }
                }
            }
            return res.status(200).json({
                message: "Plan updated successfully",
                status: true,
                data: {
                    id: plan.id,
                    name: plan.name,
                    code: plan.id.toString(),
                    description: plan.description,
                    price: plan.price,
                    currency: plan.currency,
                    billingCycle: plan.billing_period,
                    userLimit,
                    centreLimit,
                    organisationLimit,
                    features: features || [],
                    isActive: plan.status === Plan_entity_1.PlanStatus.Active,
                    createdAt: plan.createdAt,
                    updatedAt: plan.updatedAt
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
    async ActivatePlan(req, res) {
        try {
            // Only MasterAdmin can activate plans
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can activate plans",
                    status: false
                });
            }
            const planId = parseInt(req.params.id);
            const planRepository = data_source_1.AppDataSource.getRepository(Plan_entity_1.Plan);
            const plan = await planRepository.findOne({
                where: { id: planId }
            });
            if (!plan) {
                return res.status(404).json({
                    message: "Plan not found",
                    status: false
                });
            }
            plan.status = Plan_entity_1.PlanStatus.Active;
            await planRepository.save(plan);
            return res.status(200).json({
                message: "Plan activated successfully",
                status: true,
                data: {
                    id: plan.id,
                    name: plan.name,
                    isActive: true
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
    async DeactivatePlan(req, res) {
        try {
            // Only MasterAdmin can deactivate plans
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can deactivate plans",
                    status: false
                });
            }
            const planId = parseInt(req.params.id);
            const planRepository = data_source_1.AppDataSource.getRepository(Plan_entity_1.Plan);
            const plan = await planRepository.findOne({
                where: { id: planId }
            });
            if (!plan) {
                return res.status(404).json({
                    message: "Plan not found",
                    status: false
                });
            }
            plan.status = Plan_entity_1.PlanStatus.Inactive;
            await planRepository.save(plan);
            return res.status(200).json({
                message: "Plan deactivated successfully",
                status: true,
                data: {
                    id: plan.id,
                    name: plan.name,
                    isActive: false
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
    async AssignPlanToOrganisation(req, res) {
        try {
            // Only MasterAdmin can assign plans
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can assign plans to organisations",
                    status: false
                });
            }
            const { organisationId, planId, totalLicenses, tolerancePercentage, warningThresholdPercentage, end_date, start_date } = req.body;
            if (!organisationId || !planId) {
                return res.status(400).json({
                    message: "organisationId and planId are required",
                    status: false
                });
            }
            const subscriptionRepository = data_source_1.AppDataSource.getRepository(Subscription_entity_1.Subscription);
            const { Organisation } = await Promise.resolve().then(() => __importStar(require("../entity/Organisation.entity")));
            const organisationRepository = data_source_1.AppDataSource.getRepository(Organisation);
            const planRepository = data_source_1.AppDataSource.getRepository(Plan_entity_1.Plan);
            const organisation = await organisationRepository.findOne({
                where: { id: organisationId }
            });
            if (!organisation) {
                return res.status(404).json({
                    message: "Organisation not found",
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
            // Check if subscription already exists
            const existingSubscription = await subscriptionRepository.findOne({
                where: { organisation_id: organisationId }
            });
            if (existingSubscription) {
                return res.status(409).json({
                    message: "Organisation already has a subscription",
                    status: false
                });
            }
            const subscription = subscriptionRepository.create({
                organisation_id: organisationId,
                plan_id: planId,
                status: Subscription_entity_1.SubscriptionStatus.Active,
                start_date: start_date,
                end_date: end_date,
                total_licenses: totalLicenses !== undefined && totalLicenses !== null
                    ? Number(totalLicenses)
                    : null,
                tolerance_percentage: tolerancePercentage !== undefined && tolerancePercentage !== null
                    ? String(tolerancePercentage)
                    : null,
                warning_threshold_percentage: warningThresholdPercentage !== undefined &&
                    warningThresholdPercentage !== null
                    ? String(warningThresholdPercentage)
                    : null,
            });
            const savedSubscription = await subscriptionRepository.save(subscription);
            const withPlan = await subscriptionRepository.findOne({
                where: { id: savedSubscription.id },
                relations: ["plan"],
            });
            const used = await (0, subscriptionLicence_1.countLicenceEligibleLearners)(organisationId);
            return res.status(200).json({
                message: "Plan assigned to organisation successfully",
                status: true,
                data: (0, subscriptionLicence_1.formatSubscriptionApiPayload)(withPlan, used),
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
    async ChangeOrganisationPlan(req, res) {
        try {
            // Only MasterAdmin can change plans
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can change organisation plans",
                    status: false
                });
            }
            const { organisationId, planId, start_date, end_date } = req.body;
            if (!organisationId || !planId) {
                return res.status(400).json({
                    message: "organisationId and planId are required",
                    status: false
                });
            }
            const subscriptionRepository = data_source_1.AppDataSource.getRepository(Subscription_entity_1.Subscription);
            const planRepository = data_source_1.AppDataSource.getRepository(Plan_entity_1.Plan);
            if (req.user) {
                const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, (0, organisationFilter_1.getScopeContext)(req));
                if (accessibleIds !== null && (accessibleIds.length === 0 || !accessibleIds.includes(organisationId))) {
                    return res.status(403).json({
                        message: "Subscription not found or you do not have access",
                        status: false
                    });
                }
            }
            const subscription = await subscriptionRepository.findOne({
                where: { organisation_id: organisationId }
            });
            if (!subscription) {
                return res.status(403).json({
                    message: "Subscription not found or you do not have access",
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
            subscription.plan_id = planId;
            subscription.start_date = start_date;
            subscription.end_date = end_date;
            await subscriptionRepository.save(subscription);
            return res.status(200).json({
                message: "Organisation plan changed successfully",
                status: true,
                data: {
                    id: subscription.id,
                    organisationId: subscription.organisation_id,
                    plan: plan.name,
                    status: subscription.status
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
    async SuspendOrganisationAccess(req, res) {
        try {
            // Only MasterAdmin can suspend access
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can suspend organisation access",
                    status: false
                });
            }
            const { organisationId, reason } = req.body;
            if (!organisationId) {
                return res.status(400).json({
                    message: "organisationId is required",
                    status: false
                });
            }
            const subscriptionRepository = data_source_1.AppDataSource.getRepository(Subscription_entity_1.Subscription);
            const scopeQb = subscriptionRepository.createQueryBuilder('sub')
                .where('sub.organisation_id = :organisationId', { organisationId });
            if (req.user) {
                const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, (0, organisationFilter_1.getScopeContext)(req));
                if (accessibleIds !== null && (accessibleIds.length === 0 || !accessibleIds.includes(organisationId))) {
                    return res.status(403).json({
                        message: "Subscription not found or you do not have access",
                        status: false
                    });
                }
            }
            const subscription = await scopeQb.getOne();
            if (!subscription) {
                return res.status(403).json({
                    message: "Subscription not found or you do not have access",
                    status: false
                });
            }
            subscription.status = Subscription_entity_1.SubscriptionStatus.Suspended;
            subscription.suspended_at = new Date();
            await subscriptionRepository.save(subscription);
            return res.status(200).json({
                message: "Organisation access suspended successfully",
                status: true,
                data: {
                    id: subscription.id,
                    organisationId: subscription.organisation_id,
                    status: subscription.status,
                    suspendedAt: subscription.suspended_at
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
    // Existing methods for getting subscriptions
    async GetSubscription(req, res) {
        try {
            const organisationId = parseInt(req.params.organisationId);
            if (req.user && !(await (0, organisationFilter_1.canAccessOrganisation)(req.user, organisationId, (0, organisationFilter_1.getScopeContext)(req)))) {
                return res.status(403).json({
                    message: "You do not have access to this organisation",
                    status: false
                });
            }
            const subscriptionRepository = data_source_1.AppDataSource.getRepository(Subscription_entity_1.Subscription);
            const planRepository = data_source_1.AppDataSource.getRepository(Plan_entity_1.Plan);
            const subscription = await subscriptionRepository.findOne({
                where: { organisation_id: organisationId },
                relations: ['plan']
            });
            if (!subscription) {
                return res.status(404).json({
                    message: "Subscription not found",
                    status: false
                });
            }
            const used = await (0, subscriptionLicence_1.countLicenceEligibleLearners)(organisationId);
            return res.status(200).json({
                message: "Subscription retrieved successfully",
                status: true,
                data: (0, subscriptionLicence_1.formatSubscriptionApiPayload)(subscription, used),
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
    async GetSubscriptions(req, res) {
        try {
            const subscriptionRepository = data_source_1.AppDataSource.getRepository(Subscription_entity_1.Subscription);
            const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, (0, organisationFilter_1.getScopeContext)(req));
            let query = subscriptionRepository.createQueryBuilder("sub")
                .leftJoinAndSelect("sub.plan", "plan")
                .where("sub.deleted_at IS NULL");
            if (accessibleIds !== null) {
                if (accessibleIds.length === 0) {
                    return res.status(200).json({
                        message: "Subscriptions retrieved successfully",
                        status: true,
                        data: []
                    });
                }
                query.andWhere("sub.organisation_id IN (:...ids)", { ids: accessibleIds });
            }
            const subscriptions = await query.getMany();
            const usedMap = await (0, subscriptionLicence_1.countLicenceEligibleLearnersByOrganisationIds)(subscriptions.map((s) => s.organisation_id));
            return res.status(200).json({
                message: "Subscriptions retrieved successfully",
                status: true,
                data: subscriptions.map((sub) => (0, subscriptionLicence_1.formatSubscriptionApiPayload)(sub, usedMap.get(sub.organisation_id) ?? 0)),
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
    async UpdateSubscriptionLicence(req, res) {
        try {
            if (req.user.role !== constants_1.UserRole.MasterAdmin) {
                return res.status(403).json({
                    message: "Only MasterAdmin can update subscription licence settings",
                    status: false,
                });
            }
            const organisationId = parseInt(req.params.organisationId, 10);
            const { totalLicenses, tolerancePercentage, warningThresholdPercentage, } = req.body;
            const subscriptionRepository = data_source_1.AppDataSource.getRepository(Subscription_entity_1.Subscription);
            const subscription = await subscriptionRepository.findOne({
                where: { organisation_id: organisationId },
                relations: ["plan"],
            });
            if (!subscription) {
                return res.status(404).json({
                    message: "Subscription not found",
                    status: false,
                });
            }
            if (totalLicenses !== undefined) {
                subscription.total_licenses =
                    totalLicenses === null ? null : Number(totalLicenses);
            }
            if (tolerancePercentage !== undefined) {
                subscription.tolerance_percentage =
                    tolerancePercentage === null
                        ? null
                        : String(tolerancePercentage);
            }
            if (warningThresholdPercentage !== undefined) {
                subscription.warning_threshold_percentage =
                    warningThresholdPercentage === null
                        ? null
                        : String(warningThresholdPercentage);
            }
            await subscriptionRepository.save(subscription);
            const used = await (0, subscriptionLicence_1.countLicenceEligibleLearners)(organisationId);
            return res.status(200).json({
                message: "Subscription licence updated successfully",
                status: true,
                data: (0, subscriptionLicence_1.formatSubscriptionApiPayload)(subscription, used),
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message,
            });
        }
    }
}
exports.default = SubscriptionController;
//# sourceMappingURL=SubscriptionController.js.map