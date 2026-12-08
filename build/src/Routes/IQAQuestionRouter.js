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
const IQAQuestionController_1 = __importDefault(require("../controllers/IQAQuestionController"));
const constants_1 = require("../util/constants");
const iqaQuestionRoutes = express.Router();
const Controller = new IQAQuestionController_1.default();
// Admin and IQA endpoints - Full CRUD operations
iqaQuestionRoutes.post('/admin/questions', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.IQA), Controller.addQuestion);
iqaQuestionRoutes.patch('/admin/questions/:id', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.IQA), Controller.updateQuestion);
iqaQuestionRoutes.get('/admin/questions', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.IQA), Controller.getAllQuestions);
iqaQuestionRoutes.get('/admin/questions/:id', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.IQA), Controller.getQuestionById);
iqaQuestionRoutes.patch('/admin/questions/:id/toggle', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.IQA), Controller.toggleActive);
iqaQuestionRoutes.delete('/admin/questions/:id', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.IQA), Controller.deleteQuestion);
// Get questions by type (available to all authorized users)
iqaQuestionRoutes.get('/questions/type/:type', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.IQA, constants_1.UserRole.LIQA, constants_1.UserRole.EQA), Controller.getQuestionsByType);
// Bulk operations for questions by type
iqaQuestionRoutes.get('/questions/type/:type/bulk-edit', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.IQA), Controller.getQuestionsByTypeForBulkEdit);
iqaQuestionRoutes.post('/questions/bulk-save', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.IQA), Controller.bulkSaveQuestionsByType);
// General endpoints for viewing questions (read-only access for other roles)
iqaQuestionRoutes.get('/questions', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.IQA, constants_1.UserRole.LIQA, constants_1.UserRole.EQA, constants_1.UserRole.Trainer), Controller.getAllQuestions);
iqaQuestionRoutes.get('/questions/:id', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.IQA, constants_1.UserRole.LIQA, constants_1.UserRole.EQA, constants_1.UserRole.Trainer), Controller.getQuestionById);
exports.default = iqaQuestionRoutes;
//# sourceMappingURL=IQAQuestionRouter.js.map