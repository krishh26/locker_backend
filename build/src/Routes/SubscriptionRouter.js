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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express = __importStar(require("express"));
const constants_1 = require("../util/constants");
const verifyToken_1 = require("../middleware/verifyToken");
const SubscriptionController_1 = __importDefault(require("../controllers/SubscriptionController"));
const trimMiddleware_1 = require("../middleware/trimMiddleware");
const SubscriptionRoutes = express.Router();
const Controller = new SubscriptionController_1.default();
// Plan endpoints
SubscriptionRoutes.post('/plans', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.CreatePlan);
SubscriptionRoutes.get('/plans', (0, verifyToken_1.authorizeRoles)(), Controller.GetPlans);
SubscriptionRoutes.get('/plans/:id', (0, verifyToken_1.authorizeRoles)(), Controller.GetPlan);
SubscriptionRoutes.put('/plans/:id', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.UpdatePlan);
SubscriptionRoutes.post('/plans/:id/activate', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), Controller.ActivatePlan);
SubscriptionRoutes.post('/plans/:id/deactivate', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), Controller.DeactivatePlan);
// Subscription endpoints
SubscriptionRoutes.post('/assign-plan', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.AssignPlanToOrganisation);
SubscriptionRoutes.post('/change-plan', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.ChangeOrganisationPlan);
SubscriptionRoutes.post('/suspend-access', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.SuspendOrganisationAccess);
// Existing subscription endpoints
SubscriptionRoutes.patch('/organisation/:organisationId/licence', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.UpdateSubscriptionLicence);
SubscriptionRoutes.get('/organisation/:organisationId', (0, verifyToken_1.authorizeRoles)(), Controller.GetSubscription);
SubscriptionRoutes.get('/', (0, verifyToken_1.authorizeRoles)(), Controller.GetSubscriptions);
exports.default = SubscriptionRoutes;
//# sourceMappingURL=SubscriptionRouter.js.map