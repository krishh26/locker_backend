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
const DefaultReviewSettingController_1 = __importDefault(require("../controllers/DefaultReviewSettingController"));
const verifyToken_1 = require("../middleware/verifyToken");
const reviewSettingRoutes = express.Router();
const Controller = new DefaultReviewSettingController_1.default();
// POST /api/review-setting → Create or update (only one document allowed)
reviewSettingRoutes.post("/add", (0, verifyToken_1.authorizeRoles)(), Controller.createOrUpdateReviewSetting);
// GET /api/review-setting → Fetch the current setting
reviewSettingRoutes.get("/get", (0, verifyToken_1.authorizeRoles)(), Controller.getReviewSetting);
exports.default = reviewSettingRoutes;
//# sourceMappingURL=DefaultReviewSettingRouter.js.map