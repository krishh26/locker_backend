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
const multer_1 = require("../util/multer");
const CourseController_1 = __importDefault(require("../controllers/CourseController"));
const FundingBandController_1 = __importDefault(require("../controllers/FundingBandController"));
const verifyToken_1 = require("../middleware/verifyToken");
const pagination_1 = require("../middleware/pagination");
const CourseRoutes = express.Router();
const Controller = new CourseController_1.default();
CourseRoutes.post("/convert", (0, multer_1.singleFileUpload)("pdf"), Controller.GenerateCourse);
CourseRoutes.post("/create", (0, verifyToken_1.authorizeRoles)(), Controller.CreateCourse);
CourseRoutes.delete('/delete/:id', (0, verifyToken_1.authorizeRoles)(), Controller.DeleteCourse);
CourseRoutes.patch('/update/:id', (0, verifyToken_1.authorizeRoles)(), Controller.updateCourse);
CourseRoutes.post('/enrollment', (0, verifyToken_1.authorizeRoles)(), Controller.courseEnrollment);
CourseRoutes.get('/get/:id', (0, verifyToken_1.authorizeRoles)(), Controller.getCourse);
CourseRoutes.get('/list', (0, verifyToken_1.authorizeRoles)(), pagination_1.paginationMiddleware, Controller.getAllCourse);
CourseRoutes.post('/add-from-library', (0, verifyToken_1.authorizeRoles)(), Controller.addFromGlobalToOrganisation);
CourseRoutes.post('/exclusion', (0, verifyToken_1.authorizeRoles)(), Controller.upsertCourseExclusion.bind(Controller));
CourseRoutes.get('/exclusion', (0, verifyToken_1.authorizeRoles)(), Controller.getCourseExclusions.bind(Controller));
CourseRoutes.delete('/exclusion', (0, verifyToken_1.authorizeRoles)(), Controller.deleteCourseExclusion.bind(Controller));
//user Course routes
CourseRoutes.get('/user/get', (0, verifyToken_1.authorizeRoles)(), Controller.getUserCourse);
CourseRoutes.delete('/user/delete/:id?', (0, verifyToken_1.authorizeRoles)(), Controller.deleteUserCourse);
CourseRoutes.patch('/user/update/:id', (0, verifyToken_1.authorizeRoles)(), Controller.updateUserCourse);
CourseRoutes.post('/user/assign-eqa', (0, verifyToken_1.authorizeRoles)(), Controller.updateEqaLearners);
CourseRoutes.get('/eqa/:eqa_id/assigned-learners', (0, verifyToken_1.authorizeRoles)(), Controller.getAssignedLearnersForEqa);
CourseRoutes.get('/eqa/:eqa_id/unassigned-learners', (0, verifyToken_1.authorizeRoles)(), Controller.getUnassignedLearnersForEqa);
// GET /api/v1/course/trainer/:trainer_id → get courses by trainer ID
CourseRoutes.get('/trainer/:trainer_id', (0, verifyToken_1.authorizeRoles)(), Controller.getCoursesByTrainer);
// Funding band routes for specific course
CourseRoutes.get('/:course_id/funding-band', (0, verifyToken_1.authorizeRoles)(), FundingBandController_1.default.getFundingBandsByCourse);
//Gateway questions
CourseRoutes.post('/gateway/:courseId/submit-answers', (0, verifyToken_1.authorizeRoles)(), Controller.submitGatewayAnswers);
CourseRoutes.patch('/gateway-response/:userCourseId/review', (0, verifyToken_1.authorizeRoles)(), Controller.reviewGatewayForUserCourse);
exports.default = CourseRoutes;
//# sourceMappingURL=CourseRouter.js.map