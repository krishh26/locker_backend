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
const FormController_1 = __importDefault(require("../controllers/FormController"));
const pagination_1 = require("../middleware/pagination");
const constants_1 = require("../util/constants");
const multer_1 = require("../util/multer");
const FormRoutes = express.Router();
const Controller = new FormController_1.default();
FormRoutes.post('/create', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), Controller.CreateForm);
FormRoutes.get("/get/:id", (0, verifyToken_1.authorizeRoles)(), Controller.getForm);
FormRoutes.get("/list", (0, verifyToken_1.authorizeRoles)(), pagination_1.paginationMiddleware, Controller.getForms);
FormRoutes.patch("/update/:id", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), Controller.updateForm);
FormRoutes.patch("/add-user/:id", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), Controller.addUsersToForm);
FormRoutes.delete("/delete/:id", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), Controller.deleteForm);
// Email functionality for form assignment
FormRoutes.post("/send-assignment-email", (0, verifyToken_1.authorizeRoles)(), (0, multer_1.singleFileUpload)("pdf"), Controller.sendFormAssignmentEmail);
// UserForm routes
FormRoutes.post('/user/create', (0, verifyToken_1.authorizeRoles)(), (0, multer_1.dynamicFileUpload)(), Controller.createUserFormData);
FormRoutes.get("/user/:id", (0, verifyToken_1.authorizeRoles)(), Controller.getUserFormData);
FormRoutes.get("/list/user", (0, verifyToken_1.authorizeRoles)(), pagination_1.paginationMiddleware, Controller.getUserForms);
// Lock / Unlock
FormRoutes.post("/:formId/users/:userId/lock", (0, verifyToken_1.authorizeRoles)(), Controller.lockUserForm);
FormRoutes.post("/:formId/users/:userId/unlock", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.Trainer), Controller.unlockUserForm);
// Form options route
FormRoutes.get("/options", (0, verifyToken_1.authorizeRoles)(), Controller.getFormOptions);
exports.default = FormRoutes;
//# sourceMappingURL=FormRouter.js.map