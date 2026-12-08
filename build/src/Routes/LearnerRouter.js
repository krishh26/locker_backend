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
const LearnerController_1 = __importDefault(require("../controllers/LearnerController"));
const verifyToken_1 = require("../middleware/verifyToken");
const multer_1 = require("../util/multer");
const constants_1 = require("../util/constants");
const pagination_1 = require("../middleware/pagination");
const learnerRoutes = express.Router();
const Controller = new LearnerController_1.default();
learnerRoutes.post("/create", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), (0, multer_1.singleFileUpload)("avatar"), Controller.CreateLearner);
learnerRoutes.post("/create-multiple", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), Controller.CreateMultipleLearners);
learnerRoutes.get("/list", (0, verifyToken_1.authorizeRoles)(), pagination_1.paginationMiddleware, Controller.getLearnerList);
learnerRoutes.get("/list-with-count", (0, verifyToken_1.authorizeRoles)(), Controller.getLearnerListWithCount);
learnerRoutes.get("/get/:id", (0, verifyToken_1.authorizeRoles)(), Controller.getLearner);
learnerRoutes.get("/get", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Learner), Controller.getLearnerByToken);
learnerRoutes.get("/excel", (0, verifyToken_1.authorizeRoles)(), Controller.getLearnerExcel);
learnerRoutes.patch("/update/:id", (0, verifyToken_1.authorizeRoles)(), Controller.updateLearner);
learnerRoutes.delete("/delete/:id", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), Controller.deleteLearner);
learnerRoutes.post("/restore/:id", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), Controller.restoreLearner);
learnerRoutes.get("/dashboard", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), Controller.getAdminDashboard);
learnerRoutes.post("/bulk-upload", (0, verifyToken_1.authorizeRoles)(), Controller.bulkCreateLearnersWithCourses);
// Funding band routes - automatic based on assigned courses
learnerRoutes.put("/update-funding-band", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Learner), Controller.updateLearnerFundingBand);
learnerRoutes.get("/:id/funding-bands", (0, verifyToken_1.authorizeRoles)(), Controller.getLearnerFundingBands);
exports.default = learnerRoutes;
//# sourceMappingURL=LearnerRouter.js.map