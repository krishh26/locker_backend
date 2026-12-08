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
const FeatureControlController_1 = __importDefault(require("../controllers/FeatureControlController"));
const trimMiddleware_1 = require("../middleware/trimMiddleware");
const FeatureControlRoutes = express.Router();
const Controller = new FeatureControlController_1.default();
FeatureControlRoutes.post('/features', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.CreateFeature);
FeatureControlRoutes.get('/features', (0, verifyToken_1.authorizeRoles)(), Controller.GetFeatures);
FeatureControlRoutes.get('/features/:id', (0, verifyToken_1.authorizeRoles)(), Controller.GetFeature);
FeatureControlRoutes.post('/features/map-to-plan', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.MapFeatureToPlan);
FeatureControlRoutes.put('/features/:id/limits', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.UpdateFeatureLimits);
FeatureControlRoutes.post('/check-access', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, Controller.CheckFeatureAccess);
FeatureControlRoutes.post('/check-usage', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, Controller.CheckUsageCount);
FeatureControlRoutes.post('/block-action', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, Controller.BlockRestrictedAction);
FeatureControlRoutes.post('/read-only-mode', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.EnableReadOnlyMode);
FeatureControlRoutes.get('/features/:id/plans', (0, verifyToken_1.authorizeRoles)(), Controller.GetFeaturePlans);
exports.default = FeatureControlRoutes;
//# sourceMappingURL=FeatureControlRouter.js.map