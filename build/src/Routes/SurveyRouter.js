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
const pagination_1 = require("../middleware/pagination");
const trimMiddleware_1 = require("../middleware/trimMiddleware");
const constants_1 = require("../util/constants");
const SurveyController_1 = __importDefault(require("../controllers/SurveyController"));
const surveyRoutes = express.Router();
const controller = new SurveyController_1.default();
// Public endpoints
surveyRoutes.get('/public/:surveyId', controller.getPublishedSurveyWithQuestions);
surveyRoutes.post('/:surveyId/responses', trimMiddleware_1.trimMiddleware, controller.submitSurveyResponse);
// Survey management
surveyRoutes.get('/', (0, verifyToken_1.authorizeRoles)(), pagination_1.paginationMiddleware, controller.getSurveys);
surveyRoutes.post('/', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, controller.createSurvey);
surveyRoutes.get('/:surveyId', (0, verifyToken_1.authorizeRoles)(), controller.getSurveyById);
surveyRoutes.put('/:surveyId', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, controller.updateSurvey);
surveyRoutes.delete('/:surveyId', (0, verifyToken_1.authorizeRoles)(), controller.deleteSurvey);
surveyRoutes.post('/:surveyId/apply-template', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, controller.applyTemplate);
// Question management
surveyRoutes.get('/:surveyId/questions', (0, verifyToken_1.authorizeRoles)(), controller.getQuestionsForSurvey);
surveyRoutes.post('/:surveyId/questions', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, controller.createQuestion);
surveyRoutes.put('/:surveyId/questions/:questionId', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, controller.updateQuestion);
surveyRoutes.delete('/:surveyId/questions/:questionId', (0, verifyToken_1.authorizeRoles)(), controller.deleteQuestion);
surveyRoutes.patch('/:surveyId/questions/reorder', (0, verifyToken_1.authorizeRoles)(), controller.reorderQuestions);
// Response management
surveyRoutes.get('/:surveyId/responses', (0, verifyToken_1.authorizeRoles)(), pagination_1.paginationMiddleware, controller.getResponsesForSurvey);
surveyRoutes.get('/:surveyId/responses/:responseId', (0, verifyToken_1.authorizeRoles)(), controller.getResponseById);
surveyRoutes.delete('/:surveyId/responses/:responseId', (0, verifyToken_1.authorizeRoles)(), controller.deleteResponse);
// Allocation management
surveyRoutes.post('/allocate', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), trimMiddleware_1.trimMiddleware, controller.allocateSurvey);
surveyRoutes.get('/allocations/all', (0, verifyToken_1.authorizeRoles)(), controller.getAllSurveysWithAllocations);
surveyRoutes.get('/:surveyId/allocations', (0, verifyToken_1.authorizeRoles)(), controller.getAllocationsBySurveyId);
exports.default = surveyRoutes;
//# sourceMappingURL=SurveyRouter.js.map