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
const trimMiddleware_1 = require("../middleware/trimMiddleware");
const ResourseController_1 = __importDefault(require("../controllers/ResourseController"));
const constants_1 = require("../util/constants");
const multer_1 = require("../util/multer");
const pagination_1 = require("../middleware/pagination");
const ResourceRoute = express.Router();
const Controller = new ResourseController_1.default();
ResourceRoute.post("/create", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.Trainer), trimMiddleware_1.trimMiddleware, (0, multer_1.singleFileUpload)("file"), Controller.createResource);
ResourceRoute.get("/get/:id", Controller.getResource);
ResourceRoute.get("/list", pagination_1.paginationMiddleware, Controller.getResources);
ResourceRoute.patch("/update/:id", (0, multer_1.singleFileUpload)("file"), Controller.updateResource);
ResourceRoute.delete("/delete/:id", Controller.deleteResource);
ResourceRoute.get("/list-by-course", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.EQA, constants_1.UserRole.Employer, constants_1.UserRole.IQA, constants_1.UserRole.Learner, constants_1.UserRole.Trainer), Controller.getCourseResources);
exports.default = ResourceRoute;
//# sourceMappingURL=ResourceRouter.js.map