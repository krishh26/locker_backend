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
const RiskRatingController_1 = __importDefault(require("../controllers/RiskRatingController"));
const pagination_1 = require("../middleware/pagination");
const constants_1 = require("../util/constants");
const RiskRatingRoutes = express.Router();
// POST /api/v1/risk-rating → create new risk rating
RiskRatingRoutes.post('/', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.Trainer), RiskRatingController_1.default.createRiskRating);
// GET /api/v1/risk-rating → list all risk ratings
RiskRatingRoutes.get('/', (0, verifyToken_1.authorizeRoles)(), pagination_1.paginationMiddleware, RiskRatingController_1.default.getRiskRatings);
// GET /api/v1/risk-rating/trainers → get trainers with their courses for risk rating
RiskRatingRoutes.get('/trainers', (0, verifyToken_1.authorizeRoles)(), RiskRatingController_1.default.getTrainersWithCourses);
// GET /api/v1/risk-rating/:id → get single risk rating by id
RiskRatingRoutes.get('/:id', (0, verifyToken_1.authorizeRoles)(), RiskRatingController_1.default.getRiskRatingById);
// PUT /api/v1/risk-rating/:id → update risk rating
RiskRatingRoutes.put('/:id', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.Trainer), RiskRatingController_1.default.updateRiskRating);
// DELETE /api/v1/risk-rating/:id → delete risk rating
RiskRatingRoutes.delete('/:id', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), RiskRatingController_1.default.deleteRiskRating);
// POST /api/v1/risk-rating/:id/course-comments → add one or multiple course comments to risk rating
RiskRatingRoutes.post('/:id/course-comments', (0, verifyToken_1.authorizeRoles)(), RiskRatingController_1.default.addCourseComments);
exports.default = RiskRatingRoutes;
//# sourceMappingURL=RiskRatingRouter.js.map