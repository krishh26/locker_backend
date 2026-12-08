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
const AssignmentController_1 = __importDefault(require("../controllers/AssignmentController"));
const multer_1 = require("../util/multer");
const verifyToken_1 = require("../middleware/verifyToken");
const pagination_1 = require("../middleware/pagination");
const AssignmentRoutes = express.Router();
const Controller = new AssignmentController_1.default();
AssignmentRoutes.post('/create', (0, verifyToken_1.authorizeRoles)(), (0, multer_1.singleFileUpload)("file"), Controller.CreateAssignment);
AssignmentRoutes.get("/list", (0, verifyToken_1.authorizeRoles)(), pagination_1.paginationMiddleware, Controller.getAssignmentBycourse);
AssignmentRoutes.get("/list-with-signatures", (0, verifyToken_1.authorizeRoles)(), pagination_1.paginationMiddleware, Controller.listWithSignatures);
AssignmentRoutes.patch("/update/:id", (0, verifyToken_1.authorizeRoles)(), Controller.updateAssignment);
AssignmentRoutes.delete("/delete/:id", (0, verifyToken_1.authorizeRoles)(), Controller.deleteAssignment);
AssignmentRoutes.get("/get/:id", (0, verifyToken_1.authorizeRoles)(), Controller.getAssignment);
AssignmentRoutes.patch('/:id/reupload', (0, verifyToken_1.authorizeRoles)(), (0, multer_1.singleFileUpload)('file'), Controller.reuploadAssignmentFile);
// Audio feedback routes
AssignmentRoutes.post('/:id/external-feedback', (0, verifyToken_1.authorizeRoles)(), (0, multer_1.singleFileUpload)("audio"), Controller.uploadAudioFeedback);
AssignmentRoutes.delete('/:id/external-feedback', (0, verifyToken_1.authorizeRoles)(), Controller.deleteAudioFeedback);
// Signature routes
AssignmentRoutes.post('/:id/request-signature', (0, verifyToken_1.authorizeRoles)(), Controller.requestSignature);
AssignmentRoutes.post('/:id/sign', (0, verifyToken_1.authorizeRoles)(), Controller.signAssignment);
AssignmentRoutes.get('/:id/signatures', (0, verifyToken_1.authorizeRoles)(), Controller.getAssignmentSignatures);
//Mapping
AssignmentRoutes.post('/mapping', (0, verifyToken_1.authorizeRoles)(), Controller.mapAssignment);
AssignmentRoutes.get('/get-mapped', (0, verifyToken_1.authorizeRoles)(), Controller.getMappedEvidence);
AssignmentRoutes.patch('/signoff', (0, verifyToken_1.authorizeRoles)(), Controller.toggleMappingFlag);
exports.default = AssignmentRoutes;
//# sourceMappingURL=AssignmentRouter.js.map