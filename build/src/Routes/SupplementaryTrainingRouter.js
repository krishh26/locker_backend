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
const verifyToken_1 = require("../middleware/verifyToken");
const multer_1 = require("../util/multer");
const SupplementaryTrainingController_1 = __importDefault(require("../controllers/SupplementaryTrainingController"));
const constants_1 = require("../util/constants");
const supplementaryTrainingRoutes = express.Router();
const Controller = new SupplementaryTrainingController_1.default();
// Admin endpoints
supplementaryTrainingRoutes.post('/admin/resources', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), (0, multer_1.singleFileUpload)('file'), Controller.addResource);
supplementaryTrainingRoutes.patch('/admin/resources/:id', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), (0, multer_1.singleFileUpload)('file'), Controller.updateResource);
supplementaryTrainingRoutes.get('/admin/resources', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), Controller.getAllAdmin);
supplementaryTrainingRoutes.get('/admin/resources/feedbacks/export', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), Controller.exportFeedbacksCsv);
supplementaryTrainingRoutes.patch('/admin/resources/:id/toggle', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), Controller.toggleActive);
supplementaryTrainingRoutes.delete('/admin/resources/:id', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), Controller.deleteResource);
// Learner endpoints
supplementaryTrainingRoutes.get('/learner/resources', (0, verifyToken_1.authorizeRoles)(), Controller.getAllActiveForLearner);
supplementaryTrainingRoutes.post('/learner/resources/track', (0, verifyToken_1.authorizeRoles)(), Controller.trackOpen);
supplementaryTrainingRoutes.post('/learner/resources/feedback', (0, verifyToken_1.authorizeRoles)(), Controller.addFeedback);
supplementaryTrainingRoutes.get('/learner/resources/feedback', (0, verifyToken_1.authorizeRoles)(), Controller.getOwnFeedback);
exports.default = supplementaryTrainingRoutes;
//# sourceMappingURL=SupplementaryTrainingRouter.js.map