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
const express = __importStar(require("express"));
const LearnerPlanDocumentController_1 = require("../controllers/LearnerPlanDocumentController");
const verifyToken_1 = require("../middleware/verifyToken");
const multer_1 = require("../util/multer");
const learnerPlanDocumentRoutes = express.Router();
const learnerPlanDocumentController = new LearnerPlanDocumentController_1.LearnerPlanDocumentController();
// Create document with files or form selection
learnerPlanDocumentRoutes.post('/create', (0, verifyToken_1.authorizeRoles)(), (0, multer_1.multipleFileUpload)("files", 10), learnerPlanDocumentController.createDocument);
// Get documents by learner plan ID
learnerPlanDocumentRoutes.get('/learner-plan/:learner_plan_id', (0, verifyToken_1.authorizeRoles)(), learnerPlanDocumentController.getDocumentsByLearnerPlan);
// Get document creation options (enums and forms)
learnerPlanDocumentRoutes.get('/options', (0, verifyToken_1.authorizeRoles)(), learnerPlanDocumentController.getDocumentOptions);
// Update signature status
learnerPlanDocumentRoutes.patch('/signature/:signature_id', (0, verifyToken_1.authorizeRoles)(), learnerPlanDocumentController.updateSignature);
// Delete document
learnerPlanDocumentRoutes.delete('/:document_id', (0, verifyToken_1.authorizeRoles)(), learnerPlanDocumentController.deleteDocument);
exports.default = learnerPlanDocumentRoutes;
//# sourceMappingURL=LearnerPlanDocumentRouter.js.map