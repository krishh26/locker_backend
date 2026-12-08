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
const samplingPlanController_1 = __importDefault(require("../controllers/samplingPlanController"));
const pagination_1 = require("../middleware/pagination");
const constants_1 = require("../util/constants");
const multer_1 = require("../util/multer");
const SamplingPlanRoutes = express.Router();
// GET /api/v1/sampling-plan → list all sampling plans
SamplingPlanRoutes.get('/list', (0, verifyToken_1.authorizeRoles)(), pagination_1.paginationMiddleware, samplingPlanController_1.default.getSamplingPlans);
SamplingPlanRoutes.get("/:plan_id/learners", (0, verifyToken_1.authorizeRoles)(), samplingPlanController_1.default.getLearnersByPlan);
// ✅ Add sampled learners to a plan
SamplingPlanRoutes.post("/add-sampled-learners", (0, verifyToken_1.authorizeRoles)(), samplingPlanController_1.default.addSampledLearners);
// ✅ Review sampled learner (update detail)
SamplingPlanRoutes.patch("/review-sampled-learner", (0, verifyToken_1.authorizeRoles)(), samplingPlanController_1.default.reviewSampledLearner);
// ✅ Get full plan details
SamplingPlanRoutes.get("/:plan_id/details", (0, verifyToken_1.authorizeRoles)(), samplingPlanController_1.default.getPlanDetails);
// ✅ Remove a learner from a plan
SamplingPlanRoutes.delete("/remove-sampled-learner/:detail_id", (0, verifyToken_1.authorizeRoles)(), samplingPlanController_1.default.removeSampledLearner);
// ✅ Automatically apply sampling plan (auto-select learners)
SamplingPlanRoutes.post("/apply", samplingPlanController_1.default.applySamplingPlan);
SamplingPlanRoutes.post("/assign-iqas", samplingPlanController_1.default.assignIQAtoPlan);
SamplingPlanRoutes.post("/transfer", samplingPlanController_1.default.transferPlanToAnotherIQA);
SamplingPlanRoutes.get("/allocation-view", samplingPlanController_1.default.getPlanAllocationView);
SamplingPlanRoutes.put("/learner-signoff", samplingPlanController_1.default.signOffLearner);
// GET /api/v1/sampling-plan/course/:course_id → get sampling plans by course
// SamplingPlanRoutes.get(
//   '/course/:course_id',
//   authorizeRoles(UserRole.Admin, UserRole.MasterAdmin, UserRole.OrganisationAdmin, UserRole.CentreAdmin, UserRole.IQA),
//   SamplingPlanController.getSamplingPlansByCourse
// );
// PATCH /api/v1/sampling-plan/:id → update sampling plan
SamplingPlanRoutes.patch('/deatil/:id', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.IQA), samplingPlanController_1.default.updateSamplingPlanDetail);
SamplingPlanRoutes.get('/:detailId/evidence', (0, verifyToken_1.authorizeRoles)(), samplingPlanController_1.default.getEvidenceForSamplePlanDetail);
SamplingPlanRoutes.post("/assignment-review", (0, multer_1.singleFileUpload)('file'), (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.IQA), samplingPlanController_1.default.upsertAssignmentReview);
SamplingPlanRoutes.post("/assignment-pc-review", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.IQA), samplingPlanController_1.default.upsertAssignmentPCReview);
SamplingPlanRoutes.get("/:detailId/unit-mapping", (0, verifyToken_1.authorizeRoles)(), samplingPlanController_1.default.getUnitMappingByPlanDetail);
SamplingPlanRoutes.delete('/assignment-review/file', (0, verifyToken_1.authorizeRoles)(), samplingPlanController_1.default.deleteAssignmentReviewFile);
exports.default = SamplingPlanRoutes;
//# sourceMappingURL=SamplingPlanRouter.js.map