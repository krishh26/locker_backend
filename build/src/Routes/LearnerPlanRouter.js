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
const multer_1 = require("../util/multer");
const LearnerPlanController_1 = __importDefault(require("../controllers/LearnerPlanController"));
const learnerPlanRoutes = express.Router();
const Controller = new LearnerPlanController_1.default();
learnerPlanRoutes.post("/create", (0, verifyToken_1.authorizeRoles)(), Controller.createLearnerPlan.bind(Controller));
learnerPlanRoutes.patch("/update/:id", (0, verifyToken_1.authorizeRoles)(), Controller.updateLearnerPlan.bind(Controller));
learnerPlanRoutes.delete("/delete/:id", (0, verifyToken_1.authorizeRoles)(), Controller.deleteLearnerPlan.bind(Controller));
learnerPlanRoutes.get("/list", (0, verifyToken_1.authorizeRoles)(), pagination_1.paginationMiddleware, Controller.getLearnerPlans.bind(Controller));
learnerPlanRoutes.get("/get/:id", (0, verifyToken_1.authorizeRoles)(), Controller.getLearnerPlan.bind(Controller));
learnerPlanRoutes.get("/list/month", (0, verifyToken_1.authorizeRoles)(), Controller.getLearnerPlansByMonth.bind(Controller));
learnerPlanRoutes.get("/courses", (0, verifyToken_1.authorizeRoles)(), Controller.getCourseListByAssessorAndLearner.bind(Controller));
// Repeat Session Routes
learnerPlanRoutes.post("/repeat/upload-files", (0, verifyToken_1.authorizeRoles)(), (0, multer_1.singleFileUpload)("file"), Controller.uploadLearnerPlanFiles.bind(Controller));
learnerPlanRoutes.get("/repeat/options", (0, verifyToken_1.authorizeRoles)(), Controller.getRepeatSessionOptions.bind(Controller));
learnerPlanRoutes.patch("/repeat/cancel/:id", (0, verifyToken_1.authorizeRoles)(), Controller.cancelRepeatLearnerPlan.bind(Controller));
exports.default = learnerPlanRoutes;
//# sourceMappingURL=LearnerPlanRouter.js.map